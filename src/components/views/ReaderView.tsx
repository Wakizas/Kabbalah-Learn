'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
// Client-side only DOMPurify — avoids jsdom SSR crash with Turbopack
let DOMPurify: typeof import('dompurify')['default'] | null = null

async function loadDOMPurify() {
  if (DOMPurify) return DOMPurify
  if (typeof window !== 'undefined') {
    const mod = await import('dompurify')
    DOMPurify = mod.default
    return DOMPurify
  }
  return null
}

function simpleSanitize(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\s*on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
}

function sanitizeHtml(html: string): string {
  if (DOMPurify) {
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: [
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'p', 'br', 'hr',
        'strong', 'em', 'b', 'i', 'u', 'small',
        'ul', 'ol', 'li',
        'blockquote', 'pre', 'code',
        'a', 'img',
        'table', 'thead', 'tbody', 'tr', 'th', 'td',
        'div', 'span',
        'sup', 'sub', 'abbr',
      ],
      ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class', 'id', 'target', 'rel'],
    })
  }
  return simpleSanitize(html)
}
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  Copy,
  Loader2,
  Menu,
  Save,
  Sparkles,
  StickyNote,
  PanelLeft,
  GraduationCap,
  ArrowRight,
  ArrowUp,
  PenLine,
  Crown,
  Heart,
  Sword,
  Sun,
  Eye,
  Flame,
  Moon,
  TreePine,
  Shield,
  LucideIcon,
  Lightbulb,
  MessageCircle,
  Palette,
  Gem,
  Compass,
  Scale,
  Star,
  Globe,
} from 'lucide-react'
import { toast } from 'sonner'
import { safeResJson } from '@/lib/safe-fetch'

// ─── Types ──────────────────────────────────────────────────────────────────

interface ChapterChild {
  id: number
  number: string
  title: string
  content: string
  parentId: number | null
  order: number
}

interface Chapter {
  id: number
  number: string
  title: string
  content: string
  parentId: number | null
  order: number
  children: ChapterChild[]
  _count?: { quizzes: number }
}

interface ProgressItem {
  id: string
  chapterId: number
  isRead: boolean
  notes: string | null
  lastReadAt: string | null
}

interface FlatChapter {
  id: number
  number: string
  title: string
  order: number
  parentId: number | null
}

function flattenChapters(chapters: Chapter[]): FlatChapter[] {
  const flat: FlatChapter[] = []
  for (const ch of chapters) {
    flat.push({ id: ch.id, number: ch.number, title: ch.title, order: ch.order, parentId: ch.parentId })
    if (ch.children) {
      for (const child of ch.children) {
        flat.push({ id: child.id, number: child.number, title: child.title, order: child.order, parentId: child.parentId })
      }
    }
  }
  return flat.sort((a, b) => a.order - b.order)
}

// ─── Sephirah Color Mapping ────────────────────────────────────────────────

function getChapterSephirahColor(title: string): string {
  const t = title.toLowerCase()
  if (t.includes('kéther') || t.includes('kether')) return '#FFFFFF'
  if (t.includes('hohmah') || t.includes('hokhmah') || t.includes('sagesse')) return '#8DA9C4'
  if (t.includes('binah') || t.includes('intelligence')) return '#3D3D6B'
  if (t.includes('hessed') || t.includes('grâce')) return '#4A90D9'
  if (t.includes('gebourah') || t.includes('force') || t.includes('rigueur')) return '#C41E3A'
  if (t.includes('tiphreth') || t.includes('beauté')) return '#FADA5E'
  if (t.includes('netsah') || t.includes('victoire')) return '#50C878'
  if (t.includes('hod') || t.includes('gloire')) return '#FF8C00'
  if (t.includes('iesod') || t.includes('fondement')) return '#9370DB'
  if (t.includes('malhouth') || t.includes('royaume')) return '#8B4513'
  if (t.includes('arbre') && t.includes('vie') || t.includes('arbre séphirotique')) return '#FADA5E'
  if (t.includes('daath') || t.includes('savoir') || t.includes('connaissance')) return '#A0A0A0'
  if (t.includes('pilier') || t.includes('colonne')) return '#D4AF37'
  if (t.includes('monde') || t.includes('olam')) return '#6B8E23'
  return '#D4AF37'
}

// ─── Sephirah Icon Component ─────────────────────────────────────────────────

function SephirahIcon({ title, className, style }: { title: string; className?: string; style?: React.CSSProperties }) {
  const t = title.toLowerCase()
  if (t.includes('kéther') || t.includes('kether')) return <Crown className={className} style={style} />
  if (t.includes('hohmah') || t.includes('hokhmah') || t.includes('sagesse')) return <Eye className={className} style={style} />
  if (t.includes('binah') || t.includes('intelligence')) return <Moon className={className} style={style} />
  if (t.includes('hessed') || t.includes('grâce')) return <Heart className={className} style={style} />
  if (t.includes('gebourah') || t.includes('force') || t.includes('rigueur')) return <Sword className={className} style={style} />
  if (t.includes('tiphreth') || t.includes('beauté')) return <Sun className={className} style={style} />
  if (t.includes('netsah') || t.includes('victoire')) return <Flame className={className} style={style} />
  if (t.includes('hod') || t.includes('gloire')) return <Star className={className} style={style} />
  if (t.includes('iesod') || t.includes('fondement')) return <Gem className={className} style={style} />
  if (t.includes('malhouth') || t.includes('royaume')) return <Shield className={className} style={style} />
  if (t.includes('arbre') && t.includes('vie') || t.includes('arbre séphirotique')) return <TreePine className={className} style={style} />
  if (t.includes('daath') || t.includes('savoir') || t.includes('connaissance')) return <Compass className={className} style={style} />
  if (t.includes('pilier') || t.includes('colonne')) return <Scale className={className} style={style} />
  if (t.includes('monde') || t.includes('olam')) return <Globe className={className} style={style} />
  return <Sparkles className={className} style={style} />
}

// ─── Sephirah Hebrew Letter Mapping ─────────────────────────────────────────

function getChapterHebrewLetter(title: string): string {
  const t = title.toLowerCase()
  if (t.includes('kéther') || t.includes('kether')) return 'כ'
  if (t.includes('hohmah') || t.includes('hokhmah') || t.includes('sagesse')) return 'י'
  if (t.includes('binah') || t.includes('intelligence')) return 'ה'
  if (t.includes('hessed') || t.includes('grâce')) return 'ד'
  if (t.includes('gebourah') || t.includes('force') || t.includes('rigueur')) return 'ג'
  if (t.includes('tiphreth') || t.includes('beauté')) return 'ו'
  if (t.includes('netsah') || t.includes('victoire')) return 'נ'
  if (t.includes('hod') || t.includes('gloire')) return 'ה'
  if (t.includes('iesod') || t.includes('fondement')) return 'י'
  if (t.includes('malhouth') || t.includes('royaume')) return 'מ'
  if (t.includes('arbre') && t.includes('vie') || t.includes('arbre séphirotique')) return 'ע'
  if (t.includes('daath') || t.includes('savoir') || t.includes('connaissance')) return 'ד'
  if (t.includes('pilier') || t.includes('colonne')) return 'ס'
  if (t.includes('monde') || t.includes('olam')) return 'ם'
  return 'א'
}

// ─── Decorative SVG Ornaments (as inline SVG strings for DOM insertion) ─────

