import { createClient } from './server'

// ─── Level calculation ─────────────────────────────────────────────────────

export const LEVEL_THRESHOLDS = [
  { name: 'Novice', minPoints: 0, maxPoints: 99 },
  { name: 'Disciple', minPoints: 100, maxPoints: 299 },
  { name: 'Initié', minPoints: 300, maxPoints: 599 },
  { name: 'Kabbaliste', minPoints: 600, maxPoints: 999 },
  { name: 'Sage', minPoints: 1000, maxPoints: 1999 },
  { name: 'Maître', minPoints: 2000, maxPoints: Infinity },
]

export function calculateLevel(points: number): string {
  if (points >= 2000) return 'Maître'
  if (points >= 1000) return 'Sage'
  if (points >= 600) return 'Kabbaliste'
  if (points >= 300) return 'Initié'
  if (points >= 100) return 'Disciple'
  return 'Novice'
}

// ─── Current user helper ───────────────────────────────────────────────────

export async function getCurrentUserId(): Promise<string> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')
  return user.id
}

export async function getCurrentProfile() {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
  
  if (error) {
    // Profile doesn't exist yet — try to create it
    if (error.code === 'PGRST116') {
      const { data: authData } = await supabase.auth.getUser()
      const newProfile = await ensureProfile(userId, authData.user?.email, authData.user?.user_metadata?.name)
      if (newProfile) return newProfile
    }
    throw error
  }
  return data
}

/**
 * Ensure a profile row exists for the given user ID.
 * Uses the admin client to bypass RLS.
 */
async function ensureProfile(userId: string, email?: string, name?: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceRoleKey) return null

  const adminClient = new (await import('@supabase/supabase-js')).createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data, error: insertError } = await adminClient
    .from('profiles')
    .insert({
      id: userId,
      email: email ?? '',
      name: name ?? email?.split('@')[0] ?? '',
      total_points: 0,
      level: 'Novice',
      is_admin: false,
    })
    .select()
    .single()

  if (insertError) {
    // Profile might have been created concurrently — try to fetch it
    const { data: existing } = await adminClient
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    return existing
  }

  return data
}

// ─── Admin client helper for public/guest access ──────────────────────────

export async function getAdminSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceRoleKey) return null

  const { createClient: createSupabaseClient } = await import('@supabase/supabase-js')
  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

// ─── Chapters ──────────────────────────────────────────────────────────────

export async function getChapters() {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('chapters')
    .select('*')
    .order('sort_order')
  
  if (error) throw error

  // Fetch quiz counts per chapter
  const { data: quizData } = await supabase
    .from('quizzes')
    .select('chapter_id')

  const quizCountMap = new Map<number, number>()
  for (const q of (quizData || [])) {
    quizCountMap.set(q.chapter_id, (quizCountMap.get(q.chapter_id) || 0) + 1)
  }
  
  // Build tree: filter top-level, attach children
  const topLevel = data.filter((c: { parent_id: number | null }) => c.parent_id === null)
  const childrenMap = new Map<number, typeof data>()
  
  for (const chapter of data) {
    if (chapter.parent_id !== null) {
      if (!childrenMap.has(chapter.parent_id)) {
        childrenMap.set(chapter.parent_id, [])
      }
      childrenMap.get(chapter.parent_id)!.push(chapter)
    }
  }
  
  return topLevel.map((chapter: { id: number }) => ({
    ...chapter,
    _count: { quizzes: quizCountMap.get(chapter.id) || 0 },
    children: (childrenMap.get(chapter.id) || []).map((c: { id: number }) => ({
      ...c,
      _count: { quizzes: quizCountMap.get(c.id) || 0 },
    })),
  }))
}

/**
 * Admin version of getChapters that bypasses RLS for guest/public access.
 */
