import { NextResponse } from 'next/server'
import { getCurrentUserId, awardBadge } from '@/lib/supabase/queries'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { badgeId } = body as { badgeId: string }

    if (!badgeId) {
      return NextResponse.json(
        { error: 'badgeId is required' },
        { status: 400 }
      )
    }

    const userId = await getCurrentUserId()
    await awardBadge(userId, badgeId)

    return NextResponse.json({
      message: 'Badge awarded successfully',
      badgeId,
    })
  } catch (error) {
    console.error('Award badge error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Failed to award badge' },
      { status: 500 }
    )
  }
}
