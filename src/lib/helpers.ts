/**
 * Legacy helpers — level calculation now lives in @/lib/constants.ts
 * and @/lib/supabase/queries.ts.
 *
 * This file is kept only for reference. The Prisma-dependent functions
 * (getOrCreateDemoUser, updateUserLevel, addPointsAndCheckBadges)
 * have been replaced by their Supabase equivalents in queries.ts.
 */

export const DEMO_USER_EMAIL = 'demo@kabbalah.fr'

// NOTE: Use getLevelForPoints() from @/lib/constants instead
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
