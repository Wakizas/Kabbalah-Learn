import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getOrCreateDemoUser } from '@/lib/helpers'

const SEPHIROTH = [
  'Kéther',
  'Hohmah',
  'Binah',
  'Hessed',
  'Gébourah',
  'Tiphéreth',
  'Netsah',
  'Hod',
  'Iésod',
  'Malhouth',
]

export async function POST(request: Request) {
  try {
    const user = await getOrCreateDemoUser()
    const body = await request.json()
    const { sephirah } = body as { sephirah: string }

    if (!sephirah) {
      return NextResponse.json(
        { error: 'sephirah is required' },
        { status: 400 }
      )
    }

    // Create interaction (upsert to avoid duplicates)
    await db.treeInteraction.upsert({
      where: {
        userId_sephirah: {
          userId: user.id,
          sephirah,
        },
      },
      update: {},
      create: {
        userId: user.id,
        sephirah,
      },
    })

    // Get all clicked sephiroth
    const interactions = await db.treeInteraction.findMany({
      where: { userId: user.id },
      select: { sephirah: true },
    })

    const clickedSephirah = interactions.map((i) => i.sephirah)

    // Check "Artiste de l'Arbre" badge (all 10 sephiroth clicked)
    const allClicked = SEPHIROTH.every((s) => clickedSephirah.includes(s))
    if (allClicked) {
      const existingBadge = await db.userBadge.findUnique({
        where: {
          userId_badgeId: { userId: user.id, badgeId: 'tree_artist' },
        },
      })
      if (!existingBadge) {
        await db.userBadge.create({
          data: { userId: user.id, badgeId: 'tree_artist' },
        })
      }
    }

    return NextResponse.json({
      clickedSephirah,
      totalClicked: clickedSephirah.length,
      allSephirahClicked: allClicked,
      allSephirah: SEPHIROTH,
    })
  } catch (error) {
    console.error('Tree interaction error:', error)
    return NextResponse.json(
      { error: 'Failed to track tree interaction' },
      { status: 500 }
    )
  }
}
