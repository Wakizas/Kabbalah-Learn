import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getOrCreateDemoUser, calculateLevel } from '@/lib/helpers'

export async function POST(request: Request) {
  try {
    const user = await getOrCreateDemoUser()

    if (!user.isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const body = await request.json()
    const { chapterId, question, options, correctAnswer, explanation } =
      body as {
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

    // Check if chapter exists
    const chapter = await db.chapter.findUnique({
      where: { id: chapterId },
    })
    if (!chapter) {
      return NextResponse.json(
        { error: 'Chapter not found' },
        { status: 404 }
      )
    }

    const quiz = await db.quiz.create({
      data: {
        chapterId,
        question,
        options: JSON.stringify(options),
        correctAnswer,
        explanation,
      },
    })

    return NextResponse.json({
      message: 'Quiz created successfully',
      quiz: {
        id: quiz.id,
        chapterId: quiz.chapterId,
        question: quiz.question,
        options: JSON.parse(quiz.options),
        correctAnswer: quiz.correctAnswer,
        explanation: quiz.explanation,
      },
    })
  } catch (error) {
    console.error('Create quiz error:', error)
    return NextResponse.json(
      { error: 'Failed to create quiz' },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getOrCreateDemoUser()

    if (!user.isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const body = await request.json()
    const { quizId, chapterId, question, options, correctAnswer, explanation } =
      body as {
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

    const existingQuiz = await db.quiz.findUnique({
      where: { id: quizId },
    })
    if (!existingQuiz) {
      return NextResponse.json({ error: 'Quiz not found' }, { status: 404 })
    }

    const updateData: {
      chapterId?: number
      question?: string
      options?: string
      correctAnswer?: number
      explanation?: string
    } = {}
    if (chapterId !== undefined) updateData.chapterId = chapterId
    if (question !== undefined) updateData.question = question
    if (options !== undefined) updateData.options = JSON.stringify(options)
    if (correctAnswer !== undefined) updateData.correctAnswer = correctAnswer
    if (explanation !== undefined) updateData.explanation = explanation

    const quiz = await db.quiz.update({
      where: { id: quizId },
      data: updateData,
    })

    return NextResponse.json({
      message: 'Quiz updated successfully',
      quiz: {
        id: quiz.id,
        chapterId: quiz.chapterId,
        question: quiz.question,
        options: JSON.parse(quiz.options),
        correctAnswer: quiz.correctAnswer,
        explanation: quiz.explanation,
      },
    })
  } catch (error) {
    console.error('Update quiz error:', error)
    return NextResponse.json(
      { error: 'Failed to update quiz' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getOrCreateDemoUser()

    if (!user.isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const body = await request.json()
    const { quizId } = body as { quizId: number }

    if (!quizId) {
      return NextResponse.json(
        { error: 'quizId is required' },
        { status: 400 }
      )
    }

    const existingQuiz = await db.quiz.findUnique({
      where: { id: quizId },
    })
    if (!existingQuiz) {
      return NextResponse.json({ error: 'Quiz not found' }, { status: 404 })
    }

    // Delete associated user answers first
    await db.userQuizAnswer.deleteMany({
      where: { quizId },
    })

    await db.quiz.delete({
      where: { id: quizId },
    })

    return NextResponse.json({
      message: 'Quiz deleted successfully',
    })
  } catch (error) {
    console.error('Delete quiz error:', error)
    return NextResponse.json(
      { error: 'Failed to delete quiz' },
      { status: 500 }
    )
  }
}
