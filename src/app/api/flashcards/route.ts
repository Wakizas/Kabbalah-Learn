import { NextResponse } from 'next/server'
import { getFlashcards } from '@/lib/supabase/queries'

export async function GET() {
  try {
    const flashcards = await getFlashcards()
    return NextResponse.json(flashcards)
  } catch (error) {
    console.error('Get flashcards error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Failed to get flashcards' },
      { status: 500 }
    )
  }
}
