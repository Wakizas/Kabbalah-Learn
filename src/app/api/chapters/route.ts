import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    // Use admin client to bypass RLS (profiles table has recursive policies)
    const supabase = createAdminClient()

    const { data, error } = await supabase
      .from('chapters')
      .select('id, number, title, content, parent_id, sort_order, created_at')
      .order('sort_order')

    if (error) {
      console.error('Chapters query error:', error)
      return NextResponse.json({ error: 'Failed to fetch chapters' }, { status: 500 })
    }

    if (!data || data.length === 0) {
      return NextResponse.json([])
    }

    // Query quiz counts
    const { data: quizData } = await supabase
      .from('quizzes')
      .select('chapter_id')

    const quizCountMap = new Map<number, number>()
    for (const q of (quizData || [])) {
      quizCountMap.set(q.chapter_id, (quizCountMap.get(q.chapter_id) || 0) + 1)
    }

    // Build tree: filter top-level, attach children
    const topLevel = data.filter((c: { parent_id: number | null }) => c.parent_id === null)
    const childrenMap = new Map<number, typeof data>()

    for (const chapter of data) {
      if (chapter.parent_id !== null) {
        if (!childrenMap.has(chapter.parent_id)) {
          childrenMap.set(chapter.parent_id, [])
        }
        childrenMap.get(chapter.parent_id)!.push(chapter)
      }
    }

    const result = topLevel.map((chapter: { id: number; parent_id: number | null; sort_order: number; [key: string]: unknown }) => ({
      id: chapter.id,
      number: chapter.number,
      title: chapter.title,
      content: chapter.content,
      parentId: chapter.parent_id,
      order: chapter.sort_order,
      _count: { quizzes: quizCountMap.get(chapter.id) || 0 },
      children: (childrenMap.get(chapter.id) || []).map((c: { id: number; parent_id: number | null; sort_order: number; [key: string]: unknown }) => ({
        id: c.id,
        number: c.number,
        title: c.title,
        content: c.content,
        parentId: c.parent_id,
        order: c.sort_order,
        _count: { quizzes: quizCountMap.get(c.id) || 0 },
      })),
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('Get chapters error:', error)
    return NextResponse.json({ error: 'Failed to get chapters' }, { status: 500 })
  }
}
