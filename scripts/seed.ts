/**
 * Standalone Seed Script
 * 
 * Can be run independently: bun run scripts/seed.ts
 * Also used as a Vercel post-deploy hook or build script.
 * 
 * Seeds the Supabase database with content from "De l'homme à Dieu"
 * by Omraam Mikhaël Aïvanhov.
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { join } from 'path'

// ─── Configuration ────────────────────────────────────────────────────────

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing environment variables:')
  console.error('   NEXT_PUBLIC_SUPABASE_URL')
  console.error('   SUPABASE_SERVICE_ROLE_KEY')
  console.error('\nSet them in .env.local or export them before running this script.')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

// ─── Helpers ──────────────────────────────────────────────────────────────

function readJsonFile<T>(filename: string): T {
  const filePath = join(process.cwd(), 'public', 'data', filename)
  const content = readFileSync(filePath, 'utf-8')
  return JSON.parse(content) as T
}

// ─── Seed Functions ───────────────────────────────────────────────────────

async function seedBadges() {
  console.log('🏷️  Seeding badges...')
  const badges = readJsonFile<Array<{
    id: string; name: string; description: string; icon: string; threshold: number | null
  }>>('badges.json')

  const mapped = badges.map((b) => ({
    id: b.id,
    name: b.name,
    description: b.description,
    icon: b.icon,
  }))

  for (const badge of mapped) {
    const { error } = await supabase
      .from('badges')
      .upsert(badge, { onConflict: 'id' })

    if (error) {
      console.error(`  ❌ Badge "${badge.id}": ${error.message}`)
    } else {
      console.log(`  ✅ Badge "${badge.name}"`)
    }
  }
}

async function seedChallenges() {
  console.log('🎯 Seeding challenges...')
  const challenges = readJsonFile<Array<{
    id: string; type: string; title: string; description: string; target: number; points: number; icon: string
  }>>('challenges.json')

  // Delete existing challenges first
  await supabase.from('user_challenges').delete().neq('id', 0)
  await supabase.from('challenges').delete().neq('id', 0)

  const mapped = challenges.map((c) => ({
    title: c.title,
    description: c.description,
    type: c.type,
    target_value: c.target,
    points: c.points,
  }))

  for (const challenge of mapped) {
    const { error } = await supabase
      .from('challenges')
      .insert(challenge)

    if (error) {
      console.error(`  ❌ Challenge "${challenge.title}": ${error.message}`)
    } else {
      console.log(`  ✅ Challenge "${challenge.title}"`)
    }
  }
}

async function seedFlashcards() {
  console.log('🃏 Seeding flashcards...')
  const flashcards = readJsonFile<Array<{
    id: number; front: string; back: string; category: string
  }>>('flashcards.json')

  for (const fc of flashcards) {
    const { error } = await supabase
      .from('flashcards')
      .upsert(fc, { onConflict: 'id' })

    if (error) {
      console.error(`  ❌ Flashcard ${fc.id}: ${error.message}`)
    } else {
      console.log(`  ✅ Flashcard ${fc.id}: ${fc.front.substring(0, 30)}...`)
    }
  }
}

async function seedChapters() {
  console.log('📖 Seeding chapters...')
  const chapters = readJsonFile<Array<{
    id: number; number: string; title: string; content: string; parentId: number | null; order: number
  }>>('chapters.json')

  const mapped = chapters.map((ch) => ({
    id: ch.id,
    number: ch.number,
    title: ch.title,
    content: ch.content,
    parent_id: ch.parentId,
    sort_order: ch.order,
  }))

  for (const chapter of mapped) {
    const { error } = await supabase
      .from('chapters')
      .upsert(chapter, { onConflict: 'id' })

    if (error) {
      console.error(`  ❌ Chapter ${chapter.number}: ${error.message}`)
    } else {
      console.log(`  ✅ Chapter ${chapter.number}: ${chapter.title}`)
    }
  }
}

async function seedQuizzes() {
  console.log('❓ Seeding quizzes...')
  const quizzes = readJsonFile<Array<{
    id: number; chapterId: number; question: string; options: string[]; correctAnswer: number; explanation: string
  }>>('quizzes.json')

  // Delete existing user answers and quizzes first
  await supabase.from('user_quiz_answers').delete().neq('id', 0)
  await supabase.from('quizzes').delete().neq('id', 0)

  const mapped = quizzes.map((q) => ({
    id: q.id,
    chapter_id: q.chapterId,
    question: q.question,
    options: q.options,
    correct_answer: q.correctAnswer,
    explanation: q.explanation,
  }))

  // Insert in batches of 20 to avoid payload size limits
  const BATCH_SIZE = 20
  for (let i = 0; i < mapped.length; i += BATCH_SIZE) {
    const batch = mapped.slice(i, i + BATCH_SIZE)
    const { error } = await supabase.from('quizzes').insert(batch)

    if (error) {
      console.error(`  ❌ Quiz batch ${Math.floor(i / BATCH_SIZE) + 1}: ${error.message}`)
    } else {
      console.log(`  ✅ Quiz batch ${Math.floor(i / BATCH_SIZE) + 1}: ${batch.length} questions`)
    }
  }

  console.log(`  ✅ ${quizzes.length} quiz questions seeded`)
}

// ─── Main ─────────────────────────────────────────────────────────────────

async function main() {
  console.log('🌱 Starting database seed...')
  console.log(`   URL: ${SUPABASE_URL}`)
  console.log('')

  try {
    await seedBadges()
    console.log('')
    await seedChallenges()
    console.log('')
    await seedFlashcards()
    console.log('')
    await seedChapters()
    console.log('')
    await seedQuizzes()
    console.log('')
    console.log('🎉 Seed completed successfully!')
  } catch (error) {
    console.error('❌ Seed failed:', error)
    process.exit(1)
  }
}

main()
