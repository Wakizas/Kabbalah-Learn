import { NextResponse } from 'next/server'
import { createAdminClient, createClient } from '@/lib/supabase/server'

/**
 * GET /api/flashcards
 * Guest-friendly: Returns all flashcards. Authenticated users also get their known/unknown status.
 */
export async function GET() {
  try {
    // Use admin client to fetch all flashcards (guest-friendly)
    const admin = await createAdminClient()

    const { data: flashcards, error: fcError } = await admin
      .from('flashcards')
      .select('*')
      .order('category')
      .order('id')

    if (fcError) {
      console.error('Flashcards query error:', fcError)
      return NextResponse.json({ error: 'Failed to get flashcards' }, { status: 500 })
    }

    // Try to get user-specific data (known/unknown status)
    const userFlashcardMap = new Map()

    try {
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (user) {
        const { data: userFlashcards } = await supabase
          .from('user_flashcards')
          .select('*')
          .eq('user_id', user.id)

        for (const uf of (userFlashcards || [])) {
          userFlashcardMap.set(uf.flashcard_id, uf)
        }
      }
    } catch {
      // Non-authenticated — user status stays default (unknown = false)
    }

    const result = flashcards.map((fc: { id: number; front: string; back: string; category: string }) => ({
      id: fc.id,
      front: fc.front,
      back: fc.back,
      category: fc.category,
      known: userFlashcardMap.get(fc.id)?.known ?? false,
      lastReviewed: userFlashcardMap.get(fc.id)?.last_reviewed ?? null,
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('Get flashcards error:', error)
    return NextResponse.json(
      { error: 'Failed to get flashcards' },
      { status: 500 }
    )
  }
}
