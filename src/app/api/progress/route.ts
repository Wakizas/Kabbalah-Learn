import { NextResponse } from 'next/server'
import { getUserProgress, upsertProgress } from '@/lib/supabase/queries'
import { mapProgressList, mapProgress } from '@/lib/supabase/mappers'

export async function GET() {
  try {
    const progress = await getUserProgress()
    return NextResponse.json(mapProgressList(progress))
  } catch (error) {
    console.error('Get progress error:', error)

    if (error instanceof Error && error.message === 'Non authentifié') {
      // Return empty progress for guest users instead of 401
      return NextResponse.json([])
    }

    return NextResponse.json(
      { error: 'Failed to get progress' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { chapterId, isRead, notes } = body as {
      chapterId: number
      isRead?: boolean
      notes?: string
    }

    if (!chapterId) {
      return NextResponse.json(
        { error: 'chapterId is required' },
        { status: 400 }
      )
    }

    const result = await upsertProgress(chapterId, { isRead, notes })
    return NextResponse.json({
      progress: result.progress ? mapProgress(result.progress) : null,
      pointsAwarded: result.pointsAwarded,
    })
  } catch (error) {
    console.error('Update progress error:', error)

    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    return NextResponse.json(
      { error: 'Failed to update progress' },
      { status: 500 }
    )
  }
}
