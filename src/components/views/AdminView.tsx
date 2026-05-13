'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useAppStore } from '@/lib/store'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Settings,
  ShieldAlert,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  BookOpen,
  HelpCircle,
  Layers,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import { toast } from 'sonner'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Separator } from '@/components/ui/separator'

// ─── Types ──────────────────────────────────────────────────────────────────

interface Chapter {
  id: number
  number: string
  title: string
  parentId: number | null
  order: number
  children?: Chapter[]
  _count?: { quizzes: number }
  quizzes?: Quiz[]
}

interface Quiz {
  id: number
  chapterId: number
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
  chapter?: Chapter
}

interface FlashcardItem {
  id: number
  front: string
  back: string
  category: string
  known: boolean
}

interface QuizFormData {
  chapterId: number | null
  question: string
  options: [string, string, string, string]
  correctAnswer: number
  explanation: string
}

const EMPTY_FORM: QuizFormData = {
  chapterId: null,
  question: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  explanation: '',
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const

// ─── Access Denied View ─────────────────────────────────────────────────────

function AccessDenied() {
  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col items-center justify-center py-20"
      >
        <ShieldAlert className="size-16 text-destructive mb-4" />
        <h2 className="font-serif text-2xl font-bold text-foreground mb-2">
          Accès refusé
        </h2>
        <p className="text-muted-foreground text-sm max-w-md text-center">
          Vous n&apos;avez pas les droits d&apos;administrateur pour accéder à cette
          section. Contactez un administrateur si vous pensez qu&apos;il s&apos;agit d&apos;une
          erreur.
        </p>
      </motion.div>
    </div>
  )
}

