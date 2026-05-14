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
  ArrowRight,
  Lightbulb,
  ScrollText,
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

// ─── Chapter Syntheses ──────────────────────────────────────────────────────
// Key takeaways for each chapter, designed for the learning mode.
// These are syntheses of the essential concepts, not full content.

function getChapterSynthesis(chapter: Chapter): {
  keyPoints: string[]
  essence: string
} {
  const title = chapter.title.toLowerCase()
  const num = chapter.number

  // Map chapter titles to their key concepts
  // The book "De l'Homme à Dieu" by Omraam Mikhaël Aïvanhov has specific chapters
  if (title.includes('arbre') && title.includes('vie') || title.includes('arbre séphirotique')) {
    return {
      essence: 'L\'Arbre séphirotique est la carte fondamentale de la Kabbale, représentant les 10 émanations divines.',
      keyPoints: [
        'Les 10 séphiroth sont les canaux de la lumière divine',
        'L\'Arbre structure l\'univers en 4 mondes : Atsilouth, Briah, Iétsirah, Assiah',
        'Les 3 piliers (Droit, Central, Gauche) expriment l\'équilibre cosmique',
        'Daath, la séphirah cachée, représente le savoir initiatique',
      ],
    }
  }
  if (title.includes('kéther') || title.includes('kether')) {
    return {
      essence: 'Kéther est la Couronne, la première émanation, le point de départ de toute création.',
      keyPoints: [
        'Kéther = la Volonté divine pure, l\'origine de tout',
        'Nom divin : Ehiéh (« Je suis »)',
        'Archange : Métatron, le plus élevé',
        'Correspondance : la tête, le chakra couronne',
      ],
    }
  }
  if (title.includes('hohmah') || title.includes('hokhmah') || title.includes('sagesse')) {
    return {
      essence: 'Hohmah est la Sagesse primordiale, la force créatrice masculine qui émane de Kéther.',
      keyPoints: [
        'Hohmah = la Pensée divine, le principe masculin actif',
        'Nom divin : Iah, la force créatrice',
        'Archange : Raziel, gardien des secrets',
        'Pilier droit : Clémence et expansion',
      ],
    }
  }
  if (title.includes('binah') || title.includes('intelligence')) {
    return {
      essence: 'Binah est l\'Intelligence, le principe féminin qui donne forme à la création.',
      keyPoints: [
        'Binah = la Forme, le principe féminin récepteur',
        'Nom divin : Jéhovah, le bâtisseur',
        'Archange : Tsaphkiel, contemplateur divin',
        'Pilier gauche : Rigueur et structuration',
      ],
    }
  }
  if (title.includes('hessed') || title.includes('grâce')) {
    return {
      essence: 'Hessed est la Grâce, l\'amour inconditionnel qui donne sans compter.',
      keyPoints: [
        'Hessed = l\'Amour expansif, la générosité divine',
        'Nom divin : El, la bonté',
        'Planète : Jupiter, l\'abondance',
        'Vertu : L\'obéissance à la loi d\'amour',
      ],
    }
  }
  if (title.includes('gebourah') || title.includes('force') || title.includes('rigueur')) {
    return {
      essence: 'Gébourah est la Force, la justice qui équilibre la grâce infinie de Hessed.',
      keyPoints: [
        'Gébourah = la Justice, la limite nécessaire',
        'Nom divin : Elohim Gibor, Dieu fort',
        'Planète : Mars, l\'énergie de transformation',
        'Vertu : Le courage face à l\'adversité',
      ],
    }
  }
  if (title.includes('tiphreth') || title.includes('beauté')) {
    return {
      essence: 'Tiphéreth est la Beauté, le centre de l\'Arbre, l\'équilibre parfait entre grâce et rigueur.',
      keyPoints: [
        'Tiphéreth = l\'Équilibre, le Fils, le Médiateur',
        'Nom divin : Eloha vaDaath',
        'Archange : Mikhaël, le protecteur',
        'Planète : Soleil, la lumière centrale',
      ],
    }
  }
  if (title.includes('netsah') || title.includes('victoire')) {
    return {
      essence: 'Netsah est la Victoire, l\'endurance qui permet de persévérer dans la voie spirituelle.',
      keyPoints: [
        'Netsah = la Persévérance, l\'énergie durable',
        'Nom divin : Jéhovah Tsébaoth',
        'Planète : Vénus, l\'harmonie',
        'Vertu : La fidélité à l\'idéal',
      ],
    }
  }
  if (title.includes('hod') || title.includes('gloire')) {
    return {
      essence: 'Hod est la Gloire, l\'intelligence communicante qui transmet la lumière spirituelle.',
      keyPoints: [
        'Hod = la Transmission, la parole créatrice',
        'Nom divin : Elohim Tsébaoth',
        'Planète : Mercure, la communication',
        'Vertu : La vérité et la sincérité',
      ],
    }
  }
  if (title.includes('iesod') || title.includes('fondement')) {
    return {
      essence: 'Iésod est le Fondement, la base qui relie le spirituel au matériel.',
      keyPoints: [
        'Iésod = le Pont, l\'imagination créatrice',
        'Nom divin : Chadaï El Haï, le Tout-Puissant',
        'Planète : Lune, le reflet de la lumière',
        'Vertu : La pureté de l\'âme',
      ],
    }
  }
  if (title.includes('malhouth') || title.includes('royaume')) {
    return {
      essence: 'Malhouth est le Royaume, le monde matériel où la lumière divine se manifeste.',
      keyPoints: [
        'Malhouth = la Manifestation, la Mère divine',
        'Nom divin : Adonaï Méleh',
        'Planète : Terre, le plan d\'action',
        'Vertu : L\'humilité et le service',
      ],
    }
  }
  if (title.includes('hiérarchie') || title.includes('ange') || title.includes('archange') || title.includes('angél')) {
    return {
      essence: 'Les hiérarchies angéliques sont les intermédiaires entre le divin et l\'humain.',
      keyPoints: [
        '9 chœurs angéliques organisés en 3 triades',
        'Séraphins → Chérubins → Trônes (monde divin)',
        'Dominations → Vertus → Puissances (monde spirituel)',
        'Principautés → Archanges → Anges (monde matériel)',
      ],
    }
  }
  if (title.includes('nom') && title.includes('dieu')) {
    return {
      essence: 'Les Noms divins sont les clés vibratoires qui ouvrent les portes de chaque séphirah.',
      keyPoints: [
        'Chaque séphirah possède un Nom divin unique',
        'La prononciation sacrée active l\'énergie correspondante',
        'Les 72 Noms de Dieu encodent les forces créatrices',
        'La méditation sur les Noms élève la conscience',
      ],
    }
  }
  if (title.includes('lumière') || title.includes('lumiere')) {
    return {
      essence: 'La lumière est la substance même de la création, l\'énergie primordiale qui anime tout.',
      keyPoints: [
        'La lumière divine se condense à travers les séphiroth',
        'L\'homme est un conducteur de lumière',
        'La purification permet de mieux canaliser la lumière',
        'La prière et la méditation attirent la lumière',
      ],
    }
  }
  if (title.includes('pilier')) {
    return {
      essence: 'Les trois piliers de l\'Arbre représentent les principes actif, passif et équilibrant.',
      keyPoints: [
        'Pilier droit (Yakîn) : Clémence, expansion, masculin',
        'Pilier gauche (Boaz) : Rigueur, concentration, féminin',
        'Pilier central : Équilibre, harmonie, la Voie du milieu',
        'L\'initié doit équilibrer les trois énergies',
      ],
    }
  }
  if (title.includes('quatre') && title.includes('monde')) {
    return {
      essence: 'Les quatre mondes représentent les niveaux de manifestation de la réalité.',
      keyPoints: [
        'Atsilouth : Monde des émanations (Divin)',
        'Briah : Monde de la création (Spirituel)',
        'Iétsirah : Monde de la formation (Psychique)',
        'Assiah : Monde de l\'action (Matériel)',
      ],
    }
  }

  // Default synthesis for chapters we don't specifically match
  return {
    essence: `Le chapitre ${num} explore des enseignements essentiels de la sagesse kabbalistique.`,
    keyPoints: [
      'Les concepts clés de ce chapitre éclairent la structure de l\'univers spirituel',
      'L\'étude attentive permet d\'intégrer ces vérités dans la vie quotidienne',
      'La pratique et la méditation approfondissent la compréhension',
    ],
  }
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ isRead, quizPassed }: { isRead: boolean; quizPassed: boolean }) {
  if (quizPassed) {
    return (
      <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25 gap-1 text-[10px]">
        <Trophy className="size-3" />
        Quiz réussi
      </Badge>
    )
  }
  if (isRead) {
    return (
      <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25 gap-1 text-[10px]">
        <BookOpenCheck className="size-3" />
        Lu
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="text-muted-foreground gap-1 text-[10px]">
      <Circle className="size-2.5" />
      Non lu
    </Badge>
  )
}

// ─── Lesson Card (Synthesis Style) ──────────────────────────────────────────

function LessonCard({
  chapter,
  progress,
  onStartQuiz,
  onReadChapter,
  index,
  isSubChapter,
}: {
  chapter: Chapter
  progress: ProgressEntry | undefined
  onStartQuiz: (chapter: Chapter) => void
  onReadChapter: (chapterId: number) => void
  index: number
  isSubChapter?: boolean
}) {
  const isRead = progress?.isRead ?? false
  const quizPassed = progress?.quizPassed ?? false
  const quizCount = chapter._count?.quizzes ?? 0
  const hasQuizzes = quizCount > 0
  const { keyPoints, essence } = getChapterSynthesis(chapter)

  const accentClass = quizPassed
    ? 'border-l-emerald-500'
    : isRead
      ? 'border-l-amber-500'
      : 'border-l-gold/40'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.03, 0.3) }}
    >
      <Card
        className={`glass-card border-l-4 ${accentClass} transition-all duration-300 hover:shadow-lg ${isSubChapter ? 'ml-4 md:ml-8' : ''}`}
      >
        <CardContent className={`p-4 md:p-5 ${isSubChapter ? 'p-3 md:p-4' : ''}`}>
          <div className="flex flex-col gap-3">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className={`font-bold text-gold tracking-wider ${isSubChapter ? 'text-[10px]' : 'text-xs'}`}>
                    {isSubChapter ? '§' : 'Chapitre'} {chapter.number}
                  </span>
                  <StatusBadge isRead={isRead} quizPassed={quizPassed} />
                </div>
                <h3 className={`font-serif font-semibold leading-snug ${isSubChapter ? 'text-sm' : 'text-base md:text-lg'}`}>
                  {chapter.title}
                </h3>
              </div>
            </div>

            {/* Essence (synthesis intro) */}
            <div className="flex items-start gap-2.5">
              <div className="flex items-center justify-center size-6 rounded-full bg-gold/10 border border-gold/15 shrink-0 mt-0.5">
                <Lightbulb className="size-3 text-gold" />
              </div>
              <p className="text-sm text-foreground/80 leading-relaxed italic">
                {essence}
              </p>
            </div>

            {/* Key Points */}
            <div className="bg-muted/20 rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-gold">
                <Target className="size-3" />
                Points clés à retenir
              </div>
              <ul className="space-y-1.5">
                {keyPoints.map((point, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs md:text-sm text-foreground/70">
                    <span className="text-gold/60 mt-1.5 shrink-0 text-[8px]">✦</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* CTA to Reader + Quiz */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onReadChapter(chapter.id)}
                className="gap-1.5 text-xs border-gold/20 hover:border-gold/40 hover:bg-gold/5 hover:text-gold transition-all"
              >
                <ScrollText className="size-3.5" />
                Lire le chapitre complet
                <ArrowRight className="size-3" />
              </Button>

              {hasQuizzes && (
                <Button
                  size="sm"
                  onClick={() => onStartQuiz(chapter)}
                  className="gap-1.5 text-xs bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-white shadow-sm"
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
                      Tester mes connaissances
                    </>
                  )}
                </Button>
              )}

              {hasQuizzes && (
                <span className="text-xs text-muted-foreground sm:ml-auto">
                  {quizCount} question{quizCount > 1 ? 's' : ''}
                </span>
              )}
            </div>

            {/* Deep reading invitation */}
            <p className="text-[10px] text-muted-foreground/70 flex items-center gap-1">
              <BookOpen className="size-2.5" />
              Pour approfondir ces concepts, rendez-vous dans le mode Lecteur
            </p>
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
      className="flex items-center gap-3 p-3 rounded-lg bg-muted/20 border border-border/30"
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

  // Fetch data — combined endpoint to reduce server memory pressure
  useEffect(() => {
    let cancelled = false

    async function fetchData(retries = 2) {
      try {
        const res = await fetch('/api/learn')
        if (cancelled) return

        if (!res.ok) {
          // Retry on server errors (5xx) if retries remain
          if (res.status >= 500 && retries > 0) {
            await new Promise((r) => setTimeout(r, 1000))
            return fetchData(retries - 1)
          }
          setError('Impossible de charger les chapitres. Veuillez réessayer.')
          return
        }

        const data = await res.json()
        if (cancelled) return

        setChapters(data.chapters || [])
        setProgressData(data.progress || [])
        setChallenges(data.challenges?.challenges || [])
        setChallengeDate(data.challenges?.date || '')
      } catch (err) {
        if (cancelled) return
        console.error('Fetch error:', err)
        // Retry on network errors if retries remain
        if (retries > 0) {
          await new Promise((r) => setTimeout(r, 1000))
          return fetchData(retries - 1)
        }
        setError('Impossible de charger les données d\'apprentissage. Vérifiez votre connexion.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchData()

    return () => { cancelled = true }
  }, [])

  // Separate top-level chapters from their children for grouped display
  const topLevelChapters = chapters.filter((ch) => ch.parentId === null)

  // Compute progress
  const allChapters: Chapter[] = chapters.flatMap((ch) => {
    if (ch.children && ch.children.length > 0) {
      return [ch, ...ch.children.map(child => ({
        ...child,
        _count: child._count ?? { quizzes: 0 },
      }))]
    }
    return [ch]
  })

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
    <div className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <div className="flex items-center gap-3 mb-2">
          <div className="flex items-center justify-center size-10 rounded-xl bg-gradient-to-br from-amber-500/15 to-amber-600/5 border border-amber-500/20">
            <GraduationCap className="size-5 text-gold" />
          </div>
          <div>
            <h1 className="text-2xl font-serif font-bold text-foreground">
              Parcours d&apos;apprentissage
            </h1>
            <p className="text-sm text-muted-foreground">
              Synthèses des enseignements kabbalistiques
            </p>
          </div>
        </div>

        {/* Info banner */}
        <div className="flex items-start gap-2.5 p-3 rounded-lg bg-gold/5 border border-gold/15 mb-4">
          <BookOpen className="size-4 text-gold mt-0.5 shrink-0" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            Cette section présente les <strong className="text-foreground">synthèses et points clés</strong> de chaque chapitre.
            Pour une lecture approfondie, rendez-vous dans le <strong className="text-foreground">mode Lecteur</strong> via les liens ci-dessous.
          </p>
        </div>

        {/* Overall Progress */}
        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Progression globale</span>
              <span className="text-sm text-gold font-bold tabular-nums">
                {completedLessons}/{totalLessons} leçons ({progressPercent}%)
              </span>
            </div>
            <Progress
              value={progressPercent}
              className="h-2.5 [&>div]:bg-gradient-to-r [&>div]:from-amber-500 [&>div]:to-yellow-400"
            />
            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
              {chaptersWithQuizzes.length > 0 && (
                <span className="flex items-center gap-1">
                  <Trophy className="size-3 text-gold" />
                  {passedCount}/{chaptersWithQuizzes.length} quiz réussis
                </span>
              )}
              <button
                onClick={() => setActiveView('reader')}
                className="flex items-center gap-1 text-gold hover:text-gold/80 transition-colors ml-auto"
              >
                <BookOpen className="size-3" />
                Mode Lecteur
                <ArrowRight className="size-3" />
              </button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Lesson list with parent-child grouping */}
      <div className="space-y-4 mb-8">
        <AnimatePresence>
          {topLevelChapters.map((chapter, index) => {
            const progress = progressData.find((p) => p.chapterId === chapter.id)
            const hasChildren = chapter.children && chapter.children.length > 0

            return (
              <div key={chapter.id} className="space-y-2">
                <LessonCard
                  chapter={chapter}
                  progress={progress}
                  onStartQuiz={handleStartQuiz}
                  onReadChapter={handleReadChapter}
                  index={index}
                />
                {hasChildren && chapter.children!.map((child, childIdx) => {
                  const childProgress = progressData.find((p) => p.chapterId === child.id)
                  return (
                    <LessonCard
                      key={child.id}
                      chapter={{ ...child, _count: child._count ?? { quizzes: 0 } }}
                      progress={childProgress}
                      onStartQuiz={handleStartQuiz}
                      onReadChapter={handleReadChapter}
                      index={index + childIdx + 1}
                      isSubChapter
                    />
                  )
                })}
              </div>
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
          <Card className="glass-card">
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
          <Card className="glass-card">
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
