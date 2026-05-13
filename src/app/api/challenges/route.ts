import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getOrCreateDemoUser } from '@/lib/helpers'

export async function GET() {
  try {
    const user = await getOrCreateDemoUser()

    // Get all challenges
    const allChallenges = await db.challenge.findMany()

    // Generate today's date string
    const today = new Date().toISOString().split('T')[0]

    // Select 3 challenges for today (rotating based on day of year)
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) /
        86400000
    )

    if (allChallenges.length === 0) {
      return NextResponse.json({
        date: today,
        challenges: [],
      })
    }

    // Pick 3 challenges rotating based on day
    const selectedChallenges: typeof allChallenges = []
    for (let i = 0; i < Math.min(3, allChallenges.length); i++) {
      const index = (dayOfYear + i) % allChallenges.length
      const challenge = allChallenges[index]
      // Avoid duplicates
      if (!selectedChallenges.find((c) => c.id === challenge.id)) {
        selectedChallenges.push(challenge)
      }
    }

    // If we have fewer than 3 due to duplicates, fill from remaining
    while (selectedChallenges.length < 3 && selectedChallenges.length < allChallenges.length) {
      const remaining = allChallenges.filter(
        (c) => !selectedChallenges.find((s) => s.id === c.id)
      )
      if (remaining.length === 0) break
      selectedChallenges.push(remaining[0])
    }

    // Get user's challenge progress for today
    const userChallenges = await db.userChallenge.findMany({
      where: {
        userId: user.id,
        date: today,
      },
    })

    const challengesWithStatus = selectedChallenges.map((challenge) => {
      const userChallenge = userChallenges.find(
        (uc) => uc.challengeId === challenge.id
      )
      return {
        id: challenge.id,
        title: challenge.title,
        description: challenge.description,
        type: challenge.type,
        targetValue: challenge.targetValue,
        points: challenge.points,
        progress: userChallenge?.progress ?? 0,
        completed: userChallenge?.completed ?? false,
        claimed: userChallenge?.claimed ?? false,
      }
    })

    return NextResponse.json({
      date: today,
      challenges: challengesWithStatus,
    })
  } catch (error) {
    console.error('Get challenges error:', error)
    return NextResponse.json(
      { error: 'Failed to get challenges' },
      { status: 500 }
    )
  }
}
