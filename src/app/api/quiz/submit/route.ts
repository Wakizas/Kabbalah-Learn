import { NextResponse } from 'next/server'
import { submitQuiz } from '@/lib/supabase/queries'

interface QuizAnswer {
  quizId: number
  selectedAnswer: number
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { chapterId, answers } = body as {
      chapterId: number
      answers: QuizAnswer[]
    }

    if (!chapterId || !answers || !Array.isArray(answers)) {
      return NextResponse.json(
        { error: 'chapterId and answers array are required' },
        { status: 400 }
      )
    }

    const result = await submitQuiz(chapterId, answers)
    return NextResponse.json(result)
  } catch (error) {
    console.error('Quiz submit error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to submit quiz' },
      { status: 500 }
    )
  }
}
