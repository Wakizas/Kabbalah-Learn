import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getOrCreateDemoUser } from '@/lib/helpers'

export async function POST(request: Request) {
  try {
    const user = await getOrCreateDemoUser()
    const body = await request.json()
    const { flashcardId, known } = body as {
      flashcardId: number
      known: boolean
    }

    if (flashcardId === undefined || known === undefined) {
      return NextResponse.json(
        { error: 'flashcardId and known are required' },
        { status: 400 }
      )
    }

    // Check if flashcard exists
    const flashcard = await db.flashcard.findUnique({
      where: { id: flashcardId },
    })
    if (!flashcard) {
      return NextResponse.json(
        { error: 'Flashcard not found' },
        { status: 404 }
      )
    }

    // Upsert user flashcard
    await db.userFlashcard.upsert({
      where: {
        userId_flashcardId: {
          userId: user.id,
          flashcardId,
        },
      },
      update: {
        known,
        lastReviewed: new Date(),
      },
      create: {
        userId: user.id,
        flashcardId,
        known,
        lastReviewed: new Date(),
      },
    })

    // Check "Mémoire d'éléphant" badge (50 flashcards reviewed)
    const reviewedCount = await db.userFlashcard.count({
      where: { userId: user.id },
    })
    if (reviewedCount >= 50) {
      const existingBadge = await db.userBadge.findUnique({
        where: {
          userId_badgeId: { userId: user.id, badgeId: 'flashcard_adept' },
        },
      })
      if (!existingBadge) {
        await db.userBadge.create({
          data: { userId: user.id, badgeId: 'flashcard_adept' },
        })
      }
    }

    return NextResponse.json({
      message: 'Flashcard status updated',
      flashcardId,
      known,
    })
  } catch (error) {
    console.error('Update flashcard error:', error)
    return NextResponse.json(
      { error: 'Failed to update flashcard' },
      { status: 500 }
    )
  }
}