const SVG_ORNAMENTS = [
  `<svg width="50" height="50" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg"><line x1="25" y1="4" x2="25" y2="46" stroke="currentColor" stroke-width="0.8" opacity="0.5"/><line x1="12" y1="8" x2="38" y2="8" stroke="currentColor" stroke-width="0.6" opacity="0.4"/><line x1="8" y1="25" x2="42" y2="25" stroke="currentColor" stroke-width="0.6" opacity="0.4"/><line x1="14" y1="42" x2="36" y2="42" stroke="currentColor" stroke-width="0.6" opacity="0.4"/><circle cx="25" cy="8" r="2.2" fill="currentColor" opacity="0.6"/><circle cx="14" cy="16" r="1.8" fill="currentColor" opacity="0.45"/><circle cx="36" cy="16" r="1.8" fill="currentColor" opacity="0.45"/><circle cx="10" cy="25" r="1.8" fill="currentColor" opacity="0.45"/><circle cx="25" cy="25" r="2" fill="currentColor" opacity="0.55"/><circle cx="40" cy="25" r="1.8" fill="currentColor" opacity="0.45"/><circle cx="16" cy="34" r="1.5" fill="currentColor" opacity="0.4"/><circle cx="34" cy="34" r="1.5" fill="currentColor" opacity="0.4"/><circle cx="25" cy="34" r="1.6" fill="currentColor" opacity="0.45"/><circle cx="25" cy="44" r="2" fill="currentColor" opacity="0.5"/><line x1="25" y1="8" x2="14" y2="16" stroke="currentColor" stroke-width="0.4" opacity="0.3"/><line x1="25" y1="8" x2="36" y2="16" stroke="currentColor" stroke-width="0.4" opacity="0.3"/><line x1="14" y1="16" x2="10" y2="25" stroke="currentColor" stroke-width="0.4" opacity="0.3"/><line x1="36" y1="16" x2="40" y2="25" stroke="currentColor" stroke-width="0.4" opacity="0.3"/><line x1="10" y1="25" x2="16" y2="34" stroke="currentColor" stroke-width="0.4" opacity="0.3"/><line x1="40" y1="25" x2="34" y2="34" stroke="currentColor" stroke-width="0.4" opacity="0.3"/><line x1="25" y1="34" x2="25" y2="44" stroke="currentColor" stroke-width="0.4" opacity="0.3"/></svg>`,
  `<svg width="46" height="46" viewBox="0 0 46 46" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="23" cy="23" r="18" fill="currentColor" opacity="0.06"/><polygon points="23,4 42,36 4,36" stroke="currentColor" stroke-width="0.8" fill="none" opacity="0.5"/><polygon points="23,42 4,10 42,10" stroke="currentColor" stroke-width="0.8" fill="none" opacity="0.5"/><circle cx="23" cy="23" r="3" fill="currentColor" opacity="0.35"/><circle cx="23" cy="23" r="1.5" fill="currentColor" opacity="0.6"/></svg>`,
  `<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="10" stroke="currentColor" stroke-width="0.6" fill="none" opacity="0.4"/><circle cx="24" cy="14" r="10" stroke="currentColor" stroke-width="0.6" fill="none" opacity="0.3"/><circle cx="24" cy="34" r="10" stroke="currentColor" stroke-width="0.6" fill="none" opacity="0.3"/><circle cx="32.66" cy="19" r="10" stroke="currentColor" stroke-width="0.6" fill="none" opacity="0.3"/><circle cx="15.34" cy="19" r="10" stroke="currentColor" stroke-width="0.6" fill="none" opacity="0.3"/><circle cx="32.66" cy="29" r="10" stroke="currentColor" stroke-width="0.6" fill="none" opacity="0.3"/><circle cx="15.34" cy="29" r="10" stroke="currentColor" stroke-width="0.6" fill="none" opacity="0.3"/><circle cx="24" cy="24" r="1.5" fill="currentColor" opacity="0.5"/></svg>`,
  `<svg width="40" height="50" viewBox="0 0 40 50" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="2" width="36" height="46" rx="4" stroke="currentColor" stroke-width="0.5" fill="none" opacity="0.2"/><text x="20" y="36" text-anchor="middle" font-family="serif" font-size="28" fill="currentColor" opacity="0.55">ש</text><circle cx="10" cy="8" r="1" fill="currentColor" opacity="0.3"/><circle cx="20" cy="6" r="1" fill="currentColor" opacity="0.3"/><circle cx="30" cy="8" r="1" fill="currentColor" opacity="0.3"/></svg>`,
]

// ─── Reflective Questions by Theme ──────────────────────────────────────────

const REFLECTIVE_QUESTIONS = [
  'Comment cette enseignement résonne-t-il avec votre expérience personnelle ?',
  'Quel lien pouvez-vous établir avec les autres séphirot ?',
  'Quelle transformation intérieure ce savoir pourrait-il inspirer ?',
  'Comment cette sagesse s\'incarne-t-elle dans votre quotidien ?',
  'Quel paradoxe ou tension cette notion soulève-t-elle ?',
  'En quoi cette idée éclaire-t-elle votre compréhension du divin ?',
  'Quelle question cette lecture fait-elle naître en vous ?',
  'Comment passer de la compréhension intellectuelle à l\'expérience vécue ?',
]

// ─── Mobile TOC Component ───────────────────────────────────────────────────

