/**
 * Supabase Seed Script
 * 
 * Usage:
 *   1. Set environment variables in .env.local
 *   2. Run: bun run scripts/seed-supabase.ts
 * 
 * This script seeds the Supabase database with:
 *   - 12 badges
 *   - 13 challenges
 *   - 35 flashcards
 *   - 20 chapters (with sub-chapters)
 *   - 103 quiz questions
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
    id: string
    name: string
    description: string
    icon: string
    threshold: number | null
  }>>('badges.json')

  for (const badge of badges) {
    const { error } = await supabase
      .from('badges')
      .upsert({
        id: badge.id,
        name: badge.name,
        description: badge.description,
        icon: badge.icon,
      }, { onConflict: 'id' })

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
    id: string
    type: string
    title: string
    description: string
    target: number
    points: number
    icon: string
  }>>('challenges.json')

  // Delete existing challenges first (they use autoincrement IDs)
  await supabase.from('user_challenges').delete().neq('id', 0)
  await supabase.from('challenges').delete().neq('id', 0)

  for (const challenge of challenges) {
    const { error } = await supabase
      .from('challenges')
      .insert({
        title: challenge.title,
        description: challenge.description,
        type: challenge.type,
        target_value: challenge.target,
        points: challenge.points,
      })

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
    id: number
    front: string
    back: string
    category: string
  }>>('flashcards.json')

  for (const fc of flashcards) {
    const { error } = await supabase
      .from('flashcards')
      .upsert({
        id: fc.id,
        front: fc.front,
        back: fc.back,
        category: fc.category,
      }, { onConflict: 'id' })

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
    id: number
    number: string
    title: string
    content: string
    parentId: number | null
    order: number
  }>>('chapters.json')

  for (const chapter of chapters) {
    const { error } = await supabase
      .from('chapters')
      .upsert({
        id: chapter.id,
        number: chapter.number,
        title: chapter.title,
        content: chapter.content,
        parent_id: chapter.parentId,
        sort_order: chapter.order,
      }, { onConflict: 'id' })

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
    id: number
    chapterId: number
    question: string
    options: string[]
    correctAnswer: number
    explanation: string
  }>>('quizzes.json')

  // Delete existing user answers and quizzes first
  await supabase.from('user_quiz_answers').delete().neq('id', 0)
  await supabase.from('quizzes').delete().neq('id', 0)

  for (const quiz of quizzes) {
    const { error } = await supabase
      .from('quizzes')
      .insert({
        id: quiz.id,
        chapter_id: quiz.chapterId,
        question: quiz.question,
        options: quiz.options, // JSONB in Supabase, no stringify needed
        correct_answer: quiz.correctAnswer,
        explanation: quiz.explanation,
      })

    if (error) {
      console.error(`  ❌ Quiz ${quiz.id}: ${error.message}`)
    }
  }
  console.log(`  ✅ ${quizzes.length} quiz questions seeded`)
}

// ─── Main ─────────────────────────────────────────────────────────────────

async function main() {
  console.log('🌱 Starting Supabase seed...')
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
