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
  ArrowLeft,
  Eye,
  Crown,
  Flame,
  Zap,
  Gem,
  Compass,
  Brain,
  Heart,
  Sun,
  Moon,
  Globe,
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

function getChapterSynthesis(chapter: Chapter): {
  keyPoints: string[]
  essence: string
  color: string
  icon: React.ElementType
} {
  const title = chapter.title.toLowerCase()
  const num = chapter.number

  if (title.includes('arbre') && title.includes('vie') || title.includes('arbre séphirotique')) {
    return {
      essence: 'L\'Arbre séphirotique est la carte fondamentale de la Kabbale, représentant les 10 émanations divines par lesquelles l\'Infini se manifeste dans le monde fini.',
      keyPoints: [
        'Les 10 séphiroth sont les canaux de la lumière divine, chacune exprimant un attribut du Créateur',
        'L\'Arbre structure l\'univers en 4 mondes : Atsilouth (Émanation), Briah (Création), Iétsirah (Formation), Assiah (Action)',
        'Les 3 piliers (Droit, Central, Gauche) expriment l\'équilibre cosmique entre Clémence et Rigueur',
        'Daath, la séphirah cachée, représente le savoir initiatique — la connaissance qui transforme',
      ],
      color: '#FADA5E',
      icon: TreePineIcon,
    }
  }
  if (title.includes('kéther') || title.includes('kether')) {
    return {
      essence: 'Kéther est la Couronne suprême, la première émanation divine, le point d\'origine pur d\'où jaillit toute la création.',
      keyPoints: [
        'Kéther = la Volonté divine pure, le point le plus élevé de l\'Arbre, au-delà de la compréhension humaine',
        'Nom divin : Ehiéh (« Je suis ») — l\'affirmation de l\'être absolu',
        'Archange : Métatron, le prince des faces, le plus élevé de la hiérarchie',
        'Correspondance : la tête, le chakra couronne — le centre de connexion au divin',
      ],
      color: '#FFFFFF',
      icon: Crown,
    }
  }
  if (title.includes('hohmah') || title.includes('hokhmah') || title.includes('sagesse')) {
    return {
      essence: 'Hohmah est la Sagesse primordiale, l\'étincelle créatrice masculine qui jaillit de Kéther comme la lumière du soleil levant.',
      keyPoints: [
        'Hohmah = la Pensée divine, le principe masculin actif, l\'impulsion créatrice première',
        'Nom divin : Iah, la force créatrice qui initie le mouvement',
        'Archange : Raziel, gardien des secrets cosmiques et du livre de la connaissance',
        'Pilier droit : Clémence et expansion — l\'énergie qui donne sans retenue',
      ],
      color: '#8DA9C4',
      icon: Lightbulb,
    }
  }
  if (title.includes('binah') || title.includes('intelligence')) {
    return {
      essence: 'Binah est l\'Intelligence compréhensive, le principe féminin qui reçoit l\'étincelle de Hohmah et lui donne forme.',
      keyPoints: [
        'Binah = la Forme, le principe féminin récepteur, la Mère suprême qui structure la création',
        'Nom divin : Jéhovah, le bâtisseur qui organise le chaos en harmonie',
        'Archange : Tsaphkiel, le contemplateur divin qui voit la beauté dans la structure',
        'Pilier gauche : Rigueur et structuration — la limite qui donne un contour à l\'infini',
      ],
      color: '#3D3D6B',
      icon: Brain,
    }
  }
  if (title.includes('hessed') || title.includes('grâce')) {
    return {
      essence: 'Hessed est la Grâce expansive, l\'amour inconditionnel qui coule sans mesure, comme un océan de bonté divine.',
      keyPoints: [
        'Hessed = l\'Amour expansif, la générosité sans limites, la miséricorde infinie',
        'Nom divin : El, la bonté suprême qui ne connaît pas de frontières',
        'Planète : Jupiter, l\'abondance et l\'expansion bénie',
        'Vertu : L\'obéissance à la loi d\'amour, la générosité du cœur',
      ],
      color: '#4A90D9',
      icon: Heart,
    }
  }
  if (title.includes('gebourah') || title.includes('force') || title.includes('rigueur')) {
    return {
      essence: 'Gébourah est la Force justicière, la rigueur qui pose les limites nécessaires pour que la grâce ne devienne pas dissolution.',
      keyPoints: [
        'Gébourah = la Justice, la limite sacrée, la discipline qui protège l\'équilibre',
        'Nom divin : Elohim Gibor, Dieu fort et puissant',
        'Planète : Mars, l\'énergie de transformation par le feu',
        'Vertu : Le courage face à l\'adversité, la force morale de tenir bon',
      ],
      color: '#C41E3A',
      icon: Flame,
    }
  }
  if (title.includes('tiphreth') || title.includes('beauté')) {
    return {
      essence: 'Tiphéreth est la Beauté harmonieuse, le cœur de l\'Arbre, le point d\'équilibre parfait où grâce et rigueur se rejoignent dans la splendeur.',
      keyPoints: [
        'Tiphéreth = l\'Équilibre, le Fils, le Médiateur entre le haut et le bas, le Ciel et la Terre',
        'Nom divin : Eloha vaDaath, le Dieu de la connaissance intime',
        'Archange : Mikhaël, le protecteur, le gardier de la lumière centrale',
        'Planète : Soleil, la lumière dorée qui illumine tout l\'Arbre',
      ],
      color: '#FADA5E',
      icon: Sun,
    }
  }
  if (title.includes('netsah') || title.includes('victoire')) {
    return {
      essence: 'Netsah est la Victoire de l\'endurance, la persévérance triomphante qui permet de maintenir le cap spirituel à travers les épreuves.',
      keyPoints: [
        'Netsah = la Persévérance, l\'énergie durable qui ne faiblit jamais',
        'Nom divin : Jéhovah Tsébaoth, le Seigneur des armées célestes',
        'Planète : Vénus, l\'harmonie et la beauté dans l\'action',
        'Vertu : La fidélité à l\'idéal, la constance dans l\'effort',
      ],
      color: '#50C878',
      icon: Zap,
    }
  }
  if (title.includes('hod') || title.includes('gloire')) {
    return {
      essence: 'Hod est la Gloire de la transmission, l\'intelligence communicante qui transmute la lumière spirituelle en parole et en enseignement.',
      keyPoints: [
        'Hod = la Transmission, la parole créatrice, la rigueur dans la communication',
        'Nom divin : Elohim Tsébaoth, le Dieu des armées spirituelles',
        'Planète : Mercure, la communication rapide et précise',
        'Vertu : La vérité et la sincérité, l\'art de transmettre avec justesse',
      ],
      color: '#FF8C00',
      icon: Compass,
    }
  }
  if (title.includes('iesod') || title.includes('fondement')) {
    return {
      essence: 'Iésod est le Fondement, la base lumineuse qui relie le monde spirituel au monde matériel, comme la lune reflète la lumière du soleil.',
      keyPoints: [
        'Iésod = le Pont, l\'imagination créatrice, le réservoir des énergies',
        'Nom divin : Chadaï El Haï, le Tout-Puissant vivant',
        'Planète : Lune, le reflet de la lumière, les cycles et les rythmes',
        'Vertu : La pureté de l\'âme, l\'intégrité du fondement',
      ],
      color: '#9370DB',
      icon: Moon,
    }
  }
  if (title.includes('malhouth') || title.includes('royaume')) {
    return {
      essence: 'Malhouth est le Royaume, la sphère où la lumière divine se manifeste dans la matière, le but ultime de la création.',
      keyPoints: [
        'Malhouth = la Manifestation, la Mère divine, la Shekhinah dans le monde',
        'Nom divin : Adonaï Méleh, le Seigneur Roi de l\'univers',
        'Planète : Terre, le plan d\'action où tout se réalise',
        'Vertu : L\'humilité et le service, la conscience d\'être un canal du divin',
      ],
      color: '#8B4513',
      icon: Globe,
    }
  }
  if (title.includes('hiérarchie') || title.includes('ange') || title.includes('archange') || title.includes('angél')) {
    return {
      essence: 'Les hiérarchies angéliques sont les intermédiaires entre le divin et l\'humain, organisées en neuf chœurs qui transmettent la lumière à travers les mondes.',
      keyPoints: [
        '9 chœurs angéliques organisés en 3 triades correspondant aux 3 mondes supérieurs',
        'Séraphins → Chérubins → Trônes (monde divin : amour, sagesse, justice)',
        'Dominations → Vertus → Puissances (monde spirituel : gouvernement, force, purification)',
        'Principautés → Archanges → Anges (monde matériel : guidance, protection, messagers)',
      ],
      color: '#FFD700',
      icon: Sparkles,
    }
  }
  if (title.includes('nom') && title.includes('dieu')) {
    return {
      essence: 'Les Noms divins sont les clés vibratoires qui ouvrent les portes de chaque séphirah, des formules sacrées qui activent les énergies cosmiques.',
      keyPoints: [
        'Chaque séphirah possède un Nom divin unique — une fréquence sacrée spécifique',
        'La prononciation consciente du Nom active l\'énergie correspondante dans l\'Arbre',
        'Les 72 Noms de Dieu encodent les forces créatrices de l\'univers',
        'La méditation sur les Noms élève la conscience vers les mondes supérieurs',
      ],
      color: '#C4A35A',
      icon: Gem,
    }
  }
  if (title.includes('lumière') || title.includes('lumiere')) {
    return {
      essence: 'La lumière est la substance même de la création, l\'énergie primordiale qui anime tout ce qui existe, du plus subtil au plus dense.',
      keyPoints: [
        'La lumière divine se condense à travers les séphiroth, passant du subtil au dense',
        'L\'homme est un conducteur de lumière — sa pureté détermine sa capacité de canaliser',
        'La purification du corps et de l\'âme permet de mieux conduire la lumière',
        'La prière et la méditation attirent la lumière céleste dans le monde matériel',
      ],
      color: '#FFE4B5',
      icon: Sun,
    }
  }
  if (title.includes('pilier')) {
    return {
      essence: 'Les trois piliers de l\'Arbre représentent les principes actif, passif et équilibrant — le ternaire fondamental qui structure toute la création.',
      keyPoints: [
        'Pilier droit (Yakîn) : Clémence, expansion, masculin — donne sans compter',
        'Pilier gauche (Boaz) : Rigueur, concentration, féminin — structure et limite',
        'Pilier central : Équilibre, harmonie, la Voie du milieu — l\'idéal du kabbaliste',
        'L\'initié doit équilibrer les trois énergies pour atteindre la réalisation spirituelle',
      ],
      color: '#D4AF37',
      icon: Eye,
    }
  }
  if (title.includes('quatre') && title.includes('monde')) {
    return {
      essence: 'Les quatre mondes représentent les niveaux de manifestation de la réalité, du divin le plus subtil au matériel le plus dense.',
      keyPoints: [
        'Atsilouth : Monde des émanations (Divin) — la volonté pure, Kéther et au-delà',
        'Briah : Monde de la création (Spirituel) — l\'intellect créateur, Hessed à Tiphéreth',
        'Iétsirah : Monde de la formation (Psychique) — l\'émotion et l\'imagination, Netsah à Iésod',
        'Assiah : Monde de l\'action (Matériel) — la manifestation physique, Malhouth',
      ],
      color: '#8B6914',
      icon: Globe,
    }
  }

  return {
    essence: `Le chapitre ${num} explore des enseignements essentiels de la sagesse kabbalistique, révélant les structures cachées de l'univers spirituel.`,
    keyPoints: [
      'Les concepts clés de ce chapitre éclairent la structure de l\'univers spirituel et sa relation avec l\'homme',
      'L\'étude attentive permet d\'intégrer ces vérités dans la vie quotidienne et la pratique méditative',
      'La pratique et la méditation approfondissent la compréhension au-delà de l\'intellect',
    ],
    color: '#D4AF37',
    icon: BookOpen,
  }
}

