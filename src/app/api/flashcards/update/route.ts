import { NextResponse } from 'next/server'
import { updateFlashcard } from '@/lib/supabase/queries'

export async function POST(request: Request) {
  try {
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

    const result = await updateFlashcard(flashcardId, known)
    return NextResponse.json({
      message: 'Flashcard status updated',
      ...result,
    })
  } catch (error) {
    console.error('Update flashcard error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Failed to update flashcard' },
      { status: 500 }
    )
  }
}
