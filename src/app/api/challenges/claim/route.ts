import { NextResponse } from 'next/server'
import { claimChallenge } from '@/lib/supabase/queries'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { challengeId, date } = body as {
      challengeId: number
      date: string
    }

    if (!challengeId || !date) {
      return NextResponse.json(
        { error: 'challengeId and date are required' },
        { status: 400 }
      )
    }

    const result = await claimChallenge(challengeId, date)
    return NextResponse.json(result)
  } catch (error) {
    console.error('Claim challenge error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    const message = error instanceof Error ? error.message : 'Failed to claim challenge'
    const status = message === 'Défi non encore complété' ? 400 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
