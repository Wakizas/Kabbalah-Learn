'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  TreePine,
  Layers,
  Settings,
  Menu,
  Star,
  Sparkles,
  LogOut,
  User,
  ArrowLeft,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from '@/components/ui/sheet'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useAppStore, type ViewType } from '@/lib/store'
import { NAV_ITEMS, APP_NAME, getLevelForPoints } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

const ICON_MAP: Record<string, React.ElementType> = {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  TreePine,
  Layers,
  Settings,
}

export function Navbar() {
  const { activeView, setActiveView, isAdmin, userPoints, userLevel, setSidebarOpen, userName, userEmail, viewHistory, goBack } = useAppStore()
  const [mobileOpen, setMobileOpen] = useState(false)

  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const level = getLevelForPoints(userPoints)

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin)

  const handleNavClick = (view: ViewType) => {
    setActiveView(view)
    setMobileOpen(false)
    // Open sidebar automatically when entering reader
    if (view === 'reader') {
      setSidebarOpen(true)
    }
  }

  const canGoBack = viewHistory.length > 0

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/30 bg-gradient-to-r from-header via-header to-header/95 backdrop-blur-lg supports-[backdrop-filter]:bg-header/90">
      <div className="flex h-13 items-center px-3 md:px-6">
        {/* Back button */}
        {canGoBack && (
          <Button
            variant="ghost"
            size="icon"
            onClick={goBack}
            className="size-8 mr-1 text-header-foreground/60 hover:text-header-foreground hover:bg-header-foreground/5 shrink-0"
            aria-label="Retour"
          >
            <ArrowLeft className="size-4" />
          </Button>
        )}

        {/* Logo */}
        <div className="flex items-center gap-2 mr-3 md:mr-6">
          <div className="flex items-center justify-center size-8 rounded-lg bg-gold/10 border border-gold/20 shadow-sm shadow-gold/5">
            <Sparkles className="size-4 text-gold" />
          </div>
          <span className="font-serif text-base md:text-lg font-bold leading-tight text-gold tracking-wide">
            {APP_NAME}
          </span>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-0.5 flex-1">
          {visibleNavItems.map((item) => {
            const Icon = ICON_MAP[item.icon] || LayoutDashboard
            const isActive = activeView === item.id
            return (
              <Button
                key={item.id}
                variant="ghost"
                size="sm"
                onClick={() => handleNavClick(item.id)}
                className={`relative h-8 px-3 text-sm font-medium transition-all duration-200 rounded-lg
                  ${isActive
                    ? 'text-gold bg-gold/10 hover:bg-gold/15 hover:text-gold'
                    : 'text-header-foreground/60 hover:text-header-foreground hover:bg-header-foreground/5'
                  }`}
              >
                <Icon className="size-4 mr-1.5" />
                {item.label}
                {isActive && (
                  <motion.div
                    layoutId="navbar-indicator"
                    className="absolute bottom-0 left-3 right-3 h-0.5 bg-gold rounded-full"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
              </Button>
            )
          })}
        </nav>

        {/* Right side: Points + Theme + Mobile Menu */}
        <div className="flex items-center gap-1.5 md:gap-2 ml-auto">
          {/* Mobile: compact points badge */}
          <div className="flex sm:hidden items-center gap-1 px-2 py-1 rounded-md bg-gold/10 border border-gold/20">
            <Star className="size-3 text-gold fill-gold/30" />
            <span className="text-xs font-semibold text-header-foreground">{userPoints}</span>
          </div>

          {/* Desktop: full points display */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gold/8 border border-gold/15">
            <Star className="size-4 text-gold fill-gold/30" />
            <span className="text-sm font-semibold text-header-foreground">{userPoints}</span>
            <Badge
              variant="secondary"
              className="text-[10px] px-1.5 py-0 h-5 bg-gold/15 text-gold border-gold/25 font-medium"
            >
              {level.icon} {userLevel}
            </Badge>
          </div>

          {/* User info + Logout (desktop) */}
          <div className="hidden sm:flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-header-foreground/50">
              <User className="size-3.5" />
              <span className="max-w-[100px] truncate">{userName || userEmail}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-header-foreground/50 hover:text-header-foreground hover:bg-header-foreground/5"
              onClick={handleLogout}
              title="Déconnexion"
            >
              <LogOut className="size-4" />
            </Button>
          </div>

          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Mobile Menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden size-9 text-header-foreground/70 hover:text-header-foreground hover:bg-header-foreground/5">
                <Menu className="size-5" />
                <span className="sr-only">Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] bg-header border-border/30 p-0">
              <SheetHeader className="px-5 pt-5 pb-3 border-b border-header-foreground/10">
                <SheetTitle className="font-serif text-gold flex items-center gap-2">
                  <Sparkles className="size-4" />
                  {APP_NAME}
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-1 px-3 py-4">
                {/* Back button in mobile */}
                {canGoBack && (
                  <button
                    onClick={() => { goBack(); setMobileOpen(false) }}
                    className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-header-foreground/60 hover:text-header-foreground hover:bg-header-foreground/5 transition-all mb-1"
                  >
                    <ArrowLeft className="size-5" />
                    Retour
                  </button>
                )}

                {/* Points in mobile */}
                <div className="flex items-center gap-2 px-3 py-2.5 mb-2 rounded-xl bg-gold/8 border border-gold/15">
                  <div className="flex items-center justify-center size-8 rounded-lg bg-gold/10">
                    <Star className="size-4 text-gold fill-gold/30" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-bold text-header-foreground">{userPoints} points</div>
                    <div className="text-[10px] text-header-foreground/50">{level.icon} {userLevel}</div>
                  </div>
                </div>

                {/* User info in mobile */}
                <div className="flex items-center justify-between px-3 py-2 mb-2 text-sm text-header-foreground/50">
                  <div className="flex items-center gap-1.5">
                    <User className="size-4" />
                    <span className="truncate max-w-[140px]">{userName || userEmail}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-header-foreground/40 hover:text-header-foreground h-7 px-2"
                    onClick={handleLogout}
                  >
                    <LogOut className="size-3.5 mr-1" />
                    Sortir
                  </Button>
                </div>

                <div className="h-px bg-header-foreground/8 mb-2" />

                {visibleNavItems.map((item) => {
                  const Icon = ICON_MAP[item.icon] || LayoutDashboard
                  const isActive = activeView === item.id
                  return (
                    <SheetClose asChild key={item.id}>
                      <button
                        onClick={() => handleNavClick(item.id)}
                        className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                          ${isActive
                            ? 'text-gold bg-gold/10 shadow-sm shadow-gold/5'
                            : 'text-header-foreground/60 hover:text-header-foreground hover:bg-header-foreground/5'
                          }`}
                      >
                        <Icon className="size-5" />
                        {item.label}
                        {isActive && (
                          <div className="ml-auto h-1.5 w-1.5 rounded-full bg-gold shadow-sm shadow-gold/30" />
                        )}
                      </button>
                    </SheetClose>
                  )
                })}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
