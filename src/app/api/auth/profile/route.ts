import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminJs } from '@supabase/supabase-js'

/**
 * POST /api/auth/profile
 * Ensures the current user has a profile row.
 * Called after authentication to auto-create profiles.
 * Handles the broken trigger gracefully by using upsert.
 */
export async function POST() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    // Check if profile exists
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .single()

    if (existing) {
      return NextResponse.json({ message: 'Profile exists', created: false })
    }

    // Create profile using admin client (bypasses RLS)
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ error: 'Configuration manquante' }, { status: 500 })
    }

    const adminClient = createAdminJs(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    // Use upsert instead of insert to handle race conditions
    // (the trigger might have created the profile between our check and insert)
    const { error: insertError } = await adminClient.from('profiles').upsert({
      id: user.id,
      email: user.email ?? '',
      name: user.user_metadata?.name ?? user.email?.split('@')[0] ?? 'Utilisateur',
      total_points: 0,
      level: 'Novice',
      is_admin: false,
    }, { onConflict: 'id', ignoreDuplicates: true })

    if (insertError) {
      // If upsert failed, try a simpler approach — just check if profile exists now
      // (the trigger might have created it with wrong data)
      const { data: retryProfile } = await adminClient
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .single()

      if (retryProfile) {
        // Profile exists now (probably created by the trigger with partial data)
        // Update it with correct data
        await adminClient
          .from('profiles')
          .update({
            email: user.email ?? '',
            name: user.user_metadata?.name ?? user.email?.split('@')[0] ?? 'Utilisateur',
          })
          .eq('id', user.id)

        return NextResponse.json({ message: 'Profile updated', created: true })
      }

      console.error('[profile] Creation error:', insertError)
      return NextResponse.json({ error: insertError.message }, { status: 500 })
    }

    return NextResponse.json({ message: 'Profile created', created: true })
  } catch (error) {
    console.error('[profile] Ensure error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur inconnue' },
      { status: 500 }
    )
  }
}
