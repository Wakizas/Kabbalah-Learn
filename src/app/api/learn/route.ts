import { NextResponse } from 'next/server'
import { createAdminClient, createClient } from '@/lib/supabase/server'

/**
 * Combined learn endpoint — returns chapters, progress, and challenges
 * in a single request to reduce API calls and server memory pressure.
 */
export async function GET() {
  try {
    const admin = await createAdminClient()

    // Fetch chapters (exclude heavy content field — use /api/chapters/[id] for full content)
    const { data: chaptersData, error: chaptersError } = await admin
      .from('chapters')
      .select('id, number, title, parent_id, sort_order, created_at')
      .order('sort_order')

    if (chaptersError) {
      console.error('Chapters query error:', chaptersError)
      return NextResponse.json({ error: 'Failed to fetch chapters' }, { status: 500 })
    }

    // Fetch quiz counts
    const { data: quizData } = await admin
      .from('quizzes')
      .select('chapter_id')

    const quizCountMap = new Map<number, number>()
    for (const q of (quizData || [])) {
      quizCountMap.set(q.chapter_id, (quizCountMap.get(q.chapter_id) || 0) + 1)
    }

    // Build chapter tree
    const topLevel = chaptersData.filter((c: { parent_id: number | null }) => c.parent_id === null)
    const childrenMap = new Map<number, typeof chaptersData>()

    for (const chapter of chaptersData) {
      if (chapter.parent_id !== null) {
        if (!childrenMap.has(chapter.parent_id)) {
          childrenMap.set(chapter.parent_id, [])
        }
        childrenMap.get(chapter.parent_id)!.push(chapter)
      }
    }

    const chapters = topLevel.map((chapter: { id: number; parent_id: number | null; sort_order: number; [key: string]: unknown }) => ({
      id: chapter.id,
      number: chapter.number,
      title: chapter.title,
      parentId: chapter.parent_id,
      order: chapter.sort_order,
      _count: { quizzes: quizCountMap.get(chapter.id) || 0 },
      children: (childrenMap.get(chapter.id) || []).map((c: { id: number; parent_id: number | null; sort_order: number; [key: string]: unknown }) => ({
        id: c.id,
        number: c.number,
        title: c.title,
        parentId: c.parent_id,
        order: c.sort_order,
        _count: { quizzes: quizCountMap.get(c.id) || 0 },
      })),
    }))

    // Fetch progress (may be empty for guests)
    let progress: unknown[] = []
    try {
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: progressData } = await supabase
          .from('user_progress')
          .select('*, chapter:chapters(id, number, title, sort_order)')
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false })
        progress = (progressData || []).map((p: Record<string, unknown>) => ({
          id: p.id,
          chapterId: p.chapter_id,
          isRead: p.is_read,
          quizPassed: p.quiz_passed,
          quizScore: p.quiz_score,
          notes: p.notes,
          lastReadAt: p.last_read_at,
          createdAt: p.created_at,
          updatedAt: p.updated_at,
          chapter: p.chapter ? {
            id: (p.chapter as Record<string, unknown>).id,
            number: (p.chapter as Record<string, unknown>).number,
            title: (p.chapter as Record<string, unknown>).title,
            order: (p.chapter as Record<string, unknown>).sort_order,
          } : undefined,
        }))
      }
    } catch {
      // Non-authenticated — progress stays empty
    }

    // Fetch challenges (guest-friendly)
    const today = new Date().toISOString().split('T')[0]
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
    )
    const { data: allChallenges } = await admin.from('challenges').select('*')
    const selected: typeof allChallenges = []
    if (allChallenges && allChallenges.length > 0) {
      for (let i = 0; i < Math.min(3, allChallenges.length); i++) {
        const index = (dayOfYear + i) % allChallenges.length
        const challenge = allChallenges[index]
        if (!selected.find((c) => c.id === challenge.id)) {
          selected.push(challenge)
        }
      }
    }

    let challengesWithStatus = selected.map((c: { id: number; title: string; description: string; type: string; target_value: number; points: number }) => ({
      id: c.id,
      title: c.title,
      description: c.description,
      type: c.type,
      targetValue: c.target_value,
      points: c.points,
      progress: 0,
      completed: false,
      claimed: false,
    }))

    // Get user challenge progress if authenticated
    try {
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: userChallenges } = await supabase
          .from('user_challenges')
          .select('*')
          .eq('user_id', user.id)
          .eq('date', today)
        const ucMap = new Map(
          (userChallenges || []).map((uc: { challenge_id: number }) => [uc.challenge_id, uc])
        )
        challengesWithStatus = selected.map((c: { id: number; title: string; description: string; type: string; target_value: number; points: number }) => {
          const uc = ucMap.get(c.id)
          return {
            id: c.id,
            title: c.title,
            description: c.description,
            type: c.type,
            targetValue: c.target_value,
            points: c.points,
            progress: uc?.progress ?? 0,
            completed: uc?.completed ?? false,
            claimed: uc?.claimed ?? false,
          }
        })
      }
    } catch {
      // Non-authenticated — challenges stay with default progress
    }

    return NextResponse.json({
      chapters,
      progress,
      challenges: { date: today, challenges: challengesWithStatus },
    })
  } catch (error) {
    console.error('Learn data error:', error)
    return NextResponse.json({ error: 'Failed to load learn data' }, { status: 500 })
  }
}
