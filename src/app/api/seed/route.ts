import { NextResponse } from 'next/server'

/**
 * Seed endpoint - No longer needed with Supabase.
 * Data should be seeded directly via the Supabase SQL Editor.
 * This route is kept as a health check / info endpoint.
 */
export async function POST() {
  return NextResponse.json({
    message: 'Supabase migration active — seed via SQL Editor',
    info: 'Exécutez le script seed.sql dans le SQL Editor de Supabase',
  })
}

export async function GET() {
  return NextResponse.json({
    message: 'Supabase migration active',
    info: 'Utilisez le SQL Editor de Supabase pour seed les données',
  })
}
