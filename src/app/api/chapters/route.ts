import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const chapters = await db.chapter.findMany({
      orderBy: { order: 'asc' },
      include: {
        children: {
          orderBy: { order: 'asc' },
        },
        _count: {
          select: { quizzes: true },
        },
      },
    })

    // Only return top-level chapters with their children nested
    const topLevelChapters = chapters.filter((c) => c.parentId === null)

    return NextResponse.json(topLevelChapters)
  } catch (error) {
    console.error('Get chapters error:', error)
    return NextResponse.json(
      { error: 'Failed to get chapters' },
      { status: 500 }
    )
  }
}
