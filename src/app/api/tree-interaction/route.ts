import { NextResponse } from 'next/server'
import { trackTreeInteraction } from '@/lib/supabase/queries'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { sephirah } = body as { sephirah: string }

    if (!sephirah) {
      return NextResponse.json(
        { error: 'sephirah is required' },
        { status: 400 }
      )
    }

    const result = await trackTreeInteraction(sephirah)
    return NextResponse.json(result)
  } catch (error) {
    console.error('Tree interaction error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Failed to track tree interaction' },
      { status: 500 }
    )
  }
}
