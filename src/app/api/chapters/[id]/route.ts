import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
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

    const chapter = await db.chapter.findUnique({
      where: { id: chapterId },
      include: {
        children: {
          orderBy: { order: 'asc' },
        },
        quizzes: {
          orderBy: { id: 'asc' },
        },
        parent: true,
      },
    })

    if (!chapter) {
      return NextResponse.json(
        { error: 'Chapter not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(chapter)
  } catch (error) {
    console.error('Get chapter error:', error)
    return NextResponse.json(
      { error: 'Failed to get chapter' },
      { status: 500 }
    )
  }
}
