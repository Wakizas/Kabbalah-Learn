import { NextResponse } from 'next/server'
import { getBadges, getAdminSupabase } from '@/lib/supabase/queries'

export async function GET() {
  try {
    const badges = await getBadges()
    return NextResponse.json(badges)
  } catch (error) {
    console.error('Get badges error:', error)

    if (error instanceof Error && error.message === 'Non authentifié') {
      // Return badges without earned status for guest users
      try {
        const supabase = await getAdminSupabase()
        if (supabase) {
          const { data: badges } = await supabase
            .from('badges')
            .select('*')
            .order('created_at')

          return NextResponse.json(
            (badges || []).map((b: { id: string; name: string; description: string; icon: string }) => ({
              id: b.id,
              name: b.name,
              description: b.description,
              icon: b.icon,
              earned: false,
              earnedAt: null,
            }))
          )
        }
      } catch {
        // Fall through to empty response
      }

      return NextResponse.json([])
    }

    return NextResponse.json(
      { error: 'Failed to get badges' },
      { status: 500 }
    )
  }
}
