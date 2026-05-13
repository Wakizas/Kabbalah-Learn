import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getOrCreateDemoUser } from '@/lib/helpers'

export async function GET() {
  try {
    const user = await getOrCreateDemoUser()

    // Get user's earned badges
    const badges = await db.userBadge.findMany({
      where: { userId: user.id },
      include: { badge: true },
      orderBy: { earnedAt: 'desc' },
    })

    // Get recent points history (last 20)
    const recentPoints = await db.pointsHistory.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })

    // Get progress stats
    const chaptersRead = await db.userProgress.count({
      where: { userId: user.id, isRead: true },
    })

    const quizzesPassed = await db.userProgress.count({
      where: { userId: user.id, quizPassed: true },
    })

    const totalChapters = await db.chapter.count()
    const totalQuizzes = await db.quiz.count({
      where: { chapter: { parentId: null } },
    })

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        totalPoints: user.totalPoints,
        level: user.level,
        isAdmin: user.isAdmin,
        createdAt: user.createdAt,
      },
      stats: {
        chaptersRead,
        quizzesPassed,
        totalChapters,
        totalQuizzes,
      },
      badges: badges.map((b) => ({
        id: b.badge.id,
        name: b.badge.name,
        description: b.badge.description,
        icon: b.badge.icon,
        earnedAt: b.earnedAt,
      })),
      recentPoints: recentPoints.map((p) => ({
        id: p.id,
        points: p.points,
        reason: p.reason,
        referenceId: p.referenceId,
        createdAt: p.createdAt,
      })),
    })
  } catch (error) {
    console.error('Get user error:', error)
    return NextResponse.json(
      { error: 'Failed to get user info' },
      { status: 500 }
    )
  }
}