export async function getChaptersAdmin() {
  const supabase = await getAdminSupabase()
  if (!supabase) throw new Error('Admin client not available')
  
  const { data, error } = await supabase
    .from('chapters')
    .select('*')
    .order('sort_order')
  
  if (error) throw error

  const { data: quizData } = await supabase
    .from('quizzes')
    .select('chapter_id')

  const quizCountMap = new Map<number, number>()
  for (const q of (quizData || [])) {
    quizCountMap.set(q.chapter_id, (quizCountMap.get(q.chapter_id) || 0) + 1)
  }
  
  const topLevel = data.filter((c: { parent_id: number | null }) => c.parent_id === null)
  const childrenMap = new Map<number, typeof data>()
  
  for (const chapter of data) {
    if (chapter.parent_id !== null) {
      if (!childrenMap.has(chapter.parent_id)) {
        childrenMap.set(chapter.parent_id, [])
      }
      childrenMap.get(chapter.parent_id)!.push(chapter)
    }
  }
  
  return topLevel.map((chapter: { id: number }) => ({
    ...chapter,
    _count: { quizzes: quizCountMap.get(chapter.id) || 0 },
    children: (childrenMap.get(chapter.id) || []).map((c: { id: number }) => ({
      ...c,
      _count: { quizzes: quizCountMap.get(c.id) || 0 },
    })),
  }))
}

export async function getChapter(id: number) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('chapters')
    .select('*')
    .eq('id', id)
    .single()
  
  if (error) throw error
  
  // Get children
  const { data: children } = await supabase
    .from('chapters')
    .select('*')
    .eq('parent_id', id)
    .order('sort_order')

  // Get quizzes for this chapter
  const { data: quizzes } = await supabase
    .from('quizzes')
    .select('*')
    .eq('chapter_id', id)

  // Get quiz counts for children
  const childIds = (children || []).map((c: { id: number }) => c.id)
  const quizCountMap = new Map<number, number>()
  if (childIds.length > 0) {
    const { data: childQuizData } = await supabase
      .from('quizzes')
      .select('chapter_id')
      .in('chapter_id', childIds)
    for (const q of (childQuizData || [])) {
      quizCountMap.set(q.chapter_id, (quizCountMap.get(q.chapter_id) || 0) + 1)
    }
  }
  // Also count quizzes for the chapter itself
  const chapterQuizCount = (quizzes || []).length
  
  return {
    ...data,
    _count: { quizzes: chapterQuizCount },
    quizzes: quizzes || [],
    children: (children || []).map((c: { id: number }) => ({
      ...c,
      _count: { quizzes: quizCountMap.get(c.id) || 0 },
    })),
  }
}

// ─── User Progress ─────────────────────────────────────────────────────────

export async function getUserProgress() {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('user_progress')
    .select('*, chapter:chapters(id, number, title, sort_order)')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  
  if (error) throw error
  return data
}

export async function upsertProgress(chapterId: number, updates: {
  isRead?: boolean
  notes?: string
}) {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  // Check existing
  const { data: existing } = await supabase
    .from('user_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('chapter_id', chapterId)
    .single()
  
  let progress
  let pointsAwarded = false
  
  if (existing) {
    const updateData: Record<string, unknown> = {}
    if (updates.isRead !== undefined) updateData.is_read = updates.isRead
    if (updates.notes !== undefined) updateData.notes = updates.notes
    if (updates.isRead) updateData.last_read_at = new Date().toISOString()
    
    const { data, error } = await supabase
      .from('user_progress')
      .update(updateData)
      .eq('id', existing.id)
      .select('*, chapter:chapters(*)')
      .single()
    
    if (error) throw error
    progress = data
    
    // Award points if marking as read for the first time
    if (updates.isRead && !existing.is_read) {
      pointsAwarded = true
      await addPoints(10, `Chapitre lu: ${progress.chapter?.title ?? `Chapitre ${chapterId}`}`, `chapter-${chapterId}`)
    }
  } else {
    const insertData: Record<string, unknown> = {
      user_id: userId,
      chapter_id: chapterId,
      is_read: updates.isRead ?? false,
      notes: updates.notes ?? null,
      last_read_at: updates.isRead ? new Date().toISOString() : null,
    }
    
    const { data, error } = await supabase
      .from('user_progress')
      .insert(insertData)
      .select('*, chapter:chapters(*)')
      .single()
    
    if (error) throw error
    progress = data
    
    if (updates.isRead) {
      pointsAwarded = true
      await addPoints(10, `Chapitre lu: ${progress.chapter?.title ?? `Chapitre ${chapterId}`}`, `chapter-${chapterId}`)
    }
  }
  
  // Check reading badges
  if (pointsAwarded || updates.isRead) {
    await checkReadingBadges(userId)
  }
  
  return { progress, pointsAwarded }
}

// ─── Quiz ──────────────────────────────────────────────────────────────────

export async function getQuizzesForChapter(chapterId: number) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('quizzes')
    .select('*')
    .eq('chapter_id', chapterId)
  
  if (error) throw error
  return data
}