// ─── Stat Card ──────────────────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: number
  color: string
}) {
  return (
    <Card className="kabbalah-card">
      <CardContent className="p-6 flex items-center gap-4">
        <div
          className={`size-12 rounded-lg flex items-center justify-center ${color}`}
        >
          <Icon className="size-6" />
        </div>
        <div>
          <p className="text-3xl font-bold text-foreground">{value}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Quiz Form Dialog ───────────────────────────────────────────────────────

function QuizFormDialog({
  open,
  onOpenChange,
  editingQuiz,
  chapters,
  flatChapters,
  onSuccess,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingQuiz: Quiz | null
  chapters: Chapter[]
  flatChapters: { id: number; label: string }[]
  onSuccess: () => void
}) {
  const [form, setForm] = useState<QuizFormData>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const isEditing = editingQuiz !== null

  // Reset form when dialog opens/closes or quiz changes
  useEffect(() => {
    if (open && editingQuiz) {
      const opts = editingQuiz.options
      setForm({
        chapterId: editingQuiz.chapterId,
        question: editingQuiz.question,
        options: [
          opts[0] || '',
          opts[1] || '',
          opts[2] || '',
          opts[3] || '',
        ],
        correctAnswer: editingQuiz.correctAnswer,
        explanation: editingQuiz.explanation,
      })
    } else if (open) {
      setForm(EMPTY_FORM)
    }
  }, [open, editingQuiz])

  const handleSave = useCallback(async () => {
    // Validation
    if (!form.chapterId) {
      toast.error('Veuillez sélectionner un chapitre')
      return
    }
    if (!form.question.trim()) {
      toast.error('Veuillez saisir une question')
      return
    }
    if (form.options.some((o) => !o.trim())) {
      toast.error('Veuillez remplir toutes les options de réponse')
      return
    }
    if (!form.explanation.trim()) {
      toast.error('Veuillez saisir une explication')
      return
    }

    setSaving(true)
    try {
      if (isEditing) {
        const res = await fetch('/api/admin/quizzes', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            quizId: editingQuiz.id,
            chapterId: form.chapterId,
            question: form.question.trim(),
            options: form.options.map((o) => o.trim()),
            correctAnswer: form.correctAnswer,
            explanation: form.explanation.trim(),
          }),
        })
        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error || 'Erreur lors de la modification')
        }
        toast.success('Question modifiée avec succès')
      } else {
        const res = await fetch('/api/admin/quizzes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chapterId: form.chapterId,
            question: form.question.trim(),
            options: form.options.map((o) => o.trim()),
            correctAnswer: form.correctAnswer,
            explanation: form.explanation.trim(),
          }),
        })
        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error || 'Erreur lors de la création')
        }
        toast.success('Question ajoutée avec succès')
      }
      onOpenChange(false)
      onSuccess()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Une erreur est survenue')
    } finally {
      setSaving(false)
    }
  }, [form, isEditing, editingQuiz, onOpenChange, onSuccess])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif">
            {isEditing ? 'Modifier la question' : 'Ajouter une question'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Modifiez les champs ci-dessous pour mettre à jour la question.'
              : 'Remplissez les champs ci-dessous pour créer une nouvelle question de quiz.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Chapter select */}
          <div className="space-y-2">
            <Label htmlFor="chapter-select">Chapitre</Label>
            <Select
              value={form.chapterId?.toString() ?? ''}
              onValueChange={(val) =>
                setForm((prev) => ({ ...prev, chapterId: parseInt(val, 10) }))
              }
            >
              <SelectTrigger id="chapter-select" className="w-full">
                <SelectValue placeholder="Sélectionner un chapitre" />
              </SelectTrigger>
              <SelectContent>
                {flatChapters.map((ch) => (
                  <SelectItem key={ch.id} value={ch.id.toString()}>
                    {ch.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Question */}
          <div className="space-y-2">
            <Label htmlFor="question-input">Question</Label>
            <Textarea
              id="question-input"
              placeholder="Entrez la question..."
              value={form.question}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, question: e.target.value }))
              }
              rows={3}
            />
          </div>

          {/* Options */}
          <div className="space-y-3">
            <Label>Options de réponse</Label>
            {form.options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className="size-8 rounded-full bg-gold/10 text-gold flex items-center justify-center text-sm font-bold shrink-0">
                  {OPTION_LABELS[idx]}
                </span>
                <Input
                  placeholder={`Option ${OPTION_LABELS[idx]}`}
                  value={opt}
                  onChange={(e) => {
                    const newOptions = [...form.options] as [string, string, string, string]
                    newOptions[idx] = e.target.value
                    setForm((prev) => ({ ...prev, options: newOptions }))
                  }}
                />
              </div>
            ))}
          </div>

          {/* Correct answer */}
          <div className="space-y-3">
            <Label>Bonne réponse</Label>
            <RadioGroup
              value={form.correctAnswer.toString()}
              onValueChange={(val) =>
                setForm((prev) => ({
                  ...prev,
                  correctAnswer: parseInt(val, 10),
                }))
              }
              className="flex gap-4"
            >
              {OPTION_LABELS.map((label, idx) => (
                <div key={label} className="flex items-center gap-2">
                  <RadioGroupItem value={idx.toString()} id={`answer-${label}`} />
                  <Label htmlFor={`answer-${label}`} className="cursor-pointer">
                    {label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Explanation */}
          <div className="space-y-2">
            <Label htmlFor="explanation-input">Explication</Label>
            <Textarea
              id="explanation-input"
              placeholder="Expliquez pourquoi cette réponse est correcte..."
              value={form.explanation}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, explanation: e.target.value }))
              }
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Annuler
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-gold text-gold-foreground hover:bg-gold/90"
          >
            {saving && <Loader2 className="size-4 animate-spin mr-2" />}
            {isEditing ? 'Enregistrer' : 'Ajouter'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Main AdminView ─────────────────────────────────────────────────────────

export default function AdminView() {
  const isAdmin = useAppStore((s) => s.isAdmin)
  const queryClient = useQueryClient()

  // Fetch chapters
  const {
    data: chapters = [],
    isLoading: chaptersLoading,
  } = useQuery<Chapter[]>({
    queryKey: ['admin-chapters'],
    queryFn: async () => {
      const res = await fetch('/api/chapters')
      if (!res.ok) throw new Error('Erreur lors du chargement des chapitres')
      return res.json()
    },
  })

  // Fetch flashcards
  const { data: flashcards = [] } = useQuery<FlashcardItem[]>({
    queryKey: ['admin-flashcards'],
    queryFn: async () => {
      const res = await fetch('/api/flashcards')
      if (!res.ok) throw new Error('Erreur lors du chargement des flashcards')
      return res.json()
    },
  })

  // Fetch all quizzes by loading each chapter's details
  const {
    data: allQuizzes = [],
    isLoading: quizzesLoading,
  } = useQuery<Quiz[]>({
    queryKey: ['admin-all-quizzes', chapters.map((c) => c.id).join(',')],
    queryFn: async () => {
      if (chapters.length === 0) return []

      // Flatten chapters including children
      const allChapterIds: number[] = []
      const chapterMap = new Map<number, string>()

      for (const ch of chapters) {
        allChapterIds.push(ch.id)
        chapterMap.set(ch.id, `Ch. ${ch.number} - ${ch.title}`)
        if (ch.children) {
          for (const child of ch.children) {
            allChapterIds.push(child.id)
            chapterMap.set(child.id, `Ch. ${child.number} - ${child.title}`)
          }
        }
      }

      const results = await Promise.all(
        allChapterIds.map(async (id) => {
          try {
            const res = await fetch(`/api/chapters/${id}`)
            if (!res.ok) return []
            const data = await res.json()
            const quizList: Quiz[] = (data.quizzes || []).map(
              (q: { id: number; chapterId: number; question: string; options: string; correctAnswer: number; explanation: string }) => ({
                id: q.id,
                chapterId: q.chapterId,
                question: q.question,
                options: typeof q.options === 'string' ? JSON.parse(q.options) : q.options,
                correctAnswer: q.correctAnswer,
                explanation: q.explanation,
              })
            )
            return quizList
          } catch {
            return []
          }
        })
      )

      return results.flat()
    },
    enabled: chapters.length > 0,
  })

  // Build flat chapter list for dropdown
  const flatChapters = chapters.flatMap((ch) => {
    const items = [{ id: ch.id, label: `Ch. ${ch.number} - ${ch.title}` }]
    if (ch.children) {
      for (const child of ch.children) {
        items.push({
          id: child.id,
          label: `  Ch. ${child.number} - ${child.title}`,
        })
      }
    }
    return items
  })

  // Chapter name lookup
  const chapterNameMap = new Map(flatChapters.map((c) => [c.id, c.label]))

  // Group quizzes by chapter
  const quizzesByChapter = new Map<number, Quiz[]>()
  for (const quiz of allQuizzes) {
    const list = quizzesByChapter.get(quiz.chapterId) || []
    list.push(quiz)
    quizzesByChapter.set(quiz.chapterId, list)
  }

  // Count total quizzes from chapters _count
  const totalQuizzesFromChapters = chapters.reduce((sum, ch) => {
    const ownCount = ch._count?.quizzes || 0
    const childCount = (ch.children || []).reduce(
      (s, child) => s + (child._count?.quizzes || 0),
      0
    )
    return sum + ownCount + childCount
  }, 0)

  // Dialog states
  const [formOpen, setFormOpen] = useState(false)
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Quiz | null>(null)
  const [expandedChapters, setExpandedChapters] = useState<Set<number>>(
    new Set()
  )

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (quizId: number) => {
      const res = await fetch('/api/admin/quizzes', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quizId }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Erreur lors de la suppression')
      }
    },
    onSuccess: () => {
      toast.success('Question supprimée avec succès')
      setDeleteTarget(null)
      queryClient.invalidateQueries({ queryKey: ['admin-all-quizzes'] })
      queryClient.invalidateQueries({ queryKey: ['admin-chapters'] })
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : 'Erreur lors de la suppression'
      )
    },
  })

  // Refresh data
  const refreshData = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['admin-all-quizzes'] })
    queryClient.invalidateQueries({ queryKey: ['admin-chapters'] })
  }, [queryClient])

  // Toggle chapter expansion
  const toggleChapter = useCallback((chapterId: number) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev)
      if (next.has(chapterId)) {
        next.delete(chapterId)
      } else {
        next.add(chapterId)
      }
      return next
    })
  }, [])

  // Open add dialog
  const handleAdd = () => {
    setEditingQuiz(null)
    setFormOpen(true)
  }

  // Open edit dialog
  const handleEdit = (quiz: Quiz) => {
    setEditingQuiz(quiz)
    setFormOpen(true)
  }

  // Access denied
  if (!isAdmin) {
    return <AccessDenied />
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Settings className="size-6 text-gold" />
          <h1 className="text-2xl font-serif font-bold text-foreground">
            Administration
          </h1>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="quiz" className="space-y-6">
          <TabsList>
            <TabsTrigger value="quiz" className="gap-1.5">
              <HelpCircle className="size-4" />
              Quiz
            </TabsTrigger>
            <TabsTrigger value="stats" className="gap-1.5">
              <BookOpen className="size-4" />
              Statistiques
            </TabsTrigger>
          </TabsList>

          {/* ─── Quiz Tab ──────────────────────────────────────────────── */}
          <TabsContent value="quiz" className="space-y-4">
            {/* Header with add button */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-semibold">
                  Gestion des quiz
                </h2>
                <p className="text-sm text-muted-foreground">
                  {allQuizzes.length} question{allQuizzes.length !== 1 ? 's' : ''} au total
                </p>
              </div>
              <Button
                onClick={handleAdd}
                className="bg-gold text-gold-foreground hover:bg-gold/90 gap-2"
              >
                <Plus className="size-4" />
                Ajouter une question
              </Button>
            </div>

            {/* Loading state */}
            {quizzesLoading && (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="size-6 animate-spin text-gold" />
                <span className="ml-3 text-muted-foreground">
                  Chargement des quiz...
                </span>
              </div>
            )}

            {/* Empty state */}
            {!quizzesLoading && allQuizzes.length === 0 && (
              <Card className="kabbalah-card">
                <CardContent className="p-8 text-center">
                  <HelpCircle className="size-10 text-gold mx-auto mb-4" />
                  <h3 className="font-serif text-lg font-semibold mb-2">
                    Aucune question
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Commencez par ajouter des questions de quiz pour les
                    chapitres.
                  </p>
                  <Button
                    onClick={handleAdd}
                    variant="outline"
                    className="gap-2 border-gold/30 text-gold hover:bg-gold/10"
                  >
                    <Plus className="size-4" />
                    Ajouter une question
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Quiz list grouped by chapter */}
            {!quizzesLoading &&
              allQuizzes.length > 0 &&
              Array.from(quizzesByChapter.entries())
                .sort((a, b) => a[0] - b[0])
                .map(([chapterId, quizzes]) => {
                  const isExpanded = expandedChapters.has(chapterId)
                  return (
                    <Card key={chapterId} className="kabbalah-card">
                      <CardHeader
                        className="cursor-pointer hover:bg-muted/30 transition-colors rounded-t-lg"
                        onClick={() => toggleChapter(chapterId)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {isExpanded ? (
                              <ChevronDown className="size-4 text-gold" />
                            ) : (
                              <ChevronRight className="size-4 text-gold" />
                            )}
                            <CardTitle className="text-base font-serif">
                              {chapterNameMap.get(chapterId) ||
                                `Chapitre ${chapterId}`}
                            </CardTitle>
                          </div>
                          <Badge
                            variant="secondary"
                            className="bg-gold/10 text-gold"
                          >
                            {quizzes.length} question
                            {quizzes.length !== 1 ? 's' : ''}
                          </Badge>
                        </div>
                      </CardHeader>
                      {isExpanded && (
                        <CardContent className="pt-0 space-y-2">
                          <Separator className="mb-3" />
                          {quizzes.map((quiz, idx) => (
                            <div
                              key={quiz.id}
                              className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors group"
                            >
                              <span className="size-6 rounded-full bg-gold/10 text-gold flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground leading-snug">
                                  {quiz.question}
                                </p>
                                <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                                  <Badge
                                    variant="outline"
                                    className="text-xs border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                                  >
                                    Réponse : {OPTION_LABELS[quiz.correctAnswer]}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                                    {quiz.options[quiz.correctAnswer]}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEdit(quiz)}
                                  className="size-8 p-0 text-muted-foreground hover:text-gold"
                                >
                                  <Pencil className="size-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setDeleteTarget(quiz)}
                                  className="size-8 p-0 text-muted-foreground hover:text-destructive"
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </CardContent>
                      )}
                    </Card>
                  )
                })}
          </TabsContent>

          {/* ─── Statistics Tab ─────────────────────────────────────────── */}
          <TabsContent value="stats" className="space-y-6">
            <div>
              <h2 className="font-serif text-lg font-semibold mb-1">
                Statistiques de la plateforme
              </h2>
              <p className="text-sm text-muted-foreground">
                Vue d&apos;ensemble du contenu disponible
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard
                icon={BookOpen}
                label="Chapitres"
                value={chapters.reduce(
                  (sum, ch) => sum + 1 + (ch.children?.length || 0),
                  0
                )}
                color="bg-gold/10 text-gold"
              />
              <StatCard
                icon={HelpCircle}
                label="Questions de quiz"
                value={
                  allQuizzes.length || totalQuizzesFromChapters
                }
                color="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              />
              <StatCard
                icon={Layers}
                label="Flashcards"
                value={flashcards.length}
                color="bg-violet-500/10 text-violet-600 dark:text-violet-400"
              />
            </div>

            {/* Additional detail cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="kabbalah-card">
                <CardHeader>
                  <CardTitle className="text-base font-serif">
                    Répartition par chapitre
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {chaptersLoading ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2 className="size-5 animate-spin text-gold" />
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {chapters.map((ch) => {
                        const quizCount = ch._count?.quizzes || 0
                        const childQuizCount = (ch.children || []).reduce(
                          (s, child) => s + (child._count?.quizzes || 0),
                          0
                        )
                        const total = quizCount + childQuizCount
                        return (
                          <div
                            key={ch.id}
                            className="flex items-center justify-between py-1.5 text-sm"
                          >
                            <span className="text-muted-foreground truncate">
                              Ch. {ch.number} - {ch.title}
                            </span>
                            <Badge
                              variant="secondary"
                              className="bg-gold/10 text-gold shrink-0 ml-2"
                            >
                              {total}
                            </Badge>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="kabbalah-card">
                <CardHeader>
                  <CardTitle className="text-base font-serif">
                    Flashcards par catégorie
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {Object.entries(
                      flashcards.reduce<Record<string, number>>(
                        (acc, fc) => {
                          acc[fc.category] = (acc[fc.category] || 0) + 1
                          return acc
                        },
                        {}
                      )
                    )
                      .sort((a, b) => b[1] - a[1])
                      .map(([category, count]) => (
                        <div
                          key={category}
                          className="flex items-center justify-between py-1.5 text-sm"
                        >
                          <span className="text-muted-foreground">
                            {category}
                          </span>
                          <Badge
                            variant="secondary"
                            className="bg-violet-500/10 text-violet-600 dark:text-violet-400 shrink-0 ml-2"
                          >
                            {count}
                          </Badge>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Quiz Form Dialog */}
        <QuizFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          editingQuiz={editingQuiz}
          chapters={chapters}
          flatChapters={flatChapters}
          onSuccess={refreshData}
        />

        {/* Delete Confirmation Dialog */}
        <AlertDialog
          open={deleteTarget !== null}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
              <AlertDialogDescription>
                Êtes-vous sûr de vouloir supprimer cette question ? Cette action
                est irréversible.
                {deleteTarget && (
                  <span className="block mt-2 text-foreground font-medium italic">
                    &ldquo;{deleteTarget.question}&rdquo;
                  </span>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deleteTarget) {
                    deleteMutation.mutate(deleteTarget.id)
                  }
                }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleteMutation.isPending && (
                  <Loader2 className="size-4 animate-spin mr-2" />
                )}
                Supprimer
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </motion.div>
    </div>
  )
}
