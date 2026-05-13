import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getOrCreateDemoUser, addPointsAndCheckBadges } from '@/lib/helpers'

export async function POST(request: Request) {
  try {
    const user = await getOrCreateDemoUser()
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

    // Check if chapter exists
    const chapter = await db.chapter.findUnique({
      where: { id: chapterId },
    })
    if (!chapter) {
      return NextResponse.json(
        { error: 'Chapter not found' },
        { status: 404 }
      )
    }

    // Find existing progress
    const existingProgress = await db.userProgress.findUnique({
      where: {
        userId_chapterId: { userId: user.id, chapterId },
      },
    })

    if (existingProgress) {
      await db.userProgress.update({
        where: { id: existingProgress.id },
        data: { notes },
      })
    } else {
      await db.userProgress.create({
        data: {
          userId: user.id,
          chapterId,
          notes,
        },
      })
    }

    // Check if note points already awarded today
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    const todayNotePoints = await db.pointsHistory.findFirst({
      where: {
        userId: user.id,
        reason: { contains: 'Note sauvegardée' },
        createdAt: { gte: todayStart },
      },
    })

    let pointsAwarded = 0
    if (!todayNotePoints) {
      pointsAwarded = 5
      await addPointsAndCheckBadges(
        user.id,
        5,
        `Note sauvegardée: ${chapter.title}`,
        `note-${chapterId}`
      )
    }

    return NextResponse.json({
      message: 'Note saved successfully',
      pointsAwarded,
    })
  } catch (error) {
    console.error('Save note error:', error)
    return NextResponse.json(
      { error: 'Failed to save note' },
      { status: 500 }
    )
  }
}
