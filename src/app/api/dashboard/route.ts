import { NextResponse } from 'next/server'
import { createAdminClient, createClient } from '@/lib/supabase/server'
import { calculateLevel, LEVEL_THRESHOLDS } from '@/lib/supabase/queries'

/**
 * Combined dashboard endpoint — returns user, badges, challenges, and level data
 * in a single request to reduce API calls and server memory pressure.
 */
export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      // Guest mode — return basic data using admin client
      const admin = await createAdminClient()

      const { count: totalChapters } = await admin
        .from('chapters')
        .select('*', { count: 'exact', head: true })

      const { count: totalQuizzes } = await admin
        .from('quizzes')
        .select('*', { count: 'exact', head: true })

      const { data: badges } = await admin.from('badges').select('*').order('created_at')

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
        while (selected.length < 3 && selected.length < allChallenges.length) {
          const remaining = allChallenges.filter((c) => !selected.find((s) => s.id === c.id))
          if (remaining.length === 0) break
          selected.push(remaining[0])
        }
      }

      return NextResponse.json({
        user: {
          id: null,
          email: null,
          name: 'Invité',
          avatarUrl: null,
          totalPoints: 0,
          level: 'Novice',
          isAdmin: false,
          createdAt: null,
        },
        stats: {
          chaptersRead: 0,
          quizzesPassed: 0,
          totalChapters: totalChapters ?? 0,
          totalQuizzes: totalQuizzes ?? 0,
        },
        badges: (badges || []).map((b: { id: string; name: string; description: string; icon: string }) => ({
          id: b.id,
          name: b.name,
          description: b.description,
          icon: b.icon,
          earned: false,
          earnedAt: null,
        })),
        challenges: { date: today, challenges: selected.map((c: { id: number; title: string; description: string; type: string; target_value: number; points: number }) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          type: c.type,
          targetValue: c.target_value,
          points: c.points,
          progress: 0,
          completed: false,
          claimed: false,
        }))},
        level: {
          currentLevel: 'Novice',
          totalPoints: 0,
          thresholds: LEVEL_THRESHOLDS,
          nextLevel: { name: 'Disciple', pointsNeeded: 100 },
        },
        recentPoints: [],
      })
    }

    // Authenticated user
    const userId = user.id

    // Profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    // Badges
    const { data: badges } = await supabase.from('badges').select('*').order('created_at')
    const { data: userBadges } = await supabase
      .from('user_badges')
      .select('*')
      .eq('user_id', userId)
      .order('earned_at', { ascending: false })

    const earnedMap = new Map(
      (userBadges || []).map((ub: { badge_id: string; earned_at: string }) => [ub.badge_id, ub.earned_at])
    )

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

    // Challenges
    const today = new Date().toISOString().split('T')[0]
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
    )
    const { data: allChallenges } = await supabase.from('challenges').select('*')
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

    const { data: userChallenges } = await supabase
      .from('user_challenges')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)

    const ucMap = new Map(
      (userChallenges || []).map((uc: { challenge_id: number }) => [uc.challenge_id, uc])
    )

    // Level
    const totalPoints = profile?.total_points ?? 0
    const currentLevel = calculateLevel(totalPoints)
    const currentThreshold = LEVEL_THRESHOLDS.find((t) => currentLevel === t.name)
    const nextIndex = currentThreshold ? LEVEL_THRESHOLDS.indexOf(currentThreshold) + 1 : -1
    const nextLevel = nextIndex >= 0 && nextIndex < LEVEL_THRESHOLDS.length
      ? { name: LEVEL_THRESHOLDS[nextIndex].name, pointsNeeded: LEVEL_THRESHOLDS[nextIndex].minPoints - totalPoints }
      : null

    return NextResponse.json({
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
      badges: (badges || []).map((b: { id: string; name: string; description: string; icon: string }) => ({
        id: b.id,
        name: b.name,
        description: b.description,
        icon: b.icon,
        earned: earnedMap.has(b.id),
        earnedAt: earnedMap.get(b.id) ?? null,
      })),
      challenges: {
        date: today,
        challenges: selected.map((c: { id: number; title: string; description: string; type: string; target_value: number; points: number }) => {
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
        }),
      },
      level: {
        currentLevel,
        totalPoints,
        thresholds: LEVEL_THRESHOLDS,
        nextLevel,
      },
      recentPoints: (recentPoints || []).map((p: { id: string; points: number; reason: string; reference_id: string | null; created_at: string }) => ({
        id: p.id,
        points: p.points,
        reason: p.reason,
        referenceId: p.reference_id,
        createdAt: p.created_at,
      })),
    })
  } catch (error) {
    console.error('Dashboard error:', error)
    return NextResponse.json({ error: 'Failed to load dashboard' }, { status: 500 })
  }
}
