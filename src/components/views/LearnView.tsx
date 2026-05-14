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
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import { SEPHIROTH, FOUR_WORLDS, THREE_PILLARS } from '@/lib/constants'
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
  Flame,
  Compass,
  Brain,
  Table2,
  Link2,
  Lamp,
  Layers,
  ArrowDown,
  Pilcrow,
  Sigma,
  TreePine,
  Feather,
  CircleDot,
} from 'lucide-react'
import { toast } from 'sonner'
import { safeResJson } from '@/lib/safe-fetch'
import { getChapterSynthesis, type Chapter } from '@/lib/learn-data'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChapterQuiz {
  id: number
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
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

  return (
    <div>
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
    </div>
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
  const { keyPoints, essence, color, icon: ChapterIcon, detailedContent, memorizationTable, practiceTip, connections, mnemonicAids } = getChapterSynthesis(chapter)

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

      {/* Ornamental divider after hero */}
      <div className="flex items-center gap-3 mb-8">
        <div className="h-px flex-1" style={{ background: `linear-gradient(to right, ${color}50, oklch(0.55 0.14 280 / 15%), transparent)` }} />
        <span style={{ color: `${color}60` }} className="text-base">⟡</span>
        <div className="h-px flex-1" style={{ background: `linear-gradient(to left, ${color}50, oklch(0.55 0.14 280 / 15%), transparent)` }} />
      </div>

      {/* Detailed Content Section (En savoir plus) - Rich styled essay */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-5">
          <div
            className="flex items-center justify-center size-9 rounded-xl"
            style={{
              backgroundColor: `${color}12`,
              border: `1px solid ${color}25`,
              boxShadow: `0 0 12px ${color}08`,
            }}
          >
            <BookOpen className="size-4" style={{ color }} />
          </div>
          <h2 className="text-lg font-serif font-semibold text-foreground">
            En savoir plus
          </h2>
        </div>

        {/* Rich content card with decorative background */}
        <div
          className="relative rounded-2xl overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${color}06, ${color}03, transparent, ${color}04)`,
            border: `1px solid ${color}15`,
          }}
        >
          {/* Decorative background glow */}
          <div
            className="absolute top-0 right-0 w-48 h-48 rounded-full opacity-[0.04] blur-3xl pointer-events-none"
            style={{ backgroundColor: color }}
          />

          <div className="relative p-5 md:p-7">
            {/* Decorative left accent bar */}
            <div
              className="absolute left-0 top-4 bottom-4 w-1 rounded-full"
              style={{
                background: `linear-gradient(to bottom, ${color}50, ${color}15, transparent)`,
              }}
            />

            {/* Content rendered as paragraphs with proper formatting */}
            <div className="pl-4 md:pl-6 space-y-4">
              {detailedContent.split(/\.\s+(?=[A-ZÀÂÉÈÊËÎÏÔÙÛÜŸ])|(?=\n)/).filter(s => s.trim()).map((sentence, i) => {
                const trimmed = sentence.trim().endsWith('.') ? sentence.trim() : sentence.trim() + '.'
                const isFirst = i === 0
                const isEven = i % 2 === 0

                // Every 3rd sentence group as a highlight block
                if (i > 0 && i % 4 === 0 && trimmed.length > 60) {
                  return (
                    <div key={i} className="relative">
                      {/* Highlighted quote-style block for key insights */}
                      <div
                        className="rounded-xl p-4 md:p-5"
                        style={{
                          background: `linear-gradient(135deg, ${color}08, ${color}03)`,
                          borderLeft: `3px solid ${color}40`,
                        }}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className="size-6 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                            style={{ backgroundColor: `${color}15` }}
                          >
                            <Sparkles className="size-3" style={{ color }} />
                          </div>
                          <p className="text-sm md:text-base text-foreground/90 leading-relaxed italic">
                            {trimmed}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                }

                return (
                  <p
                    key={i}
                    className={`text-sm md:text-base leading-relaxed ${
                      isFirst ? 'text-foreground/95' : 'text-foreground/85'
                    }`}
                  >
                    {isFirst ? (
                      // First sentence: drop-cap style with gradient accent on opening words
                      <span>
                        <span
                          className="font-semibold text-base md:text-lg"
                          style={{
                            backgroundImage: `linear-gradient(135deg, ${color}, ${color}cc)`,
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text',
                          }}
                        >
                          {trimmed.split(' ').slice(0, 3).join(' ')}
                        </span>
                        <span className="text-foreground/85">{' ' + trimmed.split(' ').slice(3).join(' ')}</span>
                      </span>
                    ) : (
                      trimmed
                    )}
                  </p>
                )
              })}
            </div>

            {/* Decorative bottom ornament */}
            <div className="flex items-center gap-3 mt-6 pl-4 md:pl-6">
              <div className="h-px flex-1" style={{ background: `linear-gradient(to right, ${color}30, transparent)` }} />
              <span style={{ color: `${color}40` }} className="text-sm">✦</span>
              <div className="h-px flex-1" style={{ background: `linear-gradient(to left, ${color}30, transparent)` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Ornamental divider */}
      <div className="flex items-center gap-3 mb-8">
        <div className="h-px flex-1" style={{ background: `linear-gradient(to right, ${color}40, oklch(0.55 0.14 280 / 12%), transparent)` }} />
        <span style={{ color: `${color}50` }} className="text-sm">✦</span>
        <div className="h-px flex-1" style={{ background: `linear-gradient(to left, ${color}40, oklch(0.55 0.14 280 / 12%), transparent)` }} />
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
            <div
              key={i}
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
            </div>
          ))}
        </div>
      </div>

      {/* Ornamental divider */}
      <div className="flex items-center gap-3 mb-8">
        <div className="h-px flex-1" style={{ background: `linear-gradient(to right, ${color}40, oklch(0.55 0.14 280 / 15%), transparent)` }} />
        <span style={{ color: `${color}60` }} className="text-base">⟡</span>
        <div className="h-px flex-1" style={{ background: `linear-gradient(to left, ${color}40, oklch(0.55 0.14 280 / 15%), transparent)` }} />
      </div>

      {/* Memorization Section */}
      {memorizationTable.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <div
              className="flex items-center justify-center size-8 rounded-lg"
              style={{ backgroundColor: `${color}15` }}
            >
              <Table2 className="size-4" style={{ color }} />
            </div>
            <h2 className="text-lg font-serif font-semibold text-foreground">
              Mémorisation
            </h2>
          </div>

          <div className="rounded-xl border overflow-hidden" style={{ borderColor: `${color}20` }}>
            {memorizationTable.map((item, i) => (
              <div
                key={i}
                className="flex items-start gap-3 px-4 py-3 md:px-5 md:py-3.5 transition-colors hover:bg-foreground/[0.02]"
                style={{
                  background: i % 2 === 0
                    ? `linear-gradient(135deg, ${color}05, transparent)`
                    : 'transparent',
                  borderBottom: i < memorizationTable.length - 1 ? `1px solid ${color}12` : 'none',
                }}
              >
                <div
                  className="flex items-center justify-center size-6 rounded-md shrink-0 mt-0.5"
                  style={{
                    background: `linear-gradient(135deg, ${color}18, ${color}08)`,
                    border: `1px solid ${color}20`,
                  }}
                >
                  <span className="text-[9px] font-bold" style={{ color }}>{i + 1}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="text-[10px] md:text-xs font-semibold uppercase tracking-wider mb-0.5 text-muted-foreground"
                  >
                    {item.label}
                  </div>
                  <div className="text-sm md:text-base font-medium text-foreground/90 leading-snug">
                    {item.value}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ornamental divider */}
      <div className="flex items-center gap-3 mb-8">
        <div className="h-px flex-1" style={{ background: `linear-gradient(to right, ${color}35, oklch(0.55 0.14 280 / 10%), transparent)` }} />
        <span style={{ color: `${color}50` }} className="text-sm">⟡</span>
        <div className="h-px flex-1" style={{ background: `linear-gradient(to left, ${color}35, oklch(0.55 0.14 280 / 10%), transparent)` }} />
      </div>

      {/* Practice Tip Section */}
      {practiceTip && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <div
              className="flex items-center justify-center size-8 rounded-lg"
              style={{ backgroundColor: `${color}15` }}
            >
              <Lamp className="size-4" style={{ color }} />
            </div>
            <h2 className="text-lg font-serif font-semibold text-foreground">
              En pratique
            </h2>
          </div>

          <div
            className="relative p-5 md:p-6 rounded-xl overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${color}12, ${color}06, ${color}03)`,
              borderLeft: `4px solid ${color}60`,
              boxShadow: `0 4px 24px ${color}08, inset 0 1px 0 ${color}10`,
            }}
          >
            {/* Decorative background icon */}
            <div className="absolute -top-2 -right-2 opacity-[0.05]">
              <Lamp className="size-28" style={{ color }} />
            </div>

            {/* Warm glow effect */}
            <div
              className="absolute top-0 left-0 w-32 h-32 rounded-full blur-3xl opacity-20"
              style={{ background: `radial-gradient(circle, ${color}40, transparent)` }}
            />

            <div className="flex items-start gap-4 relative z-10">
              <div
                className="flex items-center justify-center size-10 rounded-full shrink-0 mt-0.5"
                style={{
                  background: `linear-gradient(135deg, ${color}30, ${color}15)`,
                  border: `2px solid ${color}40`,
                  boxShadow: `0 0 16px ${color}15`,
                }}
              >
                <Flame className="size-5" style={{ color }} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: `${color}90` }}>
                  Conseil de pratique
                </p>
                <p className="text-sm md:text-base text-foreground/90 leading-relaxed italic">
                  {practiceTip}
                </p>
              </div>
            </div>

            {/* Bottom decorative line */}
            <div className="absolute bottom-0 left-4 right-4 h-px" style={{ background: `linear-gradient(to right, transparent, ${color}20, transparent)` }} />
          </div>
        </div>
      )}

      {/* Mnemonic Aids Section */}
      {mnemonicAids && (
        <div className="mb-8">
          {/* Ornamental divider */}
          <div className="flex items-center gap-3 mb-8">
            <div className="h-px flex-1" style={{ background: `linear-gradient(to right, ${color}35, oklch(0.55 0.14 280 / 10%), transparent)` }} />
            <span style={{ color: `${color}50` }} className="text-sm">⟡</span>
            <div className="h-px flex-1" style={{ background: `linear-gradient(to left, ${color}35, oklch(0.55 0.14 280 / 10%), transparent)` }} />
          </div>

          <div className="flex items-center gap-2 mb-4">
            <div
              className="flex items-center justify-center size-8 rounded-lg"
              style={{ backgroundColor: `${color}15` }}
            >
              <Brain className="size-4" style={{ color }} />
            </div>
            <h2 className="text-lg font-serif font-semibold text-foreground">
              Aides mnémotechniques
            </h2>
          </div>

          <div
            className="relative p-5 md:p-6 rounded-xl overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${color}08, ${color}03, transparent)`,
              border: `1px solid ${color}18`,
            }}
          >
            {/* Decorative background icon */}
            <div className="absolute -bottom-4 -right-4 opacity-[0.04]">
              <Brain className="size-32" style={{ color }} />
            </div>

            <div className="space-y-5 relative z-10">
              {/* Acronym & Phrases */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="flex items-center justify-center size-6 rounded-md"
                    style={{ backgroundColor: `${color}12`, border: `1px solid ${color}20` }}
                  >
                    <Sigma className="size-3" style={{ color }} />
                  </div>
                  <h3 className="text-sm font-serif font-semibold text-foreground">Acronyme & Phrase</h3>
                </div>
                <p className="text-sm text-foreground/85 leading-relaxed pl-8">
                  {mnemonicAids.acronym}
                </p>
              </div>

              {/* Visual Association */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="flex items-center justify-center size-6 rounded-md"
                    style={{ backgroundColor: `${color}12`, border: `1px solid ${color}20` }}
                  >
                    <Eye className="size-3" style={{ color }} />
                  </div>
                  <h3 className="text-sm font-serif font-semibold text-foreground">Association visuelle</h3>
                </div>
                <p className="text-sm text-foreground/85 leading-relaxed pl-8">
                  {mnemonicAids.visualHook}
                </p>
              </div>

              {/* Memory Palace */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="flex items-center justify-center size-6 rounded-md"
                    style={{ backgroundColor: `${color}12`, border: `1px solid ${color}20` }}
                  >
                    <TreePine className="size-3" style={{ color }} />
                  </div>
                  <h3 className="text-sm font-serif font-semibold text-foreground">Palais de mémoire</h3>
                </div>
                <p className="text-sm text-foreground/85 leading-relaxed pl-8">
                  {mnemonicAids.memoryPalace}
                </p>
              </div>

              {/* Association Chain */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="flex items-center justify-center size-6 rounded-md"
                    style={{ backgroundColor: `${color}12`, border: `1px solid ${color}20` }}
                  >
                    <Link2 className="size-3" style={{ color }} />
                  </div>
                  <h3 className="text-sm font-serif font-semibold text-foreground">Chaîne d&apos;association</h3>
                </div>
                <p className="text-sm text-foreground/85 leading-relaxed pl-8">
                  {mnemonicAids.associationChain}
                </p>
              </div>
            </div>

            {/* Bottom decorative line */}
            <div className="absolute bottom-0 left-4 right-4 h-px" style={{ background: `linear-gradient(to right, transparent, ${color}20, transparent)` }} />
          </div>

          {/* Correspondence Quick Reference Table — shown for sephiroth and overview chapters */}
          {(() => {
            const isSephirahChapter = SEPHIROTH.some(s => title.includes(s.name.toLowerCase()))
            const isOverviewChapter = title.includes('arbre') || title.includes('séphirotique') || (title.includes('arbre') && title.includes('vie'))
            if (!isSephirahChapter && !isOverviewChapter) return null

            return (
              <div className="mt-5">
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="flex items-center justify-center size-6 rounded-md"
                    style={{ backgroundColor: `${color}12`, border: `1px solid ${color}20` }}
                  >
                    <Table2 className="size-3" style={{ color }} />
                  </div>
                  <h3 className="text-sm font-serif font-semibold text-foreground">Tableau de correspondances</h3>
                </div>
                <div className="overflow-x-auto -mx-1 px-1">
                  <table className="w-full text-[10px] md:text-xs border-collapse">
                    <thead>
                      <tr>
                        {['Séphirah', 'Nom divin', 'Archange', 'Chœur', 'Planète', 'Corps', 'Pilier'].map(h => (
                          <th key={h} className="px-1.5 py-2 text-left font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap"
                            style={{ borderBottom: `1px solid ${color}15` }}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {SEPHIROTH.map((s, i) => {
                        const isCurrent = title.includes(s.name.toLowerCase())
                        return (
                          <tr key={s.id}
                            className={isCurrent ? 'font-semibold' : ''}
                            style={{
                              background: isCurrent ? `${s.color}10` : i % 2 === 0 ? `${color}03` : 'transparent',
                              borderLeft: isCurrent ? `2px solid ${s.color}` : '2px solid transparent',
                            }}
                          >
                            <td className="px-1.5 py-1.5 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1">
                                <span className="inline-block size-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                                <span style={{ color: s.color }}>{s.name}</span>
                              </span>
                            </td>
                            <td className="px-1.5 py-1.5 text-foreground/80">{s.godName}</td>
                            <td className="px-1.5 py-1.5 text-foreground/80">{s.archangel}</td>
                            <td className="px-1.5 py-1.5 text-foreground/70 whitespace-nowrap">{s.angelicOrder.split(' (')[0]}</td>
                            <td className="px-1.5 py-1.5 text-foreground/70 whitespace-nowrap">{s.planet.split(' (')[0]}</td>
                            <td className="px-1.5 py-1.5 text-foreground/70 whitespace-nowrap">{s.bodyPart}</td>
                            <td className="px-1.5 py-1.5 text-foreground/70">{s.pillar === 'right' ? 'Droit' : s.pillar === 'left' ? 'Gauche' : 'Central'}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })()}
        </div>
      )}

      {/* Connections Section */}
      {connections.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <div
              className="flex items-center justify-center size-8 rounded-lg"
              style={{ backgroundColor: `${color}15` }}
            >
              <Link2 className="size-4" style={{ color }} />
            </div>
            <h2 className="text-lg font-serif font-semibold text-foreground">
              Connexions
            </h2>
          </div>

          <div
            className="relative p-4 md:p-5 rounded-xl border"
            style={{
              borderColor: `${color}18`,
              background: `linear-gradient(135deg, ${color}04, transparent)`,
            }}
          >
            <div className="flex flex-wrap gap-2.5">
              {connections.map((conn, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3 + i * 0.07, type: 'spring', stiffness: 300, damping: 20 }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs md:text-sm font-medium border transition-all hover:shadow-md cursor-default group"
                  style={{
                    borderColor: `${color}25`,
                    background: `linear-gradient(135deg, ${color}10, ${color}04)`,
                    color: `${color}cc`,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = `${color}50`
                    e.currentTarget.style.boxShadow = `0 4px 12px ${color}15`
                    e.currentTarget.style.background = `linear-gradient(135deg, ${color}18, ${color}08)`
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = `${color}25`
                    e.currentTarget.style.boxShadow = 'none'
                    e.currentTarget.style.background = `linear-gradient(135deg, ${color}10, ${color}04)`
                  }}
                >
                  <Link2 className="size-3.5 opacity-50 group-hover:opacity-80 transition-opacity" style={{ color }} />
                  {conn}
                </motion.span>
              ))}
            </div>

            {/* Subtle pulse indicator on the border */}
            <div
              className="absolute -top-px -left-px -right-px -bottom-px rounded-xl pointer-events-none animate-pulse opacity-30"
              style={{ boxShadow: `0 0 8px ${color}15` }}
            />
          </div>
        </div>
      )}

      {/* Ornamental divider before action */}
      <div className="flex items-center gap-3 mb-8">
        <div className="h-px flex-1" style={{ background: `linear-gradient(to right, ${color}40, oklch(0.55 0.14 280 / 12%), transparent)` }} />
        <span style={{ color: `${color}50` }} className="text-sm">✦</span>
        <div className="h-px flex-1" style={{ background: `linear-gradient(to left, ${color}40, oklch(0.55 0.14 280 / 12%), transparent)` }} />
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

// ─── Mnemotechnic Section ────────────────────────────────────────────────────

function MnemotechnicSection() {
  // ─── Concentric circles diagram for 5 elements of a sephirah ─────────
  function ConcentricCirclesDiagram({ sephirahName }: { sephirahName: string }) {
    const s = SEPHIROTH.find(s => s.name === sephirahName)
    if (!s) return null
    const elements = [
      { label: 'Nom divin', value: s.godName, ring: 5 },
      { label: 'Archange', value: s.archangel, ring: 4 },
      { label: 'Planète', value: s.planet, ring: 3 },
      { label: 'Vertu', value: s.meaning, ring: 2 },
      { label: 'Symbole', value: s.symbol, ring: 1 },
    ]
    return (
      <div className="relative flex items-center justify-center my-4" style={{ minHeight: 220 }}>
        <svg viewBox="0 0 300 300" className="w-full max-w-[280px]" aria-hidden="true">
          {elements.map((el, i) => {
            const r = 30 + i * 26
            const opacity = 0.12 + i * 0.06
            return (
              <motion.circle
                key={el.label}
                cx="150" cy="150" r={r}
                fill="none"
                stroke={s.color}
                strokeWidth="1.5"
                strokeOpacity={0.3 + i * 0.1}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1 * i, duration: 0.4 }}
                style={{ transformOrigin: '150px 150px' }}
              />
            )
          })}
          <motion.circle
            cx="150" cy="150" r="22"
            fill={s.color}
            fillOpacity={0.25}
            stroke={s.color}
            strokeWidth="2"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.6, type: 'spring', stiffness: 200 }}
            style={{ transformOrigin: '150px 150px' }}
          />
          <text x="150" y="148" textAnchor="middle" fill={s.color} fontSize="9" fontWeight="bold">{sephirahName}</text>
          <text x="150" y="160" textAnchor="middle" fill={s.color} fontSize="7" opacity={0.8}>{s.hebrewName}</text>
          {elements.map((el, i) => {
            const angle = -90 + i * 72
            const rad = (angle * Math.PI) / 180
            const labelR = 30 + i * 26
            const tx = 150 + Math.cos(rad) * labelR
            const ty = 150 + Math.sin(rad) * labelR
            const outerR = labelR + 16
            const ox = 150 + Math.cos(rad) * outerR
            const oy = 150 + Math.sin(rad) * outerR
            return (
              <g key={el.label}>
                <line x1={150 + Math.cos(rad) * (labelR - 10)} y1={150 + Math.sin(rad) * (labelR - 10)} x2={150 + Math.cos(rad) * (labelR + 10)} y2={150 + Math.sin(rad) * (labelR + 10)} stroke={s.color} strokeWidth="1" strokeOpacity="0.3" />
                <text x={ox} y={oy - 4} textAnchor="middle" fill={s.color} fontSize="7" fontWeight="600">{el.label}</text>
                <text x={ox} y={oy + 7} textAnchor="middle" fill="currentColor" fontSize="6.5" opacity={0.7}>{el.value}</text>
              </g>
            )
          })}
        </svg>
      </div>
    )
  }

  // ─── Body diagram for 10 Sephiroth ──────────────────────────────────
  function BodyDiagram() {
    const bodyMap = SEPHIROTH.map((s, i) => ({
      name: s.name,
      meaning: s.meaning,
      bodyPart: s.bodyPart,
      color: s.color,
      y: 8 + i * 8.5,
    }))
    return (
      <div className="relative flex items-center justify-center my-4" style={{ minHeight: 320 }}>
        <svg viewBox="0 0 320 100" className="w-full max-w-[340px]" aria-hidden="true">
          {/* Central body silhouette line */}
          <line x1="40" y1="5" x2="40" y2="95" stroke="currentColor" strokeWidth="0.5" strokeOpacity="0.15" />
          {bodyMap.map((item, i) => (
            <motion.g
              key={item.name}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.06 * i, duration: 0.3 }}
            >
              <circle cx="40" cy={item.y} r="2.5" fill={item.color} fillOpacity={0.6} />
              <text x="48" y={item.y + 1} fontSize="5.5" fontWeight="700" fill={item.color}>{item.name}</text>
              <text x="105" y={item.y + 1} fontSize="5" fill="currentColor" opacity={0.55}>{item.bodyPart}</text>
              <text x="170" y={item.y + 1} fontSize="5" fill="currentColor" opacity={0.45}>{item.meaning}</text>
              {i < bodyMap.length - 1 && (
                <line x1="40" y1={item.y + 3} x2="40" y2={bodyMap[i + 1].y - 3} stroke={item.color} strokeWidth="0.7" strokeOpacity="0.25" strokeDasharray="1.5 1.5" />
              )}
            </motion.g>
          ))}
          {/* KHB HGT NHIM abbreviation */}
          <motion.text
            x="230" y="50"
            textAnchor="middle"
            fontSize="7"
            fontWeight="bold"
            fill="oklch(0.70 0.15 75)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            KHB HGT NHIM
          </motion.text>
        </svg>
      </div>
    )
  }

  // ─── 4 Worlds Ladder Diagram ─────────────────────────────────────────
  function WorldsLadderDiagram() {
    return (
      <div className="relative flex items-center justify-center my-4" style={{ minHeight: 200 }}>
        <svg viewBox="0 0 280 180" className="w-full max-w-[280px]" aria-hidden="true">
          {FOUR_WORLDS.map((world, i) => {
            const y = 20 + i * 40
            const colors = ['#FFFFFF', '#4A90D9', '#50C878', '#8B4513']
            const opacities = [0.9, 0.8, 0.7, 0.6]
            const width = 200 - i * 30
            const x = (280 - width) / 2
            return (
              <motion.g
                key={world.name}
                initial={{ opacity: 0, y: -15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 * i, duration: 0.4 }}
              >
                <rect x={x} y={y} width={width} height={30} rx="6"
                  fill={colors[i]} fillOpacity={0.1}
                  stroke={colors[i]} strokeWidth="1.5" strokeOpacity={0.4}
                />
                <text x={280 / 2} y={y + 13} textAnchor="middle" fontSize="7.5" fontWeight="700" fill={colors[i]} fillOpacity={opacities[i]}>
                  {world.name}
                </text>
                <text x={280 / 2} y={y + 23} textAnchor="middle" fontSize="5.5" fill="currentColor" opacity={0.5}>
                  {world.meaning}
                </text>
                {i < 3 && (
                  <motion.line
                    x1={280 / 2} y1={y + 30} x2={280 / 2} y2={y + 40}
                    stroke="oklch(0.70 0.15 75)" strokeWidth="1" strokeOpacity="0.3"
                    strokeDasharray="3 2"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: 0.15 * i + 0.3, duration: 0.3 }}
                  />
                )}
              </motion.g>
            )
          })}
          {/* ABIA acronym */}
          <motion.text
            x="270" y="90"
            textAnchor="end"
            fontSize="8"
            fontWeight="bold"
            fill="oklch(0.70 0.15 75)"
            opacity={0.7}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.7 }}
            transition={{ delay: 1 }}
          >
            ABIA
          </motion.text>
          <motion.text
            x="270" y="100"
            textAnchor="end"
            fontSize="5"
            fill="currentColor"
            opacity={0.4}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            transition={{ delay: 1.1 }}
          >
            A-tsilouth, B-riah,
          </motion.text>
          <motion.text
            x="270" y="108"
            textAnchor="end"
            fontSize="5"
            fill="currentColor"
            opacity={0.4}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            transition={{ delay: 1.2 }}
          >
            I-étsirah, A-ssiah
          </motion.text>
        </svg>
      </div>
    )
  }

  // ─── 3 Pillars Diagram ───────────────────────────────────────────────
  function PillarsDiagram() {
    return (
      <div className="relative flex items-center justify-center my-4" style={{ minHeight: 200 }}>
        <svg viewBox="0 0 280 200" className="w-full max-w-[280px]" aria-hidden="true">
          {THREE_PILLARS.map((pillar, i) => {
            const x = 55 + i * 85
            const colors = ['#3D3D6B', '#FADA5E', '#4A90D9']
            const pillarH = 150
            const y = 15
            return (
              <motion.g
                key={pillar.name}
                initial={{ opacity: 0, scaleY: 0 }}
                animate={{ opacity: 1, scaleY: 1 }}
                transition={{ delay: 0.2 * i, duration: 0.5 }}
                style={{ transformOrigin: `${x}px ${y + pillarH}px` }}
              >
                {/* Pillar body */}
                <rect x={x - 18} y={y} width={36} height={pillarH} rx="4"
                  fill={colors[i]} fillOpacity={0.08}
                  stroke={colors[i]} strokeWidth="1.5" strokeOpacity={0.35}
                />
                {/* Pillar cap */}
                <rect x={x - 22} y={y - 6} width={44} height={10} rx="3"
                  fill={colors[i]} fillOpacity={0.15}
                  stroke={colors[i]} strokeWidth="1" strokeOpacity={0.4}
                />
                {/* Pillar base */}
                <rect x={x - 22} y={y + pillarH - 4} width={44} height={8} rx="3"
                  fill={colors[i]} fillOpacity={0.12}
                  stroke={colors[i]} strokeWidth="1" strokeOpacity={0.3}
                />
                {/* Pillar name */}
                <text x={x} y={y + 22} textAnchor="middle" fontSize="7" fontWeight="700" fill={colors[i]}>
                  {pillar.name}
                </text>
                <text x={x} y={y + 33} textAnchor="middle" fontSize="5.5" fill="currentColor" opacity={0.5}>
                  {pillar.meaning}
                </text>
                {/* Sephiroth on pillar */}
                {pillar.sephiroth.map((seph, si) => {
                  const sy = y + 50 + si * 25
                  return (
                    <g key={seph}>
                      <circle cx={x} cy={sy} r="8" fill={colors[i]} fillOpacity={0.12} stroke={colors[i]} strokeWidth="0.8" strokeOpacity={0.3} />
                      <text x={x} y={sy + 2.5} textAnchor="middle" fontSize="5" fontWeight="600" fill={colors[i]}>
                        {seph}
                      </text>
                    </g>
                  )
                })}
              </motion.g>
            )
          })}
          {/* Labels */}
          <text x="55" y="195" textAnchor="middle" fontSize="5" fill="currentColor" opacity={0.4}>Rigueur</text>
          <text x="140" y="195" textAnchor="middle" fontSize="5" fill="currentColor" opacity={0.4}>Équilibre</text>
          <text x="225" y="195" textAnchor="middle" fontSize="5" fill="currentColor" opacity={0.4}>Clémence</text>
        </svg>
      </div>
    )
  }

  // ─── Angelic Choirs Triad Diagram ────────────────────────────────────
  function AngelicTriadDiagram() {
    const triads = [
      {
        name: 'Triade divine',
        choirs: ['Séraphins', 'Chérubins', 'Trônes'],
        color: '#FFFFFF',
        sephiroth: ['Kéther', 'Hohmah', 'Binah'],
      },
      {
        name: 'Triade créatrice',
        choirs: ['Dominations', 'Vertus', 'Puissances'],
        color: '#4A90D9',
        sephiroth: ['Hessed', 'Gébourah', 'Tiphéreth'],
      },
      {
        name: 'Triade formatrice',
        choirs: ['Principautés', 'Archanges', 'Anges'],
        color: '#50C878',
        sephiroth: ['Netsah', 'Hod', 'Iésod'],
      },
    ]
    return (
      <div className="relative flex items-center justify-center my-4" style={{ minHeight: 240 }}>
        <svg viewBox="0 0 280 230" className="w-full max-w-[280px]" aria-hidden="true">
          {triads.map((triad, ti) => {
            const baseY = 10 + ti * 75
            return (
              <motion.g
                key={triad.name}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 * ti, duration: 0.4 }}
              >
                {/* Triad background */}
                <rect x="10" y={baseY} width="260" height="65" rx="8"
                  fill={triad.color} fillOpacity={0.04}
                  stroke={triad.color} strokeWidth="1" strokeOpacity={0.2}
                />
                {/* Triad label */}
                <text x="140" y={baseY + 12} textAnchor="middle" fontSize="6.5" fontWeight="700" fill={triad.color} fillOpacity={0.8}>
                  {triad.name}
                </text>
                {/* Choirs */}
                {triad.choirs.map((choir, ci) => {
                  const cx = 55 + ci * 85
                  const cy = baseY + 35
                  return (
                    <g key={choir}>
                      <circle cx={cx} cy={cy} r="12" fill={triad.color} fillOpacity={0.08} stroke={triad.color} strokeWidth="0.8" strokeOpacity={0.25} />
                      <text x={cx} y={cy - 1} textAnchor="middle" fontSize="5" fontWeight="600" fill={triad.color} fillOpacity={0.85}>{choir}</text>
                      <text x={cx} y={cy + 9} textAnchor="middle" fontSize="4.5" fill="currentColor" opacity={0.4}>→ {triad.sephiroth[ci]}</text>
                    </g>
                  )
                })}
                {/* Connecting arrows */}
                {triad.choirs.map((_, ci) => {
                  if (ci >= triad.choirs.length - 1) return null
                  const x1 = 55 + ci * 85 + 14
                  const x2 = 55 + (ci + 1) * 85 - 14
                  const cy = baseY + 35
                  return (
                    <line key={`arrow-${ci}`} x1={x1} y1={cy} x2={x2} y2={cy}
                      stroke={triad.color} strokeWidth="0.7" strokeOpacity="0.2" strokeDasharray="2 2" />
                  )
                })}
                {/* Descent arrow to next triad */}
                {ti < 2 && (
                  <line x1="140" y1={baseY + 65} x2="140" y2={baseY + 75}
                    stroke="oklch(0.70 0.15 75)" strokeWidth="0.8" strokeOpacity="0.25" strokeDasharray="2 2" />
                )}
              </motion.g>
            )
          })}
          {/* Memory hook */}
          <motion.text
            x="140" y="225"
            textAnchor="middle"
            fontSize="6"
            fontWeight="bold"
            fill="oklch(0.70 0.15 75)"
            opacity={0.6}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            transition={{ delay: 1 }}
          >
            SCP · DVP · PAA
          </motion.text>
        </svg>
      </div>
    )
  }

  // ─── Divine Names Walkthrough ────────────────────────────────────────
  function DivineNamesWalkthrough() {
    const names = SEPHIROTH.map(s => ({
      sephirah: s.name,
      godName: s.godName,
      color: s.color,
      meaning: s.meaning,
    }))
    const [revealedIndex, setRevealedIndex] = useState(-1)
    return (
      <div className="space-y-1.5 my-3">
        <p className="text-xs text-muted-foreground italic mb-2">
          Parcourez l&apos;Arbre de Vie en cliquant sur chaque station pour révéler le Nom divin :
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {names.map((n, i) => (
            <motion.button
              key={n.sephirah}
              className="relative flex flex-col items-center p-2 rounded-lg border transition-all text-center"
              style={{
                borderColor: revealedIndex >= i ? `${n.color}40` : 'oklch(0.70 0.12 75 / 10%)',
                background: revealedIndex >= i ? `${n.color}08` : 'transparent',
              }}
              onClick={() => setRevealedIndex(revealedIndex === i ? i - 1 : i)}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 * i }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
            >
              <span className="text-[10px] font-semibold" style={{ color: n.color }}>
                {n.sephirah}
              </span>
              {revealedIndex >= i ? (
                <motion.span
                  className="text-[9px] text-foreground mt-0.5 font-medium"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {n.godName}
                </motion.span>
              ) : (
                <span className="text-[9px] text-muted-foreground/50 mt-0.5">? ? ?</span>
              )}
            </motion.button>
          ))}
        </div>
        <div className="flex gap-2 mt-3">
          <Button
            variant="outline"
            size="sm"
            className="text-xs h-7"
            onClick={() => setRevealedIndex(SEPHIROTH.length - 1)}
            type="button"
          >
            Tout révéler
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs h-7"
            onClick={() => setRevealedIndex(-1)}
            type="button"
          >
            Masquer
          </Button>
        </div>
      </div>
    )
  }

  // ─── Practice Exercise ───────────────────────────────────────────────
  function PracticeExercise({ question, hint }: { question: string; hint: string }) {
    const [showHint, setShowHint] = useState(false)
    return (
      <div className="mt-3 p-3 rounded-lg border border-dashed"
        style={{
          borderColor: 'oklch(0.70 0.12 75 / 20%)',
          background: 'oklch(0.70 0.12 75 / 4%)',
        }}
      >
        <div className="flex items-center gap-1.5 mb-1.5">
          <Target className="size-3.5 text-gold" />
          <span className="text-xs font-semibold text-gold">Exercice</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">{question}</p>
        {!showHint ? (
          <button
            onClick={() => setShowHint(true)}
            className="mt-2 text-[10px] text-gold/70 hover:text-gold transition-colors underline underline-offset-2"
            type="button"
          >
            Voir l&apos;indice
          </button>
        ) : (
          <motion.p
            className="mt-2 text-[11px] text-muted-foreground/80 italic"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
          >
            💡 {hint}
          </motion.p>
        )}
      </div>
    )
  }

  // ─── Mnemotechnic data ───────────────────────────────────────────────
  const techniques = [
    {
      id: 'elements-sephirah',
      icon: CircleDot,
      title: 'Les 5 éléments d\'une séphirah',
      subtitle: 'NAPVS — Nom, Archange, Planète, Vertu, Symbole',
      color: '#FADA5E',
      content: (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground leading-relaxed">
            Chaque séphirah possède <strong className="text-foreground">5 éléments fondamentaux</strong> qui la définissent.
            Mémorisez l&apos;acronyme <Badge variant="outline" className="mx-1 text-xs font-mono">NAPVS</Badge> :
            <strong className="text-foreground"> N</strong>om divin, <strong className="text-foreground">A</strong>rchange,
            <strong className="text-foreground"> P</strong>lanète, <strong className="text-foreground">V</strong>ertu,
            <strong className="text-foreground"> S</strong>ymbole.
          </p>
          <p className="text-sm text-muted-foreground">
            Imaginez <strong className="text-foreground">5 cercles concentriques</strong> : au centre le Nom divin (le plus sacré),
            puis l&apos;Archange, la Planète, la Vertu et le Symbole à la périphérie.
            Plus on s&apos;approche du centre, plus l&apos;élément est spirituel.
          </p>
          <ConcentricCirclesDiagram sephirahName="Tiphéreth" />
          <p className="text-xs text-muted-foreground/70 italic text-center">
            Exemple avec Tiphéreth : Eloha vaDaath → Mikhaël → Soleil → Harmonie → Panacée
          </p>
          <PracticeExercise
            question="Nommez les 5 éléments de Hessed sans regarder. Quel est l'acronyme qui vous aide ?"
            hint="NAPVS : Nom (El), Archange (Tsadkiel), Planète (Jupiter), Vertu (Grâce/Amour), Symbole (Couronne/Tiare)"
          />
        </div>
      ),
    },
    {
      id: 'dix-sephiroth',
      icon: TreePine,
      title: 'Les 10 Séphiroth en ordre',
      subtitle: 'Du sommet de la tête aux pieds — KHB HGT NHIM',
      color: '#FFFFFF',
      content: (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground leading-relaxed">
            Pour retenir les 10 séphiroth dans l&apos;ordre, associez chacune à une
            <strong className="text-foreground"> partie du corps</strong>, de la tête aux pieds.
            La tradition kabbalistique utilise l&apos;abréviation <Badge variant="outline" className="mx-1 text-xs font-mono">KHB HGT NHIM</Badge> :
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
            {[
              ['K', 'Kéther', 'Tête (couronne)'],
              ['H', 'Hohmah', 'Œil droit'],
              ['B', 'Binah', 'Œil gauche'],
              ['H', 'Hessed', 'Bras droit'],
              ['G', 'Gébourah', 'Bras gauche'],
              ['T', 'Tiphéreth', 'Cœur'],
              ['N', 'Netsah', 'Jambe droite'],
              ['H', 'Hod', 'Jambe gauche'],
              ['I', 'Iésod', 'Fondement'],
              ['M', 'Malhouth', 'Pieds'],
            ].map(([letter, name, body], i) => {
              const s = SEPHIROTH[i]
              return (
                <motion.div
                  key={name}
                  className="flex items-center gap-2 py-0.5"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * i }}
                >
                  <span className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0"
                    style={{ backgroundColor: `${s.color}18`, color: s.color, border: `1px solid ${s.color}30` }}
                  >
                    {letter}
                  </span>
                  <span className="font-medium" style={{ color: s.color }}>{name}</span>
                  <span className="text-muted-foreground/60">→ {body}</span>
                </motion.div>
              )
            })}
          </div>
          <BodyDiagram />
          <PracticeExercise
            question="En partant de la tête, nommez les 10 séphiroth dans l'ordre en touchant chaque partie du corps correspondante."
            hint="Kéther (tête) → Hohmah (œil droit) → Binah (œil gauche) → Hessed (bras droit) → Gébourah (bras gauche) → Tiphéreth (cœur) → Netsah (jambe droite) → Hod (jambe gauche) → Iésod (fondement) → Malhouth (pieds)"
          />
        </div>
      ),
    },
    {
      id: 'choeurs-angeliques',
      icon: Feather,
      title: 'Les 9 chœurs angéliques',
      subtitle: '3 triades — La descente de la lumière',
      color: '#8DA9C4',
      content: (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground leading-relaxed">
            Les 9 chœurs angéliques se répartissent en <strong className="text-foreground">3 triades</strong>,
            suivant la descente de la lumière divine :
          </p>
          <div className="space-y-3">
            {[
              { triad: 'Divine', choirs: ['Séraphins', 'Chérubins', 'Trônes'], color: '#FFFFFF', meaning: 'Contemplation pure' },
              { triad: 'Créatrice', choirs: ['Dominations', 'Vertus', 'Puissances'], color: '#4A90D9', meaning: 'Organisation du cosmos' },
              { triad: 'Formatrice', choirs: ['Principautés', 'Archanges', 'Anges'], color: '#50C878', meaning: 'Exécution dans les mondes' },
            ].map((t, ti) => (
              <motion.div
                key={t.triad}
                className="p-3 rounded-lg border"
                style={{
                  borderColor: `${t.color}20`,
                  background: `${t.color}06`,
                }}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 * ti }}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-xs font-bold" style={{ color: t.color }}>
                    Triade {t.triad}
                  </span>
                  <span className="text-[10px] text-muted-foreground/60">— {t.meaning}</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {t.choirs.map((c, ci) => (
                    <span key={c} className="flex items-center gap-1">
                      {ci > 0 && <ArrowRight className="size-3 text-muted-foreground/30" />}
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0"
                        style={{ borderColor: `${t.color}30`, color: t.color }}
                      >
                        {c}
                      </Badge>
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
          <AngelicTriadDiagram />
          <p className="text-xs text-muted-foreground/70 italic text-center">
            Phrase mnémotechnique : <strong>S</strong>éraphins <strong>C</strong>hérubins <strong>P</strong>arrots (Trônes) ·
            <strong> D</strong>ominations <strong>V</strong>ertus <strong>P</strong>uissances ·
            <strong> P</strong>rincipautés <strong>A</strong>rchanges <strong>A</strong>nges
          </p>
          <PracticeExercise
            question="Récitez les 9 chœurs en les groupant par triade. Quel chœur appartient à la triade créatrice ?"
            hint="La triade créatrice comprend : Dominations, Vertus, Puissances. Elles organisent le cosmos entre le monde divin et le monde de la formation."
          />
        </div>
      ),
    },
    {
      id: 'quatre-mondes',
      icon: Layers,
      title: 'Les 4 Mondes',
      subtitle: 'ABIA — De l\'émanation à l\'action',
      color: '#4A90D9',
      content: (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground leading-relaxed">
            L&apos;univers se déploie en <strong className="text-foreground">4 mondes</strong> descendants,
            du plus spirituel au plus matériel. Retenez l&apos;acronyme <Badge variant="outline" className="mx-1 text-xs font-mono">ABIA</Badge> :
          </p>
          <div className="space-y-2">
            {[
              { letter: 'A', name: 'Atsilouth', meaning: 'Émanation', soul: 'Neschamah (Esprit)', sephiroth: 'Kéther, Hohmah, Binah', color: '#FFFFFF', icon: '✦' },
              { letter: 'B', name: 'Briah', meaning: 'Création', soul: 'Rouah (Intellect)', sephiroth: 'Hessed, Gébourah, Tiphéreth', color: '#4A90D9', icon: '✧' },
              { letter: 'I', name: 'Iétsirah', meaning: 'Formation', soul: 'Néphesch (Cœur)', sephiroth: 'Netsah, Hod, Iésod', color: '#50C878', icon: '◇' },
              { letter: 'A', name: 'Assiah', meaning: 'Action', soul: 'Gouph (Corps)', sephiroth: 'Malhouth', color: '#8B4513', icon: '◆' },
            ].map((w, i) => (
              <motion.div
                key={w.name}
                className="flex items-center gap-3 p-2.5 rounded-lg border"
                style={{
                  borderColor: `${w.color}20`,
                  background: `${w.color}06`,
                }}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 * i }}
              >
                <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0"
                  style={{ backgroundColor: `${w.color}15`, color: w.color, border: `1.5px solid ${w.color}30` }}
                >
                  {w.letter}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold" style={{ color: w.color }}>{w.name}</span>
                    <span className="text-[10px] text-muted-foreground/60">— {w.meaning}</span>
                  </div>
                  <div className="text-[10px] text-muted-foreground/50 mt-0.5">
                    Séphiroth : {w.sephiroth} · Âme : {w.soul}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          <WorldsLadderDiagram />
          <p className="text-xs text-muted-foreground/70 italic text-center">
            Astuce : pensez à « A.B.I.A. » comme les 4 marches descendantes de l&apos;échelle cosmique,
            de l&apos;Esprit pur jusqu&apos;au Corps matériel.
          </p>
          <PracticeExercise
            question="Quel monde correspond à la Formation ? Et quelles séphiroth lui appartiennent ?"
            hint="Iétsirah (Formation) contient Netsah, Hod et Iésod. Son âme est le Néphesch (Cœur)."
          />
        </div>
      ),
    },
    {
      id: 'noms-divins',
      icon: Lamp,
      title: 'Les Noms Divins',
      subtitle: 'Le palais de mémoire de l\'Arbre',
      color: '#FADA5E',
      content: (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground leading-relaxed">
            La technique du <strong className="text-foreground">palais de mémoire</strong> consiste à
            imaginer que vous marchez sur l&apos;Arbre de Vie. À chaque station (séphirah), vous prononcez
            le Nom divin et vous l&apos;associez à la <strong className="text-foreground">couleur</strong> de
            la séphirah et à sa <strong className="text-foreground">signification</strong>.
          </p>
          <p className="text-sm text-muted-foreground">
            Par exemple, en arrivant à <strong className="text-foreground">Tiphéreth</strong> (couleur or),
            vous dites <em>&quot;Eloha vaDaath&quot;</em> en visualisant une lumière dorée au cœur.
          </p>
          <DivineNamesWalkthrough />
          <PracticeExercise
            question="Parcourez mentalement l'Arbre du haut en bas. À chaque séphirah, nommez le Nom divin et sa signification."
            hint="Kéther: Ehiéh (Je suis) → Hohmah: Iah → Binah: Jéhovah → Hessed: El → Gébourah: Elohim Gibor → Tiphéreth: Eloha vaDaath → Netsah: Jéhovah Tsébaoth → Hod: Elohim Tsébaoth → Iésod: Chadaï El Haï → Malhouth: Adonaï Méleh"
          />
        </div>
      ),
    },
    {
      id: 'trois-piliers',
      icon: Pilcrow,
      title: 'Les 3 Piliers',
      subtitle: 'Boaz (Rigueur) · Équilibre · Yakîn (Clémence)',
      color: '#9370DB',
      content: (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground leading-relaxed">
            L&apos;Arbre se divise en <strong className="text-foreground">3 piliers verticaux</strong>,
            comme les 3 colonnes d&apos;un temple :
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { name: 'Boaz', side: 'Gauche', meaning: 'Rigueur', principle: 'Passif, féminin', color: '#3D3D6B', sephiroth: 'Binah, Gébourah, Hod' },
              { name: 'Central', side: 'Centre', meaning: 'Équilibre', principle: 'Harmonie', color: '#FADA5E', sephiroth: 'Kéther, Tiphéreth, Iésod, Malhouth' },
              { name: 'Yakîn', side: 'Droit', meaning: 'Clémence', principle: 'Actif, masculin', color: '#4A90D9', sephiroth: 'Hohmah, Hessed, Netsah' },
            ].map((p, i) => (
              <motion.div
                key={p.name}
                className="p-3 rounded-lg border text-center"
                style={{
                  borderColor: `${p.color}25`,
                  background: `${p.color}06`,
                }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 * i }}
              >
                <div className="w-8 h-8 rounded-full mx-auto mb-2 flex items-center justify-center"
                  style={{ backgroundColor: `${p.color}15`, border: `1.5px solid ${p.color}40` }}
                >
                  <span className="text-sm" style={{ color: p.color }}>{p.name === 'Boaz' ? '⬅' : p.name === 'Yakîn' ? '➡' : '⬆'}</span>
                </div>
                <p className="text-xs font-bold" style={{ color: p.color }}>{p.name}</p>
                <p className="text-[10px] text-muted-foreground/60 mt-0.5">{p.meaning}</p>
                <p className="text-[10px] text-muted-foreground/45 mt-1">{p.sephiroth}</p>
              </motion.div>
            ))}
          </div>
          <PillarsDiagram />
          <PracticeExercise
            question="Quelles séphiroth appartiennent au pilier de la Clémence (Yakîn) ? Et au pilier de la Rigueur (Boaz) ?"
            hint="Yakîn (Clémence, droite) : Hohmah, Hessed, Netsah. Boaz (Rigueur, gauche) : Binah, Gébourah, Hod. Le pilier central porte : Kéther, Tiphéreth, Iésod, Malhouth."
          />
        </div>
      ),
    },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="overflow-hidden border-0"
        style={{
          background: 'linear-gradient(145deg, oklch(0.70 0.15 75 / 5%), oklch(0.55 0.14 280 / 4%), oklch(0.97 0.008 80 / 80%))',
        }}
      >
        <CardContent className="p-0">
          {/* Header */}
          <div className="relative px-5 pt-5 pb-3">
            <div className="absolute top-0 left-0 right-0 h-1"
              style={{ background: 'linear-gradient(90deg, oklch(0.70 0.15 75 / 40%), oklch(0.55 0.14 280 / 30%), oklch(0.70 0.15 75 / 40%))' }}
            />
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center size-10 rounded-xl"
                style={{
                  background: 'linear-gradient(135deg, oklch(0.70 0.15 75 / 15%), oklch(0.55 0.14 280 / 10%))',
                  border: '1.5px solid oklch(0.70 0.15 75 / 25%)',
                }}
              >
                <Brain className="size-5 text-gold" />
              </div>
              <div>
                <h2 className="text-lg font-serif font-bold gradient-text">
                  Méthodes mnémotechniques
                </h2>
                <p className="text-xs text-muted-foreground">
                  Techniques pour mémoriser les correspondances kabbalistiques
                </p>
              </div>
            </div>
          </div>

          {/* Accordion sections */}
          <div className="px-4 pb-4">
            <Accordion type="multiple" className="w-full">
              {techniques.map((tech, i) => {
                const Icon = tech.icon
                return (
                  <AccordionItem key={tech.id} value={tech.id}
                    className="border-b-0 mb-1.5 rounded-lg overflow-hidden"
                    style={{
                      borderLeft: `3px solid ${tech.color}40`,
                      background: `${tech.color}04`,
                    }}
                  >
                    <AccordionTrigger className="py-3 px-3 hover:no-underline hover:bg-black/[0.02] transition-colors">
                      <div className="flex items-center gap-2.5 text-left">
                        <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: `${tech.color}12`,
                            border: `1px solid ${tech.color}25`,
                          }}
                        >
                          <Icon className="size-3.5" style={{ color: tech.color }} />
                        </span>
                        <div>
                          <span className="text-sm font-semibold text-foreground">{tech.title}</span>
                          <span className="block text-[10px] text-muted-foreground/70 mt-0.5">{tech.subtitle}</span>
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-3 pb-3">
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.3 }}
                      >
                        {tech.content}
                      </motion.div>
                    </AccordionContent>
                  </AccordionItem>
                )
              })}
            </Accordion>
          </div>
        </CardContent>
      </Card>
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

        const data = await safeResJson<{ chapters?: Chapter[]; progress?: ProgressEntry[]; challenges?: { challenges?: Challenge[]; date?: string } }>(res)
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
      const data = await safeResJson<{ quizzes?: Array<{ id: number; question: string; options: string; correctAnswer: number; explanation: string }> }>(res)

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
        setProgressData(await safeResJson<ProgressEntry[]>(progressRes))
      }
      if (userRes.ok) {
        const userData = await safeResJson<{ user?: { totalPoints?: number } }>(userRes)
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
        const errData = await safeResJson<{ error?: string }>(res).catch(() => ({ error: 'Erreur lors de la réclamation' }))
        throw new Error(errData.error || 'Erreur lors de la réclamation')
      }

      const data = await safeResJson<{ pointsAwarded: number }>(res)
      toast.success(`+${data.pointsAwarded} points gagnés !`)

      const [challengesRes, userRes] = await Promise.all([
        fetch('/api/challenges'),
        fetch('/api/user'),
      ])
      if (challengesRes.ok) {
        const challengesData = await safeResJson<{ challenges?: Challenge[] }>(challengesRes)
        setChallenges(challengesData.challenges || [])
      }
      if (userRes.ok) {
        const userData = await safeResJson<{ user?: { totalPoints?: number } }>(userRes)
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

      {/* Mnemotechnic Methods Section */}
      <div className="mb-6">
        <MnemotechnicSection />
      </div>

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
