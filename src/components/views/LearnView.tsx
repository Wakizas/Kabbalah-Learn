'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/lib/store'
import { QuizModal } from '@/components/QuizModal'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import {
  GraduationCap,
  BookOpen,
  CheckCircle2,
  Circle,
  Lock,
  Trophy,
  Star,
  ChevronRight,
  Sparkles,
  Target,
  Gift,
  Loader2,
  AlertCircle,
  BookOpenCheck,
} from 'lucide-react'
import { toast } from 'sonner'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChapterQuiz {
  id: number
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
}

interface Chapter {
  id: number
  number: string
  title: string
  content: string
  parentId: number | null
  order: number
  children?: Chapter[]
  _count?: { quizzes: number }
}

interface ProgressEntry {
  id: string
  chapterId: number
  isRead: boolean
  quizPassed: boolean
  quizScore: number | null
  chapter: {
    id: number
    number: string
    title: string
    order: number
  }
}

interface Challenge {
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

// ─── Helper: Generate learning objective from title ───────────────────────────

function getObjective(title: string): string {
  const lower = title.toLowerCase()
  if (lower.includes('séphira') || lower.includes('séphiroth') || lower.includes('sephira') || lower.includes('sephiroth')) {
    return 'Comprendre les séphiroth et leurs correspondances'
  }
  if (lower.includes('hiérarchie') || lower.includes('ange') || lower.includes('archange') || lower.includes('angél')) {
    return 'Connaître les hiérarchies angéliques'
  }
  if (lower.includes('dieu') || lower.includes('nom')) {
    return 'Apprendre les noms divins'
  }
  if (lower.includes('arbre')) {
    return 'Étudier la structure de l\'Arbre séphirotique'
  }
  if (lower.includes('lumière') || lower.includes('lumiere')) {
    return 'Comprendre la nature de la lumière divine'
  }
  return 'Approfondir les enseignements kabbalistiques de ce chapitre'
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ isRead, quizPassed }: { isRead: boolean; quizPassed: boolean }) {
  if (quizPassed) {
    return (
      <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25 gap-1">
        <Trophy className="size-3" />
        Quiz réussi
      </Badge>
    )
  }
  if (isRead) {
    return (
      <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/25 gap-1">
        <BookOpenCheck className="size-3" />
        Lu
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="text-muted-foreground gap-1">
      <Circle className="size-3" />
      Non lu
    </Badge>
  )
}

// ─── Lesson Card ──────────────────────────────────────────────────────────────

function LessonCard({
  chapter,
  progress,
  onStartQuiz,
  onReadChapter,
  index,
}: {
  chapter: Chapter
  progress: ProgressEntry | undefined
  onStartQuiz: (chapter: Chapter) => void
  onReadChapter: (chapterId: number) => void
  index: number
}) {
  const isRead = progress?.isRead ?? false
  const quizPassed = progress?.quizPassed ?? false
  const quizCount = chapter._count?.quizzes ?? 0
  const hasQuizzes = quizCount > 0
  const objective = getObjective(chapter.title)

  // Strip HTML tags for summary
  const plainContent = chapter.content
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const summary = plainContent.length > 200
    ? plainContent.substring(0, 200) + '...'
    : plainContent

  const accentClass = quizPassed
    ? 'border-l-emerald-500'
    : isRead
      ? 'border-l-blue-500'
      : 'border-l-gold/40'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
    >
      <Card
        className={`kabbalah-card border-l-4 ${accentClass} transition-all duration-300 hover:shadow-md`}
      >
        <CardContent className="p-4 md:p-5">
          <div className="flex flex-col gap-3">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold text-gold tracking-wider">
                    Chapitre {chapter.number}
                  </span>
                  <StatusBadge isRead={isRead} quizPassed={quizPassed} />
                </div>
                <h3 className="font-serif text-base font-semibold leading-snug">
                  {chapter.title}
                </h3>
              </div>
            </div>

            {/* Objective */}
            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <Target className="size-4 text-gold/70 mt-0.5 shrink-0" />
              <span>{objective}</span>
            </div>

            {/* Summary */}
            <p className="text-sm text-muted-foreground/80 leading-relaxed line-clamp-3">
              {summary}
            </p>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onReadChapter(chapter.id)}
                className="gap-1.5 text-xs"
              >
                <BookOpen className="size-3.5" />
                Lire le chapitre
              </Button>

              {hasQuizzes && (
                <Button
                  size="sm"
                  onClick={() => onStartQuiz(chapter)}
                  className="gap-1.5 text-xs bg-gold text-gold-foreground hover:bg-gold/90"
                  disabled={quizPassed}
                >
                  {quizPassed ? (
                    <>
                      <CheckCircle2 className="size-3.5" />
                      Quiz réussi
                    </>
                  ) : (
                    <>
                      <GraduationCap className="size-3.5" />
                      Commencer le quiz
                    </>
                  )}
                </Button>
              )}

              {hasQuizzes && (
                <span className="text-xs text-muted-foreground ml-auto">
                  {quizCount} question{quizCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

// ─── Daily Challenge Card ─────────────────────────────────────────────────────

function ChallengeCard({
  challenge,
  date,
  onClaim,
  index,
}: {
  challenge: Challenge
  date: string
  onClaim: (challengeId: number, date: string) => void
  index: number
}) {
  const progressPercent = challenge.targetValue > 0
    ? Math.min((challenge.progress / challenge.targetValue) * 100, 100)
    : 0

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: index * 0.08 }}
      className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/50"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h4 className="text-sm font-medium truncate">{challenge.title}</h4>
          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
            <Star className="size-2.5 text-gold mr-0.5" />
            {challenge.points} pts
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground mb-1.5 line-clamp-1">
          {challenge.description}
        </p>
        <div className="flex items-center gap-2">
          <Progress value={progressPercent} className="h-1.5 flex-1" />
          <span className="text-[10px] text-muted-foreground tabular-nums">
            {challenge.progress}/{challenge.targetValue}
          </span>
        </div>
      </div>

      <Button
        size="sm"
        variant={challenge.claimed ? 'ghost' : 'default'}
        disabled={!challenge.completed || challenge.claimed}
        onClick={() => onClaim(challenge.id, date)}
        className={
          challenge.claimed
            ? 'text-emerald-500'
            : 'bg-gold text-gold-foreground hover:bg-gold/90 shrink-0'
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
}

// ─── Main LearnView ───────────────────────────────────────────────────────────

export default function LearnView() {
  const { setActiveView, setSelectedChapterId, setUserPoints } = useAppStore()

  const [chapters, setChapters] = useState<Chapter[]>([])
  const [progressData, setProgressData] = useState<ProgressEntry[]>([])
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [challengeDate, setChallengeDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Quiz modal state
  const [quizOpen, setQuizOpen] = useState(false)
  const [quizChapterId, setQuizChapterId] = useState<number>(0)
  const [quizChapterTitle, setQuizChapterTitle] = useState('')
  const [quizQuestions, setQuizQuestions] = useState<ChapterQuiz[]>([])

  // Fetch data
  useEffect(() => {
    async function fetchData() {
      try {
        const [chaptersRes, progressRes, challengesRes] = await Promise.all([
          fetch('/api/chapters'),
          fetch('/api/progress'),
          fetch('/api/challenges'),
        ])

        if (!chaptersRes.ok || !progressRes.ok || !challengesRes.ok) {
          throw new Error('Erreur lors du chargement des données')
        }

        const chaptersData = await chaptersRes.json()
        const progressDataRes = await progressRes.json()
        const challengesData = await challengesRes.json()

        setChapters(chaptersData)
        setProgressData(progressDataRes)
        setChallenges(challengesData.challenges || [])
        setChallengeDate(challengesData.date || '')
      } catch (err) {
        console.error('Fetch error:', err)
        setError('Impossible de charger les données d\'apprentissage.')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  // Flatten chapters: include top-level + children
  const allChapters: Chapter[] = chapters.flatMap((ch) => {
    if (ch.children && ch.children.length > 0) {
      // For chapters with children (like Ch. XV), include the parent as a section header
      // but also include children as separate lessons
      return [ch, ...ch.children.map(child => ({
        ...child,
        _count: child._count ?? { quizzes: 0 },
      }))]
    }
    return [ch]
  })

  // Compute progress
  const chaptersWithQuizzes = allChapters.filter((ch) => (ch._count?.quizzes ?? 0) > 0)
  const passedCount = chaptersWithQuizzes.filter((ch) => {
    const p = progressData.find((pr) => pr.chapterId === ch.id)
    return p?.quizPassed ?? false
  }).length
  const totalLessons = allChapters.length
  const completedLessons = allChapters.filter((ch) => {
    const p = progressData.find((pr) => pr.chapterId === ch.id)
    return p?.isRead ?? false
  }).length
  const progressPercent = totalLessons > 0
    ? Math.round((completedLessons / totalLessons) * 100)
    : 0

  // Handle read chapter
  const handleReadChapter = useCallback((chapterId: number) => {
    setSelectedChapterId(chapterId)
    setActiveView('reader')
  }, [setSelectedChapterId, setActiveView])

  // Handle start quiz
  const handleStartQuiz = useCallback(async (chapter: Chapter) => {
    try {
      const res = await fetch(`/api/chapters/${chapter.id}`)
      if (!res.ok) throw new Error('Erreur lors du chargement du quiz')
      const data = await res.json()

      const quizzes: ChapterQuiz[] = (data.quizzes || []).map((q: { id: number; question: string; options: string; correctAnswer: number; explanation: string }) => ({
        id: q.id,
        question: q.question,
        options: typeof q.options === 'string' ? JSON.parse(q.options) : q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
      }))

      if (quizzes.length === 0) {
        toast.error('Aucune question disponible pour ce chapitre.')
        return
      }

      setQuizChapterId(chapter.id)
      setQuizChapterTitle(chapter.title)
      setQuizQuestions(quizzes)
      setQuizOpen(true)
    } catch (err) {
      console.error('Load quiz error:', err)
      toast.error('Erreur lors du chargement du quiz.')
    }
  }, [])

  // Handle quiz complete - refresh progress
  const handleQuizComplete = useCallback(async () => {
    try {
      const [progressRes, userRes] = await Promise.all([
        fetch('/api/progress'),
        fetch('/api/user'),
      ])
      if (progressRes.ok) {
        setProgressData(await progressRes.json())
      }
      if (userRes.ok) {
        const userData = await userRes.json()
        setUserPoints(userData.user?.totalPoints ?? 0)
      }
    } catch {
      // Silent fail
    }
  }, [setUserPoints])

  // Handle claim challenge
  const handleClaimChallenge = useCallback(async (challengeId: number, date: string) => {
    try {
      const res = await fetch('/api/challenges/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId, date }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Erreur lors de la réclamation')
      }

      const data = await res.json()
      toast.success(`+${data.pointsAwarded} points gagnés !`)

      // Refresh challenges and user points
      const [challengesRes, userRes] = await Promise.all([
        fetch('/api/challenges'),
        fetch('/api/user'),
      ])
      if (challengesRes.ok) {
        const challengesData = await challengesRes.json()
        setChallenges(challengesData.challenges || [])
      }
      if (userRes.ok) {
        const userData = await userRes.json()
        setUserPoints(userData.user?.totalPoints ?? 0)
      }
    } catch (err) {
      console.error('Claim error:', err)
      toast.error('Impossible de réclamer la récompense.')
    }
  }, [setUserPoints])

  // ─── Loading ──────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-6 md:p-8 max-w-5xl mx-auto">
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="size-8 text-gold animate-spin" />
            <p className="text-sm text-muted-foreground">Chargement du parcours...</p>
          </div>
        </div>
      </div>
    )
  }

  // ─── Error ────────────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="p-6 md:p-8 max-w-5xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <AlertCircle className="size-10 text-destructive" />
          <p className="text-muted-foreground text-sm">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
          >
            Réessayer
          </Button>
        </div>
      </div>
    )
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center size-10 rounded-xl bg-gold/10 border border-gold/20">
            <GraduationCap className="size-5 text-gold" />
          </div>
          <div>
            <h1 className="text-2xl font-serif font-bold text-foreground">
              Parcours d&apos;apprentissage
            </h1>
            <p className="text-sm text-muted-foreground">
              Avancez à votre rythme dans la sagesse kabbalistique
            </p>
          </div>
        </div>

        {/* Overall Progress */}
        <Card className="kabbalah-card bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Progression globale</span>
              <span className="text-sm text-gold font-bold tabular-nums">
                {completedLessons}/{totalLessons} leçons complétées ({progressPercent}%)
              </span>
            </div>
            <Progress
              value={progressPercent}
              className="h-3 [&>div]:bg-gradient-to-r [&>div]:from-amber-500 [&>div]:to-yellow-400"
            />
            {chaptersWithQuizzes.length > 0 && (
              <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                <Trophy className="size-3 text-gold" />
                <span>
                  {passedCount}/{chaptersWithQuizzes.length} quiz réussis
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Lesson list */}
      <div className="space-y-3 mb-8">
        <AnimatePresence>
          {allChapters.map((chapter, index) => {
            const progress = progressData.find((p) => p.chapterId === chapter.id)
            return (
              <LessonCard
                key={chapter.id}
                chapter={chapter}
                progress={progress}
                onStartQuiz={handleStartQuiz}
                onReadChapter={handleReadChapter}
                index={index}
              />
            )
          })}
        </AnimatePresence>
      </div>

      {/* Daily Challenges */}
      <Separator className="my-6" />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="size-5 text-gold" />
          <h2 className="text-lg font-serif font-semibold">Défis du jour</h2>
        </div>

        {challenges.length > 0 ? (
          <Card className="kabbalah-card bg-card">
            <CardContent className="p-4 space-y-2">
              {challenges.map((challenge, idx) => (
                <ChallengeCard
                  key={challenge.id}
                  challenge={challenge}
                  date={challengeDate}
                  onClaim={handleClaimChallenge}
                  index={idx}
                />
              ))}
            </CardContent>
          </Card>
        ) : (
          <Card className="kabbalah-card bg-card">
            <CardContent className="p-6 text-center">
              <p className="text-sm text-muted-foreground">
                Aucun défi disponible aujourd&apos;hui. Revenez demain !
              </p>
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* Quiz Modal */}
      <QuizModal
        open={quizOpen}
        onOpenChange={setQuizOpen}
        chapterId={quizChapterId}
        chapterTitle={quizChapterTitle}
        quizzes={quizQuestions}
        onComplete={handleQuizComplete}
      />
    </div>
  )
}
