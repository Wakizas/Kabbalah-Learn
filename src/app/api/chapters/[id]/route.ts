import { NextResponse } from 'next/server'
import { getAdminSupabase } from '@/lib/supabase/queries'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const chapterId = parseInt(id, 10)

    if (isNaN(chapterId)) {
      return NextResponse.json(
        { error: 'Invalid chapter ID' },
        { status: 400 }
      )
    }

    // Use admin client to bypass RLS issues
    const supabase = await getAdminSupabase()
    if (!supabase) {
      return NextResponse.json(
        { error: 'Admin client not available' },
        { status: 500 }
      )
    }

    const { data, error } = await supabase
      .from('chapters')
      .select('*')
      .eq('id', chapterId)
      .single()

    if (error) throw error

    // Get children
    const { data: children } = await supabase
      .from('chapters')
      .select('*')
      .eq('parent_id', chapterId)
      .order('sort_order')

    // Get quizzes for this chapter
    const { data: quizzes } = await supabase
      .from('quizzes')
      .select('*')
      .eq('chapter_id', chapterId)

    // Get quiz counts for children
    const childIds = (children || []).map((c: { id: number }) => c.id)
    const quizCountMap = new Map<number, number>()
    if (childIds.length > 0) {
      const { data: childQuizData } = await supabase
        .from('quizzes')
        .select('chapter_id')
        .in('chapter_id', childIds)
      for (const q of (childQuizData || [])) {
        quizCountMap.set(q.chapter_id, (quizCountMap.get(q.chapter_id) || 0) + 1)
      }
    }
    const chapterQuizCount = (quizzes || []).length

    const result = {
      ...data,
      _count: { quizzes: chapterQuizCount },
      quizzes: quizzes || [],
      children: (children || []).map((c: { id: number }) => ({
        ...c,
        _count: { quizzes: quizCountMap.get(c.id) || 0 },
      })),
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Get chapter error:', error)
    return NextResponse.json(
      { error: 'Failed to get chapter' },
      { status: 500 }
    )
  }
}
