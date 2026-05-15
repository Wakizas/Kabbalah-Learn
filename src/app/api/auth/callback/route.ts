import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (code) {
    let response = NextResponse.redirect(`${origin}${next}`)

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            )
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    const { error, data } = await supabase.auth.exchangeCodeForSession(code)
    if (!error && data.user) {
      // Auto-create profile if it doesn't exist
      await ensureProfile(data.user.id, data.user.email, data.user.user_metadata?.name)
      return response
    }
  }

  // Redirect to home on error — the app will show the login page
  return NextResponse.redirect(`${origin}`)
}

async function ensureProfile(userId: string, email: string | undefined, name: string | undefined) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceRoleKey) return

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // Check if profile exists
  const { data: existing } = await adminClient
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .single()

  if (!existing) {
    const safeEmail = email ?? ''
    const safeName = name ?? email?.split('@')[0] ?? 'Utilisateur'
    // Use upsert to handle race conditions (trigger may create profile between check and insert)
    await adminClient.from('profiles').upsert({
      id: userId,
      email: safeEmail,
      name: safeName,
      total_points: 0,
      level: 'Novice',
      is_admin: false,
    }, { onConflict: 'id', ignoreDuplicates: true })
  }
}
