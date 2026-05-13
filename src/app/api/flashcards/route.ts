import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getOrCreateDemoUser } from '@/lib/helpers'

export async function GET() {
  try {
    const user = await getOrCreateDemoUser()

    const flashcards = await db.flashcard.findMany({
      orderBy: [{ category: 'asc' }, { id: 'asc' }],
    })

    const userFlashcards = await db.userFlashcard.findMany({
      where: { userId: user.id },
    })

    const flashcardsWithStatus = flashcards.map((flashcard) => {
      const userFlashcard = userFlashcards.find(
        (uf) => uf.flashcardId === flashcard.id
      )
      return {
        id: flashcard.id,
        front: flashcard.front,
        back: flashcard.back,
        category: flashcard.category,
        known: userFlashcard?.known ?? false,
        lastReviewed: userFlashcard?.lastReviewed ?? null,
      }
    })

    return NextResponse.json(flashcardsWithStatus)
  } catch (error) {
    console.error('Get flashcards error:', error)
    return NextResponse.json(
      { error: 'Failed to get flashcards' },
      { status: 500 }
    )
  }
}
