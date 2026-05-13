import { NextResponse } from 'next/server'
import { getOrCreateDemoUser, calculateLevel, LEVEL_THRESHOLDS } from '@/lib/helpers'

export async function GET() {
  try {
    const user = await getOrCreateDemoUser()

    return NextResponse.json({
      currentLevel: user.level,
      totalPoints: user.totalPoints,
      thresholds: LEVEL_THRESHOLDS,
      nextLevel: (() => {
        const currentThreshold = LEVEL_THRESHOLDS.find(
          (t) => t.name === user.level
        )
        if (!currentThreshold) return null
        const nextIndex = LEVEL_THRESHOLDS.indexOf(currentThreshold) + 1
        if (nextIndex >= LEVEL_THRESHOLDS.length) return null
        return {
          name: LEVEL_THRESHOLDS[nextIndex].name,
          pointsNeeded: LEVEL_THRESHOLDS[nextIndex].minPoints - user.totalPoints,
        }
      })(),
    })
  } catch (error) {
    console.error('Get level error:', error)
    return NextResponse.json(
      { error: 'Failed to get level info' },
      { status: 500 }
    )
  }
}
