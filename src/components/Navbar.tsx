'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  TreePine,
  Layers,
  Settings,
  Menu,
  X,
  Star,
  Sparkles,
  LogOut,
  User,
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
  const { activeView, setActiveView, isAdmin, userPoints, userLevel, setSidebarOpen, userName, userEmail } = useAppStore()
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

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-header/95 backdrop-blur supports-[backdrop-filter]:bg-header/80">
      <div className="flex h-14 items-center px-4 md:px-6">
        {/* Logo */}
        <div className="flex items-center gap-2 mr-4 md:mr-6">
          <div className="flex items-center justify-center size-8 rounded-lg bg-gold/10 border border-gold/20">
            <Sparkles className="size-4 text-gold" />
          </div>
          <div className="flex flex-col">
            <span className="font-serif text-lg font-bold leading-tight text-gold tracking-wide">
              {APP_NAME}
            </span>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1 flex-1">
          {visibleNavItems.map((item) => {
            const Icon = ICON_MAP[item.icon] || LayoutDashboard
            const isActive = activeView === item.id
            return (
              <Button
                key={item.id}
                variant="ghost"
                size="sm"
                onClick={() => handleNavClick(item.id)}
                className={`relative h-8 px-3 text-sm font-medium transition-all duration-200
                  ${isActive
                    ? 'text-gold bg-gold/10 hover:bg-gold/15 hover:text-gold'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  }`}
              >
                <Icon className="size-4 mr-1.5" />
                {item.label}
                {isActive && (
                  <motion.div
                    layoutId="navbar-indicator"
                    className="absolute bottom-0 left-2 right-2 h-0.5 bg-gold rounded-full"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
              </Button>
            )
          })}
        </nav>

        {/* Right side: Points + Theme + Mobile Menu */}
        <div className="flex items-center gap-2 ml-auto">
          {/* User Points Display */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gold/5 border border-gold/15">
            <Star className="size-4 text-gold fill-gold/30" />
            <span className="text-sm font-semibold text-foreground">{userPoints}</span>
            <Badge
              variant="secondary"
              className="text-[10px] px-1.5 py-0 h-5 bg-gold/15 text-gold border-gold/25 font-medium"
            >
              {level.icon} {userLevel}
            </Badge>
          </div>

          {/* User info + Logout */}
          <div className="hidden sm:flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <User className="size-3.5" />
              <span className="max-w-[100px] truncate">{userName || userEmail}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:text-foreground"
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
              <Button variant="ghost" size="icon" className="md:hidden size-9">
                <Menu className="size-5" />
                <span className="sr-only">Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] bg-header border-border/40">
              <SheetHeader>
                <SheetTitle className="font-serif text-gold flex items-center gap-2">
                  <Sparkles className="size-4" />
                  {APP_NAME}
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-1 mt-6">
                {/* Points in mobile */}
                <div className="flex items-center gap-2 px-3 py-2 mb-3 rounded-lg bg-gold/5 border border-gold/15">
                  <Star className="size-4 text-gold fill-gold/30" />
                  <span className="text-sm font-semibold text-foreground">{userPoints} points</span>
                  <Badge
                    variant="secondary"
                    className="text-[10px] px-1.5 py-0 h-5 bg-gold/15 text-gold border-gold/25 ml-auto"
                  >
                    {level.icon} {userLevel}
                  </Badge>
                </div>

                {/* User info in mobile */}
                <div className="flex items-center justify-between px-3 py-2 mb-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <User className="size-4" />
                    <span className="truncate max-w-[140px]">{userName || userEmail}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-foreground h-7 px-2"
                    onClick={handleLogout}
                  >
                    <LogOut className="size-3.5 mr-1" />
                    Sortir
                  </Button>
                </div>

                {visibleNavItems.map((item) => {
                  const Icon = ICON_MAP[item.icon] || LayoutDashboard
                  const isActive = activeView === item.id
                  return (
                    <SheetClose asChild key={item.id}>
                      <button
                        onClick={() => handleNavClick(item.id)}
                        className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
                          ${isActive
                            ? 'text-gold bg-gold/10'
                            : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                          }`}
                      >
                        <Icon className="size-5" />
                        {item.label}
                        {isActive && (
                          <div className="ml-auto h-1.5 w-1.5 rounded-full bg-gold" />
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
