import { NextResponse } from 'next/server'
import { getUserData } from '@/lib/supabase/queries'

export async function GET() {
  try {
    const data = await getUserData()
    return NextResponse.json(data)
  } catch (error) {
    console.error('Get user error:', error)
    
    if (error instanceof Error && error.message === 'Non authentifié') {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      )
    }
    
    return NextResponse.json(
      { error: 'Impossible de charger les données utilisateur' },
      { status: 500 }
    )
  }
}