export async function submitQuiz(chapterId: number, answers: Array<{
  quizId: number
  selectedAnswer: number
}>) {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  // Get quizzes for this chapter
  const { data: quizzes } = await supabase
    .from('quizzes')
    .select('*')
    .eq('chapter_id', chapterId)
  
  if (!quizzes || quizzes.length === 0) {
    throw new Error('Aucun quiz trouvé pour ce chapitre')
  }
  
  // Calculate results
  const results = answers.map((answer) => {
    const quiz = quizzes.find((q) => q.id === answer.quizId)
    if (!quiz) return null
    const isCorrect = quiz.correct_answer === answer.selectedAnswer
    return {
      quizId: quiz.id,
      question: quiz.question,
      selectedAnswer: answer.selectedAnswer,
      correctAnswer: quiz.correct_answer,
      isCorrect,
      explanation: quiz.explanation,
    }
  }).filter(Boolean)
  
  // Insert user quiz answers
  const answersToInsert = results.map((r) => ({
    user_id: userId,
    quiz_id: r!.quizId,
    selected_answer: r!.selectedAnswer,
    is_correct: r!.isCorrect,
  }))
  
  await supabase.from('user_quiz_answers').insert(answersToInsert)
  
  const correctCount = results.filter((r) => r && r.isCorrect).length
  const totalQuestions = quizzes.length
  const score = Math.round((correctCount / totalQuestions) * 100)
  const passed = score >= 80
  
  // Update progress
  const { data: existingProgress } = await supabase
    .from('user_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('chapter_id', chapterId)
    .single()
  
  let quizFirstPassed = false
  
  if (existingProgress) {
    const updateData: Record<string, unknown> = {}
    if (passed && !existingProgress.quiz_passed) {
      updateData.quiz_passed = true
      quizFirstPassed = true
    }
    if (passed) updateData.quiz_score = score
    
    await supabase
      .from('user_progress')
      .update(updateData)
      .eq('id', existingProgress.id)
  } else {
    await supabase.from('user_progress').insert({
      user_id: userId,
      chapter_id: chapterId,
      quiz_passed: passed,
      quiz_score: passed ? score : null,
    })
    if (passed) quizFirstPassed = true
  }
  
  // Award points
  let pointsAwarded = 0
  if (quizFirstPassed) {
    pointsAwarded = 20
    const { data: chapter } = await supabase
      .from('chapters')
      .select('title')
      .eq('id', chapterId)
      .single()
    
    await addPoints(20, `Quiz réussi: ${chapter?.title ?? `Chapitre ${chapterId}`}`, `quiz-${chapterId}`)
    
    // Check quiz badges
    await checkQuizBadges(userId)
  }
  
  // Get updated profile
  const profile = await getCurrentProfile()
  
  return {
    score,
    passed,
    correctCount,
    totalQuestions,
    results,
    pointsAwarded,
    quizFirstPassed,
    user: profile ? {
      totalPoints: profile.total_points,
      level: profile.level,
    } : null,
  }
}

// ─── Flashcards ────────────────────────────────────────────────────────────

export async function getFlashcards() {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  const { data: flashcards, error: fcError } = await supabase
    .from('flashcards')
    .select('*')
    .order('category')
    .order('id')
  
  if (fcError) throw fcError
  
  const { data: userFlashcards } = await supabase
    .from('user_flashcards')
    .select('*')
    .eq('user_id', userId)
  
  const ufMap = new Map(
    (userFlashcards || []).map((uf: { flashcard_id: number }) => [uf.flashcard_id, uf])
  )
  
  return flashcards.map((fc: { id: number; front: string; back: string; category: string }) => ({
    id: fc.id,
    front: fc.front,
    back: fc.back,
    category: fc.category,
    known: ufMap.get(fc.id)?.known ?? false,
    lastReviewed: ufMap.get(fc.id)?.last_reviewed ?? null,
  }))
}

export async function updateFlashcard(flashcardId: number, known: boolean) {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  // Check existing
  const { data: existing } = await supabase
    .from('user_flashcards')
    .select('*')
    .eq('user_id', userId)
    .eq('flashcard_id', flashcardId)
    .single()
  
  if (existing) {
    await supabase
      .from('user_flashcards')
      .update({ known, last_reviewed: new Date().toISOString() })
      .eq('id', existing.id)
  } else {
    await supabase.from('user_flashcards').insert({
      user_id: userId,
      flashcard_id: flashcardId,
      known,
      last_reviewed: new Date().toISOString(),
    })
  }
  
  // Check flashcard badge
  const { count } = await supabase
    .from('user_flashcards')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
  
  if ((count ?? 0) >= 50) {
    await supabase.from('user_badges').upsert({
      user_id: userId,
      badge_id: 'flashcard_adept',
    }, { onConflict: 'user_id,badge_id', ignoreDuplicates: true })
  }
  
  return { flashcardId, known }
}

// ─── Badges ────────────────────────────────────────────────────────────────

export async function getBadges() {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  const { data: badges, error: bError } = await supabase
    .from('badges')
    .select('*')
    .order('created_at')
  
  if (bError) throw bError
  
  const { data: userBadges } = await supabase
    .from('user_badges')
    .select('*')
    .eq('user_id', userId)
  
  const earnedMap = new Map(
    (userBadges || []).map((ub: { badge_id: string; earned_at: string }) => [ub.badge_id, ub.earned_at])
  )
  
  return badges.map((badge: { id: string; name: string; description: string; icon: string }) => ({
    id: badge.id,
    name: badge.name,
    description: badge.description,
    icon: badge.icon,
    earned: earnedMap.has(badge.id),
    earnedAt: earnedMap.get(badge.id) ?? null,
  }))
}

export async function awardBadge(userId: string, badgeId: string) {
  const supabase = await createClient()
  
  await supabase.from('user_badges').upsert({
    user_id: userId,
    badge_id: badgeId,
  }, { onConflict: 'user_id,badge_id', ignoreDuplicates: true })
}

// ─── Points ────────────────────────────────────────────────────────────────

export async function addPoints(
  points: number,
  reason: string,
  referenceId?: string
) {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  // Add points history
  const { error: historyError } = await supabase
    .from('points_history')
    .insert({
      user_id: userId,
      points,
      reason,
      reference_id: referenceId,
    })
  
  if (historyError) throw historyError
  
  // Update total points on profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('total_points, level')
    .eq('id', userId)
    .single()
  
  if (profile) {
    const newTotal = profile.total_points + points
    const newLevel = calculateLevel(newTotal)
    
    await supabase
      .from('profiles')
      .update({ total_points: newTotal, level: newLevel })
      .eq('id', userId)
    
    // Check Sage badge
    if (newTotal >= 1000) {
      await supabase.from('user_badges').upsert({
        user_id: userId,
        badge_id: 'sage',
      }, { onConflict: 'user_id,badge_id', ignoreDuplicates: true })
    }
    
    return { totalPoints: newTotal, level: newLevel }
  }
  
  return null
}

// ─── Challenges ────────────────────────────────────────────────────────────

export async function getChallenges() {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  const { data: allChallenges, error } = await supabase
    .from('challenges')
    .select('*')
  
  if (error) throw error
  
  const today = new Date().toISOString().split('T')[0]
  
  // Select 3 challenges for today (rotating based on day of year)
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  )
  
  if (!allChallenges || allChallenges.length === 0) {
    return { date: today, challenges: [] }
  }
  
  const selected: typeof allChallenges = []
  for (let i = 0; i < Math.min(3, allChallenges.length); i++) {
    const index = (dayOfYear + i) % allChallenges.length
    const challenge = allChallenges[index]
    if (!selected.find((c) => c.id === challenge.id)) {
      selected.push(challenge)
    }
  }
  
  while (selected.length < 3 && selected.length < allChallenges.length) {
    const remaining = allChallenges.filter((c) => !selected.find((s) => s.id === c.id))
    if (remaining.length === 0) break
    selected.push(remaining[0])
  }
  
  // Get user challenge progress
  const { data: userChallenges } = await supabase
    .from('user_challenges')
    .select('*')
    .eq('user_id', userId)
    .eq('date', today)
  
  const ucMap = new Map(
    (userChallenges || []).map((uc: { challenge_id: number }) => [uc.challenge_id, uc])
  )
  
  const challengesWithStatus = selected.map((challenge) => {
    const uc = ucMap.get(challenge.id)
    return {
      id: challenge.id,
      title: challenge.title,
      description: challenge.description,
      type: challenge.type,
      targetValue: challenge.target_value,
      points: challenge.points,
      progress: uc?.progress ?? 0,
      completed: uc?.completed ?? false,
      claimed: uc?.claimed ?? false,
    }
  })
  
  return { date: today, challenges: challengesWithStatus }
}

