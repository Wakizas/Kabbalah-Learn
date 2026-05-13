import { NextResponse } from 'next/server'
import { LEVEL_THRESHOLDS } from '@/lib/supabase/queries'

export async function GET() {
  try {
    const { getLevelInfo } = await import('@/lib/supabase/queries')
    const data = await getLevelInfo()
    return NextResponse.json(data)
  } catch (error) {
    console.error('Get level error:', error)

    if (error instanceof Error && (error as Error).message === 'Non authentifié') {
      // Return default level info for guest users
      return NextResponse.json({
        currentLevel: 'Novice',
        totalPoints: 0,
        thresholds: LEVEL_THRESHOLDS,
        nextLevel: {
          name: 'Disciple',
          pointsNeeded: 100,
        },
      })
    }

    return NextResponse.json(
      { error: 'Failed to get level info' },
      { status: 500 }
    )
  }
}
