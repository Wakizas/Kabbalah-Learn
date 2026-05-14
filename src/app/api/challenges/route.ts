import { NextResponse } from 'next/server'
import { getChallenges } from '@/lib/supabase/queries'

export async function GET() {
  try {
    const data = await getChallenges()
    return NextResponse.json(data)
  } catch (error) {
    console.error('Get challenges error:', error)

    if (error instanceof Error && error.message === 'Non authentifié') {
      // Return empty challenges for guest users
      return NextResponse.json({
        date: new Date().toISOString().split('T')[0],
        challenges: [],
      })
    }

    return NextResponse.json(
      { error: 'Failed to get challenges' },
      { status: 500 }
    )
  }
}
