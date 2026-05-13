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

/**
 * Simple HTML sanitizer for server-side fallback.
 * Removes script tags and dangerous event handlers.
 */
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
import { Separator } from '@/components/ui/separator'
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
  Loader2,
  Menu,
  Save,
  Sparkles,
  StickyNote,
  PanelLeft,
} from 'lucide-react'
import { toast } from 'sonner'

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

// ─── Flat chapter list helper ───────────────────────────────────────────────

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
  // Track collapsed groups (all groups are open by default)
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
                      className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-all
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
                        <span className="text-muted-foreground mr-1.5 font-mono text-xs">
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
                          <div className="ml-4 pl-2 border-l border-border/30 space-y-0.5 mt-0.5">
                            {chapter.children.map((child) => {
                              const childIsRead = readChapterIds.includes(child.id)
                              const childIsSelected = selectedChapterId === child.id
                              return (
                                <button
                                  key={child.id}
                                  onClick={() => handleSelect(child.id)}
                                  className={`flex items-center gap-2 w-full px-3 py-1.5 rounded-lg text-xs transition-all
                                    ${childIsSelected
                                      ? 'bg-gold/10 text-gold font-medium'
                                      : 'text-foreground/70 hover:bg-accent'
                                    }`}
                                >
                                  <span className="flex-1 text-left truncate">
                                    <span className="text-muted-foreground mr-1 font-mono">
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
                  className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-all
                    ${isSelected
                      ? 'bg-gold/10 text-gold font-medium'
                      : 'text-foreground/80 hover:bg-accent'
                    }`}
                >
                  <span className="flex-1 text-left truncate">
                    <span className="text-muted-foreground mr-1.5 font-mono text-xs">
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

  // Refs
  const readTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hasMarkedReadRef = useRef(false)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const notesLoadedRef = useRef(false)

  // Flat list for prev/next navigation
  const flatChapters = useMemo(() => flattenChapters(chapters), [chapters])

  // Current position in flat list
  const currentIndex = useMemo(
    () => flatChapters.findIndex((c) => c.id === selectedChapterId),
    [flatChapters, selectedChapterId]
  )

  const prevChapter = currentIndex > 0 ? flatChapters[currentIndex - 1] : null
  const nextChapter = currentIndex >= 0 && currentIndex < flatChapters.length - 1 ? flatChapters[currentIndex + 1] : null

  // ─── Fetch all chapters on mount ───────────────────────────────────────
  useEffect(() => {
    async function loadChapters() {
      try {
        const res = await fetch('/api/chapters')
        if (res.ok) {
          const data = await res.json()
          setChapters(data)
        }
      } catch {
        // silently fail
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
          const data: ProgressItem[] = await res.json()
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
      try {
        const res = await fetch(`/api/chapters/${selectedChapterId}`)
        if (res.ok && !cancelled) {
          const data = await res.json()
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
        const data = await res.json()
        setIsRead(true)
        addReadChapterId(chapterId)

        if (data.pointsAwarded) {
          // Refresh user points
          const userRes = await fetch('/api/user')
          if (userRes.ok) {
            const userData = await userRes.json()
            setUserPoints(userData.user.totalPoints)
            setUserLevel(userData.user.level)
          }
          toast.success('Chapitre lu ! +10 points', {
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
    // Clear any existing timer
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

  // ─── Scroll-to-bottom detection ────────────────────────────────────────
  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current || !selectedChapterId || hasMarkedReadRef.current || isRead) return

    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current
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
        const data = await res.json()
        if (data.pointsAwarded > 0) {
          const userRes = await fetch('/api/user')
          if (userRes.ok) {
            const userData = await userRes.json()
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

  // Load DOMPurify on mount (client-side only)
  useEffect(() => {
    loadDOMPurify()
  }, [])

  // ─── Sanitize HTML content ─────────────────────────────────────────────
  const sanitizedContent = currentChapter
    ? sanitizeHtml(currentChapter.content)
    : ''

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
            <div className="relative inline-block mb-6">
              <BookOpen className="size-16 text-gold/40" />
              <motion.div
                animate={{ scale: [1, 1.15, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2.5, repeat: Infinity }}
                className="absolute -top-1 -right-1"
              >
                <Sparkles className="size-5 text-gold" />
              </motion.div>
            </div>
            <h2 className="font-serif text-2xl font-bold text-foreground mb-3">
              Bienvenue dans le lecteur
            </h2>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              Sélectionnez un chapitre dans le sommaire pour commencer votre
              lecture et explorer la sagesse kabbalistique.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                onClick={() => {
                  if (chapters.length > 0) {
                    // Find first root chapter
                    const first = chapters[0]
                    navigateToChapter(first.id)
                    if (!sidebarOpen) setSidebarOpen(true)
                  }
                }}
                className="gap-2 bg-gold/90 hover:bg-gold text-gold-foreground"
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
              <p className="text-xs text-muted-foreground/60 mt-4">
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
          <BookOpen className="size-12 text-muted-foreground/40 mx-auto mb-4" />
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
    <div className="h-full flex flex-col">
      {/* Mobile toolbar */}
      <div className="md:hidden flex items-center gap-2 p-3 border-b border-border/30 bg-card/50">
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
      </div>

      {/* Desktop: toggle sidebar if hidden */}
      {!sidebarOpen && (
        <div className="hidden md:flex items-center p-2 border-b border-border/20">
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(true)}
            aria-label="Ouvrir le sommaire"
          >
            <PanelLeft className="size-4" />
          </Button>
          <span className="ml-2 text-xs text-muted-foreground">Sommaire</span>
        </div>
      )}

      {/* Scrollable content area */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedChapterId}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="max-w-[800px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10"
          >
            {/* Chapter header */}
            <header className="mb-8">
              {/* Read status */}
              <div className="flex items-center gap-2 mb-4">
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

              {/* Chapter number */}
              <div className="text-gold font-serif text-sm tracking-widest uppercase mb-2">
                Chapitre {currentChapter?.number}
              </div>

              {/* Chapter title */}
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-foreground leading-tight mb-4">
                {currentChapter?.title}
              </h1>

              <Separator className="bg-gold/20" />
            </header>

            {/* Chapter content */}
            <article
              className="prose-kabbalah"
              dangerouslySetInnerHTML={{ __html: sanitizedContent }}
            />

            {/* Notes section */}
            <section className="mt-12 pt-8 border-t border-border/30">
              <div className="kabbalah-card rounded-xl bg-card p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <StickyNote className="size-5 text-gold" />
                  <h3 className="font-serif text-lg font-semibold text-foreground">
                    Notes personnelles
                  </h3>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Notez vos réflexions, questions ou insights sur ce chapitre.
                </p>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Écrivez vos notes ici…"
                  className="min-h-[120px] resize-y text-sm leading-relaxed bg-background/50"
                />
                <div className="flex items-center justify-between mt-3">
                  <span className="text-[10px] text-muted-foreground">
                    {notes.length > 0 ? `${notes.length} caractères` : 'Aucune note'}
                  </span>
                  <Button
                    onClick={handleSaveNotes}
                    disabled={notesSaving}
                    size="sm"
                    className="gap-2 bg-gold/90 hover:bg-gold text-gold-foreground"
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

            {/* Chapter navigation */}
            <nav className="mt-8 pb-8">
              <div className="flex items-center justify-between gap-4">
                {prevChapter ? (
                  <Button
                    variant="outline"
                    onClick={() => navigateToChapter(prevChapter.id)}
                    className="flex-1 max-w-[45%] h-auto py-3 px-4 flex items-center gap-2 border-border/40 hover:border-gold/30 hover:bg-gold/5 transition-all"
                  >
                    <ChevronLeft className="size-4 shrink-0" />
                    <div className="text-left min-w-0">
                      <div className="text-[10px] text-muted-foreground font-mono">
                        Chap. {prevChapter.number}
                      </div>
                      <div className="text-sm truncate">{prevChapter.title}</div>
                    </div>
                  </Button>
                ) : (
                  <div className="flex-1 max-w-[45%]" />
                )}

                {nextChapter ? (
                  <Button
                    variant="outline"
                    onClick={() => navigateToChapter(nextChapter.id)}
                    className="flex-1 max-w-[45%] h-auto py-3 px-4 flex items-center justify-end gap-2 border-border/40 hover:border-gold/30 hover:bg-gold/5 transition-all"
                  >
                    <div className="text-right min-w-0">
                      <div className="text-[10px] text-muted-foreground font-mono">
                        Chap. {nextChapter.number}
                      </div>
                      <div className="text-sm truncate">{nextChapter.title}</div>
                    </div>
                    <ChevronRight className="size-4 shrink-0" />
                  </Button>
                ) : (
                  <div className="flex-1 max-w-[45%]" />
                )}
              </div>
            </nav>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
