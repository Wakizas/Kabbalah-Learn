import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getOrCreateDemoUser } from '@/lib/helpers'

export async function GET() {
  try {
    const user = await getOrCreateDemoUser()

    const badges = await db.badge.findMany({
      orderBy: { createdAt: 'asc' },
    })

    const userBadges = await db.userBadge.findMany({
      where: { userId: user.id },
    })

    const earnedBadgeIds = new Set(userBadges.map((ub) => ub.badgeId))

    const badgesWithStatus = badges.map((badge) => {
      const userBadge = userBadges.find((ub) => ub.badgeId === badge.id)
      return {
        id: badge.id,
        name: badge.name,
        description: badge.description,
        icon: badge.icon,
        earned: earnedBadgeIds.has(badge.id),
        earnedAt: userBadge?.earnedAt ?? null,
      }
    })

    return NextResponse.json(badgesWithStatus)
  } catch (error) {
    console.error('Get badges error:', error)
    return NextResponse.json(
      { error: 'Failed to get badges' },
      { status: 500 }
    )
  }
}
