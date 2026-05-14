import { NextResponse } from 'next/server'
import { saveNote } from '@/lib/supabase/queries'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { chapterId, notes } = body as {
      chapterId: number
      notes: string
    }

    if (!chapterId || notes === undefined) {
      return NextResponse.json(
        { error: 'chapterId and notes are required' },
        { status: 400 }
      )
    }

    const result = await saveNote(chapterId, notes)
    return NextResponse.json(result)
  } catch (error) {
    console.error('Save note error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Failed to save note' },
      { status: 500 }
    )
  }
}