// ─── Small tree icon ──────────────────────────────────────────────────────

function TreePineIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 2L4 18h4l-4 4h16l-4-4h4L12 2z" />
    </svg>
  )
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

// ─── Lesson List Card (compact, for the list view) ──────────────────────────

function LessonListCard({
  chapter,
  progress,
  onSelect,
  index,
  isSubChapter,
}: {
  chapter: Chapter
  progress: ProgressEntry | undefined
  onSelect: (chapter: Chapter) => void
  index: number
  isSubChapter?: boolean
}) {
  const isRead = progress?.isRead ?? false
  const quizPassed = progress?.quizPassed ?? false
  const quizCount = chapter._count?.quizzes ?? 0
  const hasQuizzes = quizCount > 0
  const { essence, color, icon: ChapterIcon } = getChapterSynthesis(chapter)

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
      <button
        onClick={() => onSelect(chapter)}
        className={`w-full text-left shimmer-hover chapter-card-glow rounded-2xl transition-all duration-300 hover:shadow-lg ${isSubChapter ? 'ml-4 md:ml-8' : ''}`}
        style={{
          background: `linear-gradient(135deg, ${color}08 0%, ${color}04 40%, transparent 100%)`,
          borderLeft: `4px solid ${color}`,
          boxShadow: `0 1px 3px ${color}08`,
        }}
      >
        <div className={`p-4 md:p-5 ${isSubChapter ? 'p-3 md:p-4' : ''}`}>
          <div className="flex items-start gap-3">
            {/* Colored icon — larger, with gradient bg */}
            <div
              className="flex items-center justify-center size-11 md:size-14 rounded-xl shrink-0 animate-pulse-glow"
              style={{
                background: `linear-gradient(135deg, ${color}20, ${color}08)`,
                border: `1.5px solid ${color}35`,
                boxShadow: `0 0 16px ${color}12`,
              }}
            >
              <ChapterIcon className="size-5 md:size-6" style={{ color }} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className={`font-bold tracking-wider ${isSubChapter ? 'text-[10px]' : 'text-xs'}`} style={{ color }}>
                  {isSubChapter ? '§' : 'Chapitre'} {chapter.number}
                </span>
                <StatusBadge isRead={isRead} quizPassed={quizPassed} />
              </div>
              <h3 className={`font-serif font-semibold leading-snug ${isSubChapter ? 'text-sm' : 'text-base md:text-lg'} text-foreground`}>
                {chapter.title}
              </h3>
              <p className="text-xs md:text-sm text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
                {essence}
              </p>

              {/* Tags row */}
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                {hasQuizzes && (
                  <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full text-gold border border-gold/20"
                    style={{ backgroundColor: `${color}10`, borderColor: `${color}25` }}
                  >
                    <GraduationCap className="size-2.5" />
                    {quizCount} question{quizCount > 1 ? 's' : ''}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                  <ChevronRight className="size-3" />
                  Voir le cours
                </span>
              </div>
            </div>
          </div>
        </div>
      </button>
    </motion.div>
  )
}

// ─── Course Detail View (shown when a course is selected) ──────────────────

function CourseDetailView({
  chapter,
  progress,
  onStartQuiz,
  onReadChapter,
  onBack,
  isSubChapter,
}: {
  chapter: Chapter
  progress: ProgressEntry | undefined
  onStartQuiz: (chapter: Chapter) => void
  onReadChapter: (chapterId: number) => void
  onBack: () => void
  isSubChapter?: boolean
}) {
  const isRead = progress?.isRead ?? false
  const quizPassed = progress?.quizPassed ?? false
  const quizCount = chapter._count?.quizzes ?? 0
  const hasQuizzes = quizCount > 0
  const { keyPoints, essence, color, icon: ChapterIcon } = getChapterSynthesis(chapter)

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="pb-8"
    >
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4 group"
      >
        <ArrowLeft className="size-4 group-hover:-translate-x-0.5 transition-transform" />
        <span>Retour aux cours</span>
      </button>

      {/* Hero header with gradient */}
      <div
        className="relative rounded-2xl overflow-hidden mb-6"
        style={{
          background: `linear-gradient(135deg, ${color}18 0%, ${color}08 40%, oklch(0.50 0.10 280 / 4%) 100%)`,
        }}
      >
        {/* Decorative floating corner ornaments */}
        <div className="absolute top-4 right-4 text-2xl opacity-10 animate-float" style={{ color }}>✦</div>
        <div className="absolute bottom-4 left-4 text-lg opacity-10 animate-float" style={{ color, animationDelay: '2s' }}>⟡</div>
        {/* Subtle inner border glow */}
        <div className="absolute inset-0 rounded-2xl pointer-events-none"
          style={{ boxShadow: `inset 0 0 60px ${color}10` }}
        />

        <div className="p-6 md:p-8">
          <div className="flex items-center gap-4 mb-4">
            <div
              className="flex items-center justify-center size-14 md:size-16 rounded-2xl animate-pulse-glow"
              style={{
                background: `linear-gradient(135deg, ${color}25, ${color}10)`,
                border: `2px solid ${color}40`,
                boxShadow: `0 0 24px ${color}15`,
              }}
            >
              <ChapterIcon className="size-7 md:size-8" style={{ color }} />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold text-sm tracking-wider" style={{ color }}>
                  Chapitre {chapter.number}
                </span>
                <StatusBadge isRead={isRead} quizPassed={quizPassed} />
              </div>
              <h1 className="font-serif text-2xl md:text-3xl font-bold text-foreground leading-tight">
                {chapter.title}
              </h1>
            </div>
          </div>

          {/* Decorative divider */}
          <div className="flex items-center gap-3 mt-4 mb-4">
            <div className="h-px flex-1" style={{ background: `linear-gradient(to right, ${color}50, oklch(0.55 0.14 280 / 20%), transparent)` }} />
            <span style={{ color: `${color}80` }} className="text-lg">⟡</span>
            <div className="h-px flex-1" style={{ background: `linear-gradient(to left, ${color}50, oklch(0.55 0.14 280 / 20%), transparent)` }} />
          </div>

          {/* Essence paragraph */}
          <div className="flex items-start gap-3">
            <div
              className="flex items-center justify-center size-9 rounded-full shrink-0 mt-0.5"
              style={{
                background: `linear-gradient(135deg, ${color}20, ${color}08)`,
                border: `1px solid ${color}30`,
                boxShadow: `0 0 12px ${color}10`,
              }}
            >
              <Lightbulb className="size-4" style={{ color }} />
            </div>
            <p className="text-base md:text-lg text-foreground/90 leading-relaxed italic font-serif">
              {essence}
            </p>
          </div>
        </div>
      </div>

      {/* Key Concepts Section */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <div
            className="flex items-center justify-center size-8 rounded-lg"
            style={{ backgroundColor: `${color}15` }}
          >
            <Target className="size-4" style={{ color }} />
          </div>
          <h2 className="text-lg font-serif font-semibold text-foreground">
            Notions essentielles
          </h2>
        </div>

        <div className="grid gap-3">
          {keyPoints.map((point, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="shimmer-hover flex items-start gap-3 p-3 md:p-4 rounded-xl border transition-all hover:shadow-md"
              style={{
                borderColor: `${color}20`,
                background: `linear-gradient(135deg, ${color}05, transparent)`,
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = `${color}40`; e.currentTarget.style.boxShadow = `0 4px 16px ${color}10` }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = `${color}20`; e.currentTarget.style.boxShadow = 'none' }}
            >
              <div
                className="flex items-center justify-center size-8 rounded-lg shrink-0 mt-0.5 text-xs font-bold"
                style={{
                  background: `linear-gradient(135deg, ${color}20, ${color}08)`,
                  color,
                  border: `1px solid ${color}30`,
                  boxShadow: `0 0 10px ${color}08`,
                }}
              >
                {i + 1}
              </div>
              <p className="text-sm md:text-base text-foreground/85 leading-relaxed">
                {point}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Action Section */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-4">
          <div
            className="flex items-center justify-center size-8 rounded-lg"
            style={{ backgroundColor: `${color}15` }}
          >
            <Compass className="size-4" style={{ color }} />
          </div>
          <h2 className="text-lg font-serif font-semibold text-foreground">
            Approfondir
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Read full chapter — more prominent */}
          <motion.button
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onReadChapter(chapter.id)}
            className="flex items-center gap-3 p-4 md:p-5 rounded-xl border-2 transition-all text-left group"
            style={{
              borderColor: `${color}25`,
              background: `linear-gradient(135deg, ${color}10, ${color}04)`,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = `${color}50`; e.currentTarget.style.boxShadow = `0 8px 24px ${color}12` }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = `${color}25`; e.currentTarget.style.boxShadow = 'none' }}
          >
            <div className="flex items-center justify-center size-12 rounded-xl border transition-colors"
              style={{
                background: `linear-gradient(135deg, ${color}15, ${color}05)`,
                borderColor: `${color}30`,
              }}
            >
              <ScrollText className="size-6" style={{ color }} />
            </div>
            <div className="flex-1">
              <h3 className="font-serif font-semibold text-foreground text-sm md:text-base">
                Lire le chapitre complet
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Accédez au texte intégral dans le mode Lecteur
              </p>
            </div>
            <ArrowRight className="size-4 transition-all" style={{ color: `${color}60` }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.color = color }}
            />
          </motion.button>

          {/* Take quiz — more engaging */}
          {hasQuizzes && (
            <motion.button
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onStartQuiz(chapter)}
              disabled={quizPassed}
              className={`flex items-center gap-3 p-4 md:p-5 rounded-xl border-2 transition-all text-left group ${
                quizPassed
                  ? 'border-emerald-500/20 bg-emerald-500/5 opacity-70'
                  : ''
              }`}
              style={!quizPassed ? {
                borderColor: `${color}25`,
                background: `linear-gradient(135deg, oklch(0.55 0.14 45 / 6%), ${color}04)`,
              } : undefined}
              onMouseEnter={!quizPassed ? (e) => { e.currentTarget.style.borderColor = `${color}50`; e.currentTarget.style.boxShadow = `0 8px 24px ${color}12` } : undefined}
              onMouseLeave={!quizPassed ? (e) => { e.currentTarget.style.borderColor = `${color}25`; e.currentTarget.style.boxShadow = 'none' } : undefined}
            >
              <div className={`flex items-center justify-center size-12 rounded-xl border transition-colors ${
                quizPassed
                  ? 'bg-emerald-500/10 border-emerald-500/20'
                  : ''
              }`}
                style={!quizPassed ? {
                  background: `linear-gradient(135deg, ${color}15, oklch(0.55 0.14 45 / 8%))`,
                  borderColor: `${color}30`,
                } : undefined}
              >
                {quizPassed ? (
                  <CheckCircle2 className="size-6 text-emerald-500" />
                ) : (
                  <GraduationCap className="size-6" style={{ color }} />
                )}
              </div>
              <div className="flex-1">
                <h3 className={`font-serif font-semibold text-sm md:text-base ${
                  quizPassed ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
                }`}>
                  {quizPassed ? 'Quiz réussi !' : 'Tester mes connaissances'}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {quizPassed
                    ? 'Félicitations, vous maîtrisez ce chapitre'
                    : `${quizCount} question${quizCount > 1 ? 's' : ''} pour vérifier votre compréhension`
                  }
                </p>
              </div>
              {!quizPassed && (
                <ArrowRight className="size-4 transition-all" style={{ color: `${color}50` }} />
              )}
            </motion.button>
          )}
        </div>
      </div>

      {/* Decorative end */}
      <div className="flex items-center justify-center gap-3 mt-8">
        <div className="h-px w-20" style={{ background: `linear-gradient(to right, transparent, ${color}30)` }} />
        <span style={{ color: `${color}50` }} className="text-lg">⟡</span>
        <div className="h-px w-20" style={{ background: `linear-gradient(to left, transparent, ${color}30)` }} />
      </div>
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
      className="flex items-center gap-3 p-3 rounded-xl bg-muted/20 border border-border/30 hover:bg-muted/30 transition-colors"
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

  // Selected course for detail view
  const [selectedCourse, setSelectedCourse] = useState<Chapter | null>(null)

  // Quiz modal state
  const [quizOpen, setQuizOpen] = useState(false)
  const [quizChapterId, setQuizChapterId] = useState<number>(0)
  const [quizChapterTitle, setQuizChapterTitle] = useState('')
  const [quizQuestions, setQuizQuestions] = useState<ChapterQuiz[]>([])

  // Fetch data
  useEffect(() => {
    let cancelled = false

    async function fetchData(retries = 2) {
      try {
        const res = await fetch('/api/learn')
        if (cancelled) return

        if (!res.ok) {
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

  // Separate top-level chapters from their children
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

  // Handle course selection (go to detail view)
  const handleSelectCourse = useCallback((chapter: Chapter) => {
    setSelectedCourse(chapter)
  }, [])

  // Handle back from detail view
  const handleBackToList = useCallback(() => {
    setSelectedCourse(null)
  }, [])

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

  // Handle quiz complete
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

  // ─── Course Detail View ─────────────────────────────────────────────────

  if (selectedCourse) {
    const progress = progressData.find((p) => p.chapterId === selectedCourse.id)
    return (
      <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto">
        <CourseDetailView
          chapter={selectedCourse}
          progress={progress}
          onStartQuiz={handleStartQuiz}
          onReadChapter={handleReadChapter}
          onBack={handleBackToList}
        />

        {/* Child chapters if any */}
        {selectedCourse.children && selectedCourse.children.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="size-4 text-gold" />
              <h3 className="text-base font-serif font-semibold">Sous-chapitres</h3>
            </div>
            <div className="space-y-2">
              {selectedCourse.children.map((child, idx) => {
                const childProgress = progressData.find((p) => p.chapterId === child.id)
                return (
                  <LessonListCard
                    key={child.id}
                    chapter={{ ...child, _count: child._count ?? { quizzes: 0 } }}
                    progress={childProgress}
                    onSelect={handleSelectCourse}
                    index={idx}
                    isSubChapter
                  />
                )
              })}
            </div>
          </div>
        )}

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

  // ─── Course List View ───────────────────────────────────────────────────

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto mystical-bg">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6 relative z-10"
      >
        <div className="flex items-center gap-3 mb-2">
          <div className="flex items-center justify-center size-11 rounded-xl animate-pulse-glow"
            style={{
              background: 'linear-gradient(135deg, oklch(0.70 0.15 75 / 18%), oklch(0.55 0.14 280 / 8%))',
              border: '1.5px solid oklch(0.70 0.15 75 / 25%)',
            }}
          >
            <GraduationCap className="size-5 text-gold" />
          </div>
          <div>
            <h1 className="text-2xl font-serif font-bold gradient-text">
              Parcours d&apos;apprentissage
            </h1>
            <p className="text-sm text-muted-foreground">
              Synthèses des enseignements kabbalistiques
            </p>
          </div>
        </div>

        {/* Info banner */}
        <div className="flex items-start gap-2.5 p-3 rounded-xl border mb-4"
          style={{
            background: 'linear-gradient(135deg, oklch(0.70 0.12 75 / 6%), oklch(0.50 0.10 280 / 3%), transparent)',
            borderColor: 'oklch(0.70 0.12 75 / 15%)',
          }}
        >
          <BookOpen className="size-4 text-gold mt-0.5 shrink-0" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            Cliquez sur un cours pour voir sa <strong className="text-foreground">synthèse et les notions clés</strong>.
            Vous pourrez ensuite <strong className="text-foreground">lire le chapitre complet</strong> ou <strong className="text-foreground">tester vos connaissances</strong>.
          </p>
        </div>

        {/* Overall Progress */}
        <Card className="overflow-hidden border-0"
          style={{
            background: 'linear-gradient(135deg, oklch(0.70 0.12 75 / 5%), oklch(0.50 0.10 280 / 3%))',
          }}
        >
          <CardContent className="p-4 relative">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-gold/50 via-purple-500/30 to-gold/50" />
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Progression globale</span>
              <span className="text-sm font-bold tabular-nums gradient-text">
                {completedLessons}/{totalLessons} leçons ({progressPercent}%)
              </span>
            </div>
            <Progress
              value={progressPercent}
              className="h-2.5 [&>div]:bg-gradient-to-r [&>div]:from-purple-500 [&>div]:via-gold [&>div]:to-amber-400 [&>div]:rounded-full"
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
      <div className="space-y-3 mb-8">
        <AnimatePresence>
          {topLevelChapters.map((chapter, index) => {
            const progress = progressData.find((p) => p.chapterId === chapter.id)
            const hasChildren = chapter.children && chapter.children.length > 0

            return (
              <div key={chapter.id} className="space-y-2">
                <LessonListCard
                  chapter={chapter}
                  progress={progress}
                  onSelect={handleSelectCourse}
                  index={index}
                />
                {hasChildren && chapter.children!.map((child, childIdx) => {
                  const childProgress = progressData.find((p) => p.chapterId === child.id)
                  return (
                    <LessonListCard
                      key={child.id}
                      chapter={{ ...child, _count: child._count ?? { quizzes: 0 } }}
                      progress={childProgress}
                      onSelect={handleSelectCourse}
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
