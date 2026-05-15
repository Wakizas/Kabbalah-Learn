import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action } = body as { action?: string }

    if (action === 'health-check') {
      return await handleHealthCheck()
    }

    if (action === 'fix-database') {
      return await handleFixDatabase()
    }

    if (action === 'check-trigger') {
      return await handleCheckTrigger()
    }

    if (action === 'seed-data') {
      return await handleSeedData()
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

// ─── Health Check (real counts from Supabase) ────────────────────────────────

async function handleHealthCheck() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: 'Supabase non configuré' }, { status: 400 })
  }

  try {
    const admin = createAdminClient()

    const [chaptersRes, quizzesRes, flashcardsRes, badgesRes, challengesRes] = await Promise.all([
      admin.from('chapters').select('*', { count: 'exact', head: true }),
      admin.from('quizzes').select('*', { count: 'exact', head: true }),
      admin.from('flashcards').select('*', { count: 'exact', head: true }),
      admin.from('badges').select('*', { count: 'exact', head: true }),
      admin.from('challenges').select('*', { count: 'exact', head: true }),
    ])

    return NextResponse.json({
      configured: true,
      url: supabaseUrl,
      rlsBroken: false,
      tableCounts: {
        chapters: chaptersRes.count ?? 0,
        quizzes: quizzesRes.count ?? 0,
        flashcards: flashcardsRes.count ?? 0,
        badges: badgesRes.count ?? 0,
        challenges: challengesRes.count ?? 0,
      },
    })
  } catch (error) {
    console.error('Health check error:', error)
    return NextResponse.json({
      configured: true,
      url: supabaseUrl,
      rlsBroken: true,
      tableCounts: { chapters: 0, quizzes: 0, flashcards: 0, badges: 0, challenges: 0 },
    })
  }
}

// ─── Seed Data ───────────────────────────────────────────────────────────────

