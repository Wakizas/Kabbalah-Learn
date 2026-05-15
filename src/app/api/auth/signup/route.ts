import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminJs } from '@supabase/supabase-js'

/**
 * POST /api/auth/signup
 *
 * Server-side signup that handles the broken handle_new_user trigger gracefully.
 * If the trigger fails (NOT NULL violation on profiles.email), we:
 *   1. Check if the user was still created in auth.users (sometimes the user IS created)
 *   2. If yes, create the profile manually using the admin client
 *   3. If no, return the error with instructions for fixing the trigger
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { email, password, name } = body as { email: string; password: string; name?: string }

    if (!email || !password) {
      return NextResponse.json({ error: 'Email et mot de passe requis' }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Le mot de passe doit contenir au moins 6 caractères' }, { status: 400 })
    }

    const supabase = await createClient()

    // Try to sign up
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name: name || email.split('@')[0] },
      },
    })

    if (signUpError) {
      const errMsg = signUpError.message.toLowerCase()
      const isTriggerError =
        errMsg.includes('null value') ||
        errMsg.includes('not-null') ||
        errMsg.includes('23502') ||
        errMsg.includes('saving new user') ||
        errMsg.includes('column') && errMsg.includes('contains null') ||
        errMsg.includes('database error')

      if (isTriggerError) {
        // The trigger failed, but the user MIGHT have been created anyway
        // Let's check and try to fix
        console.log('[signup] Trigger error detected, attempting recovery...')

        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
        const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

        if (supabaseUrl && serviceRoleKey) {
          const adminClient = createAdminJs(supabaseUrl, serviceRoleKey, {
            auth: { persistSession: false, autoRefreshToken: false },
          })

          // Check if the user was created despite the trigger error
          const { data: usersList } = await adminClient.auth.admin.listUsers()
          const createdUser = usersList?.users?.find((u) => u.email === email)

          if (createdUser) {
            // User was created! Create the profile manually
            console.log('[signup] User was created despite trigger error, creating profile...')
            const { error: profileError } = await adminClient.from('profiles').upsert({
              id: createdUser.id,
              email: createdUser.email ?? email,
              name: name || createdUser.email?.split('@')[0] || 'Utilisateur',
              total_points: 0,
              level: 'Novice',
              is_admin: false,
            }, { onConflict: 'id' })

            if (profileError) {
              console.error('[signup] Profile creation error:', profileError)
            }

            return NextResponse.json({
              success: true,
              message: 'Compte créé avec succès ! Vérifiez votre email pour confirmer votre inscription.',
              needsConfirmation: !createdUser.email_confirmed_at,
              triggerFixed: false,
              triggerError: true,
            })
          }
        }

        // User was NOT created - the trigger error blocked everything
        return NextResponse.json({
          success: false,
          error: 'Le trigger de base de données est cassé. Veuillez corriger le trigger handle_new_user.',
          isTriggerError: true,
          originalError: signUpError.message,
          sqlFixUrl: `https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new`,
        }, { status: 500 })
      }

      // Other signup errors (user already exists, invalid email, etc.)
      return NextResponse.json({ error: signUpError.message }, { status: 400 })
    }

    // Signup succeeded (trigger has been fixed or didn't exist)
    // Ensure profile exists
    if (signUpData.user) {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

      if (supabaseUrl && serviceRoleKey) {
        const adminClient = createAdminJs(supabaseUrl, serviceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })

        const { data: existingProfile } = await adminClient
          .from('profiles')
          .select('id')
          .eq('id', signUpData.user.id)
          .single()

        if (!existingProfile) {
          await adminClient.from('profiles').insert({
            id: signUpData.user.id,
            email: signUpData.user.email ?? email,
            name: name || signUpData.user.email?.split('@')[0] || 'Utilisateur',
            total_points: 0,
            level: 'Novice',
            is_admin: false,
          })
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Compte créé avec succès ! Vérifiez votre email pour confirmer votre inscription.',
      needsConfirmation: !signUpData.user?.email_confirmed_at && !signUpData.session,
    })
  } catch (error) {
    console.error('[signup] Error:', error)
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Erreur lors de l\'inscription',
    }, { status: 500 })
  }
}
