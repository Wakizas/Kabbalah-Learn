import { create } from 'zustand'

export type ViewType = 'dashboard' | 'reader' | 'learn' | 'tree3d' | 'flashcards' | 'admin'

interface AppState {
  activeView: ViewType
  selectedChapterId: number | null
  sidebarOpen: boolean
  isAdmin: boolean
  userPoints: number
  userLevel: string
  readChapterIds: number[]

  setActiveView: (view: ViewType) => void
  setSelectedChapterId: (id: number | null) => void
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  setIsAdmin: (isAdmin: boolean) => void
  setUserPoints: (points: number) => void
  setUserLevel: (level: string) => void
  setReadChapterIds: (ids: number[]) => void
  addReadChapterId: (id: number) => void
}

export const useAppStore = create<AppState>((set) => ({
  activeView: 'dashboard',
  selectedChapterId: null,
  sidebarOpen: false,
  isAdmin: false,
  userPoints: 0,
  userLevel: 'Novice',
  readChapterIds: [],

  setActiveView: (view) => set({ activeView: view }),
  setSelectedChapterId: (id) => set({ selectedChapterId: id }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setIsAdmin: (isAdmin) => set({ isAdmin }),
  setUserPoints: (points) => set({ userPoints: points }),
  setUserLevel: (level) => set({ userLevel: level }),
  setReadChapterIds: (ids) => set({ readChapterIds: ids }),
  addReadChapterId: (id) => set((state) => ({
    readChapterIds: state.readChapterIds.includes(id) ? state.readChapterIds : [...state.readChapterIds, id],
  })),
}))
