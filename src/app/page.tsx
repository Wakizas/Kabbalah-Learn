'use client'

import { useEffect, useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Navbar } from '@/components/Navbar'
import { Sidebar } from '@/components/Sidebar'
import { useAppStore } from '@/lib/store'
import { getLevelForPoints } from '@/lib/constants'
import { Loader2, Sparkles, BookOpen } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import dynamic from 'next/dynamic'
import { AuthView } from '@/components/views/AuthView'
import { SetupView } from '@/components/views/SetupView'

import type { User } from '@supabase/supabase-js'

// Lazy-load all views to reduce initial compilation memory & bundle size
const DashboardView = dynamic(() => import('@/components/views/DashboardView'), {
  loading: () => <ViewLoader />,
})
const LearnView = dynamic(() => import('@/components/views/LearnView'), {
  loading: () => <ViewLoader />,
})
const ReaderView = dynamic(() => import('@/components/views/ReaderView').then(m => ({ default: m.ReaderView })), {
  loading: () => <ViewLoader />,
})
const Tree3DView = dynamic(() => import('@/components/views/Tree3DView'), {
  ssr: false,
  loading: () => <ViewLoader />,
})
const FlashcardsView = dynamic(() => import('@/components/views/FlashcardsView'), {
  loading: () => <ViewLoader />,
})
const AdminView = dynamic(() => import('@/components/views/AdminView'), {
  loading: () => <ViewLoader />,
})

function ViewLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="size-8 text-gold animate-spin" />
        <p className="text-xs text-muted-foreground">Chargement…</p>
      </div>
    </div>
  )
}

// ─── View mapping ────────────────────────────────────────────────────────────

const VIEW_MAP: Record<string, React.ComponentType> = {
  dashboard: DashboardView,
  reader: ReaderView,
  learn: LearnView,
  tree3d: Tree3DView as React.ComponentType,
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
  const subscriptionRef = useRef<{ unsubscribe: () => void } | null>(null)

  // ─── Supabase Auth State Listener ────────────────────────────────────────
  useEffect(() => {
    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
      setSupabaseReady(false)
      setLoading(false)
      return
    }

    setSupabaseReady(true)
    setNeedsSetup(false)
    const supabase = createClient()

    let cancelled = false

    async function init() {
      // Get initial session
      try {
        const { data: { session } } = await supabase.auth.getSession()

        if (cancelled) return

        if (session?.user) {
          await handleAuthenticatedUser(session.user)
        } else {
          setAuth({ isAuthenticated: false, email: null, name: null })
        }
      } catch (err) {
        if (cancelled) return
        console.error('Auth init error:', err)
        // Don't set error - allow guest mode
        setAuth({ isAuthenticated: false, email: null, name: null })
      } finally {
        if (!cancelled) setLoading(false)
      }

      // Listen for auth state changes
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (_event, session) => {
          if (cancelled) return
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

      subscriptionRef.current = subscription
    }

    init()

    // Cleanup function
    return () => {
      cancelled = true
      subscriptionRef.current?.unsubscribe()
    }
  }, [])

  async function handleAuthenticatedUser(user: User) {
    setAuth({
      isAuthenticated: true,
      email: user.email ?? null,
      name: user.user_metadata?.name ?? user.email?.split('@')[0] ?? null,
    })

    // Ensure profile exists (auto-create if needed)
    // This may fail if the handle_new_user trigger is broken,
    // but the app should still work in a degraded mode
    try {
      const profileRes = await fetch('/api/auth/profile', { method: 'POST' })
      if (!profileRes.ok) {
        console.warn('[auth] Profile creation failed, app will work in degraded mode')
      }
    } catch {
      // Profile creation may fail silently — the user can still use the app
    }

    // Fetch user profile data
    try {
      const res = await fetch('/api/dashboard')
      if (res.ok) {
        const data = await res.json()
        setIsAdmin(data.user?.isAdmin ?? false)
        setUserPoints(data.user?.totalPoints ?? 0)
        const level = getLevelForPoints(data.user?.totalPoints ?? 0)
        setUserLevel(level.name)
      }
    } catch (err) {
      console.error('Failed to fetch user data:', err)
      // Don't block the app — user can still browse in guest-like mode
    }
  }

  // Loading state - always visible, no opacity animation on SSR
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <div className="size-20 rounded-2xl bg-gradient-to-br from-gold/15 to-gold/5 border border-gold/15 flex items-center justify-center">
              <BookOpen className="size-9 text-gold/70" />
            </div>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0"
            >
              <div className="size-20 rounded-2xl border-2 border-transparent border-t-gold/30" />
            </motion.div>
          </div>
          <div className="text-center">
            <h2 className="font-serif text-xl md:text-2xl font-bold text-foreground mb-2">
              <span className="gradient-text">De l&apos;Homme à Dieu</span>
            </h2>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              <span>Chargement de la plateforme...</span>
            </div>
          </div>
        </div>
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
          <div className="size-16 rounded-2xl bg-gold/10 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="size-8 text-gold" />
          </div>
          <h2 className="font-serif text-xl font-semibold text-foreground mb-2">
            Erreur de chargement
          </h2>
          <p className="text-muted-foreground text-sm mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl bg-gold/10 text-gold border border-gold/20 hover:bg-gold/20 transition-colors text-sm font-medium"
          >
            Réessayer
          </button>
        </div>
      </div>
    )
  }

  // ─── Not authenticated: show login with guest option ──────────────────────
  if (!isAuthenticated) {
    return <AuthView />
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
          <ActiveView />
        </main>
      </div>

      {/* Footer — sticky at bottom */}
      <footer className="mt-auto border-t border-border/20 bg-card/20 backdrop-blur-sm">
        <div className="px-4 md:px-6 py-3 md:py-4 flex flex-col sm:flex-row items-center justify-between gap-1.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Sparkles className="size-3 text-gold/60" />
            <span className="font-serif font-medium">De l&apos;Homme à Dieu</span>
            <span className="text-border/50">·</span>
            <span>Plateforme d&apos;Apprentissage de la Kabbale</span>
          </div>
          <div className="text-[10px] text-muted-foreground/50 italic">
            La connaissance est un voyage, non une destination
          </div>
        </div>
      </footer>
    </div>
  )
}
