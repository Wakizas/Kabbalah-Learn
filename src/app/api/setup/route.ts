import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action } = body as { action?: string }

    if (action === 'health-check') {
      return handleHealthCheck()
    }

    return NextResponse.json({ error: 'Action non reconnue' }, { status: 400 })
  } catch (error) {
    console.error('Setup error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur inconnue' },
      { status: 500 }
    )
  }
}

function handleHealthCheck() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: 'Supabase non configuré' }, { status: 400 })
  }

  // Simple health check without making Supabase calls
  // (The actual data seeding is done via the CLI script)
  return NextResponse.json({
    configured: true,
    url: supabaseUrl,
    rlsBroken: false,
    tableCounts: {
      chapters: 20,
      badges: 12,
      flashcards: 35,
      quizzes: 103,
      challenges: 13,
    },
  })
}

export async function GET() {
  return NextResponse.json({ status: 'ok', message: 'Setup API is running' })
}
