/**
 * Maps Supabase snake_case field names to the camelCase format
 * that the frontend expects (matching the old Prisma schema).
 */

// ─── Quiz mapping ─────────────────────────────────────────────────────────

interface SupabaseQuiz {
  id: number
  chapter_id: number
  question: string
  options: string[] | string  // JSONB can be parsed or string
  correct_answer: number
  explanation: string
}

interface FrontendQuiz {
  id: number
  chapterId: number
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
}

export function mapQuiz(q: SupabaseQuiz): FrontendQuiz {
  return {
    id: q.id,
    chapterId: q.chapter_id,
    question: q.question,
    options: Array.isArray(q.options) ? q.options : JSON.parse(q.options as string),
    correctAnswer: q.correct_answer,
    explanation: q.explanation,
  }
}

export function mapQuizzes(quizzes: SupabaseQuiz[]): FrontendQuiz[] {
  return quizzes.map(mapQuiz)
}

// ─── Chapter mapping ─────────────────────────────────────────────────────

interface SupabaseChapter {
  id: number
  number: string
  title: string
  content: string
  parent_id: number | null
  sort_order: number
  created_at: string
  children?: SupabaseChapter[]
  _count?: { quizzes: number }
  quizzes?: SupabaseQuiz[]
}

interface FrontendChapter {
  id: number
  number: string
  title: string
  content: string
  parentId: number | null
  order: number
  createdAt: string
  children?: FrontendChapter[]
  _count?: { quizzes: number }
  quizzes?: FrontendQuiz[]
}

export function mapChapter(ch: SupabaseChapter): FrontendChapter {
  return {
    id: ch.id,
    number: ch.number,
    title: ch.title,
    content: ch.content,
    parentId: ch.parent_id,
    order: ch.sort_order,
    createdAt: ch.created_at,
    children: ch.children ? ch.children.map(mapChapter) : [],
    _count: ch._count ?? { quizzes: 0 },
    quizzes: ch.quizzes ? ch.quizzes.map(mapQuiz) : undefined,
  }
}

export function mapChapters(chapters: SupabaseChapter[]): FrontendChapter[] {
  return chapters.map(mapChapter)
}

// ─── Progress mapping ─────────────────────────────────────────────────────

interface SupabaseProgress {
  id: string
  user_id: string
  chapter_id: number
  is_read: boolean
  quiz_passed: boolean
  quiz_score: number | null
  notes: string | null
  last_read_at: string | null
  created_at: string
  updated_at: string
  chapter?: SupabaseChapter
}

interface FrontendProgress {
  id: string
  userId: string
  chapterId: number
  isRead: boolean
  quizPassed: boolean
  quizScore: number | null
  notes: string | null
  lastReadAt: string | null
  createdAt: string
  updatedAt: string
  chapter?: {
    id: number
    number: string
    title: string
    order: number
  }
}

export function mapProgress(p: SupabaseProgress): FrontendProgress {
  return {
    id: p.id,
    userId: p.user_id,
    chapterId: p.chapter_id,
    isRead: p.is_read,
    quizPassed: p.quiz_passed,
    quizScore: p.quiz_score,
    notes: p.notes,
    lastReadAt: p.last_read_at,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
    chapter: p.chapter ? {
      id: p.chapter.id,
      number: p.chapter.number,
      title: p.chapter.title,
      order: p.chapter.sort_order,
    } : undefined,
  }
}

export function mapProgressList(progresses: SupabaseProgress[]): FrontendProgress[] {
  return progresses.map(mapProgress)
}
