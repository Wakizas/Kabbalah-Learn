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
  isAuthenticated: boolean
  userEmail: string | null
  userName: string | null

  setActiveView: (view: ViewType) => void
  setSelectedChapterId: (id: number | null) => void
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  setIsAdmin: (isAdmin: boolean) => void
  setUserPoints: (points: number) => void
  setUserLevel: (level: string) => void
  setReadChapterIds: (ids: number[]) => void
  addReadChapterId: (id: number) => void
  setAuth: (auth: { isAuthenticated: boolean; email: string | null; name: string | null }) => void
  reset: () => void
}

const initialState = {
  activeView: 'dashboard' as ViewType,
  selectedChapterId: null as number | null,
  sidebarOpen: false,
  isAdmin: false,
  userPoints: 0,
  userLevel: 'Novice',
  readChapterIds: [] as number[],
  isAuthenticated: false,
  userEmail: null as string | null,
  userName: null as string | null,
}

export const useAppStore = create<AppState>((set) => ({
  ...initialState,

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
  setAuth: (auth) => set({
    isAuthenticated: auth.isAuthenticated,
    userEmail: auth.email,
    userName: auth.name,
  }),
  reset: () => set(initialState),
}))
