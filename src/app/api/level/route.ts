import { NextResponse } from 'next/server'
import { getLevelInfo } from '@/lib/supabase/queries'

export async function GET() {
  try {
    const data = await getLevelInfo()
    return NextResponse.json(data)
  } catch (error) {
    console.error('Get level error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Failed to get level info' },
      { status: 500 }
    )
  }
}
