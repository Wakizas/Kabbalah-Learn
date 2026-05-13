import { NextResponse } from 'next/server'
import { getChapter } from '@/lib/supabase/queries'
import { mapChapter } from '@/lib/supabase/mappers'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const chapterId = parseInt(id, 10)
    
    if (isNaN(chapterId)) {
      return NextResponse.json(
        { error: 'Invalid chapter ID' },
        { status: 400 }
      )
    }
    
    const chapter = await getChapter(chapterId)
    
    if (!chapter) {
      return NextResponse.json(
        { error: 'Chapter not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json(mapChapter(chapter))
  } catch (error) {
    console.error('Get chapter error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Failed to get chapter' },
      { status: 500 }
    )
  }
}
