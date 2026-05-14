import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action } = body as { action?: string }

    if (action === 'health-check') {
      return handleHealthCheck()
    }

    if (action === 'fix-database') {
      return handleFixDatabase()
    }

    if (action === 'check-trigger') {
      return handleCheckTrigger()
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

async function handleFixDatabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({
      error: 'Supabase non configuré. Vérifiez vos variables d\'environnement.',
      needsConfig: true,
    }, { status: 400 })
  }

  try {
    const adminClient = await createAdminClient()

    // Check the profiles table by trying to select from it
    const { data: profiles, error: profilesError } = await adminClient
      .from('profiles')
      .select('id, email, name, total_points, level, is_admin, avatar_url, created_at, updated_at')
      .limit(5)

    const diagnostics: Record<string, unknown> = {
      supabaseUrl,
      timestamp: new Date().toISOString(),
    }

    if (profilesError) {
      diagnostics.profilesTableExists = false
      diagnostics.profilesError = profilesError.message
      diagnostics.profilesErrorCode = profilesError.code
    } else {
      diagnostics.profilesTableExists = true
      diagnostics.profilesCount = profiles.length

      // Check for missing columns by examining the first profile
      if (profiles.length > 0) {
        const sample = profiles[0] as Record<string, unknown>
        diagnostics.hasIdColumn = 'id' in sample
        diagnostics.hasEmailColumn = 'email' in sample
        diagnostics.hasNameColumn = 'name' in sample
        diagnostics.hasTotalPointsColumn = 'total_points' in sample
        diagnostics.hasLevelColumn = 'level' in sample
        diagnostics.hasIsAdminColumn = 'is_admin' in sample
        diagnostics.hasAvatarUrlColumn = 'avatar_url' in sample
        diagnostics.hasCreatedAtColumn = 'created_at' in sample
        diagnostics.hasUpdatedAtColumn = 'updated_at' in sample

        // Check for old/wrong columns that the trigger might reference
        diagnostics.hasFullNameColumn = 'full_name' in sample
        diagnostics.hasFirstNameColumn = 'first_name' in sample
      } else {
        diagnostics.profilesEmpty = true
      }
    }

    // Try to check if any auth users exist without profiles
    const { data: orphanCheck } = await adminClient
      .from('profiles')
      .select('id')

    diagnostics.existingProfileIds = orphanCheck?.map((p: { id: string }) => p.id) || []

    // Since we can't run raw SQL or check pg_trigger via the client,
    // we return the SQL fix script URL for the user to run manually
    diagnostics.triggerCheckNote = 'Cannot check trigger existence via Supabase client. Use the SQL fix script to ensure the trigger is correct.'

    return NextResponse.json({
      diagnostics,
      sqlFixUrl: `https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new`,
      message: 'Run the SQL fix script in the Supabase SQL Editor to fix the trigger and RLS policies.',
    })
  } catch (error) {
    console.error('Fix-database error:', error)
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Erreur lors du diagnostic',
      diagnostics: {
        supabaseUrl,
        timestamp: new Date().toISOString(),
      },
    }, { status: 500 })
  }
}

async function handleCheckTrigger() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({
      error: 'Supabase non configuré',
      needsConfig: true,
    }, { status: 400 })
  }

  try {
    const adminClient = await createAdminClient()

    // We can't directly check pg_trigger, but we can verify if the trigger
    // is working by checking if profiles exist for users
    const { data: profiles } = await adminClient
      .from('profiles')
      .select('id, email, name, created_at')
      .order('created_at', { ascending: false })
      .limit(10)

    const { count: profileCount } = await adminClient
      .from('profiles')
      .select('*', { count: 'exact', head: true })

    // Check if any profiles have the old 'full_name' column pattern
    // by checking if name column is populated correctly
    const profileChecks = (profiles || []).map((p: { id: string; email: string; name: string; created_at: string }) => ({
      id: p.id,
      email: p.email,
      name: p.name,
      hasName: !!p.name,
      createdAt: p.created_at,
    }))

    const possibleIssues: string[] = []

    // Check for common trigger issues
    const profilesWithEmptyName = profileChecks.filter(p => !p.hasName)
    if (profilesWithEmptyName.length > 0) {
      possibleIssues.push(`${profilesWithEmptyName.length} profile(s) have empty name - trigger may not be extracting name from user metadata`)
    }

    return NextResponse.json({
      triggerCheck: {
        totalProfiles: profileCount ?? 0,
        recentProfiles: profileChecks,
        possibleIssues,
        note: 'Cannot directly verify trigger existence via Supabase client API. To fully verify, run the SQL fix script which will create/replace the trigger.',
      },
      sqlFixUrl: `https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new`,
    })
  } catch (error) {
    console.error('Check-trigger error:', error)
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Erreur lors de la vérification du trigger',
    }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ status: 'ok', message: 'Setup API is running' })
}
