import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getOrCreateDemoUser, addPointsAndCheckBadges } from '@/lib/helpers'

export async function GET() {
  try {
    const user = await getOrCreateDemoUser()

    const progress = await db.userProgress.findMany({
      where: { userId: user.id },
      include: {
        chapter: {
          select: {
            id: true,
            number: true,
            title: true,
            order: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    })

    return NextResponse.json(progress)
  } catch (error) {
    console.error('Get progress error:', error)
    return NextResponse.json(
      { error: 'Failed to get progress' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const user = await getOrCreateDemoUser()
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

    let progress
    let pointsAwarded = false

    if (existingProgress) {
      // Update existing progress
      const updateData: {
        isRead?: boolean
        notes?: string
        lastReadAt?: Date
      } = {}
      if (isRead !== undefined) updateData.isRead = isRead
      if (notes !== undefined) updateData.notes = notes
      if (isRead === true) updateData.lastReadAt = new Date()

      progress = await db.userProgress.update({
        where: { id: existingProgress.id },
        data: updateData,
        include: { chapter: true },
      })

      // Award points if marking as read for the first time
      if (isRead === true && !existingProgress.isRead) {
        pointsAwarded = true
        await addPointsAndCheckBadges(
          user.id,
          10,
          `Chapitre lu: ${chapter.title}`,
          `chapter-${chapterId}`
        )
      }
    } else {
      // Create new progress
      progress = await db.userProgress.create({
        data: {
          userId: user.id,
          chapterId,
          isRead: isRead ?? false,
          notes: notes ?? null,
          lastReadAt: isRead ? new Date() : null,
        },
        include: { chapter: true },
      })

      // Award points if marking as read
      if (isRead === true) {
        pointsAwarded = true
        await addPointsAndCheckBadges(
          user.id,
          10,
          `Chapitre lu: ${chapter.title}`,
          `chapter-${chapterId}`
        )
      }
    }

    // Check "Lecteur assidu" badge (5+ chapters read)
    if (pointsAwarded || isRead === true) {
      const readCount = await db.userProgress.count({
        where: { userId: user.id, isRead: true },
      })
      if (readCount >= 5) {
        const existingBadge = await db.userBadge.findUnique({
          where: {
            userId_badgeId: { userId: user.id, badgeId: 'avid_reader' },
          },
        })
        if (!existingBadge) {
          await db.userBadge.create({
            data: { userId: user.id, badgeId: 'avid_reader' },
          })
        }
      }

      // Check "Dévoreur de livres" badge (all chapters read)
      const totalChapters = await db.chapter.count()
      if (readCount >= totalChapters) {
        const existingBadge = await db.userBadge.findUnique({
          where: {
            userId_badgeId: { userId: user.id, badgeId: 'bookworm' },
          },
        })
        if (!existingBadge) {
          await db.userBadge.create({
            data: { userId: user.id, badgeId: 'bookworm' },
          })
        }
      }
    }

    return NextResponse.json({
      progress,
      pointsAwarded,
    })
  } catch (error) {
    console.error('Update progress error:', error)
    return NextResponse.json(
      { error: 'Failed to update progress' },
      { status: 500 }
    )
  }
}
