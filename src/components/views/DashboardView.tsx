'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useAppStore } from '@/lib/store'
import { getLevelForPoints, LEVELS } from '@/lib/constants'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  LayoutDashboard,
  Star,
  Trophy,
  BookOpen,
  GraduationCap,
  Lock,
  Gift,
  CheckCircle2,
  Sparkles,
  Loader2,
  AlertCircle,
  TreePine,
  Layers,
  BookMarked,
  Target,
  ChevronRight,
  Flame,
  Crown,
} from 'lucide-react'
import { toast } from 'sonner'
import { safeResJson } from '@/lib/safe-fetch'

// ─── Types ────────────────────────────────────────────────────────────────────

interface UserData {
  user: {
    id: string
    email: string
    name: string
    avatarUrl: string | null
    totalPoints: number
    level: string
    isAdmin: boolean
    createdAt: string
  }
  stats: {
    chaptersRead: number
    quizzesPassed: number
    totalChapters: number
    totalQuizzes: number
  }
  badges: Array<{
    id: string
    name: string
    description: string
    icon: string
    earnedAt: string
  }>
  recentPoints: Array<{
    id: string
    points: number
    reason: string
    referenceId: string | null
    createdAt: string
  }>
}

interface BadgeData {
  id: string
  name: string
  description: string
  icon: string
  earned: boolean
  earnedAt: string | null
}

interface ChallengeData {
  id: number
  title: string
  description: string
  type: string
  targetValue: number
  points: number
  progress: number
  completed: boolean
  claimed: boolean
}

interface LevelData {
  currentLevel: string
  totalPoints: number
  thresholds: Array<{ name: string; minPoints: number; maxPoints: number }>
  nextLevel: {
    name: string
    pointsNeeded: number
  } | null
}

// ─── Reason translation ───────────────────────────────────────────────────────

const REASON_MAP: Record<string, string> = {
  chapter_read: 'Chapitre lu',
  quiz_passed: 'Quiz réussi',
  note_saved: 'Note sauvegardée',
  daily_challenge: 'Défi quotidien',
  challenge_claimed: 'Récompense réclamée',
  daily_login: 'Connexion quotidienne',
  tree_interaction: 'Interaction avec l\'Arbre',
  badge_awarded: 'Badge obtenu',
  flashcard_review: 'Flashcard révisée',
}

function translateReason(reason: string): string {
  return REASON_MAP[reason] ?? reason
}

// ─── Icon mapping for badges ──────────────────────────────────────────────────

function getBadgeIcon(iconName: string, earned: boolean) {
  const className = earned ? 'size-6' : 'size-6 text-muted-foreground/60'
  switch (iconName) {
    case 'footprints': return <Sparkles className={className} />
    case 'book-open': return <BookOpen className={className} />
    case 'sparkles': return <Sparkles className={className} />
    case 'crown': return <Crown className={className} />
    case 'tree-pine': return <TreePine className={className} />
    case 'scroll': return <BookMarked className={className} />
    case 'library': return <BookOpen className={className} />
    case 'brain': return <Target className={className} />
    case 'flame': return <Flame className={className} />
    case 'sun': return <Sparkles className={className} />
    case 'hand-heart': return <Star className={className} />
    case 'compass': return <Target className={className} />
    default: return <Trophy className={className} />
  }
}

// ─── Time formatting ──────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const now = new Date()
  const date = new Date(dateStr)
  const diffMs = now.getTime() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  const diffHour = Math.floor(diffMs / 3600000)
  const diffDay = Math.floor(diffMs / 86400000)

  if (diffMin < 1) return 'À l\'instant'
  if (diffMin < 60) return `Il y a ${diffMin} min`
  if (diffHour < 24) return `Il y a ${diffHour}h`
  if (diffDay < 7) return `Il y a ${diffDay}j`
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

// ─── Level icon ───────────────────────────────────────────────────────────────

function getLevelIcon(levelName: string) {
  const level = LEVELS.find((l) => l.name === levelName)
  if (!level) return '🌱'
  return level.icon
}

// ─── Animation variants ──────────────────────────────────────────────────────

const stagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
}

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
}

// ─── DashboardView Component ──────────────────────────────────────────────────

