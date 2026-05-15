import { NextResponse } from 'next/server'
import { adminCreateQuiz, adminUpdateQuiz, adminDeleteQuiz } from '@/lib/supabase/queries'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { chapterId, question, options, correctAnswer, explanation } = body as {
      chapterId: number
      question: string
      options: string[]
      correctAnswer: number
      explanation: string
    }

    if (!chapterId || !question || !options || correctAnswer === undefined || !explanation) {
      return NextResponse.json(
        { error: 'All fields are required: chapterId, question, options, correctAnswer, explanation' },
        { status: 400 }
      )
    }

    const quiz = await adminCreateQuiz({ chapterId, question, options, correctAnswer, explanation })

    return NextResponse.json({
      message: 'Quiz created successfully',
      quiz,
    })
  } catch (error) {
    console.error('Create quiz error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    if (error instanceof Error && error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
    }
    
    return NextResponse.json(
      { error: 'Failed to create quiz' },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { quizId, chapterId, question, options, correctAnswer, explanation } = body as {
      quizId: number
      chapterId?: number
      question?: string
      options?: string[]
      correctAnswer?: number
      explanation?: string
    }

    if (!quizId) {
      return NextResponse.json(
        { error: 'quizId is required' },
        { status: 400 }
      )
    }

    const quiz = await adminUpdateQuiz(quizId, {
      chapterId,
      question,
      options,
      correctAnswer,
      explanation,
    })

    return NextResponse.json({
      message: 'Quiz updated successfully',
      quiz,
    })
  } catch (error) {
    console.error('Update quiz error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    if (error instanceof Error && error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
    }
    
    return NextResponse.json(
      { error: 'Failed to update quiz' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await request.json()
    const { quizId } = body as { quizId: number }

    if (!quizId) {
      return NextResponse.json(
        { error: 'quizId is required' },
        { status: 400 }
      )
    }

    await adminDeleteQuiz(quizId)

    return NextResponse.json({
      message: 'Quiz deleted successfully',
    })
  } catch (error) {
    console.error('Delete quiz error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    if (error instanceof Error && error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
    }
    
    return NextResponse.json(
      { error: 'Failed to delete quiz' },
      { status: 500 }
    )
  }
}
