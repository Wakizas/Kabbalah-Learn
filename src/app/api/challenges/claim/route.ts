import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getOrCreateDemoUser, addPointsAndCheckBadges } from '@/lib/helpers'

export async function POST(request: Request) {
  try {
    const user = await getOrCreateDemoUser()
    const body = await request.json()
    const { challengeId, date } = body as {
      challengeId: number
      date: string
    }

    if (!challengeId || !date) {
      return NextResponse.json(
        { error: 'challengeId and date are required' },
        { status: 400 }
      )
    }

    // Check if challenge exists
    const challenge = await db.challenge.findUnique({
      where: { id: challengeId },
    })
    if (!challenge) {
      return NextResponse.json(
        { error: 'Challenge not found' },
        { status: 404 }
      )
    }

    // Find or create user challenge
    let userChallenge = await db.userChallenge.findUnique({
      where: {
        userId_challengeId_date: {
          userId: user.id,
          challengeId,
          date,
        },
      },
    })

    if (!userChallenge) {
      // Create the user challenge as completed if not exists
      userChallenge = await db.userChallenge.create({
        data: {
          userId: user.id,
          challengeId,
          date,
          progress: challenge.targetValue,
          completed: true,
          claimed: false,
        },
      })
    }

    if (userChallenge.claimed) {
      return NextResponse.json({
        message: 'Challenge already claimed',
        pointsAwarded: 0,
      })
    }

    if (!userChallenge.completed) {
      return NextResponse.json(
        { error: 'Challenge not yet completed' },
        { status: 400 }
      )
    }

    // Mark as claimed
    await db.userChallenge.update({
      where: { id: userChallenge.id },
      data: { claimed: true },
    })

    // Add points
    await addPointsAndCheckBadges(
      user.id,
      challenge.points,
      `Défi complété: ${challenge.title}`,
      `challenge-${challengeId}-${date}`
    )

    // Get updated user
    const updatedUser = await db.user.findUnique({
      where: { id: user.id },
    })

    return NextResponse.json({
      message: 'Challenge reward claimed',
      pointsAwarded: challenge.points,
      user: updatedUser
        ? {
            totalPoints: updatedUser.totalPoints,
            level: updatedUser.level,
          }
        : null,
    })
  } catch (error) {
    console.error('Claim challenge error:', error)
    return NextResponse.json(
      { error: 'Failed to claim challenge' },
      { status: 500 }
    )
  }
}