export async function claimChallenge(challengeId: number, date: string) {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  // Get challenge
  const { data: challenge } = await supabase
    .from('challenges')
    .select('*')
    .eq('id', challengeId)
    .single()
  
  if (!challenge) throw new Error('Défi non trouvé')
  
  // Get or create user challenge
  const { data: userChallenge } = await supabase
    .from('user_challenges')
    .select('*')
    .eq('user_id', userId)
    .eq('challenge_id', challengeId)
    .eq('date', date)
    .single()
  
  if (!userChallenge) {
    // Create as completed
    await supabase.from('user_challenges').insert({
      user_id: userId,
      challenge_id: challengeId,
      date,
      progress: challenge.target_value,
      completed: true,
      claimed: false,
    })
  }
  
  const uc = userChallenge || (await supabase
    .from('user_challenges')
    .select('*')
    .eq('user_id', userId)
    .eq('challenge_id', challengeId)
    .eq('date', date)
    .single()).data
  
  if (uc?.claimed) {
    return { message: 'Défi déjà réclamé', pointsAwarded: 0 }
  }
  
  if (!uc?.completed) {
    throw new Error('Défi non encore complété')
  }
  
  // Mark as claimed
  await supabase
    .from('user_challenges')
    .update({ claimed: true })
    .eq('id', uc.id)
  
  // Award points
  await addPoints(challenge.points, `Défi complété: ${challenge.title}`, `challenge-${challengeId}-${date}`)
  
  const profile = await getCurrentProfile()
  
  return {
    message: 'Récompense du défi réclamée',
    pointsAwarded: challenge.points,
    user: profile ? {
      totalPoints: profile.total_points,
      level: profile.level,
    } : null,
  }
}

