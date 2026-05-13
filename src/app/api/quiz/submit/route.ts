import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getOrCreateDemoUser, addPointsAndCheckBadges } from '@/lib/helpers'

interface QuizAnswer {
  quizId: number
  selectedAnswer: number
}

export async function POST(request: Request) {
  try {
    const user = await getOrCreateDemoUser()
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

    // Get all quizzes for this chapter
    const quizzes = await db.quiz.findMany({
      where: { chapterId },
    })

    if (quizzes.length === 0) {
      return NextResponse.json(
        { error: 'No quizzes found for this chapter' },
        { status: 404 }
      )
    }

    // Calculate results
    const results = answers.map((answer) => {
      const quiz = quizzes.find((q) => q.id === answer.quizId)
      if (!quiz) return null
      const isCorrect = quiz.correctAnswer === answer.selectedAnswer
      return {
        quizId: quiz.id,
        question: quiz.question,
        selectedAnswer: answer.selectedAnswer,
        correctAnswer: quiz.correctAnswer,
        isCorrect,
        explanation: quiz.explanation,
      }
    }).filter(Boolean)

    // Create UserQuizAnswer records
    for (const answer of answers) {
      const quiz = quizzes.find((q) => q.id === answer.quizId)
      if (quiz) {
        await db.userQuizAnswer.create({
          data: {
            userId: user.id,
            quizId: quiz.id,
            selectedAnswer: answer.selectedAnswer,
            isCorrect: quiz.correctAnswer === answer.selectedAnswer,
          },
        })
      }
    }

    const correctCount = results.filter((r) => r && r.isCorrect).length
    const totalQuestions = quizzes.length
    const score = Math.round((correctCount / totalQuestions) * 100)
    const passed = score >= 80

    // Update or create UserProgress
    const existingProgress = await db.userProgress.findUnique({
      where: {
        userId_chapterId: { userId: user.id, chapterId },
      },
    })

    let progress
    let quizFirstPassed = false

    if (existingProgress) {
      const updateData: { quizPassed?: boolean; quizScore?: number } = {}
      if (passed && !existingProgress.quizPassed) {
        updateData.quizPassed = true
        quizFirstPassed = true
      }
      if (passed) {
        updateData.quizScore = score
      }
      progress = await db.userProgress.update({
        where: { id: existingProgress.id },
        data: updateData,
      })
    } else {
      progress = await db.userProgress.create({
        data: {
          userId: user.id,
          chapterId,
          quizPassed: passed,
          quizScore: passed ? score : null,
        },
      })
      if (passed) {
        quizFirstPassed = true
      }
    }

    // Award points if quiz passed for the first time
    let pointsAwarded = 0
    if (quizFirstPassed) {
      pointsAwarded = 20
      const chapter = await db.chapter.findUnique({
        where: { id: chapterId },
      })
      await addPointsAndCheckBadges(
        user.id,
        20,
        `Quiz réussi: ${chapter?.title ?? `Chapitre ${chapterId}`}`,
        `quiz-${chapterId}`
      )

      // Check "Kabbaliste en herbe" badge (first quiz passed)
      const existingBadge = await db.userBadge.findUnique({
        where: {
          userId_badgeId: {
            userId: user.id,
            badgeId: 'kabbalist_apprentice',
          },
        },
      })
      if (!existingBadge) {
        await db.userBadge.create({
          data: { userId: user.id, badgeId: 'kabbalist_apprentice' },
        })
      }

      // Check "Maître des séphiroth" badge (all quizzes passed)
      // Get all unique chapter IDs that have quizzes
      const chaptersWithQuizzes = await db.quiz.findMany({
        select: { chapterId: true },
        distinct: ['chapterId'],
      })
      const chapterIdsWithQuizzes = chaptersWithQuizzes.map((q) => q.chapterId)

      const passedQuizzes = await db.userProgress.findMany({
        where: {
          userId: user.id,
          quizPassed: true,
          chapterId: { in: chapterIdsWithQuizzes },
        },
      })

      if (passedQuizzes.length >= chapterIdsWithQuizzes.length) {
        const existingMasterBadge = await db.userBadge.findUnique({
          where: {
            userId_badgeId: {
              userId: user.id,
              badgeId: 'sephiroth_master',
            },
          },
        })
        if (!existingMasterBadge) {
          await db.userBadge.create({
            data: { userId: user.id, badgeId: 'sephiroth_master' },
          })
        }
      }
    }

    // Get updated user
    const updatedUser = await db.user.findUnique({
      where: { id: user.id },
    })

    return NextResponse.json({
      score,
      passed,
      correctCount,
      totalQuestions,
      results,
      pointsAwarded,
      quizFirstPassed,
      user: updatedUser
        ? {
            totalPoints: updatedUser.totalPoints,
            level: updatedUser.level,
          }
        : null,
    })
  } catch (error) {
    console.error('Quiz submit error:', error)
    return NextResponse.json(
      { error: 'Failed to submit quiz' },
      { status: 500 }
    )
  }
}
