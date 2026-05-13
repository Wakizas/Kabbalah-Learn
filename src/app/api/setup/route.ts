import { NextResponse } from 'next/server'
import { writeFileSync, readFileSync } from 'fs'
import { join } from 'path'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { supabaseUrl, anonKey, serviceRoleKey } = body as {
      supabaseUrl: string
      anonKey: string
      serviceRoleKey: string
    }

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return NextResponse.json(
        { error: 'Tous les champs sont obligatoires' },
        { status: 400 }
      )
    }

    if (!supabaseUrl.startsWith('https://') || !supabaseUrl.includes('.supabase.co')) {
      return NextResponse.json(
        { error: 'URL Supabase invalide' },
        { status: 400 }
      )
    }

    // Write to .env.local
    const envPath = join(process.cwd(), '.env.local')
    let envContent: string

    try {
      envContent = readFileSync(envPath, 'utf-8')
    } catch {
      envContent = ''
    }

    // Replace or add each variable
    const updates: Record<string, string> = {
      'NEXT_PUBLIC_SUPABASE_URL': supabaseUrl,
      'NEXT_PUBLIC_SUPABASE_ANON_KEY': anonKey,
      'SUPABASE_SERVICE_ROLE_KEY': serviceRoleKey,
    }

    for (const [key, value] of Object.entries(updates)) {
      const regex = new RegExp(`^${key}=.*$`, 'm')
      if (regex.test(envContent)) {
        envContent = envContent.replace(regex, `${key}=${value}`)
      } else {
        // Add at the beginning of the file
        envContent = `${key}=${value}\n${envContent}`
      }
    }

    writeFileSync(envPath, envContent, 'utf-8')

    return NextResponse.json({
      message: 'Configuration sauvegardée avec succès',
      note: 'Redémarrez le serveur de développement pour appliquer les changements.',
    })
  } catch (error) {
    console.error('Setup error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la sauvegarde de la configuration' },
      { status: 500 }
    )
  }
}
