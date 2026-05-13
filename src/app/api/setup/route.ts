import { NextResponse } from 'next/server'
import { writeFileSync, readFileSync } from 'fs'
import { join } from 'path'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action } = body as { action?: string }

    if (action === 'health-check') {
      return await handleHealthCheck()
    }
    if (action === 'seed-data') {
      return await handleSeedData()
    }
    if (action === 'save-env') {
      return await handleSaveEnv(body)
    }

    // Default: save env (backward compat)
    return await handleSaveEnv(body)
  } catch (error) {
    console.error('Setup error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur inconnue' },
      { status: 500 }
    )
  }
}

function getAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) return null

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

async function handleHealthCheck() {
  const adminClient = getAdminClient()
  if (!adminClient) {
    return NextResponse.json({ error: 'Supabase non configuré' }, { status: 400 })
  }

  // Check RLS by testing chapters table
  const { error: chaptersError } = await adminClient.from('chapters').select('id').limit(1)
  const rlsBroken = chaptersError?.message?.includes('infinite recursion') ?? false

  // Count rows in each table
  const tableCounts: Record<string, number | string> = {}
  const tables = ['chapters', 'badges', 'flashcards', 'quizzes', 'challenges']

  for (const table of tables) {
    try {
      const { count, error } = await adminClient
        .from(table)
        .select('*', { count: 'exact', head: true })

      if (error) {
        tableCounts[table] = error.message.includes('infinite recursion') ? 'RLS error' : 'error'
      } else {
        tableCounts[table] = count ?? 0
      }
    } catch {
      tableCounts[table] = 'error'
    }
  }

  return NextResponse.json({
    rlsBroken,
    tableCounts,
  })
}