async function handleSeedData() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({
      error: 'Supabase non configuré. Vérifiez vos variables d\'environnement.',
    }, { status: 400 })
  }

  // Load JSON data via internal fetch (works on all platforms)
  const baseUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : process.env.NEXT_PUBLIC_SITE_URL
      ? process.env.NEXT_PUBLIC_SITE_URL
      : `http://localhost:${process.env.PORT || 3000}`

  const admin = createAdminClient()
  const results: string[] = []
  const errors: string[] = []

  // ── 1. Seed Badges ────────────────────────────────────────────────────
  try {
    const res = await fetch(`${baseUrl}/data/badges.json`, { cache: 'no-store' })
    const badgesRaw = await res.json() as Array<{
      id: string; name: string; description: string; icon: string
    }>

    const { error: bgError } = await admin
      .from('badges')
      .upsert(badgesRaw, { onConflict: 'id' })

    if (bgError) {
      errors.push(`Badges: ${bgError.message}`)
    } else {
      results.push(`${badgesRaw.length} badges insérés`)
    }
  } catch (err) {
    errors.push(`Badges: ${err instanceof Error ? err.message : 'Erreur'}`)
  }

  // ── 2. Seed Challenges ────────────────────────────────────────────────
  try {
    const res = await fetch(`${baseUrl}/data/challenges.json`, { cache: 'no-store' })
    const challengesRaw = await res.json() as Array<{
      id: string; type: string; title: string; description: string; target: number; points: number; icon: string
    }>

    await admin.from('user_challenges').delete().neq('id', 0 as never)
    await admin.from('challenges').delete().neq('id', 0 as never)

    const challenges = challengesRaw.map((c) => ({
      title: c.title,
      description: c.description,
      type: c.type,
      target_value: c.target,
      points: c.points,
    }))

    const { error: chError } = await admin
      .from('challenges')
      .insert(challenges)

    if (chError) {
      errors.push(`Défis: ${chError.message}`)
    } else {
      results.push(`${challenges.length} défis insérés`)
    }
  } catch (err) {
    errors.push(`Défis: ${err instanceof Error ? err.message : 'Erreur'}`)
  }

  // ── 3. Seed Flashcards ────────────────────────────────────────────────
  try {
    const res = await fetch(`${baseUrl}/data/flashcards.json`, { cache: 'no-store' })
    const flashcardsRaw = await res.json() as Array<{
      id: number; front: string; back: string; category: string
    }>

    const { error: fcError } = await admin
      .from('flashcards')
      .upsert(flashcardsRaw, { onConflict: 'id' })

    if (fcError) {
      errors.push(`Flashcards: ${fcError.message}`)
    } else {
      results.push(`${flashcardsRaw.length} flashcards insérées`)
    }
  } catch (err) {
    errors.push(`Flashcards: ${err instanceof Error ? err.message : 'Erreur'}`)
  }

  // ── 4. Seed Chapters ──────────────────────────────────────────────────
  try {
    const res = await fetch(`${baseUrl}/data/chapters.json`, { cache: 'no-store' })
    const chaptersRaw = await res.json() as Array<{
      id: number; number: string; title: string; content: string; parentId: number | null; order: number
    }>

    const chapters = chaptersRaw.map((ch) => ({
      id: ch.id,
      number: ch.number,
      title: ch.title,
      content: ch.content,
      parent_id: ch.parentId,
      sort_order: ch.order,
    }))

    const { error: chError } = await admin
      .from('chapters')
      .upsert(chapters, { onConflict: 'id' })

    if (chError) {
      errors.push(`Chapitres: ${chError.message}`)
    } else {
      results.push(`${chapters.length} chapitres insérés`)
    }
  } catch (err) {
    errors.push(`Chapitres: ${err instanceof Error ? err.message : 'Erreur'}`)
  }

  // ── 5. Seed Quizzes ───────────────────────────────────────────────────
  try {
    const res = await fetch(`${baseUrl}/data/quizzes.json`, { cache: 'no-store' })
    const quizzesRaw = await res.json() as Array<{
      id: number; chapterId: number; question: string; options: string[]; correctAnswer: number; explanation: string
    }>

    await admin.from('user_quiz_answers').delete().neq('id', 0 as never)
    await admin.from('quizzes').delete().neq('id', 0 as never)

    const quizzes = quizzesRaw.map((q) => ({
      id: q.id,
      chapter_id: q.chapterId,
      question: q.question,
      options: q.options,
      correct_answer: q.correctAnswer,
      explanation: q.explanation,
    }))

    const { error: qzError } = await admin
      .from('quizzes')
      .insert(quizzes)

    if (qzError) {
      errors.push(`Quiz: ${qzError.message}`)
    } else {
      results.push(`${quizzes.length} questions de quiz insérées`)
    }
  } catch (err) {
    errors.push(`Quiz: ${err instanceof Error ? err.message : 'Erreur'}`)
  }

  if (errors.length > 0 && results.length === 0) {
    return NextResponse.json({ error: errors.join('; '), results: [] }, { status: 500 })
  }

  return NextResponse.json({
    results,
    errors: errors.length > 0 ? errors : undefined,
    message: errors.length > 0
      ? 'Seed partiellement réussi avec des erreurs'
      : 'Données chargées avec succès',
  })
}

// ─── Fix Database ────────────────────────────────────────────────────────────

async function handleFixDatabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: 'Supabase non configuré.', needsConfig: true }, { status: 400 })
  }

  try {
    const adminClient = createAdminClient()
    const { data, error } = await adminClient.from('profiles').select('id').limit(1)
    return NextResponse.json({ profilesExist: !error && (data?.length ?? 0) > 0 })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Erreur' }, { status: 500 })
  }
}

// ─── Check Trigger ───────────────────────────────────────────────────────────

async function handleCheckTrigger() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: 'Supabase non configuré', needsConfig: true }, { status: 400 })
  }

  try {
    const adminClient = createAdminClient()
    const { count } = await adminClient.from('profiles').select('*', { count: 'exact', head: true })
    return NextResponse.json({ triggerCheck: { totalProfiles: count ?? 0 } })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Erreur' }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ status: 'ok', message: 'Setup API is running' })
}