function MobileTOC({
  chapters,
  readChapterIds,
  selectedChapterId,
  onSelect,
  open,
  onOpenChange,
}: {
  chapters: Chapter[]
  readChapterIds: number[]
  selectedChapterId: number | null
  onSelect: (id: number) => void
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [collapsedGroups, setCollapsedGroups] = useState<Set<number>>(new Set())

  const isGroupOpen = (id: number) => !collapsedGroups.has(id)

  const toggleGroup = (id: number) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleSelect = (id: number) => {
    onSelect(id)
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[300px] p-0">
        <SheetHeader className="px-4 pt-4 pb-2 border-b border-border/30">
          <SheetTitle className="font-serif text-gold flex items-center gap-2">
            <BookOpen className="size-4" />
            Sommaire
          </SheetTitle>
        </SheetHeader>
        <ScrollArea className="flex-1 h-[calc(100vh-4rem)]">
          <div className="p-2 space-y-0.5">
            {chapters.map((chapter) => {
              const hasChildren = chapter.children && chapter.children.length > 0
              const isOpen = isGroupOpen(chapter.id)
              const isRead = readChapterIds.includes(chapter.id)
              const isSelected = selectedChapterId === chapter.id

              if (hasChildren) {
                return (
                  <div key={chapter.id}>
                    <button
                      onClick={() => toggleGroup(chapter.id)}
                      className={`flex items-center gap-2 w-full px-3 py-2.5 rounded-lg text-sm transition-all
                        ${isSelected
                          ? 'bg-gold/10 text-gold font-medium'
                          : 'text-foreground/80 hover:bg-accent'
                        }`}
                    >
                      <ChevronDown
                        className={`size-3.5 shrink-0 transition-transform text-muted-foreground
                          ${isOpen ? 'rotate-0' : '-rotate-90'}`}
                      />
                      <span className="flex-1 text-left truncate">
                        <span className="text-gold/60 mr-1.5 font-mono text-xs">
                          {chapter.number}
                        </span>
                        {chapter.title}
                      </span>
                      {isRead && <Check className="size-3.5 text-emerald-500 shrink-0" />}
                    </button>
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="ml-4 pl-3 border-l-2 border-gold/15 space-y-0.5 mt-0.5 mb-1">
                            {chapter.children.map((child) => {
                              const childIsRead = readChapterIds.includes(child.id)
                              const childIsSelected = selectedChapterId === child.id
                              return (
                                <button
                                  key={child.id}
                                  onClick={() => handleSelect(child.id)}
                                  className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs transition-all
                                    ${childIsSelected
                                      ? 'bg-gold/10 text-gold font-medium'
                                      : 'text-foreground/70 hover:bg-accent'
                                    }`}
                                >
                                  <span className="flex-1 text-left truncate">
                                    <span className="text-gold/50 mr-1 font-mono">
                                      {child.number}
                                    </span>
                                    {child.title}
                                  </span>
                                  {childIsRead && (
                                    <Check className="size-3 text-emerald-500 shrink-0" />
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              }

              return (
                <button
                  key={chapter.id}
                  onClick={() => handleSelect(chapter.id)}
                  className={`flex items-center gap-2 w-full px-3 py-2.5 rounded-lg text-sm transition-all
                    ${isSelected
                      ? 'bg-gold/10 text-gold font-medium'
                      : 'text-foreground/80 hover:bg-accent'
                    }`}
                >
                  <span className="flex-1 text-left truncate">
                    <span className="text-gold/60 mr-1.5 font-mono text-xs">
                      {chapter.number}
                    </span>
                    {chapter.title}
                  </span>
                  {isRead && <Check className="size-3.5 text-emerald-500 shrink-0" />}
                </button>
              )
            })}
          </div>
        </ScrollArea>
        <div className="px-4 py-2 border-t border-border/30 text-[10px] text-muted-foreground">
          {flattenChapters(chapters).length} chapitres · {readChapterIds.length} lus
        </div>
      </SheetContent>
    </Sheet>
  )
}

// ─── Ornamental Divider ──────────────────────────────────────────────────────

function OrnamentalDivider() {
  return (
    <div className="flex items-center justify-center gap-3 my-10">
      <div className="h-px flex-1" style={{ background: 'linear-gradient(to right, transparent, oklch(0.70 0.12 75 / 30%), oklch(0.55 0.14 280 / 20%))' }} />
      <div className="flex items-center gap-2 text-gold/30">
        <span className="text-[7px] animate-float" style={{ animationDelay: '0s' }}>✦</span>
        <span className="text-base animate-float" style={{ animationDelay: '0.5s' }}>⟡</span>
        <span className="text-[7px] animate-float" style={{ animationDelay: '1s' }}>✦</span>
      </div>
      <div className="h-px flex-1" style={{ background: 'linear-gradient(to left, transparent, oklch(0.70 0.12 75 / 30%), oklch(0.55 0.14 280 / 20%))' }} />
    </div>
  )
}

// ─── Floating Decoration Component ───────────────────────────────────────────

function FloatingDecoration({ color, scrollProgress }: { color: string; scrollProgress: number }) {
  const symbols = useMemo(() => [
    { symbol: '✦', x: 8, y: 15, size: 14, duration: 12, delay: 0 },
    { symbol: '⟡', x: 88, y: 25, size: 18, duration: 16, delay: 2 },
    { symbol: '◇', x: 5, y: 55, size: 12, duration: 14, delay: 4 },
    { symbol: '✧', x: 92, y: 65, size: 16, duration: 18, delay: 1 },
    { symbol: '⊛', x: 10, y: 80, size: 10, duration: 20, delay: 3 },
    { symbol: '✦', x: 85, y: 85, size: 13, duration: 15, delay: 5 },
  ], [])

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {symbols.map((s, i) => (
        <motion.div
          key={i}
          className="absolute select-none"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            color,
            fontSize: `${s.size}px`,
            opacity: 0.04 + (scrollProgress / 100) * 0.04,
          }}
          animate={{
            y: [0, -20, 0],
            rotate: [0, 180, 360],
            opacity: [0.04, 0.08, 0.04],
          }}
          transition={{
            duration: s.duration,
            delay: s.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          {s.symbol}
        </motion.div>
      ))}
    </div>
  )
}

// ─── Animated Background Component ───────────────────────────────────────────

function AnimatedBackground({ color, scrollProgress }: { color: string; scrollProgress: number }) {
  const offsetY = scrollProgress * 0.3

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {/* Top-left gradient orb */}
      <motion.div
        className="absolute -top-32 -left-32 w-96 h-96 rounded-full"
        style={{
          background: `radial-gradient(circle, ${color}06, transparent 70%)`,
        }}
        animate={{
          x: [0, 20, 0],
          y: [0, offsetY * 0.1, 0],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
      />
      {/* Bottom-right gradient orb */}
      <motion.div
        className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full"
        style={{
          background: `radial-gradient(circle, ${color}04, transparent 70%)`,
        }}
        animate={{
          x: [0, -15, 0],
          y: [0, -offsetY * 0.1, 0],
        }}
        transition={{ duration: 25, repeat: Infinity, ease: 'easeInOut' }}
      />
      {/* Center subtle glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full"
        style={{
          background: `radial-gradient(circle, ${color}03, transparent 60%)`,
          opacity: 0.3 + (scrollProgress / 100) * 0.3,
        }}
      />
    </div>
  )
}

// ─── Pull Quote Component ────────────────────────────────────────────────────

function PullQuote({ text, color }: { text: string; color: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="pull-quote my-8 sm:my-10"
      style={
        {
          '--pull-quote-color': color,
        } as React.CSSProperties
      }
    >
      <div className="pull-quote-inner">
        {/* Decorative opening quote */}
        <div className="pull-quote-mark-top" style={{ color }}>❝</div>

        {/* Quote text */}
        <p className="pull-quote-text">{text}</p>

        {/* Decorative closing quote */}
        <div className="pull-quote-mark-bottom" style={{ color }}>❞</div>

        {/* Side accent bar */}
        <div className="pull-quote-accent" style={{ background: `linear-gradient(to bottom, ${color}60, ${color}20, transparent)` }} />
      </div>
    </motion.div>
  )
}

// ─── Section Icon Component ──────────────────────────────────────────────────

function SectionIcon({ icon: Icon, color }: { icon: LucideIcon; color: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5, rotate: -30 }}
      whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, type: 'spring', stiffness: 200, damping: 15 }}
      className="section-icon"
      style={{ '--section-icon-color': color } as React.CSSProperties}
    >
      <div
        className="section-icon-bg"
        style={{ background: `radial-gradient(circle, ${color}15, ${color}05)` }}
      />
      <Icon className="section-icon-svg" style={{ color }} />
    </motion.div>
  )
}

// ─── Reflective Pause Card Component ─────────────────────────────────────────

function ReflectivePauseCard({ color, questionIndex }: { color: string; questionIndex: number }) {
  const question = REFLECTIVE_QUESTIONS[questionIndex % REFLECTIVE_QUESTIONS.length]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="reflective-pause-card my-8 sm:my-10"
      style={
        {
          '--reflect-color': color,
          borderColor: `${color}20`,
        } as React.CSSProperties
      }
    >
      {/* Top decorative line */}
      <div className="reflective-pause-top-line" style={{ background: `linear-gradient(to right, transparent, ${color}30, transparent)` }} />

      <div className="flex items-start gap-3 sm:gap-4">
        {/* Icon */}
        <div
          className="shrink-0 size-10 sm:size-12 rounded-xl flex items-center justify-center"
          style={{ background: `${color}10` }}
        >
          <Lightbulb className="size-5 sm:size-6" style={{ color, opacity: 0.7 }} />
        </div>

        <div className="flex-1 min-w-0">
          {/* Label */}
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest" style={{ color, opacity: 0.6 }}>
              Pause réflexive
            </span>
            <div className="h-px flex-1" style={{ background: `linear-gradient(to right, ${color}20, transparent)` }} />
          </div>

          {/* Question */}
          <p className="text-sm sm:text-base italic leading-relaxed" style={{ color: 'var(--foreground)' }}>
            {question}
          </p>
        </div>
      </div>

      {/* Bottom decorative line */}
      <div className="reflective-pause-bottom-line" style={{ background: `linear-gradient(to right, transparent, ${color}30, transparent)` }} />
    </motion.div>
  )
}

// ─── Chapter Illustration Banner ────────────────────────────────────────────

function ChapterIllustration({ title, chapterNumber }: { title: string; chapterNumber: string }) {
  const color = getChapterSephirahColor(title)
  const hebrewLetter = getChapterHebrewLetter(title)
  const t = title.toLowerCase()

  // Determine sephirah-specific SVG pattern
  const renderSephirahIllustration = () => {
    // Kéther - Crown with radiating lines
    if (t.includes('kéther') || t.includes('kether')) {
      return (
        <svg width="240" height="240" viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Radiating lines from center */}
          {Array.from({ length: 24 }).map((_, i) => (
            <line key={`ray-${i}`} x1="120" y1="120" x2={120 + 100 * Math.cos((i * 15 * Math.PI) / 180)} y2={120 + 100 * Math.sin((i * 15 * Math.PI) / 180)} stroke={color} strokeWidth="0.3" opacity="0.3" />
          ))}
          {/* Concentric rings */}
          <circle cx="120" cy="120" r="90" stroke={color} strokeWidth="0.5" opacity="0.25" />
          <circle cx="120" cy="120" r="70" stroke={color} strokeWidth="0.5" opacity="0.2" />
          <circle cx="120" cy="120" r="50" stroke={color} strokeWidth="0.5" opacity="0.15" />
          <circle cx="120" cy="120" r="30" stroke={color} strokeWidth="0.5" opacity="0.1" />
          {/* Crown shape */}
          <path d="M85 105 L95 80 L105 100 L120 70 L135 100 L145 80 L155 105" stroke={color} strokeWidth="1.2" fill="none" opacity="0.5" />
          <line x1="85" y1="105" x2="155" y2="105" stroke={color} strokeWidth="1" opacity="0.4" />
          {/* Center point */}
          <circle cx="120" cy="120" r="5" fill={color} opacity="0.3" />
          <circle cx="120" cy="120" r="2" fill={color} opacity="0.6" />
        </svg>
      )
    }

    // Hessed - Open hands / expanding circles
    if (t.includes('hessed') || t.includes('grâce')) {
      return (
        <svg width="240" height="240" viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Expanding ripples */}
          {[40, 55, 70, 85, 100].map((r, i) => (
            <circle key={r} cx="120" cy="120" r={r} stroke={color} strokeWidth="0.5" opacity={0.1 + i * 0.05} />
          ))}
          {/* Heart shape */}
          <path d="M120 140 C100 120, 70 120, 70 100 C70 80, 90 75, 100 85 C110 95, 120 110, 120 110 C120 110, 130 95, 140 85 C150 75, 170 80, 170 100 C170 120, 140 120, 120 140Z" stroke={color} strokeWidth="0.8" fill={color} fillOpacity="0.06" opacity="0.5" />
          {/* Small radiating dots */}
          {Array.from({ length: 8 }).map((_, i) => {
            const angle = (i * 45 * Math.PI) / 180
            return <circle key={`dot-${i}`} cx={120 + 75 * Math.cos(angle)} cy={120 + 75 * Math.sin(angle)} r="2" fill={color} opacity="0.25" />
          })}
          <circle cx="120" cy="120" r="3" fill={color} opacity="0.4" />
        </svg>
      )
    }

    // Gebourah - Sword / geometric strength
    if (t.includes('gebourah') || t.includes('force') || t.includes('rigueur')) {
      return (
        <svg width="240" height="240" viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Sword shape */}
          <line x1="120" y1="40" x2="120" y2="170" stroke={color} strokeWidth="1.5" opacity="0.35" />
          <line x1="95" y1="105" x2="145" y2="105" stroke={color} strokeWidth="1" opacity="0.3" />
          <polygon points="120,35 115,50 125,50" fill={color} opacity="0.4" />
          <rect x="116" y="165" width="8" height="20" rx="1" stroke={color} strokeWidth="0.5" fill={color} fillOpacity="0.15" opacity="0.4" />
          {/* Angular frame */}
          <polygon points="120,30 200,80 200,160 120,210 40,160 40,80" stroke={color} strokeWidth="0.5" fill="none" opacity="0.15" />
          <polygon points="120,55 175,90 175,150 120,185 65,150 65,90" stroke={color} strokeWidth="0.3" fill="none" opacity="0.1" />
          {/* Corner accents */}
          {[[40, 80], [200, 80], [40, 160], [200, 160]].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="2.5" fill={color} opacity="0.25" />
          ))}
        </svg>
      )
    }

    // Tiphreth - Sun / beauty / harmony
    if (t.includes('tiphreth') || t.includes('beauté')) {
      return (
        <svg width="240" height="240" viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Sun rays */}
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30 * Math.PI) / 180
            return (
              <line key={`ray-${i}`}
                x1={120 + 35 * Math.cos(angle)} y1={120 + 35 * Math.sin(angle)}
                x2={120 + 90 * Math.cos(angle)} y2={120 + 90 * Math.sin(angle)}
                stroke={color} strokeWidth={i % 2 === 0 ? '0.8' : '0.4'} opacity={0.2 + (i % 2) * 0.1}
              />
            )
          })}
          {/* Concentric circles */}
          <circle cx="120" cy="120" r="80" stroke={color} strokeWidth="0.3" opacity="0.12" />
          <circle cx="120" cy="120" r="55" stroke={color} strokeWidth="0.4" opacity="0.15" />
          <circle cx="120" cy="120" r="30" stroke={color} strokeWidth="0.5" opacity="0.2" />
          {/* Center sun */}
          <circle cx="120" cy="120" r="12" fill={color} opacity="0.15" />
          <circle cx="120" cy="120" r="6" fill={color} opacity="0.25" />
          {/* Decorative triangles */}
          <polygon points="120,45 155,100 85,100" stroke={color} strokeWidth="0.3" fill="none" opacity="0.1" />
          <polygon points="120,195 85,140 155,140" stroke={color} strokeWidth="0.3" fill="none" opacity="0.1" />
        </svg>
      )
    }

    // Iesod - Moon / foundation / crescent
    if (t.includes('iesod') || t.includes('fondement')) {
      return (
        <svg width="240" height="240" viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Crescent moon */}
          <path d="M130 55 A65 65 0 1 1 130 185 A50 50 0 1 0 130 55Z" stroke={color} strokeWidth="0.8" fill={color} fillOpacity="0.05" opacity="0.35" />
          {/* Foundation pillar */}
          <rect x="110" y="160" width="20" height="40" stroke={color} strokeWidth="0.5" fill={color} fillOpacity="0.04" opacity="0.3" rx="2" />
          <rect x="100" y="195" width="40" height="6" stroke={color} strokeWidth="0.5" fill={color} fillOpacity="0.06" opacity="0.3" rx="1" />
          {/* Stars */}
          {[{ x: 70, y: 60 }, { x: 175, y: 75 }, { x: 55, y: 130 }, { x: 185, y: 145 }, { x: 90, y: 90 }].map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r="1.5" fill={color} opacity="0.3" />
          ))}
          {/* Orbiting circles */}
          <circle cx="120" cy="120" r="85" stroke={color} strokeWidth="0.3" opacity="0.1" strokeDasharray="4 4" />
          <circle cx="120" cy="120" r="95" stroke={color} strokeWidth="0.2" opacity="0.07" strokeDasharray="2 6" />
        </svg>
      )
    }

    // Malhouth - Crown at bottom / kingdom / earth
    if (t.includes('malhouth') || t.includes('royaume')) {
      return (
        <svg width="240" height="240" viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Downward-pointing triangle (kingdom, receiving) */}
          <polygon points="120,180 60,80 180,80" stroke={color} strokeWidth="0.8" fill="none" opacity="0.25" />
          <polygon points="120,160 80,95 160,95" stroke={color} strokeWidth="0.4" fill={color} fillOpacity="0.04" opacity="0.2" />
          {/* Earth/ground line */}
          <line x1="40" y1="190" x2="200" y2="190" stroke={color} strokeWidth="0.5" opacity="0.2" />
          <line x1="55" y1="200" x2="185" y2="200" stroke={color} strokeWidth="0.3" opacity="0.15" />
          {/* Crown at bottom */}
          <path d="M90 175 L100 165 L110 170 L120 160 L130 170 L140 165 L150 175" stroke={color} strokeWidth="0.8" fill="none" opacity="0.4" />
          {/* Receiving dots */}
          {Array.from({ length: 5 }).map((_, i) => (
            <circle key={i} cx={80 + i * 20} cy={130} r="2" fill={color} opacity="0.2" />
          ))}
        </svg>
      )
    }

    // Default: Tree of Life structure
    return (
      <svg width="240" height="240" viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Central pillar */}
        <line x1="120" y1="20" x2="120" y2="220" stroke={color} strokeWidth="0.6" opacity="0.25" />
        {/* Horizontal levels */}
        <line x1="60" y1="35" x2="180" y2="35" stroke={color} strokeWidth="0.4" opacity="0.15" />
        <line x1="40" y1="120" x2="200" y2="120" stroke={color} strokeWidth="0.4" opacity="0.15" />
        <line x1="65" y1="205" x2="175" y2="205" stroke={color} strokeWidth="0.4" opacity="0.15" />
        {/* Sephiroth circles */}
        <circle cx="120" cy="35" r="10" stroke={color} strokeWidth="0.6" fill={color} fillOpacity="0.05" opacity="0.3" />
        <circle cx="75" cy="75" r="8" stroke={color} strokeWidth="0.5" fill={color} fillOpacity="0.04" opacity="0.25" />
        <circle cx="165" cy="75" r="8" stroke={color} strokeWidth="0.5" fill={color} fillOpacity="0.04" opacity="0.25" />
        <circle cx="50" cy="120" r="8" stroke={color} strokeWidth="0.5" fill={color} fillOpacity="0.04" opacity="0.25" />
        <circle cx="120" cy="120" r="9" stroke={color} strokeWidth="0.6" fill={color} fillOpacity="0.06" opacity="0.3" />
        <circle cx="190" cy="120" r="8" stroke={color} strokeWidth="0.5" fill={color} fillOpacity="0.04" opacity="0.25" />
        <circle cx="75" cy="165" r="7" stroke={color} strokeWidth="0.5" fill={color} fillOpacity="0.04" opacity="0.25" />
        <circle cx="165" cy="165" r="7" stroke={color} strokeWidth="0.5" fill={color} fillOpacity="0.04" opacity="0.25" />
        <circle cx="120" cy="205" r="9" stroke={color} strokeWidth="0.6" fill={color} fillOpacity="0.05" opacity="0.3" />
        {/* Connection lines */}
        {[
          [120, 45, 75, 67], [120, 45, 165, 67],
          [75, 83, 50, 112], [165, 83, 190, 112],
          [50, 128, 75, 158], [190, 128, 165, 158],
          [75, 172, 120, 196], [165, 172, 120, 196],
        ].map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="0.3" opacity="0.15" />
        ))}
      </svg>
    )
  }

  return (
    <div
      className="chapter-illustration"
      style={
        {
          '--illustration-color': color,
          background: `linear-gradient(135deg, ${color}15, ${color}08, transparent, ${color}10)`,
          borderBottom: `2px solid ${color}20`,
        } as React.CSSProperties
      }
    >
      {/* Inner SVG pattern - sephirah-specific */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.12]">
        {renderSephirahIllustration()}
      </div>

      {/* Content overlay */}
      <div className="relative z-10 text-center px-4">
        {/* Hebrew letter */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 0.25, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-4xl mb-1"
          style={{ color, fontFamily: 'serif' }}
        >
          {hebrewLetter}
        </motion.div>

        {/* Chapter number */}
        <div
          className="text-5xl mb-2 opacity-20"
          style={{ color, fontFamily: 'serif' }}
        >
          {chapterNumber}
        </div>

        {/* Sephirah icon */}
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 0.3, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="flex justify-center mb-2"
        >
          <SephirahIcon title={title} className="size-6" style={{ color }} />
        </motion.div>

        <div className="flex items-center justify-center gap-2">
          <div className="h-px w-8" style={{ background: `linear-gradient(to right, transparent, ${color}40)` }} />
          <div
            className="size-2 rounded-full"
            style={{ backgroundColor: color, opacity: 0.5, boxShadow: `0 0 8px ${color}40` }}
          />
          <div className="h-px w-8" style={{ background: `linear-gradient(to left, transparent, ${color}40)` }} />
        </div>
      </div>
    </div>
  )
}

// ─── Main ReaderView Component ──────────────────────────────────────────────

export function ReaderView() {
  const {
    selectedChapterId,
    setSelectedChapterId,
    setActiveView,
    readChapterIds,
    setReadChapterIds,
    addReadChapterId,
    setUserPoints,
    setUserLevel,
    sidebarOpen,
    setSidebarOpen,
  } = useAppStore()

  // State
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [currentChapter, setCurrentChapter] = useState<Chapter | null>(null)
  const [chapterLoading, setChapterLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [notes, setNotes] = useState('')
  const [notesSaving, setNotesSaving] = useState(false)
  const [isRead, setIsRead] = useState(false)
  const [mobileTocOpen, setMobileTocOpen] = useState(false)
  const [progressMap, setProgressMap] = useState<Map<number, ProgressItem>>(new Map())
  const [scrollProgress, setScrollProgress] = useState(0)
  const [showNotes, setShowNotes] = useState(false)
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [citationToolbar, setCitationToolbar] = useState<{ x: number; y: number; text: string } | null>(null)

  // Refs
  const readTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hasMarkedReadRef = useRef(false)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const notesLoadedRef = useRef(false)
  const contentRef = useRef<HTMLDivElement>(null)
  const observerRef = useRef<IntersectionObserver | null>(null)

  // Flat list for prev/next navigation
  const flatChapters = useMemo(() => flattenChapters(chapters), [chapters])

  const currentIndex = useMemo(
    () => flatChapters.findIndex((c) => c.id === selectedChapterId),
    [flatChapters, selectedChapterId]
  )

  const prevChapter = currentIndex > 0 ? flatChapters[currentIndex - 1] : null
  const nextChapter = currentIndex >= 0 && currentIndex < flatChapters.length - 1 ? flatChapters[currentIndex + 1] : null

  const readingProgressPercent = flatChapters.length > 0
    ? Math.round((readChapterIds.length / flatChapters.length) * 100)
    : 0

  // Current chapter sephirah color
  const sephirahColor = currentChapter ? getChapterSephirahColor(currentChapter.title) : '#D4AF37'

  // ─── Fetch all chapters on mount ───────────────────────────────────────
  useEffect(() => {
    async function loadChapters() {
      try {
        const res = await fetch('/api/chapters')
        if (res.ok) {
          const data = await safeResJson<Chapter[]>(res)
          setChapters(data)
        }
      } catch (err) {
        console.error('[ReaderView] Failed to load chapters:', err)
      } finally {
        setInitialLoading(false)
      }
    }
    loadChapters()
  }, [])

  // ─── Fetch progress on mount ───────────────────────────────────────────
  useEffect(() => {
    async function loadProgress() {
      try {
        const res = await fetch('/api/progress')
        if (res.ok) {
          const data: ProgressItem[] = await safeResJson<ProgressItem[]>(res)
          const map = new Map<number, ProgressItem>()
          const readIds: number[] = []
          for (const p of data) {
            map.set(p.chapterId, p)
            if (p.isRead) readIds.push(p.chapterId)
          }
          setProgressMap(map)
          setReadChapterIds(readIds)
        }
      } catch {
        // silently fail
      }
    }
    loadProgress()
  }, [setReadChapterIds])

  // ─── Fetch selected chapter details ────────────────────────────────────
  useEffect(() => {
    if (!selectedChapterId) {
      setCurrentChapter(null)
      return
    }

    let cancelled = false
    async function loadChapter() {
      setChapterLoading(true)
      hasMarkedReadRef.current = false
      notesLoadedRef.current = false
      setScrollProgress(0)
      setShowNotes(false)
      try {
        const res = await fetch(`/api/chapters/${selectedChapterId}`)
        if (res.ok && !cancelled) {
          const data = await safeResJson<Chapter>(res)
          setCurrentChapter(data)
        }
      } catch {
        // silently fail
      } finally {
        if (!cancelled) setChapterLoading(false)
      }
    }
    loadChapter()
    return () => { cancelled = true }
  }, [selectedChapterId])

  // ─── Load notes and read status for current chapter ────────────────────
  useEffect(() => {
    if (!selectedChapterId || notesLoadedRef.current) return
    const progress = progressMap.get(selectedChapterId)
    if (progress) {
      setNotes(progress.notes || '')
      setIsRead(progress.isRead)
    } else {
      setNotes('')
      setIsRead(false)
    }
    notesLoadedRef.current = true
  }, [selectedChapterId, progressMap])

  // ─── Mark as read function ─────────────────────────────────────────────
  const markAsRead = useCallback(async (chapterId: number) => {
    if (hasMarkedReadRef.current) return
    hasMarkedReadRef.current = true

    try {
      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterId, isRead: true }),
      })

      if (res.ok) {
        const data = await safeResJson<{ pointsAwarded?: number }>(res)
        setIsRead(true)
        addReadChapterId(chapterId)

        if (data.pointsAwarded) {
          const userRes = await fetch('/api/user')
          if (userRes.ok) {
            const userData = await safeResJson<{ user: { totalPoints: number; level: string } }>(userRes)
            setUserPoints(userData.user.totalPoints)
            setUserLevel(userData.user.level)
          }
          toast.success('Chapitre lu ! +20 points', {
            description: 'Votre progression a été sauvegardée.',
            icon: <Sparkles className="size-4 text-gold" />,
          })
        } else {
          toast.info('Chapitre déjà lu', {
            description: 'Vous aviez déjà marqué ce chapitre comme lu.',
          })
        }
      }
    } catch {
      // silently fail
    }
  }, [addReadChapterId, setUserPoints, setUserLevel])

  // ─── Auto-read timer (5 seconds) ──────────────────────────────────────
  useEffect(() => {
    if (readTimerRef.current) {
      clearTimeout(readTimerRef.current)
      readTimerRef.current = null
    }

    if (!selectedChapterId || hasMarkedReadRef.current || isRead) return

    readTimerRef.current = setTimeout(() => {
      markAsRead(selectedChapterId)
    }, 5000)

    return () => {
      if (readTimerRef.current) {
        clearTimeout(readTimerRef.current)
        readTimerRef.current = null
      }
    }
  }, [selectedChapterId, isRead, markAsRead])

  // ─── Scroll to top when chapter changes ────────────────────────────────
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [selectedChapterId])

  // ─── Scroll handler with progress tracking ─────────────────────────────
  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current) return

    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current

    if (scrollHeight > clientHeight) {
      const progress = Math.min((scrollTop / (scrollHeight - clientHeight)) * 100, 100)
      setScrollProgress(progress)
      setShowScrollTop(scrollTop > 400)
    }

    if (!selectedChapterId || hasMarkedReadRef.current || isRead) return

    if (scrollTop + clientHeight >= scrollHeight - 100) {
      markAsRead(selectedChapterId)
    }
  }, [selectedChapterId, isRead, markAsRead])

  // ─── Save notes ────────────────────────────────────────────────────────
  const handleSaveNotes = async () => {
    if (!selectedChapterId) return
    setNotesSaving(true)
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterId: selectedChapterId, notes }),
      })

      if (res.ok) {
        const data = await safeResJson<{ pointsAwarded: number }>(res)
        if (data.pointsAwarded > 0) {
          const userRes = await fetch('/api/user')
          if (userRes.ok) {
            const userData = await safeResJson<{ user: { totalPoints: number; level: string } }>(userRes)
            setUserPoints(userData.user.totalPoints)
            setUserLevel(userData.user.level)
          }
          toast.success(`Note sauvegardée ! +${data.pointsAwarded} points`, {
            icon: <StickyNote className="size-4 text-gold" />,
          })
        } else {
          toast.success('Note sauvegardée', {
            description: 'Votre note personnelle a été enregistrée.',
          })
        }
      }
    } catch {
      toast.error('Erreur', { description: 'Impossible de sauvegarder la note.' })
    } finally {
      setNotesSaving(false)
    }
  }

  // ─── Navigate to chapter ───────────────────────────────────────────────
  const navigateToChapter = (id: number) => {
    setSelectedChapterId(id)
  }

  // ─── Scroll to top ─────────────────────────────────────────────────────
  const scrollToTop = useCallback(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [])

  // Load DOMPurify on mount
  useEffect(() => {
    loadDOMPurify()
  }, [])

  // ─── Convert plain text to structured HTML ──────────────────────────────
  function formatContentToHtml(raw: string): string {
    // If content already has HTML tags, return as-is
    if (/<(h[1-6]|p|div|blockquote|br)\b/i.test(raw)) return raw

    const lines = raw.split(/\n/)
    const htmlParts: string[] = []
    let currentParagraph: string[] = []
    let inSection = false

    const flushParagraph = () => {
      if (currentParagraph.length > 0) {
        const text = currentParagraph.join(' ').trim()
        if (text) {
          htmlParts.push(`<p>${text}</p>`)
        }
        currentParagraph = []
      }
    }

    // Patterns for detecting headings
    const romanNumeralPattern = /^(X{0,3}IX|X{0,3}V?I{0,3}|I{1,3})\s+[–—\-]\s+(.+)/i
    const allCapsHeading = /^([A-ZÀÂÉÈÊËÎÏÔÙÛÜŸÇ\s]{3,})$/
    const sectionHeading = /^(CHAPITRE|PARTIE|SECTION|LIVRE)\s+/i
    const numberedHeading = /^(\d+)\.\s+(.+)/

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) {
        flushParagraph()
        continue
      }

      // Check for Roman numeral headings (e.g., "II – PRÉSENTATION DE L'ARBRE")
      const romanMatch = trimmed.match(romanNumeralPattern)
      if (romanMatch) {
        flushParagraph()
        htmlParts.push(`<h2>${trimmed}</h2>`)
        inSection = true
        continue
      }

      // Check for ALL CAPS headings (section titles)
      const capsMatch = trimmed.match(allCapsHeading)
      if (capsMatch && trimmed.length > 3 && trimmed.length < 100) {
        flushParagraph()
        htmlParts.push(`<h3>${trimmed}</h3>`)
        inSection = true
        continue
      }

      // Check for chapter/part/section headings
      if (sectionHeading.test(trimmed)) {
        flushParagraph()
        htmlParts.push(`<h2>${trimmed}</h2>`)
        inSection = true
        continue
      }

      // Check for numbered headings
      const numberedMatch = trimmed.match(numberedHeading)
      if (numberedMatch && trimmed.length < 80) {
        flushParagraph()
        htmlParts.push(`<h3>${trimmed}</h3>`)
        inSection = true
        continue
      }

      // Regular text - add to current paragraph
      currentParagraph.push(trimmed)
    }

    flushParagraph()

    // If we got very few paragraphs, the text might be one big block.
    // Split it by sentence groups (every 3-5 sentences = one paragraph)
    let result = htmlParts.join('\n')

    if (htmlParts.length <= 2 && raw.length > 500) {
      // Split long text into paragraphs of ~3-5 sentences
      const sentences = raw.match(/[^.!?]+[.!?]+/g) || [raw]
      const paragraphs: string[] = []
      let current: string[] = []
      let sentenceCount = 0

      for (const sentence of sentences) {
        current.push(sentence.trim())
        sentenceCount++
        if (sentenceCount >= 4) {
          paragraphs.push(`<p>${current.join(' ')}</p>`)
          current = []
          sentenceCount = 0
        }
      }
      if (current.length > 0) {
        paragraphs.push(`<p>${current.join(' ')}</p>`)
      }
      result = paragraphs.join('\n')
    }

    return result
  }

  // ─── Sanitize HTML content ─────────────────────────────────────────────
  const sanitizedContent = currentChapter
    ? sanitizeHtml(formatContentToHtml(currentChapter.content))
    : ''

  // ─── Animate content elements on mount / chapter change ────────────────
  useEffect(() => {
    if (!contentRef.current) return

    const container = contentRef.current

    // Find all animatable elements
    const elements = container.querySelectorAll('h2, h3, p, blockquote')
    let revealIndex = 0

    elements.forEach((el) => {
      el.classList.add('prose-reveal')
      el.setAttribute('data-reveal-index', String(revealIndex % 5))
      revealIndex++
    })

    // Create IntersectionObserver for scroll-triggered reveals
    if (observerRef.current) {
      observerRef.current.disconnect()
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('prose-visible')
            observerRef.current?.unobserve(entry.target)
          }
        })
      },
      {
        root: scrollContainerRef.current,
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px',
      }
    )

    elements.forEach((el) => {
      observerRef.current?.observe(el)
    })

    return () => {
      observerRef.current?.disconnect()
    }
  }, [sanitizedContent])

  // ─── Insert decorative ornaments + section icons after h2 elements ─────
  useEffect(() => {
    if (!contentRef.current) return

    const container = contentRef.current
    const h2Elements = container.querySelectorAll('h2')

    // Remove any existing ornaments and icons first
    container.querySelectorAll('.prose-ornament, .prose-section-icon').forEach((el) => el.remove())

    h2Elements.forEach((h2, index) => {
      // Insert section icon before h2
      const iconContainer = document.createElement('div')
      iconContainer.className = 'prose-section-icon'
      iconContainer.innerHTML = `
        <div class="section-icon" style="--section-icon-color: ${sephirahColor}">
          <div class="section-icon-bg" style="background: radial-gradient(circle, ${sephirahColor}15, ${sephirahColor}05)"></div>
          <svg class="section-icon-svg" style="color: ${sephirahColor}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            ${getIconSvgPath(currentChapter?.title || '')}
          </svg>
        </div>
      `
      h2.parentNode?.insertBefore(iconContainer, h2)

      // Insert ornament after h2
      const ornamentContainer = document.createElement('div')
      ornamentContainer.className = 'prose-ornament'
      const ornamentIndex = index % SVG_ORNAMENTS.length
      ornamentContainer.innerHTML = SVG_ORNAMENTS[ornamentIndex]
      if (h2.nextSibling) {
        h2.parentNode?.insertBefore(ornamentContainer, h2.nextSibling)
      } else {
        h2.parentNode?.appendChild(ornamentContainer)
      }
    })
  }, [sanitizedContent, sephirahColor])

  // ─── Insert ornamental dividers between major sections ──────────────────
  useEffect(() => {
    if (!contentRef.current) return

    const container = contentRef.current

    // Remove any existing section dividers, pull quotes, and reflective cards
    container.querySelectorAll('.prose-section-divider, .prose-pull-quote, .prose-reflective-pause').forEach((el) => el.remove())

    // Find all h2 elements and add a divider before each (except the first)
    const h2Elements = container.querySelectorAll('h2')

    h2Elements.forEach((h2, index) => {
      if (index === 0) return

      const divider = document.createElement('div')
      divider.className = 'prose-section-divider'
      divider.innerHTML = '<span style="color: oklch(0.70 0.12 75 / 30%); font-size: 0.6rem;">✦</span>'
      h2.parentNode?.insertBefore(divider, h2)
    })

    // Insert pull quotes after every 3rd paragraph
    const paragraphs = container.querySelectorAll('p')
    let pullQuoteIndex = 0

    paragraphs.forEach((p, index) => {
      if ((index + 1) % 4 === 0 && index < paragraphs.length - 2) {
        const text = p.textContent?.trim() || ''
        if (text.length < 20 || text.length > 300) return

        // Find a good sentence to quote - look for sentences with strong/emphasis
        const sentences = text.match(/[^.!?]+[.!?]+/g)
        if (!sentences || sentences.length === 0) return

        // Pick the most substantial sentence
        let quoteText = sentences.reduce((a, b) => a.length > b.length ? a : b, sentences[0])
        quoteText = quoteText.trim()
        if (quoteText.length < 15 || quoteText.length > 200) return

        const quoteElement = document.createElement('div')
        quoteElement.className = 'prose-pull-quote'
        quoteElement.innerHTML = `
          <div class="pull-quote" style="--pull-quote-color: ${sephirahColor}">
            <div class="pull-quote-inner">
              <div class="pull-quote-mark-top" style="color: ${sephirahColor}">❝</div>
              <p class="pull-quote-text">${quoteText}</p>
              <div class="pull-quote-mark-bottom" style="color: ${sephirahColor}">❞</div>
              <div class="pull-quote-accent" style="background: linear-gradient(to bottom, ${sephirahColor}60, ${sephirahColor}20, transparent)"></div>
            </div>
          </div>
        `
        p.parentNode?.insertBefore(quoteElement, p.nextSibling)
        pullQuoteIndex++
      }
    })

    // Insert reflective pause cards between h2 sections (every other section)
    const h2s = container.querySelectorAll('h2')
    let reflectiveIndex = 0

    h2s.forEach((h2, index) => {
      // Insert after every 2nd h2 section
      if (index > 0 && (index + 1) % 2 === 0) {
        // Find the last element in this section (before next h2 or end)
        let sectionEnd = h2
        let nextEl = sectionEnd.nextSibling
        while (nextEl && nextEl !== h2s[index + 1] && nextEl.nodeType !== undefined) {
          const checkNext = nextEl.nextSibling
          if (!checkNext || (h2s[index + 1] && checkNext === h2s[index + 1])) break
          sectionEnd = nextEl as Element
          nextEl = checkNext
        }

        const question = REFLECTIVE_QUESTIONS[reflectiveIndex % REFLECTIVE_QUESTIONS.length]
        const pauseElement = document.createElement('div')
        pauseElement.className = 'prose-reflective-pause'
        pauseElement.innerHTML = `
          <div class="reflective-pause-card" style="--reflect-color: ${sephirahColor}; border-color: ${sephirahColor}20">
            <div class="reflective-pause-top-line" style="background: linear-gradient(to right, transparent, ${sephirahColor}30, transparent)"></div>
            <div style="display: flex; align-items: flex-start; gap: 1rem;">
              <div style="flex-shrink: 0; width: 2.5rem; height: 2.5rem; border-radius: 0.75rem; display: flex; align-items: center; justify-content: center; background: ${sephirahColor}10">
                <svg style="color: ${sephirahColor}; opacity: 0.7" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/>
                  <path d="M9 18h6"/>
                  <path d="M10 22h4"/>
                </svg>
              </div>
              <div style="flex: 1; min-width: 0;">
                <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                  <span style="font-size: 0.625rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; color: ${sephirahColor}; opacity: 0.6">Pause réflexive</span>
                  <div style="flex: 1; height: 1px; background: linear-gradient(to right, ${sephirahColor}20, transparent)"></div>
                </div>
                <p style="font-size: 0.875rem; font-style: italic; line-height: 1.625; color: var(--foreground)">${question}</p>
              </div>
            </div>
            <div class="reflective-pause-bottom-line" style="background: linear-gradient(to right, transparent, ${sephirahColor}30, transparent)"></div>
          </div>
        `

        if (sectionEnd.nextSibling) {
          sectionEnd.parentNode?.insertBefore(pauseElement, sectionEnd.nextSibling)
        } else {
          sectionEnd.parentNode?.appendChild(pauseElement)
        }
        reflectiveIndex++
      }
    })
  }, [sanitizedContent, sephirahColor])

  // ─── Citation highlight effect ─────────────────────────────────────────
  useEffect(() => {
    if (!contentRef.current) return

    const container = contentRef.current

    const handleMouseUp = (e: MouseEvent) => {
      const selection = window.getSelection()
      if (!selection || selection.isCollapsed || !selection.toString().trim()) {
        setCitationToolbar(null)
        return
      }

      const selectedText = selection.toString().trim()
      if (selectedText.length < 3) {
        setCitationToolbar(null)
        return
      }

      const range = selection.getRangeAt(0)
      const rect = range.getBoundingClientRect()

      if (!container.contains(range.commonAncestorContainer)) {
        setCitationToolbar(null)
        return
      }

      setCitationToolbar({
        x: rect.left + rect.width / 2,
        y: rect.top - 10,
        text: selectedText,
      })
    }

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (target.closest('.citation-toolbar')) return
      setTimeout(() => {
        if (!window.getSelection()?.toString().trim()) {
          setCitationToolbar(null)
        }
      }, 200)
    }

    document.addEventListener('mouseup', handleMouseUp)
    document.addEventListener('mousedown', handleMouseDown)

    return () => {
      document.removeEventListener('mouseup', handleMouseUp)
      document.removeEventListener('mousedown', handleMouseDown)
    }
  }, [sanitizedContent])

  const handleCopyCitation = useCallback(() => {
    if (citationToolbar?.text) {
      navigator.clipboard.writeText(citationToolbar.text)
      toast.success('Texte copié', {
        description: 'La citation a été copiée dans le presse-papiers.',
        icon: <Copy className="size-4 text-gold" />,
      })
    }
    setCitationToolbar(null)
  }, [citationToolbar])

  const handleNoteCitation = useCallback(() => {
    if (citationToolbar?.text) {
      setNotes((prev) => prev + (prev ? '\n\n' : '') + `« ${citationToolbar.text} »`)
      setShowNotes(true)
      toast.info('Citation ajoutée aux notes', {
        description: 'La citation a été ajoutée à vos notes personnelles.',
        icon: <PenLine className="size-4 text-gold" />,
      })
    }
    setCitationToolbar(null)
  }, [citationToolbar])

  // ─── Empty state ───────────────────────────────────────────────────────
  if (!selectedChapterId) {
    return (
      <div className="h-full flex flex-col">
        {/* Mobile TOC button */}
        <div className="md:hidden flex items-center gap-2 p-3 border-b border-border/30">
          <Sheet open={mobileTocOpen} onOpenChange={setMobileTocOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Menu className="size-4" />
                Sommaire
              </Button>
            </SheetTrigger>
            <MobileTOC
              chapters={chapters}
              readChapterIds={readChapterIds}
              selectedChapterId={selectedChapterId}
              onSelect={navigateToChapter}
              open={mobileTocOpen}
              onOpenChange={setMobileTocOpen}
            />
          </Sheet>
        </div>

        <div className="flex-1 flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center max-w-md"
          >
            <div className="relative inline-block mb-8">
              <div className="size-24 rounded-2xl bg-gradient-to-br from-gold/15 via-gold/10 to-gold/5 flex items-center justify-center border border-gold/20 shadow-lg shadow-gold/10">
                <BookOpen className="size-12 text-gold/70" />
              </div>
              <motion.div
                animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.7, 0.3] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="absolute -top-3 -right-3"
              >
                <Sparkles className="size-6 text-gold" />
              </motion.div>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-[-8px] rounded-2xl border border-dashed border-gold/15"
              />
            </div>

            <h2 className="font-serif text-2xl md:text-3xl font-bold text-foreground mb-3">
              Bienvenue dans le lecteur
            </h2>
            <p className="text-muted-foreground mb-8 leading-relaxed text-sm md:text-base">
              Sélectionnez un chapitre dans le sommaire pour commencer votre
              lecture et explorer la sagesse kabbalistique.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                onClick={() => {
                  if (chapters.length > 0) {
                    const first = chapters[0]
                    navigateToChapter(first.id)
                    if (!sidebarOpen) setSidebarOpen(true)
                  }
                }}
                className="gap-2 bg-gold/90 hover:bg-gold text-gold-foreground shadow-sm shadow-gold/20"
                disabled={initialLoading || chapters.length === 0}
              >
                <BookOpen className="size-4" />
                Commencer la lecture
              </Button>
              <Button
                variant="outline"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="md:hidden gap-2 border-gold/20 text-gold hover:bg-gold/10"
              >
                <Menu className="size-4" />
                Ouvrir le sommaire
              </Button>
            </div>
            {chapters.length > 0 && (
              <p className="text-xs text-muted-foreground/70 mt-6">
                {flatChapters.length} chapitres disponibles · {readChapterIds.length} déjà lus
              </p>
            )}
          </motion.div>
        </div>
      </div>
    )
  }

  // ─── Chapter loading state ─────────────────────────────────────────────
  if (chapterLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <Loader2 className="size-8 text-gold animate-spin" />
          <p className="text-sm text-muted-foreground">Chargement du chapitre…</p>
        </motion.div>
      </div>
    )
  }

  // ─── Chapter not found ─────────────────────────────────────────────────
  if (!currentChapter && !chapterLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="text-center">
          <BookOpen className="size-12 text-muted-foreground/50 mx-auto mb-4" />
          <h2 className="font-serif text-xl font-semibold mb-2">Chapitre introuvable</h2>
          <p className="text-muted-foreground text-sm mb-4">
            Ce chapitre n&apos;a pas été trouvé.
          </p>
          <Button
            onClick={() => setSelectedChapterId(null)}
            variant="outline"
            className="gap-2"
          >
            <ChevronLeft className="size-4" />
            Retour au lecteur
          </Button>
        </div>
      </div>
    )
  }

  // ─── Main reading view ─────────────────────────────────────────────────
  return (
    <div className="h-full flex flex-col relative">
      {/* Enhanced reading progress bar */}
      <div className="reader-progress-bar">
        <div
          className="reader-progress-fill"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Mobile toolbar */}
      <div className="md:hidden flex items-center gap-2 p-3 border-b border-border/30 bg-card/80 backdrop-blur-sm">
        <Sheet open={mobileTocOpen} onOpenChange={setMobileTocOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2 h-8 text-xs">
              <Menu className="size-3.5" />
              Sommaire
            </Button>
          </SheetTrigger>
          <MobileTOC
            chapters={chapters}
            readChapterIds={readChapterIds}
            selectedChapterId={selectedChapterId}
            onSelect={navigateToChapter}
            open={mobileTocOpen}
            onOpenChange={setMobileTocOpen}
          />
        </Sheet>
        <div className="flex-1 text-center">
          <span className="text-xs text-muted-foreground font-mono">
            Chap. {currentChapter?.number}
          </span>
        </div>
        <Badge
          variant="secondary"
          className={`text-[10px] gap-1 ${
            isRead
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'bg-muted text-muted-foreground'
          }`}
        >
          {isRead ? (
            <>
              <Check className="size-3" />
              Lu
            </>
          ) : (
            <>
              <Clock className="size-3" />
              Non lu
            </>
          )}
        </Badge>
        <span className="text-[10px] text-muted-foreground font-mono tabular-nums min-w-[2.5rem] text-right">
          {Math.round(scrollProgress)}%
        </span>
      </div>

      {/* Desktop: toggle sidebar if hidden + progress indicator */}
      {!sidebarOpen && (
        <div className="hidden md:flex items-center p-2 border-b border-border/20 gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(true)}
            aria-label="Ouvrir le sommaire"
          >
            <PanelLeft className="size-4" />
          </Button>
          <span className="text-xs text-muted-foreground">Sommaire</span>
          <div className="flex-1" />
          <span className="text-xs text-muted-foreground font-mono tabular-nums">
            {Math.round(scrollProgress)}% lu
          </span>
        </div>
      )}

      {/* Scrollable content area */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto relative"
      >
        {/* Animated background */}
        <AnimatedBackground color={sephirahColor} scrollProgress={scrollProgress} />

        {/* Floating decorative elements */}
        <FloatingDecoration color={sephirahColor} scrollProgress={scrollProgress} />

        <AnimatePresence mode="wait">
          <motion.div
            key={selectedChapterId}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="max-w-[65ch] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 relative z-10"
          >
            {/* Chapter illustration banner */}
            <ChapterIllustration
              title={currentChapter?.title || ''}
              chapterNumber={currentChapter?.number || ''}
            />

            {/* Decorative chapter header */}
            <header className="mb-10 text-center relative">
              {/* Subtle background aura behind the title */}
              <div className="absolute inset-0 -top-8 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at 50% 30%, oklch(0.70 0.12 75 / 6%), oklch(0.55 0.14 280 / 4%), transparent 70%)',
                }}
              />

              {/* Read status */}
              <div className="flex items-center justify-center gap-2 mb-6 relative z-10">
                <Badge
                  variant="secondary"
                  className={`text-xs gap-1.5 ${
                    isRead
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-gold/5 text-muted-foreground border-border/40'
                  }`}
                >
                  {isRead ? (
                    <>
                      <Check className="size-3" />
                      Chapitre lu
                    </>
                  ) : (
                    <>
                      <Clock className="size-3" />
                      Chapitre non commencé
                    </>
                  )}
                </Badge>
              </div>

              {/* Ornamental top */}
              <div className="flex items-center justify-center gap-2 mb-4 relative z-10">
                <div className="h-px w-16" style={{ background: 'linear-gradient(to right, transparent, oklch(0.70 0.12 75 / 40%))' }} />
                <span className="text-gold/40 text-sm animate-float">⟡</span>
                <div className="h-px w-16" style={{ background: 'linear-gradient(to left, transparent, oklch(0.70 0.12 75 / 40%))' }} />
              </div>

              {/* Chapter number */}
              <div className="gold-shimmer font-serif text-sm tracking-[0.3em] uppercase mb-3 relative z-10">
                Chapitre {currentChapter?.number}
              </div>

              {/* Chapter title */}
              <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-foreground leading-tight mb-6 relative z-10">
                {currentChapter?.title}
              </h1>

              {/* Sephirah icon badge */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="flex items-center justify-center gap-2 mb-4 relative z-10"
              >
                <div
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium"
                  style={{
                    background: `${sephirahColor}10`,
                    color: sephirahColor,
                    border: `1px solid ${sephirahColor}20`,
                  }}
                >
                  <SephirahIcon title={currentChapter?.title || ''} className="size-3.5" />
                  <span>{getChapterHebrewLetter(currentChapter?.title || '')}</span>
                </div>
              </motion.div>

              {/* Ornamental divider */}
              <div className="relative z-10">
                <OrnamentalDivider />
              </div>
            </header>

            {/* Chapter content with enhanced styling */}
            <div className="relative">
              {/* Decorative parchment-like background */}
              <div className="absolute -inset-4 sm:-inset-6 rounded-2xl pointer-events-none"
                style={{
                  background: 'linear-gradient(135deg, oklch(0.70 0.12 75 / 3%), oklch(0.50 0.10 280 / 2%), transparent)',
                  boxShadow: 'inset 0 0 60px oklch(0.70 0.12 75 / 3%)',
                }}
              >
                <div className="absolute inset-0 rounded-2xl border border-gold/8" />
              </div>

              <article
                ref={contentRef}
                className="prose-kabbalah relative"
                dangerouslySetInnerHTML={{ __html: sanitizedContent }}
              />
            </div>

            {/* Ornamental end divider */}
            <OrnamentalDivider />

            {/* Action buttons after reading */}
            <div className="flex flex-col sm:flex-row gap-3 mt-8 mb-6">
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="flex-1">
                <Button
                  onClick={() => {
                    setActiveView('learn')
                  }}
                  className="w-full gap-2 bg-gradient-to-r from-gold/90 to-amber-600/90 hover:from-gold hover:to-amber-600 text-gold-foreground shadow-lg shadow-gold/20 transition-all"
                >
                  <GraduationCap className="size-4" />
                  Voir la synthèse du cours
                  <ArrowRight className="size-4" />
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="flex-1">
                <Button
                  variant="outline"
                  onClick={() => setShowNotes(!showNotes)}
                  className="w-full gap-2 border-gold/25 hover:border-gold/50 hover:bg-gold/8 transition-all"
                  style={{
                    background: showNotes ? 'linear-gradient(135deg, oklch(0.70 0.12 75 / 8%), transparent)' : undefined,
                  }}
                >
                  <StickyNote className="size-4" />
                  {showNotes ? 'Masquer les notes' : 'Prendre des notes'}
                </Button>
              </motion.div>
            </div>

            {/* Notes section (collapsible) */}
            <AnimatePresence>
              {showNotes && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <section className="mb-8">
                    <div className="glass-card rounded-2xl p-4 sm:p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="size-9 rounded-xl bg-gold/10 flex items-center justify-center">
                          <StickyNote className="size-4 text-gold" />
                        </div>
                        <div>
                          <h3 className="font-serif text-base font-semibold text-foreground">
                            Notes personnelles
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            Notez vos réflexions, questions ou insights sur ce chapitre.
                          </p>
                        </div>
                      </div>
                      <Textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Écrivez vos notes ici…"
                        className="min-h-[120px] resize-y text-sm leading-relaxed bg-background/50 border-border/30 focus:border-gold/30"
                      />
                      <div className="flex items-center justify-between mt-3">
                        <span className="text-[10px] text-muted-foreground">
                          {notes.length > 0 ? `${notes.length} caractères` : 'Aucune note'}
                        </span>
                        <Button
                          onClick={handleSaveNotes}
                          disabled={notesSaving}
                          size="sm"
                          className="gap-2 bg-gold/90 hover:bg-gold text-gold-foreground shadow-sm shadow-gold/20"
                        >
                          {notesSaving ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Save className="size-3.5" />
                          )}
                          {notesSaving ? 'Sauvegarde…' : 'Sauvegarder'}
                        </Button>
                      </div>
                    </div>
                  </section>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Chapter navigation */}
            <nav className="mt-6 pb-10">
              <div className="flex items-center justify-between gap-4">
                {prevChapter ? (
                  <Button
                    variant="outline"
                    onClick={() => navigateToChapter(prevChapter.id)}
                    className="flex-1 max-w-[45%] h-auto py-3 px-4 flex items-center gap-2 border-border/30 hover:border-gold/30 hover:bg-gold/5 transition-all group"
                  >
                    <ChevronLeft className="size-4 shrink-0 text-muted-foreground group-hover:text-gold transition-colors" />
                    <div className="text-left min-w-0">
                      <div className="text-[10px] text-muted-foreground font-mono group-hover:text-gold/60 transition-colors">
                        Chap. {prevChapter.number}
                      </div>
                      <div className="text-sm truncate">{prevChapter.title}</div>
                    </div>
                  </Button>
                ) : (
                  <div className="flex-1 max-w-[45%]" />
                )}

                {/* Center: reading progress indicator */}
                <div className="hidden sm:flex flex-col items-center gap-1 shrink-0">
                  <div className="text-[10px] text-muted-foreground tabular-nums">
                    {currentIndex + 1} / {flatChapters.length}
                  </div>
                  <div className="w-16 h-1 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-gold/50 rounded-full transition-all"
                      style={{ width: `${readingProgressPercent}%` }}
                    />
                  </div>
                </div>

                {nextChapter ? (
                  <Button
                    variant="outline"
                    onClick={() => navigateToChapter(nextChapter.id)}
                    className="flex-1 max-w-[45%] h-auto py-3 px-4 flex items-center justify-end gap-2 border-border/30 hover:border-gold/30 hover:bg-gold/5 transition-all group"
                  >
                    <div className="text-right min-w-0">
                      <div className="text-[10px] text-muted-foreground font-mono group-hover:text-gold/60 transition-colors">
                        Chap. {nextChapter.number}
                      </div>
                      <div className="text-sm truncate">{nextChapter.title}</div>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground group-hover:text-gold transition-colors" />
                  </Button>
                ) : (
                  <div className="flex-1 max-w-[45%]" />
                )}
              </div>
            </nav>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Scroll-to-top button */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.2 }}
            onClick={scrollToTop}
            className="scroll-top-btn"
            aria-label="Retour en haut"
          >
            <ArrowUp className="size-5" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Citation floating toolbar */}
      <AnimatePresence>
        {citationToolbar && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="citation-toolbar"
            style={{
              left: `${citationToolbar.x}px`,
              top: `${citationToolbar.y}px`,
              position: 'fixed',
            }}
          >
            <button onClick={handleCopyCitation}>
              <Copy className="size-3.5" />
              Copier
            </button>
            <button onClick={handleNoteCitation}>
              <PenLine className="size-3.5" />
              Prendre note
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Helper: Get SVG path for Lucide icons ───────────────────────────────────
function getIconPath(Icon: LucideIcon): string {
  // Map common icons to their SVG paths for DOM insertion
  const iconPaths: Record<string, string> = {
    Crown: '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14v2H5z"/>',
    Heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    Sword: '<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><line x1="19" x2="21" y1="21" y2="19"/>',
    Sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    Eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    Flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    Moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    Shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    Star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    Gem: '',
    Compass: '',
    Scale: '',
    Globe: '',
    TreePine: '<path d="m17 14 3 3.34a1 1 0 0 1-.75 1.66H3.75a1 1 0 0 1-.75-1.66L6 14"/><path d="m11.599 2.124a1 1 0 0 1 .802 0L17.46 4.69a1 1 0 0 1 .54.874V7.5l-2.77 3.24a1 1 0 0 1-1.54 0L10 7.5V5.564a1 1 0 0 1 .54-.874z"/><path d="M8.269 7.636 4 12.236V14h2l4-4.727"/><path d="M15.731 7.636 20 12.236V14h-2l-4-4.727"/>',
    Sparkles: '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>',
  }

  const iconName = Icon.displayName || 'Sparkles'
  return iconPaths[iconName] || iconPaths['Sparkles']
}
