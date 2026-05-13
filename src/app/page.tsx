'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Navbar } from '@/components/Navbar'
import { Sidebar } from '@/components/Sidebar'
import { useAppStore } from '@/lib/store'
import { getLevelForPoints } from '@/lib/constants'
import { Loader2, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import Tree3DView from '@/components/views/Tree3DView'
import LearnView from '@/components/views/LearnView'
import { ReaderView } from '@/components/views/ReaderView'
import DashboardView from '@/components/views/DashboardView'
import FlashcardsView from '@/components/views/FlashcardsView'
import AdminView from '@/components/views/AdminView'
import { AuthView } from '@/components/views/AuthView'
import { SetupView } from '@/components/views/SetupView'
import type { User } from '@supabase/supabase-js'

// ─── View mapping ────────────────────────────────────────────────────────────

const VIEW_MAP: Record<string, React.ComponentType> = {
  dashboard: DashboardView,
  reader: ReaderView,
  learn: LearnView,
  tree3d: Tree3DView,
  flashcards: FlashcardsView,
  admin: AdminView,
}

// ─── Check if Supabase is configured ─────────────────────────────────────────

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  return !!url && (url.startsWith('http://') || url.startsWith('https://'))
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function Home() {
  const {
    activeView, sidebarOpen,
    setIsAdmin, setUserPoints, setUserLevel, setAuth,
    isAuthenticated,
  } = useAppStore()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [supabaseReady, setSupabaseReady] = useState(false)
  const [needsSetup, setNeedsSetup] = useState(false)

  // ─── Supabase Auth State Listener ────────────────────────────────────────
  useEffect(() => {
    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
      setSupabaseReady(false)
      setLoading(false)
      return
    }

    // Check if RLS is broken (health check) and init auth
    async function init() {
      // Check if RLS is broken
      try {
        const healthRes = await fetch('/api/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'health-check' }),
        })
        if (healthRes.ok) {
          const healthData = await healthRes.json()
          if (healthData.rlsBroken) {
            setSupabaseReady(true)
            setNeedsSetup(true)
            setLoading(false)
            return
          }
        }
      } catch {
        // Health check failed, continue with auth
      }

      setSupabaseReady(true)
      setNeedsSetup(false)
      const supabase = createClient()

      // Get initial session
      try {
        const { data: { session } } = await supabase.auth.getSession()

        if (session?.user) {
          await handleAuthenticatedUser(session.user)
        } else {
          setAuth({ isAuthenticated: false, email: null, name: null })
        }
      } catch (err) {
        console.error('Auth init error:', err)
        setError("Erreur lors du chargement de l'authentification")
      } finally {
        setLoading(false)
      }

      // Listen for auth state changes
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (_event, session) => {
          if (session?.user) {
            await handleAuthenticatedUser(session.user)
          } else {
            setAuth({ isAuthenticated: false, email: null, name: null })
            setIsAdmin(false)
            setUserPoints(0)
            setUserLevel('Novice')
          }
        }
      )

      return () => {
        subscription.unsubscribe()
      }
    }

    return init() as unknown as undefined
  }, [])

  async function handleAuthenticatedUser(user: User) {
    setAuth({
      isAuthenticated: true,
      email: user.email ?? null,
      name: user.user_metadata?.name ?? user.email?.split('@')[0] ?? null,
    })

    // Ensure profile exists (auto-create if needed)
    try {
      await fetch('/api/auth/profile', { method: 'POST' })
    } catch {
      // Profile creation may fail silently — the user can still use the app
    }

    // Fetch user profile data from Supabase
    try {
      const res = await fetch('/api/user')
      if (res.ok) {
        const data = await res.json()
        setIsAdmin(data.user?.isAdmin ?? false)
        setUserPoints(data.user?.totalPoints ?? 0)
        const level = getLevelForPoints(data.user?.totalPoints ?? 0)
        setUserLevel(level.name)
      }
    } catch (err) {
      console.error('Failed to fetch user data:', err)
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="relative">
            <Sparkles className="size-12 text-gold" />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0"
            >
              <div className="size-12 rounded-full border-2 border-transparent border-t-gold/50" />
            </motion.div>
          </div>
          <div className="text-center">
            <h2 className="font-serif text-xl font-semibold text-foreground mb-1">
              De l&apos;Homme à Dieu
            </h2>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              <span>Chargement de la plateforme...</span>
            </div>
          </div>
        </motion.div>
      </div>
    )
  }

  // ─── Supabase not configured or needs setup: show setup page ────────────
  if (!supabaseReady || needsSetup) {
    return <SetupView />
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
        <div className="text-center max-w-md">
          <Sparkles className="size-12 text-gold mx-auto mb-4" />
          <h2 className="font-serif text-xl font-semibold text-foreground mb-2">
            Erreur de chargement
          </h2>
          <p className="text-muted-foreground text-sm mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-gold/10 text-gold border border-gold/20 hover:bg-gold/20 transition-colors text-sm font-medium"
          >
            Réessayer
          </button>
        </div>
      </div>
    )
  }

  // ─── Not authenticated: show login ──────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <AuthView />
      </div>
    )
  }

  // ─── Authenticated: show main app ───────────────────────────────────────
  const showSidebar = activeView === 'reader' && sidebarOpen
  const is3DView = activeView === 'tree3d'

  // 3D view takes full viewport without footer or scroll
  if (is3DView) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex flex-1 overflow-hidden">
          <main className="flex-1 relative">
            <Tree3DView />
          </main>
        </div>
      </div>
    )
  }

  const ActiveView = VIEW_MAP[activeView] || DashboardView

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Navbar */}
      <Navbar />

      {/* Main content area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar (only in Reader view) */}
        {showSidebar && <Sidebar />}

        {/* View content */}
        <main className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="min-h-[calc(100vh-3.5rem)]"
            >
              <ActiveView />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Footer */}
      <footer className="mt-auto border-t border-border/30 bg-card/30">
        <div className="px-4 md:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Sparkles className="size-3 text-gold" />
            <span className="font-serif">De l&apos;Homme à Dieu</span>
            <span>·</span>
            <span>Plateforme d&apos;Apprentissage de la Kabbale</span>
          </div>
          <div className="text-[10px] text-muted-foreground/60">
            La connaissance est un voyage, non une destination
          </div>
        </div>
      </footer>
    </div>
  )
}