// ─── Tree Interactions ─────────────────────────────────────────────────────

const SEPHIROTH_IDS = [
  'kether', 'hohmah', 'binah', 'hessed', 'gebourah',
  'tiphreth', 'netsah', 'hod', 'iesod', 'malhouth',
]

export async function trackTreeInteraction(sephirah: string) {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  // Upsert interaction
  await supabase.from('tree_interactions').upsert({
    user_id: userId,
    sephirah,
  }, { onConflict: 'user_id,sephirah', ignoreDuplicates: true })
  
  // Get all clicked sephiroth
  const { data: interactions } = await supabase
    .from('tree_interactions')
    .select('sephirah')
    .eq('user_id', userId)
  
  const clickedSephirah = (interactions || []).map((i: { sephirah: string }) => i.sephirah)
  const allClicked = SEPHIROTH_IDS.every((s) => clickedSephirah.includes(s))
  
  if (allClicked) {
    await supabase.from('user_badges').upsert({
      user_id: userId,
      badge_id: 'tree_artist',
    }, { onConflict: 'user_id,badge_id', ignoreDuplicates: true })
  }
  
  return {
    clickedSephirah,
    totalClicked: clickedSephirah.length,
    allSephirahClicked: allClicked,
  }
}

// ─── Notes ─────────────────────────────────────────────────────────────────