export default function DashboardView() {
  const { setActiveView, setUserPoints, setUserLevel } = useAppStore()

  const [userData, setUserData] = useState<UserData | null>(null)
  const [allBadges, setAllBadges] = useState<BadgeData[]>([])
  const [challenges, setChallenges] = useState<ChallengeData[]>([])
  const [challengeDate, setChallengeDate] = useState('')
  const [levelData, setLevelData] = useState<LevelData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedBadge, setSelectedBadge] = useState<BadgeData | null>(null)

  // Fetch all dashboard data in a single combined API call
  // to reduce server memory pressure from compiling multiple routes
  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/dashboard')
        if (!res.ok) {
          setError('Impossible de charger les données utilisateur.')
          setLoading(false)
          return
        }

        const data = await safeResJson<UserData>(res)
        setUserData(data)
        setAllBadges(data.badges || [])
        setChallenges(data.challenges?.challenges || [])
        setChallengeDate(data.challenges?.date || '')
        setLevelData(data.level || null)

        // Update store
        if (data.user) {
          setUserPoints(data.user.totalPoints)
          setUserLevel(data.user.level)
        }
      } catch (err) {
        console.error('Fetch error:', err)
        setError('Impossible de charger le tableau de bord.')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [setUserPoints, setUserLevel])

  // Claim challenge
  const handleClaimChallenge = useCallback(async (challengeId: number, date: string) => {
    try {
      const res = await fetch('/api/challenges/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId, date }),
      })

      if (!res.ok) {
        const errData = await safeResJson<{ error?: string }>(res).catch(() => ({ error: 'Erreur lors de la réclamation' }))
        throw new Error(errData.error || 'Erreur lors de la réclamation')
      }

      const data = await safeResJson<{ pointsAwarded: number }>(res)
      toast.success(`+${data.pointsAwarded} points gagnés !`)

      // Refresh
      const [challengesRes, userRes] = await Promise.all([
        fetch('/api/challenges'),
        fetch('/api/user'),
      ])
      if (challengesRes.ok) {
        const cd = await safeResJson<{ challenges?: ChallengeData[] }>(challengesRes)
        setChallenges(cd.challenges || [])
      }
      if (userRes.ok) {
        const ud = await safeResJson<UserData>(userRes)
        setUserData(ud)
        setUserPoints(ud.user?.totalPoints ?? 0)
        setUserLevel(ud.user?.level ?? 'Novice')
      }
    } catch (err) {
      console.error('Claim error:', err)
      toast.error('Impossible de réclamer la récompense.')
    }
  }, [setUserPoints, setUserLevel])

  // Quick action
  const handleQuickAction = useCallback((view: 'reader' | 'learn' | 'tree3d' | 'flashcards') => {
    setActiveView(view)
  }, [setActiveView])

  // ─── Loading ──────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto">
        <div className="flex items-center justify-center py-24">
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <Loader2 className="size-10 text-gold animate-spin" />
              <div className="absolute inset-0 animate-ping">
                <Sparkles className="size-10 text-gold/20" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">Chargement du tableau de bord...</p>
          </div>
        </div>
      </div>
    )
  }

  // ─── Error ────────────────────────────────────────────────────────────────

  if (error || !userData) {
    return (
      <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto">
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="size-16 rounded-2xl bg-destructive/10 flex items-center justify-center">
            <AlertCircle className="size-8 text-destructive" />
          </div>
          <p className="text-muted-foreground text-sm">{error ?? 'Données indisponibles.'}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
            className="gap-2"
          >
            Réessayer
          </Button>
        </div>
      </div>
    )
  }

  // ─── Computed values ──────────────────────────────────────────────────────

  const currentLevel = getLevelForPoints(userData.user.totalPoints)
  const levelIndex = LEVELS.findIndex((l) => l.name === currentLevel.name)
  const nextLevel = levelIndex < LEVELS.length - 1 ? LEVELS[levelIndex + 1] : null
  const levelProgress = nextLevel
    ? ((userData.user.totalPoints - currentLevel.minPoints) / (nextLevel.minPoints - currentLevel.minPoints)) * 100
    : 100
  const pointsToNext = nextLevel ? nextLevel.minPoints - userData.user.totalPoints : 0
  const earnedBadgeCount = allBadges.filter((b) => b.earned).length

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto mystical-bg">
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8 relative z-10"
      >
        <div className="relative overflow-hidden rounded-2xl p-6 md:p-8"
          style={{
            background: 'linear-gradient(135deg, oklch(0.70 0.12 75 / 10%), oklch(0.55 0.14 280 / 6%), oklch(0.70 0.10 75 / 4%))',
            border: '1px solid oklch(0.70 0.12 75 / 12%)',
          }}
        >
          {/* Floating ornaments */}
          <div className="absolute top-3 right-6 text-gold/8 text-3xl animate-float">⟡</div>
          <div className="absolute bottom-3 left-8 text-gold/6 text-2xl animate-float" style={{ animationDelay: '2s' }}>✦</div>
          {/* Subtle inner glow */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ boxShadow: 'inset 0 0 80px oklch(0.70 0.12 75 / 5%)' }}
          />

          <div className="flex items-center gap-4 relative z-10">
            <div className="flex items-center justify-center size-14 md:size-16 rounded-2xl animate-pulse-glow"
              style={{
                background: 'linear-gradient(135deg, oklch(0.70 0.15 75 / 20%), oklch(0.55 0.14 280 / 10%))',
                border: '2px solid oklch(0.70 0.15 75 / 25%)',
              }}
            >
              <Sparkles className="size-7 md:size-8 text-gold" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-serif font-bold text-foreground">
                Bienvenue, <span className="gradient-text">{userData.user.name}</span>
              </h1>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-0.5">
                <span className="text-lg">{getLevelIcon(userData.user.level)}</span>
                <span>{userData.user.level}</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6 relative z-10"
      >
        <motion.div variants={fadeUp}>
          <Card className="stat-gold overflow-hidden border-0 shadow-md shadow-gold/5">
            <CardContent className="p-4 md:p-5 flex flex-col items-center text-center relative">
              <div className="size-10 rounded-xl bg-gold/10 flex items-center justify-center mb-2">
                <Star className="size-5 text-gold" />
              </div>
              <div className="text-2xl md:text-3xl font-bold tabular-nums gradient-text">
                {userData.user.totalPoints}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">Points totaux</div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={fadeUp}>
          <Card className="stat-purple overflow-hidden border-0 shadow-md shadow-purple-500/5">
            <CardContent className="p-4 md:p-5 flex flex-col items-center text-center relative">
              <div className="size-10 rounded-xl bg-purple-500/10 flex items-center justify-center mb-2">
                <span className="text-lg">{getLevelIcon(userData.user.level)}</span>
              </div>
              <div className="text-sm font-bold text-foreground">{userData.user.level}</div>
              <div className="text-xs text-muted-foreground mt-0.5">Niveau actuel</div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={fadeUp}>
          <Card className="stat-emerald overflow-hidden border-0 shadow-md shadow-emerald-500/5">
            <CardContent className="p-4 md:p-5 flex flex-col items-center text-center relative">
              <div className="size-10 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-2">
                <BookOpen className="size-5 text-emerald-500" />
              </div>
              <div className="text-2xl md:text-3xl font-bold tabular-nums text-foreground">
                {userData.stats.chaptersRead}/{userData.stats.totalChapters}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">Chapitres lus</div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={fadeUp}>
          <Card className="stat-amber overflow-hidden border-0 shadow-md shadow-amber-500/5">
            <CardContent className="p-4 md:p-5 flex flex-col items-center text-center relative">
              <div className="size-10 rounded-xl bg-amber-500/10 flex items-center justify-center mb-2">
                <GraduationCap className="size-5 text-amber-500" />
              </div>
              <div className="text-2xl md:text-3xl font-bold tabular-nums text-foreground">
                {userData.stats.quizzesPassed}/{userData.stats.totalQuizzes}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">Quiz réussis</div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Level Progress */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="mb-6 relative z-10"
      >
        <Card className="border-0 overflow-hidden shadow-md"
          style={{
            background: 'linear-gradient(135deg, oklch(0.70 0.12 75 / 5%), oklch(0.55 0.10 280 / 3%))',
          }}
        >
          <CardContent className="p-4 md:p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-gold/10 flex items-center justify-center">
                  <span className="text-base">{getLevelIcon(currentLevel.name)}</span>
                </div>
                <div>
                  <span className="text-sm font-semibold text-foreground">{currentLevel.name}</span>
                  <div className="text-[10px] text-muted-foreground">{currentLevel.minPoints} pts</div>
                </div>
              </div>
              {nextLevel ? (
                <div className="flex items-center gap-2.5">
                  <div className="text-right">
                    <span className="text-sm font-semibold text-foreground">{nextLevel.name}</span>
                    <div className="text-[10px] text-gold tabular-nums">
                      {pointsToNext} pts restants
                    </div>
                  </div>
                  <div className="size-9 rounded-xl bg-gold/10 flex items-center justify-center">
                    <span className="text-base">{getLevelIcon(nextLevel.name)}</span>
                  </div>
                </div>
              ) : (
                <Badge className="bg-gold/15 text-gold border-gold/25 text-xs gap-1">
                  <Crown className="size-3" />
                  Niveau maximum !
                </Badge>
              )}
            </div>
            <div className="relative">
              <Progress
                value={Math.min(levelProgress, 100)}
                className="h-3 rounded-full [&>div]:bg-gradient-to-r [&>div]:from-amber-600 [&>div]:via-amber-500 [&>div]:to-gold [&>div]:rounded-full"
              />
              <div className="absolute inset-0 h-3 rounded-full bg-gradient-to-r from-gold/0 via-gold/10 to-gold/0 pointer-events-none" />
            </div>
            {nextLevel && (
              <div className="flex items-center justify-between mt-1.5 text-[10px] text-muted-foreground">
                <span>{currentLevel.minPoints} pts</span>
                <span>{nextLevel.minPoints} pts</span>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Two-column layout for larger screens */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 relative z-10">
        {/* Badges Section */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <div className="flex items-center gap-2.5 mb-3">
            <div className="size-8 rounded-lg bg-gold/10 flex items-center justify-center">
              <Trophy className="size-4 text-gold" />
            </div>
            <h2 className="text-base font-serif font-semibold">Badges</h2>
            <Badge variant="outline" className="text-[10px] px-1.5 ml-auto border-gold/20 text-gold">
              {earnedBadgeCount}/{allBadges.length}
            </Badge>
          </div>

          <Card className="glass-card border-0">
            <CardContent className="p-4">
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {allBadges.map((badge, idx) => (
                  <motion.button
                    key={badge.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.2, delay: idx * 0.03 }}
                    onClick={() => badge.earned && setSelectedBadge(badge)}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl transition-all duration-200 ${
                      badge.earned
                        ? 'bg-gold/5 border border-gold/15 hover:bg-gold/10 hover:shadow-md hover:shadow-gold/5 cursor-pointer hover:scale-105'
                        : 'bg-muted/20 border border-border/30 opacity-40 cursor-default'
                    }`}
                    disabled={!badge.earned}
                  >
                    {badge.earned ? (
                      getBadgeIcon(badge.icon, true)
                    ) : (
                      <div className="relative">
                        {getBadgeIcon(badge.icon, false)}
                        <Lock className="size-2.5 absolute -top-0.5 -right-0.5 text-muted-foreground/60" />
                      </div>
                    )}
                    <span className={`text-[9px] sm:text-[10px] font-medium text-center leading-tight ${
                      badge.earned ? 'text-foreground' : 'text-muted-foreground/70'
                    }`}>
                      {badge.name}
                    </span>
                  </motion.button>
                ))}
              </div>

              {/* Selected Badge Detail */}
              {selectedBadge && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-3 pt-3 border-t border-border/30"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center size-11 rounded-xl bg-gold/10 border border-gold/15 shrink-0">
                      {getBadgeIcon(selectedBadge.icon, true)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold">{selectedBadge.name}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">{selectedBadge.description}</p>
                      {selectedBadge.earnedAt && (
                        <p className="text-[10px] text-gold mt-1 flex items-center gap-1">
                          <Sparkles className="size-2.5" />
                          Obtenu le {new Date(selectedBadge.earnedAt).toLocaleDateString('fr-FR', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedBadge(null)}
                      className="ml-auto shrink-0 h-6 text-xs text-muted-foreground"
                    >
                      Fermer
                    </Button>
                  </div>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Activity */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
        >
          <div className="flex items-center gap-2.5 mb-3">
            <div className="size-8 rounded-lg bg-gold/10 flex items-center justify-center">
              <Sparkles className="size-4 text-gold" />
            </div>
            <h2 className="text-base font-serif font-semibold">Activité récente</h2>
          </div>

          <Card className="glass-card border-0">
            <CardContent className="p-4">
              {userData.recentPoints.length > 0 ? (
                <div className="space-y-0.5 max-h-72 overflow-y-auto custom-scrollbar">
                  {userData.recentPoints.slice(0, 10).map((entry, idx) => (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.04 }}
                      className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-muted/30 transition-colors"
                    >
                      {/* Timeline dot */}
                      <div className="relative flex flex-col items-center shrink-0">
                        <div className={`size-2.5 rounded-full ring-2 ring-background ${
                          entry.points > 0 ? 'bg-emerald-500 ring-emerald-500/20' : 'bg-red-400 ring-red-400/20'
                        }`} />
                        {idx < Math.min(userData.recentPoints.length, 10) - 1 && (
                          <div className="w-px h-4 bg-border/40 mt-1" />
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{translateReason(entry.reason)}</p>
                        <p className="text-[10px] text-muted-foreground">{timeAgo(entry.createdAt)}</p>
                      </div>

                      {/* Points */}
                      <span className={`text-sm font-bold tabular-nums shrink-0 ${
                        entry.points > 0 ? 'text-emerald-500' : 'text-red-400'
                      }`}>
                        +{entry.points}
                      </span>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Sparkles className="size-8 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    Aucune activité pour le moment.
                  </p>
                  <p className="text-xs text-muted-foreground/80 mt-1">
                    Commencez par lire un chapitre !
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Daily Challenges */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
        className="mb-6 relative z-10"
      >
        <div className="flex items-center gap-2.5 mb-3">
          <div className="size-8 rounded-lg bg-gold/10 flex items-center justify-center">
            <Target className="size-4 text-gold" />
          </div>
          <h2 className="text-base font-serif font-semibold">Défis du jour</h2>
        </div>

        <Card className="glass-card border-0">
          <CardContent className="p-4">
            {challenges.length > 0 ? (
              <div className="space-y-3">
                {challenges.map((challenge, idx) => {
                  const progressPercent = challenge.targetValue > 0
                    ? Math.min((challenge.progress / challenge.targetValue) * 100, 100)
                    : 0

                  return (
                    <motion.div
                      key={challenge.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.06 }}
                      className="flex items-center gap-3 p-3 rounded-xl bg-muted/15 border border-border/25"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="text-sm font-medium truncate">{challenge.title}</h4>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 shrink-0 border-gold/20 text-gold">
                            <Star className="size-2.5 mr-0.5" />
                            {challenge.points} pts
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mb-1.5 line-clamp-1">
                          {challenge.description}
                        </p>
                        <div className="flex items-center gap-2">
                          <Progress value={progressPercent} className="h-1.5 flex-1" />
                          <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">
                            {challenge.progress}/{challenge.targetValue}
                          </span>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        variant={challenge.claimed ? 'ghost' : 'default'}
                        disabled={!challenge.completed || challenge.claimed}
                        onClick={() => handleClaimChallenge(challenge.id, challengeDate)}
                        className={
                          challenge.claimed
                            ? 'text-emerald-500 shrink-0'
                            : 'bg-gold text-gold-foreground hover:bg-gold/90 shrink-0 shadow-sm shadow-gold/20'
                        }
                      >
                        {challenge.claimed ? (
                          <CheckCircle2 className="size-4" />
                        ) : challenge.completed ? (
                          <Gift className="size-4" />
                        ) : (
                          <Lock className="size-4" />
                        )}
                      </Button>
                    </motion.div>
                  )
                })}
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-sm text-muted-foreground">
                  Aucun défi disponible aujourd&apos;hui. Revenez demain !
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.35 }}
        className="mb-4 relative z-10"
      >
        <div className="flex items-center gap-2.5 mb-3">
          <div className="size-8 rounded-lg bg-gold/10 flex items-center justify-center">
            <Sparkles className="size-4 text-gold" />
          </div>
          <h2 className="text-base font-serif font-semibold">Actions rapides</h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { view: 'reader' as const, icon: BookOpen, label: 'Continuer la lecture', gradient: 'from-amber-500/12 to-amber-600/4', border: 'oklch(0.65 0.16 55 / 18%)', iconColor: 'oklch(0.70 0.15 75)' },
            { view: 'learn' as const, icon: GraduationCap, label: 'Passer un quiz', gradient: 'from-emerald-500/12 to-emerald-600/4', border: 'oklch(0.55 0.14 150 / 18%)', iconColor: 'oklch(0.55 0.14 150)' },
            { view: 'tree3d' as const, icon: TreePine, label: "Explorer l'Arbre", gradient: 'from-purple-500/12 to-purple-600/4', border: 'oklch(0.55 0.14 280 / 18%)', iconColor: 'oklch(0.55 0.14 280)' },
            { view: 'flashcards' as const, icon: Layers, label: 'Réviser les flashcards', gradient: 'from-rose-500/12 to-rose-600/4', border: 'oklch(0.55 0.14 20 / 18%)', iconColor: 'oklch(0.60 0.15 20)' },
          ].map((action) => (
            <motion.button
              key={action.view}
              whileHover={{ scale: 1.04, y: -3 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => handleQuickAction(action.view)}
              className={`shimmer-hover flex flex-col items-center gap-2.5 p-4 md:p-5 rounded-xl bg-gradient-to-br ${action.gradient} border hover:shadow-lg transition-all duration-300 text-center group`}
              style={{ borderColor: action.border }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = action.iconColor; e.currentTarget.style.boxShadow = `0 8px 24px ${action.iconColor}12` }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = action.border; e.currentTarget.style.boxShadow = 'none' }}
            >
              <action.icon className="size-6 group-hover:scale-110 transition-transform" style={{ color: action.iconColor }} />
              <span className="text-xs font-medium text-foreground">{action.label}</span>
              <ChevronRight className="size-3 text-muted-foreground/50 group-hover:text-gold transition-colors" />
            </motion.button>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
