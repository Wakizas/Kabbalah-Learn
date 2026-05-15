import { NextResponse } from 'next/server'
import { getUserData, getAdminSupabase } from '@/lib/supabase/queries'

export async function GET() {
  try {
    const data = await getUserData()
    return NextResponse.json(data)
  } catch (error) {
    console.error('Get user error:', error)

    // If not authenticated, return guest user data
    if (error instanceof Error && error.message === 'Non authentifié') {
      // Get basic stats for guest mode
      try {
        const supabase = await getAdminSupabase()
        if (supabase) {
          const { count: totalChapters } = await supabase
            .from('chapters')
            .select('*', { count: 'exact', head: true })

          const { count: totalQuizzes } = await supabase
            .from('quizzes')
            .select('*', { count: 'exact', head: true })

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
            badges: [],
            recentPoints: [],
          })
        }
      } catch {
        // Fallback to minimal guest data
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
          totalChapters: 0,
          totalQuizzes: 0,
        },
        badges: [],
        recentPoints: [],
      })
    }

    return NextResponse.json(
      { error: 'Impossible de charger les données utilisateur' },
      { status: 500 }
    )
  }
}
