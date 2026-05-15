'use client'

import { useState, useEffect, useMemo } from 'react'
import { ChevronRight, Check, BookOpen, PanelLeftClose, PanelLeft } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { useAppStore } from '@/lib/store'
import { safeResJson } from '@/lib/safe-fetch'

interface ChapterItem {
  id: number
  number: string
  title: string
  parentId: number | null
  order: number
  isRead?: boolean
}

interface SidebarProps {
  chapters?: ChapterItem[]
  readChapterIds?: number[]
}

export function Sidebar({ chapters: propChapters, readChapterIds: propReadChapterIds }: SidebarProps) {
  const { sidebarOpen, setSidebarOpen, selectedChapterId, setSelectedChapterId, setActiveView, readChapterIds: storeReadChapterIds } = useAppStore()
  // Merge prop and store read IDs — store takes precedence
  const readChapterIds = propReadChapterIds ?? storeReadChapterIds
  const [fetchedChapters, setFetchedChapters] = useState<ChapterItem[]>([])
  const [openGroups, setOpenGroups] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(!propChapters)

  // Use prop chapters if provided, otherwise use fetched chapters
  const chapters = propChapters ?? fetchedChapters

  useEffect(() => {
    if (propChapters) return // Skip fetch if chapters provided via props
    // Fetch chapters from API
    fetch('/api/chapters')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch')
        return safeResJson<Array<Record<string, unknown>>>(res)
      })
      .then((data: Array<Record<string, unknown>>) => {
        // Flatten the tree: API returns top-level chapters with nested children
        const mapped: ChapterItem[] = []
        for (const c of data) {
          mapped.push({
            id: c.id as number,
            number: c.number as string,
            title: c.title as string,
            parentId: (c.parent_id ?? c.parentId) as number | null,
            order: (c.sort_order ?? c.order) as number,
          })
          // Extract children from nested tree structure
          const children = (c.children as Array<Record<string, unknown>> | undefined) ?? []
          for (const child of children) {
            mapped.push({
              id: child.id as number,
              number: child.number as string,
              title: child.title as string,
              parentId: (child.parent_id ?? child.parentId) as number | null,
              order: (child.sort_order ?? child.order) as number,
            })
          }
        }
        setFetchedChapters(mapped)
        // Auto-open parent groups
        const parentIds = new Set(mapped.filter(c => c.parentId !== null).map(c => c.parentId!))
        setOpenGroups(parentIds)
      })
      .catch((err) => { console.error('[Sidebar] Failed to fetch chapters:', err) })
      .finally(() => setLoading(false))
  }, [propChapters])

  // Build tree
  const rootChapters = useMemo(
    () => chapters.filter(c => c.parentId === null).sort((a, b) => a.order - b.order),
    [chapters]
  )

  const getChildren = (parentId: number) =>
    chapters.filter(c => c.parentId === parentId).sort((a, b) => a.order - b.order)

  const handleChapterClick = (id: number) => {
    setSelectedChapterId(id)
    setActiveView('reader')
  }

  const toggleGroup = (id: number) => {
    setOpenGroups((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  if (!sidebarOpen) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-16 left-2 z-40 size-8 text-muted-foreground hover:text-foreground md:flex hidden"
        onClick={() => setSidebarOpen(true)}
        aria-label="Ouvrir le sommaire"
      >
        <PanelLeft className="size-4" />
      </Button>
    )
  }

  return (
    <aside className="w-64 border-r border-border/20 bg-card/30 backdrop-blur-sm flex-shrink-0 hidden md:flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/20">
        <div className="flex items-center gap-2">
          <div className="size-7 rounded-lg bg-gold/10 flex items-center justify-center">
            <BookOpen className="size-3.5 text-gold" />
          </div>
          <h2 className="text-sm font-semibold font-serif text-foreground">Sommaire</h2>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground/60 hover:text-foreground hover:bg-muted/50"
          onClick={() => setSidebarOpen(false)}
          aria-label="Fermer le sommaire"
        >
          <PanelLeftClose className="size-4" />
        </Button>
      </div>

      {/* Chapter List */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {loading ? (
            <div className="space-y-2 p-2">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-6 bg-muted/30 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-0.5">
              {rootChapters.map((chapter) => {
                const children = getChildren(chapter.id)
                const hasChildren = children.length > 0
                const isOpen = openGroups.has(chapter.id)
                const isRead = readChapterIds.includes(chapter.id)
                const isSelected = selectedChapterId === chapter.id

                if (hasChildren) {
                  return (
                    <Collapsible
                      key={chapter.id}
                      open={isOpen}
                      onOpenChange={() => toggleGroup(chapter.id)}
                    >
                      <CollapsibleTrigger asChild>
                        <button
                          className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-all duration-150 group relative
                            ${isSelected
                              ? 'bg-gold/8 text-gold font-medium'
                              : 'text-foreground/75 hover:bg-accent/60 hover:text-foreground'
                            }`}
                        >
                          {isSelected && (
                            <div className="absolute left-0 top-1 bottom-1 w-0.5 rounded-full bg-gold" />
                          )}
                          <ChevronRight
                            className={`size-3.5 shrink-0 transition-transform duration-200 text-muted-foreground/60
                              ${isOpen ? 'rotate-90' : ''}`}
                          />
                          <span className="flex-1 text-left truncate">
                            <span className="text-gold/50 mr-1.5 font-mono text-xs">
                              {chapter.number}
                            </span>
                            {chapter.title}
                          </span>
                          {isRead && (
                            <div className="size-4 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                              <Check className="size-2.5 text-emerald-500" />
                            </div>
                          )}
                        </button>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="ml-4 pl-3 border-l-2 border-gold/10 space-y-0.5 mt-0.5 mb-1">
                          {children.map((child) => {
                            const childIsRead = readChapterIds.includes(child.id)
                            const childIsSelected = selectedChapterId === child.id
                            return (
                              <button
                                key={child.id}
                                onClick={() => handleChapterClick(child.id)}
                                className={`flex items-center gap-2 w-full px-3 py-1.5 rounded-lg text-xs transition-all duration-150 relative
                                  ${childIsSelected
                                    ? 'bg-gold/8 text-gold font-medium'
                                    : 'text-foreground/60 hover:bg-accent/60 hover:text-foreground'
                                  }`}
                              >
                                {childIsSelected && (
                                  <div className="absolute left-0 top-1 bottom-1 w-0.5 rounded-full bg-gold" />
                                )}
                                <span className="flex-1 text-left truncate">
                                  <span className="text-gold/40 mr-1 font-mono">
                                    {child.number}
                                  </span>
                                  {child.title}
                                </span>
                                {childIsRead && (
                                  <div className="size-3.5 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                                    <Check className="size-2 text-emerald-500" />
                                  </div>
                                )}
                              </button>
                            )
                          })}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  )
                }

                return (
                  <button
                    key={chapter.id}
                    onClick={() => handleChapterClick(chapter.id)}
                    className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-all duration-150 relative
                      ${isSelected
                        ? 'bg-gold/8 text-gold font-medium'
                        : 'text-foreground/75 hover:bg-accent/60 hover:text-foreground'
                      }`}
                  >
                    {isSelected && (
                      <div className="absolute left-0 top-1 bottom-1 w-0.5 rounded-full bg-gold" />
                    )}
                    <span className="flex-1 text-left truncate">
                      <span className="text-gold/50 mr-1.5 font-mono text-xs">
                        {chapter.number}
                      </span>
                      {chapter.title}
                    </span>
                    {isRead && (
                      <div className="size-4 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                        <Check className="size-2.5 text-emerald-500" />
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-border/20 flex items-center gap-2 text-[10px] text-muted-foreground">
        <BookOpen className="size-3 text-gold/40" />
        <span>{chapters.length} chapitres</span>
        <span className="text-border/50">·</span>
        <span>{readChapterIds.length} lus</span>
        {chapters.length > 0 && (
          <>
            <span className="text-border/50">·</span>
            <span className="text-gold/50">{Math.round((readChapterIds.length / chapters.length) * 100)}%</span>
          </>
        )}
      </div>
    </aside>
  )
}