async function handleSeedData() {
  const adminClient = getAdminClient()
  if (!adminClient) {
    return NextResponse.json({ error: 'Supabase non configuré' }, { status: 400 })
  }

  const results: string[] = []

  // Seed badges
  const badges = [
    { id: 'first_steps', name: 'Premiers Pas', description: 'Créez votre compte', icon: 'footprints' },
    { id: 'avid_reader', name: 'Lecteur Assidu', description: 'Lisez 5 chapitres', icon: 'book-open' },
    { id: 'bookworm', name: 'Dévoreur de Livres', description: 'Lisez tous les chapitres', icon: 'library' },
    { id: 'kabbalist_apprentice', name: 'Kabbaliste en Herbe', description: 'Réussissez votre premier quiz', icon: 'sparkles' },
    { id: 'sephiroth_master', name: 'Maître des Séphiroth', description: 'Réussissez tous les quiz', icon: 'crown' },
    { id: 'tree_artist', name: "Artiste de l'Arbre", description: 'Explorez toutes les séphiroth', icon: 'tree-pine' },
    { id: 'sage', name: 'Sage', description: 'Atteignez 1000 points', icon: 'scroll' },
    { id: 'flashcard_adept', name: 'Maître des Flashcards', description: 'Révisez 50 flashcards', icon: 'brain' },
    { id: 'daily_habit', name: 'Habitude Quotidienne', description: 'Connectez-vous 7 jours de suite', icon: 'flame' },
    { id: 'note_taker', name: 'Preneur de Notes', description: 'Écrivez 10 notes', icon: 'compass' },
  ]

  const { error: badgeError } = await adminClient.from('badges').upsert(badges, { onConflict: 'id' })
  if (badgeError) results.push(`Badges: ${badgeError.message}`)
  else results.push(`Badges: ${badges.length} importés`)

  // Seed chapters from JSON
  try {
    const fs = await import('fs')
    const chaptersRaw = fs.readFileSync(join(process.cwd(), 'public/data/chapters.json'), 'utf-8')
    const chaptersData = JSON.parse(chaptersRaw)
    const chapters = chaptersData.map((c: { id: number; number: string; title: string; content: string; parentId: number | null; order: number }) => ({
      id: c.id,
      number: c.number,
      title: c.title,
      content: c.content || '',
      parent_id: c.parentId,
      sort_order: c.order,
    }))

    const { error: chError } = await adminClient.from('chapters').upsert(chapters, { onConflict: 'id' })
    if (chError) results.push(`Chapitres: ${chError.message}`)
    else results.push(`Chapitres: ${chapters.length} importés`)
  } catch (e) {
    results.push(`Chapitres: ${e instanceof Error ? e.message : 'erreur de lecture'}`)
  }

  // Seed challenges
  const challenges = [
    { id: 1, title: 'Lecture du jour', description: "Lisez un chapitre aujourd'hui", type: 'read', target_value: 1, points: 15 },
    { id: 2, title: 'Quiz express', description: 'Réussissez un quiz', type: 'quiz', target_value: 1, points: 20 },
    { id: 3, title: 'Révision flashcards', description: 'Révisez 5 flashcards', type: 'flashcard', target_value: 5, points: 10 },
    { id: 4, title: 'Explorateur', description: "Visitez l'Arbre séphirotique", type: 'explore', target_value: 1, points: 5 },
    { id: 5, title: 'Preneur de notes', description: 'Écrivez une note', type: 'note', target_value: 1, points: 5 },
    { id: 6, title: 'Lecteur assidu', description: 'Lisez 3 chapitres en une journée', type: 'read', target_value: 3, points: 25 },
    { id: 7, title: 'Maître des quiz', description: 'Réussissez 3 quiz', type: 'quiz', target_value: 3, points: 30 },
  ]

  const { error: chalError } = await adminClient.from('challenges').upsert(challenges, { onConflict: 'id' })
  if (chalError) results.push(`Défis: ${chalError.message}`)
  else results.push(`Défis: ${challenges.length} importés`)

  // Seed flashcards from JSON
  try {
    const fs = await import('fs')
    const fcRaw = fs.readFileSync(join(process.cwd(), 'public/data/flashcards.json'), 'utf-8')
    const flashcardsData = JSON.parse(fcRaw)
    const flashcards = flashcardsData.map((fc: { id: number; front: string; back: string; category: string }) => ({
      id: fc.id,
      front: fc.front,
      back: fc.back,
      category: fc.category,
    }))

    const { error: fcError } = await adminClient.from('flashcards').upsert(flashcards, { onConflict: 'id' })
    if (fcError) results.push(`Flashcards: ${fcError.message}`)
    else results.push(`Flashcards: ${flashcards.length} importées`)
  } catch (e) {
    results.push(`Flashcards: ${e instanceof Error ? e.message : 'erreur de lecture'}`)
  }

  // Seed quizzes from JSON
  try {
    const fs = await import('fs')
    const qRaw = fs.readFileSync(join(process.cwd(), 'public/data/quizzes.json'), 'utf-8')
    const quizzesData = JSON.parse(qRaw)
    const quizzes = quizzesData.map((q: { id: number; chapterId: number; question: string; options: string[]; correctAnswer: number; explanation: string }) => ({
      id: q.id,
      chapter_id: q.chapterId,
      question: q.question,
      options: q.options,
      correct_answer: q.correctAnswer,
      explanation: q.explanation,
    }))

    const { error: qError } = await adminClient.from('quizzes').upsert(quizzes, { onConflict: 'id' })
    if (qError) results.push(`Quiz: ${qError.message}`)
    else results.push(`Quiz: ${quizzes.length} importés`)
  } catch (e) {
    results.push(`Quiz: ${e instanceof Error ? e.message : 'erreur de lecture'}`)
  }

  return NextResponse.json({ results })
}

async function handleSaveEnv(body: Record<string, string>) {
  const { supabaseUrl, anonKey, serviceRoleKey } = body

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return NextResponse.json({ error: 'Tous les champs sont obligatoires' }, { status: 400 })
  }

  if (!supabaseUrl.startsWith('https://') || !supabaseUrl.includes('.supabase.co')) {
    return NextResponse.json({ error: 'URL Supabase invalide' }, { status: 400 })
  }

  const envPath = join(process.cwd(), '.env.local')
  let envContent: string
  try { envContent = readFileSync(envPath, 'utf-8') } catch { envContent = '' }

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
      envContent = `${key}=${value}\n${envContent}`
    }
  }

  writeFileSync(envPath, envContent, 'utf-8')
  return NextResponse.json({ message: 'Configuration sauvegardée' })
}
