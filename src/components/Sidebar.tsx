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
    // Fetch chapters
    fetch('/data/chapters.json')
      .then((res) => res.json())
      .then((data: ChapterItem[]) => {
        setFetchedChapters(data)
        // Auto-open parent groups
        const parentIds = new Set(data.filter(c => c.parentId !== null).map(c => c.parentId!))
        setOpenGroups(parentIds)
      })
      .catch(() => {})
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
    <aside className="w-64 border-r border-border/40 bg-card/50 flex-shrink-0 hidden md:flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/30">
        <div className="flex items-center gap-2">
          <BookOpen className="size-4 text-gold" />
          <h2 className="text-sm font-semibold font-serif text-foreground">Sommaire</h2>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground hover:text-foreground"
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
                <div key={i} className="h-6 bg-muted/50 rounded animate-pulse" />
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
                          className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-all duration-150 group
                            ${isSelected
                              ? 'bg-gold/10 text-gold font-medium'
                              : 'text-foreground/80 hover:bg-accent hover:text-foreground'
                            }`}
                        >
                          <ChevronRight
                            className={`size-3.5 shrink-0 transition-transform duration-200 text-muted-foreground
                              ${isOpen ? 'rotate-90' : ''}`}
                          />
                          <span className="flex-1 text-left truncate">
                            <span className="text-muted-foreground mr-1.5 font-mono text-xs">
                              {chapter.number}
                            </span>
                            {chapter.title}
                          </span>
                          {isRead && (
                            <Check className="size-3.5 text-emerald-500 shrink-0" />
                          )}
                        </button>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="ml-4 pl-2 border-l border-border/30 space-y-0.5 mt-0.5">
                          {children.map((child) => {
                            const childIsRead = readChapterIds.includes(child.id)
                            const childIsSelected = selectedChapterId === child.id
                            return (
                              <button
                                key={child.id}
                                onClick={() => handleChapterClick(child.id)}
                                className={`flex items-center gap-2 w-full px-3 py-1.5 rounded-lg text-xs transition-all duration-150
                                  ${childIsSelected
                                    ? 'bg-gold/10 text-gold font-medium'
                                    : 'text-foreground/70 hover:bg-accent hover:text-foreground'
                                  }`}
                              >
                                <span className="flex-1 text-left truncate">
                                  <span className="text-muted-foreground mr-1 font-mono">
                                    {child.number}
                                  </span>
                                  {child.title}
                                </span>
                                {childIsRead && (
                                  <Check className="size-3 text-emerald-500 shrink-0" />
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
                    className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-all duration-150
                      ${isSelected
                        ? 'bg-gold/10 text-gold font-medium'
                        : 'text-foreground/80 hover:bg-accent hover:text-foreground'
                      }`}
                  >
                    <span className="flex-1 text-left truncate">
                      <span className="text-muted-foreground mr-1.5 font-mono text-xs">
                        {chapter.number}
                      </span>
                      {chapter.title}
                    </span>
                    {isRead && (
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-border/30 text-[10px] text-muted-foreground">
        {chapters.length} chapitres · {readChapterIds.length} lus
      </div>
    </aside>
  )
}
