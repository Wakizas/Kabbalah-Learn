'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/lib/store'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Layers,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  RotateCcw,
  Check,
  X,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Flashcard {
  id: number
  front: string
  back: string
  category: string
  known: boolean
  lastReviewed: string | null
}

// ─── Category label mapping ───────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  'séphiroth': 'Séphiroth',
  'archanges': 'Archanges',
  'noms divins': 'Noms divins',
  'cosmologie': 'Cosmologie',
  'symboles': 'Symboles',
  'quatre mondes': 'Quatre mondes',
  'piliers': 'Piliers',
  'hiérarchies angéliques': 'Hiérarchies',
  'prières': 'Prières',
}

const CATEGORY_KEYS = [
  'séphiroth',
  'archanges',
  'noms divins',
  'cosmologie',
  'symboles',
] as const

// ─── FlashcardView Component ──────────────────────────────────────────────────

export default function FlashcardsView() {
  const { setUserPoints, setUserLevel } = useAppStore()
  const [flashcards, setFlashcards] = useState<Flashcard[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Card state
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [shuffled, setShuffled] = useState(false)
  const [order, setOrder] = useState<number[]>([])
  const [updating, setUpdating] = useState(false)

  // Fetch flashcards
  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/flashcards')
        if (!res.ok) throw new Error('Erreur lors du chargement')
        const data: Flashcard[] = await res.json()
        setFlashcards(data)
        setOrder(data.map((_, i) => i))
      } catch (err) {
        console.error('Fetch error:', err)
        setError('Impossible de charger les flashcards.')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  // Filter by category
  const filteredIndices = useMemo(() => {
    if (!activeCategory) return order
    return order.filter((i) => flashcards[i]?.category === activeCategory)
  }, [activeCategory, order, flashcards])

  // Current card from filtered list
  const currentCard = filteredIndices.length > 0
    ? flashcards[filteredIndices[currentIndex]] ?? null
    : null

  // Stats
  const knownCount = flashcards.filter((f) => f.known).length
  const totalCount = flashcards.length
  const unknownCount = totalCount - knownCount
  const filteredKnown = activeCategory
    ? flashcards.filter((f) => f.category === activeCategory && f.known).length
    : knownCount
  const filteredTotal = activeCategory
    ? flashcards.filter((f) => f.category === activeCategory).length
    : totalCount
  const progressPercent = filteredTotal > 0
    ? Math.round((filteredKnown / filteredTotal) * 100)
    : 0

  // Navigation
  const goNext = useCallback(() => {
    setIsFlipped(false)
    setCurrentIndex((prev) => (prev + 1) % filteredIndices.length)
  }, [filteredIndices.length])

  const goPrev = useCallback(() => {
    setIsFlipped(false)
    setCurrentIndex((prev) => (prev - 1 + filteredIndices.length) % filteredIndices.length)
  }, [filteredIndices.length])

  // Mark flashcard
  const markFlashcard = useCallback(async (known: boolean) => {
    if (!currentCard || updating) return
    setUpdating(true)

    try {
      const res = await fetch('/api/flashcards/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flashcardId: currentCard.id, known }),
      })

      if (!res.ok) throw new Error('Erreur de mise à jour')

      // Update local state
      setFlashcards((prev) =>
        prev.map((f) => (f.id === currentCard.id ? { ...f, known } : f))
      )

      // Refresh user points
      const userRes = await fetch('/api/user')
      if (userRes.ok) {
        const userData = await userRes.json()
        setUserPoints(userData.user?.totalPoints ?? 0)
        if (userData.user?.level) {
          setUserLevel(userData.user.level)
        }
      }

      toast.success(known ? 'Marqué comme connu ✓' : 'À revoir plus tard')
      goNext()
    } catch (err) {
      console.error('Update error:', err)
      toast.error('Erreur lors de la mise à jour.')
    } finally {
      setUpdating(false)
    }
  }, [currentCard, updating, goNext, setUserPoints, setUserLevel])

  // Shuffle
  const handleShuffle = useCallback(() => {
    const newOrder = [...filteredIndices]
    for (let i = newOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newOrder[i], newOrder[j]] = [newOrder[j], newOrder[i]]
    }
    setOrder((prev) => {
      if (!activeCategory) return newOrder
      // Rebuild full order: filtered positions shuffled, rest unchanged
      const fullOrder = [...prev]
      const nonFiltered = prev.filter((i) => flashcards[i]?.category !== activeCategory)
      let ni = 0
      for (let k = 0; k < fullOrder.length; k++) {
        if (flashcards[fullOrder[k]]?.category === activeCategory) {
          fullOrder[k] = newOrder[ni++]
        }
      }
      return fullOrder
    })
    setCurrentIndex(0)
    setIsFlipped(false)
    setShuffled(true)
    toast.info('Cartes mélangées !')
  }, [filteredIndices, activeCategory, flashcards])

  // Reset
  const handleReset = useCallback(async () => {
    if (updating) return
    setUpdating(true)
    try {
      // Reset all flashcards to unknown
      await Promise.all(
        flashcards.map((f) =>
          f.known
            ? fetch('/api/flashcards/update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ flashcardId: f.id, known: false }),
              })
            : Promise.resolve()
        )
      )
      // Refresh data
      const res = await fetch('/api/flashcards')
      if (res.ok) {
        const data: Flashcard[] = await res.json()
        setFlashcards(data)
      }
      setCurrentIndex(0)
      setIsFlipped(false)
      setShuffled(false)
      setOrder(flashcards.map((_, i) => i))
      toast.success('Progression réinitialisée !')
    } catch (err) {
      console.error('Reset error:', err)
      toast.error('Erreur lors de la réinitialisation.')
    } finally {
      setUpdating(false)
    }
  }, [flashcards, updating])

  // Flip on click/keyboard
  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev)
  }, [])

  // Keyboard navigation
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        handleFlip()
      } else if (e.key === 'ArrowRight') {
        goNext()
      } else if (e.key === 'ArrowLeft') {
        goPrev()
      } else if (e.key === '1') {
        markFlashcard(true)
      } else if (e.key === '2') {
        markFlashcard(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleFlip, goNext, goPrev, markFlashcard])

  // ─── Loading ──────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-6 md:p-8 max-w-4xl mx-auto">
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="size-8 text-gold animate-spin" />
            <p className="text-sm text-muted-foreground">Chargement des flashcards...</p>
          </div>
        </div>
      </div>
    )
  }

  // ─── Error ────────────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="p-6 md:p-8 max-w-4xl mx-auto">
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

  // ─── Empty ────────────────────────────────────────────────────────────────

  if (flashcards.length === 0) {
    return (
      <div className="p-6 md:p-8 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Layers className="size-10 text-gold" />
          <p className="text-muted-foreground text-sm">Aucune flashcard disponible.</p>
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
        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center size-10 rounded-xl bg-gold/10 border border-gold/20">
            <Layers className="size-5 text-gold" />
          </div>
          <div>
            <h1 className="text-2xl font-serif font-bold text-foreground">
              Flashcards
            </h1>
            <p className="text-sm text-muted-foreground">
              Mémorisez les concepts clés de la Kabbale
            </p>
          </div>
        </div>

        {/* Progress Stats */}
        <Card className="kabbalah-card bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Progression</span>
              <div className="flex items-center gap-3 text-sm">
                <span className="text-emerald-500 font-medium flex items-center gap-1">
                  <Check className="size-3" />
                  {filteredKnown}
                </span>
                <span className="text-muted-foreground">/</span>
                <span className="font-medium tabular-nums">{filteredTotal}</span>
                <span className="text-muted-foreground text-xs">({progressPercent}%)</span>
              </div>
            </div>
            <Progress
              value={progressPercent}
              className="h-2.5 [&>div]:bg-gradient-to-r [&>div]:from-emerald-500 [&>div]:to-emerald-400"
            />
            <div className="flex items-center justify-between mt-2">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="size-2 rounded-full bg-emerald-500" />
                  Connues : {knownCount}
                </span>
                <span className="flex items-center gap-1">
                  <span className="size-2 rounded-full bg-red-400" />
                  À revoir : {unknownCount}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                disabled={updating}
                className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1"
              >
                <RotateCcw className="size-3" />
                Réinitialiser
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Category Filter */}
      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="flex flex-wrap gap-2 mb-6"
      >
        <button
          onClick={() => { setActiveCategory(null); setCurrentIndex(0); setIsFlipped(false) }}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
            !activeCategory
              ? 'bg-gold/15 text-gold border-gold/30 shadow-sm'
              : 'bg-muted/50 text-muted-foreground border-border hover:border-gold/20 hover:text-foreground'
          }`}
        >
          Toutes ({totalCount})
        </button>
        {CATEGORY_KEYS.map((cat) => {
          const count = flashcards.filter((f) => f.category === cat).length
          if (count === 0) return null
          return (
            <button
              key={cat}
              onClick={() => { setActiveCategory(cat); setCurrentIndex(0); setIsFlipped(false) }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                activeCategory === cat
                  ? 'bg-gold/15 text-gold border-gold/30 shadow-sm'
                  : 'bg-muted/50 text-muted-foreground border-border hover:border-gold/20 hover:text-foreground'
              }`}
            >
              {CATEGORY_LABELS[cat] ?? cat} ({count})
            </button>
          )
        })}
      </motion.div>

      {/* Flashcard */}
      {currentCard && filteredIndices.length > 0 ? (
        <div className="flex flex-col items-center gap-6">
          {/* Card Counter */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="tabular-nums font-medium text-gold">
              {currentIndex + 1}
            </span>
            <span>/</span>
            <span className="tabular-nums">{filteredIndices.length}</span>
            {currentCard.known && (
              <Badge className="ml-2 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25 text-[10px] px-1.5">
                Connue
              </Badge>
            )}
          </div>

          {/* Flip Card Container */}
          <div
            className="w-full max-w-lg cursor-pointer select-none"
            style={{ perspective: '1200px' }}
            onClick={handleFlip}
            role="button"
            tabIndex={0}
            aria-label={isFlipped ? 'Cacher la réponse' : 'Voir la réponse'}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentCard.id}-${isFlipped ? 'back' : 'front'}`}
                initial={{ rotateY: isFlipped ? -90 : 90, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: isFlipped ? 90 : -90, opacity: 0 }}
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className={`relative w-full min-h-[280px] md:min-h-[320px] rounded-2xl p-6 md:p-8 flex flex-col items-center justify-center text-center overflow-hidden ${
                  isFlipped
                    ? 'bg-gradient-to-br from-card via-card to-muted/50 border-2 border-gold/30'
                    : 'bg-gradient-to-br from-header via-header to-header/90 border-2 border-gold/20'
                } ${
                  currentCard.known
                    ? 'shadow-[0_0_30px_rgba(16,185,129,0.15)]'
                    : 'shadow-[0_0_30px_rgba(239,68,68,0.08)]'
                }`}
              >
                {/* Decorative corner ornaments */}
                <div className="absolute top-3 left-3 text-gold/20 text-lg">✦</div>
                <div className="absolute top-3 right-3 text-gold/20 text-lg">✦</div>
                <div className="absolute bottom-3 left-3 text-gold/20 text-lg">✦</div>
                <div className="absolute bottom-3 right-3 text-gold/20 text-lg">✦</div>

                {!isFlipped ? (
                  /* Front */
                  <>
                    <div className="text-gold/40 text-xs tracking-widest uppercase mb-4">
                      {CATEGORY_LABELS[currentCard.category] ?? currentCard.category}
                    </div>
                    <h2 className="font-serif text-3xl md:text-4xl font-bold text-gold mb-4">
                      {currentCard.front}
                    </h2>
                    <div className="flex items-center gap-1.5 text-gold/40 text-xs mt-4">
                      <Eye className="size-3" />
                      <span>Cliquez pour révéler</span>
                    </div>
                  </>
                ) : (
                  /* Back */
                  <>
                    <div className="text-gold/60 text-xs tracking-widest uppercase mb-3">
                      {currentCard.front}
                    </div>
                    <div className="text-foreground text-sm md:text-base leading-relaxed max-h-[240px] overflow-y-auto custom-scrollbar px-2">
                      {currentCard.back.split(' - ').map((part, i) => (
                        <span key={i}>
                          {i > 0 && <span className="text-gold/40 mx-1">·</span>}
                          {part}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground text-xs mt-4">
                      <EyeOff className="size-3" />
                      <span>Cliquez pour cacher</span>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3 w-full max-w-lg">
            {/* Previous */}
            <Button
              variant="outline"
              size="icon"
              onClick={(e) => { e.stopPropagation(); goPrev() }}
              className="shrink-0"
              aria-label="Carte précédente"
            >
              <ChevronLeft className="size-4" />
            </Button>

            {/* Action Buttons */}
            <div className="flex-1 flex items-center gap-2">
              <Button
                onClick={(e) => { e.stopPropagation(); markFlashcard(true) }}
                disabled={updating}
                className="flex-1 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                <Check className="size-4" />
                <span className="text-sm">Je sais</span>
              </Button>
              <Button
                onClick={(e) => { e.stopPropagation(); markFlashcard(false) }}
                disabled={updating}
                variant="outline"
                className="flex-1 gap-1.5 border-red-300 text-red-500 hover:bg-red-50 hover:text-red-600 dark:border-red-800 dark:hover:bg-red-950/30"
              >
                <X className="size-4" />
                <span className="text-sm">À revoir</span>
              </Button>
            </div>

            {/* Next */}
            <Button
              variant="outline"
              size="icon"
              onClick={(e) => { e.stopPropagation(); goNext() }}
              className="shrink-0"
              aria-label="Carte suivante"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>

          {/* Utility Buttons */}
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleShuffle}
              className="gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <Shuffle className="size-3.5" />
              Mélanger
            </Button>
            <div className="text-xs text-muted-foreground">
              <Sparkles className="size-3 inline-block mr-1 text-gold/60" />
              Raccourcis : Espace = retourner, ←→ = naviguer, 1/2 = je sais / à revoir
            </div>
          </div>
        </div>
      ) : (
        /* No cards in category */
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Layers className="size-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">
            Aucune flashcard dans cette catégorie.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => { setActiveCategory(null); setCurrentIndex(0) }}
          >
            Voir toutes les cartes
          </Button>
        </div>
      )}
    </div>
  )
}
