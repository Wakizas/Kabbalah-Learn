'use client'

import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Trophy,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react'
import { safeResJson } from '@/lib/safe-fetch'

// ─── Types ────────────────────────────────────────────────────────────────────

interface QuizQuestion {
  id: number
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
}

interface QuizResultDetail {
  quizId: number
  question: string
  selectedAnswer: number
  correctAnswer: number
  isCorrect: boolean
  explanation: string
}

interface QuizResult {
  score: number
  passed: boolean
  correctCount: number
  totalQuestions: number
  results: QuizResultDetail[]
  pointsAwarded: number
}

interface QuizModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  chapterId: number
  chapterTitle: string
  quizzes: QuizQuestion[]
  onComplete?: () => void
}

// ─── Quiz Modal Component ─────────────────────────────────────────────────────

export function QuizModal({
  open,
  onOpenChange,
  chapterId,
  chapterTitle,
  quizzes,
  onComplete,
}: QuizModalProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<QuizResult | null>(null)
  const [showResults, setShowResults] = useState(false)

  const totalQuestions = quizzes.length
  const currentQuiz = quizzes[currentQuestion]
  const answeredCount = Object.keys(answers).length
  const allAnswered = answeredCount === totalQuestions

  const handleSelectAnswer = useCallback((value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion]: parseInt(value, 10),
    }))
  }, [currentQuestion])

  const handlePrevious = useCallback(() => {
    setCurrentQuestion((prev) => Math.max(0, prev - 1))
  }, [])

  const handleNext = useCallback(() => {
    setCurrentQuestion((prev) => Math.min(totalQuestions - 1, prev + 1))
  }, [totalQuestions])

  const handleSubmit = useCallback(async () => {
    if (!allAnswered) return

    setSubmitting(true)
    try {
      const payload = {
        chapterId,
        answers: Object.entries(answers).map(([index, selectedAnswer]) => ({
          quizId: quizzes[parseInt(index, 10)]?.id,
          selectedAnswer,
        })),
      }

      const res = await fetch('/api/quiz/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) throw new Error('Erreur lors de la soumission')

      const data = await safeResJson<QuizResult>(res)
      setResult({
        score: data.score,
        passed: data.passed,
        correctCount: data.correctCount,
        totalQuestions: data.totalQuestions,
        results: data.results || [],
        pointsAwarded: data.pointsAwarded || 0,
      })
      setShowResults(true)
      onComplete?.()
    } catch (err) {
      console.error('Quiz submission error:', err)
    } finally {
      setSubmitting(false)
    }
  }, [allAnswered, answers, chapterId, quizzes, onComplete])

  const handleRetry = useCallback(() => {
    setCurrentQuestion(0)
    setAnswers({})
    setResult(null)
    setShowResults(false)
  }, [])

  const handleClose = useCallback(() => {
    onOpenChange(false)
    // Reset after dialog close animation
    setTimeout(() => {
      setCurrentQuestion(0)
      setAnswers({})
      setResult(null)
      setShowResults(false)
    }, 300)
  }, [onOpenChange])

  // Get the option letter (A, B, C, D)
  const getOptionLetter = (index: number) => String.fromCharCode(65 + index)

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-card border-border">
        {!showResults ? (
          <>
            <DialogHeader>
              <DialogTitle className="font-serif text-lg flex items-center gap-2">
                <Sparkles className="size-5 text-gold" />
                Quiz : {chapterTitle}
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                Question {currentQuestion + 1} sur {totalQuestions}
              </DialogDescription>
            </DialogHeader>

            {/* Progress dots */}
            <div className="flex items-center justify-center gap-1.5 py-2">
              {quizzes.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentQuestion(idx)}
                  className="focus:outline-none"
                  aria-label={`Question ${idx + 1}`}
                >
                  <motion.div
                    className={`w-2.5 h-2.5 rounded-full transition-all duration-200 ${
                      idx === currentQuestion
                        ? 'bg-gold scale-125'
                        : answers[idx] !== undefined
                          ? 'bg-gold/50'
                          : 'bg-muted-foreground/25'
                    }`}
                    whileHover={{ scale: 1.3 }}
                  />
                </button>
              ))}
            </div>

            {/* Progress bar */}
            <Progress
              value={((currentQuestion + 1) / totalQuestions) * 100}
              className="h-1.5"
            />

            {/* Question */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestion}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="py-4"
              >
                <h3 className="text-base font-medium mb-4 leading-relaxed">
                  {currentQuiz?.question}
                </h3>

                <RadioGroup
                  value={answers[currentQuestion]?.toString()}
                  onValueChange={handleSelectAnswer}
                  className="space-y-3"
                >
                  {currentQuiz?.options.map((option, idx) => {
                    const isSelected = answers[currentQuestion] === idx
                    return (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                      >
                        <Label
                          htmlFor={`option-${idx}`}
                          className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all duration-200 ${
                            isSelected
                              ? 'border-gold bg-gold/10 text-foreground'
                              : 'border-border hover:border-gold/30 hover:bg-muted/50'
                          }`}
                        >
                          <RadioGroupItem
                            value={idx.toString()}
                            id={`option-${idx}`}
                            className={`${isSelected ? 'text-gold' : ''}`}
                          />
                          <span className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center justify-center size-6 rounded-full text-xs font-bold ${
                                isSelected
                                  ? 'bg-gold text-gold-foreground'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {getOptionLetter(idx)}
                            </span>
                            <span className="text-sm">{option}</span>
                          </span>
                        </Label>
                      </motion.div>
                    )
                  })}
                </RadioGroup>
              </motion.div>
            </AnimatePresence>

            {/* Navigation */}
            <div className="flex items-center justify-between pt-2 border-t border-border/50">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrevious}
                disabled={currentQuestion === 0}
                className="gap-1"
              >
                <ChevronLeft className="size-4" />
                Précédent
              </Button>

              <span className="text-xs text-muted-foreground">
                {answeredCount}/{totalQuestions} répondues
              </span>

              {currentQuestion < totalQuestions - 1 ? (
                <Button
                  size="sm"
                  onClick={handleNext}
                  disabled={answers[currentQuestion] === undefined}
                  className="gap-1 bg-gold text-gold-foreground hover:bg-gold/90"
                >
                  Suivant
                  <ChevronRight className="size-4" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={handleSubmit}
                  disabled={!allAnswered || submitting}
                  className="gap-1 bg-gold text-gold-foreground hover:bg-gold/90"
                >
                  {submitting ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="size-4 border-2 border-gold-foreground/30 border-t-gold-foreground rounded-full"
                      />
                      Envoi...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="size-4" />
                      Soumettre
                    </>
                  )}
                </Button>
              )}
            </div>
          </>
        ) : (
          /* ─── Results Screen ─────────────────────────────────────── */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <DialogHeader>
              <DialogTitle className="font-serif text-xl text-center flex flex-col items-center gap-2">
                {result?.passed ? (
                  <>
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
                    >
                      <Trophy className="size-12 text-gold" />
                    </motion.div>
                    <span className="gold-shimmer">Félicitations !</span>
                  </>
                ) : (
                  <>
                    <XCircle className="size-12 text-destructive" />
                    <span>Presque !</span>
                  </>
                )}
              </DialogTitle>
              <DialogDescription className="text-center">
                {result?.passed
                  ? 'Vous avez réussi ce quiz avec succès.'
                  : 'Continuez vos efforts, vous progresserez !'}
              </DialogDescription>
            </DialogHeader>

            {/* Score */}
            <div className="text-center py-4">
              <div className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-muted/50 border border-border">
                <span className="text-3xl font-bold font-serif text-gold">
                  {result?.score}%
                </span>
                <span className="text-muted-foreground text-sm">
                  ({result?.correctCount}/{result?.totalQuestions} correct)
                </span>
              </div>
              {result?.passed && result.pointsAwarded > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="mt-3 flex items-center justify-center gap-1.5"
                >
                  <Star className="size-4 text-gold fill-gold" />
                  <span className="text-sm font-medium text-gold">
                    +{result.pointsAwarded} points gagnés !
                  </span>
                </motion.div>
              )}
              <div className="mt-2">
                <Badge
                  variant={result?.passed ? 'default' : 'destructive'}
                  className={
                    result?.passed
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                      : ''
                  }
                >
                  {result?.passed ? 'Quiz réussi ✓' : 'Non réussi — 80% requis'}
                </Badge>
              </div>
            </div>

            {/* Detailed results */}
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {result?.results.map((detail, idx) => (
                <motion.div
                  key={detail.quizId}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className={`p-3 rounded-lg border ${
                    detail.isCorrect
                      ? 'border-emerald-500/25 bg-emerald-500/5'
                      : 'border-destructive/25 bg-destructive/5'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {detail.isCorrect ? (
                      <CheckCircle2 className="size-4 text-emerald-500 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="size-4 text-destructive mt-0.5 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-snug">
                        {detail.question}
                      </p>
                      {!detail.isCorrect && (
                        <div className="mt-1.5 space-y-0.5">
                          <p className="text-xs text-destructive">
                            Votre réponse : {getOptionLetter(detail.selectedAnswer)} — {quizzes.find(q => q.id === detail.quizId)?.options[detail.selectedAnswer]}
                          </p>
                          <p className="text-xs text-emerald-600 dark:text-emerald-400">
                            Bonne réponse : {getOptionLetter(detail.correctAnswer)} — {quizzes.find(q => q.id === detail.quizId)?.options[detail.correctAnswer]}
                          </p>
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground mt-1 italic">
                        {detail.explanation}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-center gap-3 pt-4 border-t border-border/50 mt-4">
              {!result?.passed && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRetry}
                  className="gap-1.5"
                >
                  <RotateCcw className="size-4" />
                  Réessayer
                </Button>
              )}
              <Button
                size="sm"
                onClick={handleClose}
                className="gap-1.5 bg-gold text-gold-foreground hover:bg-gold/90"
              >
                Fermer
              </Button>
            </div>
          </motion.div>
        )}
      </DialogContent>
    </Dialog>
  )
}
