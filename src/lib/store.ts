import { create } from 'zustand'
import { persist } from 'zustand/middleware'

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

  // Navigation history for back button
  viewHistory: ViewType[]

  // Mobile menu open state — for coordinating with 3D canvas
  mobileMenuOpen: boolean

  // Landing page — session-only, NOT persisted
  hasSeenLanding: boolean

  // Hydration flag — true once persist middleware has rehydrated from localStorage
  _hasHydrated: boolean

  setActiveView: (view: ViewType) => void
  setMobileMenuOpen: (open: boolean) => void
  goBack: () => void
  setSelectedChapterId: (id: number | null) => void
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  setIsAdmin: (isAdmin: boolean) => void
  setUserPoints: (points: number) => void
  setUserLevel: (level: string) => void
  setReadChapterIds: (ids: number[]) => void
  addReadChapterId: (id: number) => void
  setAuth: (auth: { isAuthenticated: boolean; email: string | null; name: string | null }) => void
  setHasSeenLanding: (v: boolean) => void
  setHasHydrated: (v: boolean) => void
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
  mobileMenuOpen: false,
  viewHistory: [] as ViewType[],
  hasSeenLanding: false,
  _hasHydrated: false,
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialState,

      setActiveView: (view) => set((state) => ({
        activeView: view,
        viewHistory: [...state.viewHistory, state.activeView].slice(-10), // Keep last 10
      })),

      setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),

      goBack: () => set((state) => {
        const history = [...state.viewHistory]
        const prev = history.pop()
        return {
          activeView: prev ?? 'dashboard',
          viewHistory: history,
        }
      }),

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
      setHasSeenLanding: (v) => set({ hasSeenLanding: v }),
      setHasHydrated: (v) => set({ _hasHydrated: v }),
      reset: () => set(initialState),
    }),
    {
      name: 'kabbalah-app-store',
      // Only persist these fields — others are re-fetched on load
      partialize: (state) => ({
        activeView: state.activeView,
        selectedChapterId: state.selectedChapterId,
        isAuthenticated: state.isAuthenticated,
        userEmail: state.userEmail,
        userName: state.userName,
        viewHistory: state.viewHistory,
      }),
      // Mark hydration as complete so the UI can trust persisted values
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
      },
    }
  )
)
