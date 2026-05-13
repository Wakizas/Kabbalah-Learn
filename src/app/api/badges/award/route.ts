import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getOrCreateDemoUser } from '@/lib/helpers'

export async function POST(request: Request) {
  try {
    const user = await getOrCreateDemoUser()
    const body = await request.json()
    const { badgeId } = body as { badgeId: string }

    if (!badgeId) {
      return NextResponse.json(
        { error: 'badgeId is required' },
        { status: 400 }
      )
    }

    // Check if badge exists
    const badge = await db.badge.findUnique({
      where: { id: badgeId },
    })
    if (!badge) {
      return NextResponse.json({ error: 'Badge not found' }, { status: 404 })
    }

    // Check if already earned
    const existingBadge = await db.userBadge.findUnique({
      where: {
        userId_badgeId: { userId: user.id, badgeId },
      },
    })

    if (existingBadge) {
      return NextResponse.json({
        message: 'Badge already earned',
        badge: {
          id: badge.id,
          name: badge.name,
          earnedAt: existingBadge.earnedAt,
        },
      })
    }

    // Award badge
    const userBadge = await db.userBadge.create({
      data: { userId: user.id, badgeId },
      include: { badge: true },
    })

    return NextResponse.json({
      message: 'Badge awarded successfully',
      badge: {
        id: userBadge.badge.id,
        name: userBadge.badge.name,
        description: userBadge.badge.description,
        icon: userBadge.badge.icon,
        earnedAt: userBadge.earnedAt,
      },
    })
  } catch (error) {
    console.error('Award badge error:', error)
    return NextResponse.json(
      { error: 'Failed to award badge' },
      { status: 500 }
    )
  }
}
