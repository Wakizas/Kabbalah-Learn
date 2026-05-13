import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { DEMO_USER_EMAIL } from '@/lib/helpers'
import { readFileSync } from 'fs'
import { join } from 'path'

interface ChapterData {
  id: number
  number: string
  title: string
  content: string
  parentId: number | null
  order: number
}

interface QuizData {
  id: number
  chapterId: number
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
}

interface FlashcardData {
  id: number
  front: string
  back: string
  category: string
}

interface BadgeData {
  id: string
  name: string
  description: string
  icon: string
  threshold: number | null
}

interface ChallengeData {
  id: string
  type: string
  title: string
  description: string
  target: number
  points: number
  icon: string
}

function readJsonFile<T>(filename: string): T {
  const filePath = join(process.cwd(), 'public', 'data', filename)
  const content = readFileSync(filePath, 'utf-8')
  return JSON.parse(content) as T
}

export async function POST() {
  try {
    // Create demo user if not exists
    const demoUser = await db.user.upsert({
      where: { email: DEMO_USER_EMAIL },
      update: {},
      create: {
        email: DEMO_USER_EMAIL,
        name: 'Étudiant Kabbalah',
        isAdmin: true,
      },
    })

    // Read JSON data files from public/data/
    const chapters = readJsonFile<ChapterData[]>('chapters.json')
    const quizzes = readJsonFile<QuizData[]>('quizzes.json')
    const flashcards = readJsonFile<FlashcardData[]>('flashcards.json')
    const badges = readJsonFile<BadgeData[]>('badges.json')
    const challenges = readJsonFile<ChallengeData[]>('challenges.json')

    // Seed chapters
    for (const chapter of chapters) {
      await db.chapter.upsert({
        where: { id: chapter.id },
        update: {
          number: chapter.number,
          title: chapter.title,
          content: chapter.content,
          parentId: chapter.parentId,
          order: chapter.order,
        },
        create: {
          id: chapter.id,
          number: chapter.number,
          title: chapter.title,
          content: chapter.content,
          parentId: chapter.parentId,
          order: chapter.order,
        },
      })
    }

    // Seed quizzes
    for (const quiz of quizzes) {
      await db.quiz.upsert({
        where: { id: quiz.id },
        update: {
          chapterId: quiz.chapterId,
          question: quiz.question,
          options: JSON.stringify(quiz.options),
          correctAnswer: quiz.correctAnswer,
          explanation: quiz.explanation,
        },
        create: {
          id: quiz.id,
          chapterId: quiz.chapterId,
          question: quiz.question,
          options: JSON.stringify(quiz.options),
          correctAnswer: quiz.correctAnswer,
          explanation: quiz.explanation,
        },
      })
    }

    // Seed flashcards
    for (const flashcard of flashcards) {
      await db.flashcard.upsert({
        where: { id: flashcard.id },
        update: {
          front: flashcard.front,
          back: flashcard.back,
          category: flashcard.category,
        },
        create: {
          id: flashcard.id,
          front: flashcard.front,
          back: flashcard.back,
          category: flashcard.category,
        },
      })
    }

    // Seed badges
    for (const badge of badges) {
      await db.badge.upsert({
        where: { id: badge.id },
        update: {
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
        },
        create: {
          id: badge.id,
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
        },
      })
    }

    // Seed challenges - need to map string IDs to autoincrement
    // Use a mapping: we'll create challenges and track their new IDs
    // Since Challenge uses autoincrement, we need to check if they already exist
    const existingChallenges = await db.challenge.findMany()
    const existingTitles = new Set(existingChallenges.map((c) => c.title))

    for (const challenge of challenges) {
      if (!existingTitles.has(challenge.title)) {
        await db.challenge.create({
          data: {
            title: challenge.title,
            description: challenge.description,
            type: challenge.type,
            targetValue: challenge.target,
            points: challenge.points,
          },
        })
      }
    }

    // Award "Premier pas" badge to demo user
    const firstLoginBadge = await db.userBadge.findUnique({
      where: {
        userId_badgeId: { userId: demoUser.id, badgeId: 'first_login' },
      },
    })
    if (!firstLoginBadge) {
      await db.userBadge.create({
        data: { userId: demoUser.id, badgeId: 'first_login' },
      })
    }

    return NextResponse.json({
      message: 'Database seeded successfully',
      stats: {
        chapters: chapters.length,
        quizzes: quizzes.length,
        flashcards: flashcards.length,
        badges: badges.length,
        challenges: challenges.length,
      },
    })
  } catch (error) {
    console.error('Seed error:', error)
    return NextResponse.json(
      { error: 'Failed to seed database', details: String(error) },
      { status: 500 }
    )
  }
}
