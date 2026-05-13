import { db } from '@/lib/db'

export const DEMO_USER_EMAIL = 'demo@kabbalah.fr'

export function calculateLevel(points: number): string {
  if (points >= 1000) return 'Sage'
  if (points >= 500) return 'Initié'
  if (points >= 200) return 'Disciple'
  return 'Novice'
}

export const LEVEL_THRESHOLDS = [
  { name: 'Novice', minPoints: 0, maxPoints: 199 },
  { name: 'Disciple', minPoints: 200, maxPoints: 499 },
  { name: 'Initié', minPoints: 500, maxPoints: 999 },
  { name: 'Sage', minPoints: 1000, maxPoints: Infinity },
]

export async function getOrCreateDemoUser() {
  let user = await db.user.findUnique({
    where: { email: DEMO_USER_EMAIL },
  })
  if (!user) {
    user = await db.user.create({
      data: {
        email: DEMO_USER_EMAIL,
        name: 'Étudiant Kabbalah',
        isAdmin: true,
      },
    })
  }
  return user
}

export async function updateUserLevel(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId } })
  if (!user) return
  const newLevel = calculateLevel(user.totalPoints)
  if (user.level !== newLevel) {
    await db.user.update({
      where: { id: userId },
      data: { level: newLevel },
    })
  }
  return { ...user, level: newLevel }
}

export async function addPointsAndCheckBadges(
  userId: string,
  points: number,
  reason: string,
  referenceId?: string
) {
  // Add points to user
  const user = await db.user.update({
    where: { id: userId },
    data: { totalPoints: { increment: points } },
  })

  // Create points history entry
  await db.pointsHistory.create({
    data: { userId, points, reason, referenceId },
  })

  // Update level
  const newLevel = calculateLevel(user.totalPoints)
  if (user.level !== newLevel) {
    await db.user.update({
      where: { id: userId },
      data: { level: newLevel },
    })
  }

  // Check if "Sage" badge should be awarded
  if (user.totalPoints >= 1000) {
    const existingBadge = await db.userBadge.findUnique({
      where: { userId_badgeId: { userId, badgeId: 'sage' } },
    })
    if (!existingBadge) {
      await db.userBadge.create({
        data: { userId, badgeId: 'sage' },
      })
    }
  }

  return { ...user, level: newLevel }
}
