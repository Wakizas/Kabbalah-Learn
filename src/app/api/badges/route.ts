import { NextResponse } from 'next/server'
import { getBadges } from '@/lib/supabase/queries'

export async function GET() {
  try {
    const badges = await getBadges()
    return NextResponse.json(badges)
  } catch (error) {
    console.error('Get badges error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Failed to get badges' },
      { status: 500 }
    )
  }
}
