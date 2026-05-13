import { NextResponse } from 'next/server'
import { getChaptersAdmin } from '@/lib/supabase/queries'

export async function GET() {
  try {
    // Use admin client to bypass RLS issues (profiles table has recursive policies)
    const chapters = await getChaptersAdmin()
    return NextResponse.json(chapters)
  } catch (error) {
    console.error('Get chapters error:', error)
    return NextResponse.json(
      { error: 'Failed to get chapters' },
      { status: 500 }
    )
  }
}