export async function saveNote(chapterId: number, notes: string) {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  // Check existing progress
  const { data: existing } = await supabase
    .from('user_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('chapter_id', chapterId)
    .single()
  
  if (existing) {
    await supabase
      .from('user_progress')
      .update({ notes })
      .eq('id', existing.id)
  } else {
    await supabase.from('user_progress').insert({
      user_id: userId,
      chapter_id: chapterId,
      notes,
    })
  }
  
  // Check if note points already awarded today
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  
  const { data: todayNotePoints } = await supabase
    .from('points_history')
    .select('*')
    .eq('user_id', userId)
    .like('reason', 'Note sauvegardée%')
    .gte('created_at', todayStart.toISOString())
    .limit(1)
  
  let pointsAwarded = 0
  if (!todayNotePoints || todayNotePoints.length === 0) {
    pointsAwarded = 5
    const { data: chapter } = await supabase
      .from('chapters')
      .select('title')
      .eq('id', chapterId)
      .single()
    
    await addPoints(5, `Note sauvegardée: ${chapter?.title ?? `Chapitre ${chapterId}`}`, `note-${chapterId}`)
  }
  
  return { message: 'Note sauvegardée avec succès', pointsAwarded }
}

// ─── Level ─────────────────────────────────────────────────────────────────

export async function getLevelInfo() {
  const profile = await getCurrentProfile()
  
  const currentThreshold = LEVEL_THRESHOLDS.find((t) => profile.level === t.name)
  const nextIndex = currentThreshold ? LEVEL_THRESHOLDS.indexOf(currentThreshold) + 1 : -1
  const nextLevel = nextIndex >= 0 && nextIndex < LEVEL_THRESHOLDS.length
    ? {
        name: LEVEL_THRESHOLDS[nextIndex].name,
        pointsNeeded: LEVEL_THRESHOLDS[nextIndex].minPoints - profile.total_points,
      }
    : null
  
  return {
    currentLevel: profile.level,
    totalPoints: profile.total_points,
    thresholds: LEVEL_THRESHOLDS,
    nextLevel,
  }
}

// ─── User data (dashboard) ────────────────────────────────────────────────

export async function getUserData() {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  // Profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
  
  // Badges
  const { data: userBadges } = await supabase
    .from('user_badges')
    .select('*, badge:badges(*)')
    .eq('user_id', userId)
    .order('earned_at', { ascending: false })
  
  // Recent points
  const { data: recentPoints } = await supabase
    .from('points_history')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20)
  
  // Stats
  const { count: chaptersRead } = await supabase
    .from('user_progress')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', true)
  
  const { count: quizzesPassed } = await supabase
    .from('user_progress')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('quiz_passed', true)
  
  const { count: totalChapters } = await supabase
    .from('chapters')
    .select('*', { count: 'exact', head: true })

  const { count: totalQuizzes } = await supabase
    .from('quizzes')
    .select('*', { count: 'exact', head: true })
  
  return {
    user: {
      id: profile?.id,
      email: profile?.email,
      name: profile?.name,
      avatarUrl: profile?.avatar_url,
      totalPoints: profile?.total_points ?? 0,
      level: profile?.level ?? 'Novice',
      isAdmin: profile?.is_admin ?? false,
      createdAt: profile?.created_at,
    },
    stats: {
      chaptersRead: chaptersRead ?? 0,
      quizzesPassed: quizzesPassed ?? 0,
      totalChapters: totalChapters ?? 0,
      totalQuizzes: totalQuizzes ?? 0,
    },
    badges: (userBadges || []).map((b: { badge: { id: string; name: string; description: string; icon: string }; earned_at: string }) => ({
      id: b.badge.id,
      name: b.badge.name,
      description: b.badge.description,
      icon: b.badge.icon,
      earnedAt: b.earned_at,
    })),
    recentPoints: (recentPoints || []).map((p: { id: string; points: number; reason: string; reference_id: string | null; created_at: string }) => ({
      id: p.id,
      points: p.points,
      reason: p.reason,
      referenceId: p.reference_id,
      createdAt: p.created_at,
    })),
  }
}

