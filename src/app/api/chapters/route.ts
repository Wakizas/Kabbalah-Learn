import { NextResponse } from 'next/server'
import { getChapters } from '@/lib/supabase/queries'
import { mapChapters } from '@/lib/supabase/mappers'

export async function GET() {
  try {
    const chapters = await getChapters()
    return NextResponse.json(mapChapters(chapters))
  } catch (error) {
    console.error('Get chapters error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Failed to get chapters' },
      { status: 500 }
    )
  }
}