// ─── Badge check helpers ──────────────────────────────────────────────────

async function checkReadingBadges(userId: string) {
  const supabase = await createClient()
  
  const { count: readCount } = await supabase
    .from('user_progress')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', true)
  
  // "Lecteur assidu" (5+ chapters)
  if ((readCount ?? 0) >= 5) {
    await supabase.from('user_badges').upsert({
      user_id: userId,
      badge_id: 'avid_reader',
    }, { onConflict: 'user_id,badge_id', ignoreDuplicates: true })
  }
  
  // "Dévoreur de livres" (all chapters)
  const { count: totalChapters } = await supabase
    .from('chapters')
    .select('*', { count: 'exact', head: true })
  
  if ((readCount ?? 0) >= (totalChapters ?? 0)) {
    await supabase.from('user_badges').upsert({
      user_id: userId,
      badge_id: 'bookworm',
    }, { onConflict: 'user_id,badge_id', ignoreDuplicates: true })
  }
}

async function checkQuizBadges(userId: string) {
  const supabase = await createClient()
  
  // "Kabbaliste en herbe" (first quiz passed)
  await supabase.from('user_badges').upsert({
    user_id: userId,
    badge_id: 'kabbalist_apprentice',
  }, { onConflict: 'user_id,badge_id', ignoreDuplicates: true })
  
  // "Maître des séphiroth" (all quizzes passed)
  const { data: chaptersWithQuizzes } = await supabase
    .from('quizzes')
    .select('chapter_id')
  
  const chapterIds = [...new Set((chaptersWithQuizzes || []).map((q: { chapter_id: number }) => q.chapter_id))]
  
  const { count: passedCount } = await supabase
    .from('user_progress')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('quiz_passed', true)
    .in('chapter_id', chapterIds)
  
  if ((passedCount ?? 0) >= chapterIds.length && chapterIds.length > 0) {
    await supabase.from('user_badges').upsert({
      user_id: userId,
      badge_id: 'sephiroth_master',
    }, { onConflict: 'user_id,badge_id', ignoreDuplicates: true })
  }
}

// ─── Admin ─────────────────────────────────────────────────────────────────

export async function adminCreateQuiz(data: {
  chapterId: number
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
}) {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  // Check admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', userId)
    .single()
  
  if (!profile?.is_admin) throw new Error('Non autorisé')
  
  const { data: quiz, error } = await supabase
    .from('quizzes')
    .insert({
      chapter_id: data.chapterId,
      question: data.question,
      options: data.options,
      correct_answer: data.correctAnswer,
      explanation: data.explanation,
    })
    .select()
    .single()
  
  if (error) throw error
  return quiz
}

export async function adminUpdateQuiz(quizId: number, data: {
  chapterId?: number
  question?: string
  options?: string[]
  correctAnswer?: number
  explanation?: string
}) {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', userId)
    .single()
  
  if (!profile?.is_admin) throw new Error('Non autorisé')
  
  const updateData: Record<string, unknown> = {}
  if (data.chapterId !== undefined) updateData.chapter_id = data.chapterId
  if (data.question !== undefined) updateData.question = data.question
  if (data.options !== undefined) updateData.options = data.options
  if (data.correctAnswer !== undefined) updateData.correct_answer = data.correctAnswer
  if (data.explanation !== undefined) updateData.explanation = data.explanation
  
  const { data: quiz, error } = await supabase
    .from('quizzes')
    .update(updateData)
    .eq('id', quizId)
    .select()
    .single()
  
  if (error) throw error
  return quiz
}

export async function adminDeleteQuiz(quizId: number) {
  const userId = await getCurrentUserId()
  const supabase = await createClient()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', userId)
    .single()
  
  if (!profile?.is_admin) throw new Error('Non autorisé')
  
  // Delete user answers first
  await supabase.from('user_quiz_answers').delete().eq('quiz_id', quizId)
  
  const { error } = await supabase
    .from('quizzes')
    .delete()
    .eq('id', quizId)
  
  if (error) throw error
}
