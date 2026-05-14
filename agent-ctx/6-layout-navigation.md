# Task 6: Main Page Layout & Navigation

## Agent: Layout & Navigation Agent
## Status: COMPLETED
## Date: 2025-05-13

## Summary

Built the complete main page layout, navigation system, and theming for the Kabbalah Learning Platform. This includes the Zustand store, constants, Navbar, Sidebar, ThemeToggle, Providers wrapper, and updated layout/globals/page files.

## Detailed Changes

### New Files Created

1. **`src/lib/store.ts`** - Zustand state management
   - `activeView` (ViewType: dashboard | reader | learn | tree3d | flashcards | admin)
   - `selectedChapterId` (number | null)
   - `sidebarOpen` (boolean)
   - `isAdmin`, `userPoints`, `userLevel` (user state)
   - Actions for all state mutations + `toggleSidebar()`

2. **`src/lib/constants.ts`** - Application constants
   - Full Sephirothic tree data (10 sephiroth with 3D positions, colors, Hebrew names, divine names, archangels, angelic orders, planets, pillars, worlds, body parts, symbols)
   - 20 sephirah connections (paths)
   - Daath (hidden sephirah) data
   - Four Worlds data
   - Three Pillars data
   - Level thresholds (6 levels: Novice → Maître)
   - Navigation items configuration
   - Points configuration for gamification
   - App constants

3. **`src/components/ThemeToggle.tsx`** - Theme toggle
   - next-themes integration
   - Sun/Moon icons
   - Uses `useSyncExternalStore` for mounted state (avoids lint error)

4. **`src/components/Navbar.tsx`** - Top navigation
   - Logo with gold Sparkles icon + serif title
   - Desktop tabs with framer-motion animated active indicator
   - Points + level badge display
   - Mobile Sheet menu
   - Theme toggle integration
   - Admin tab conditional rendering

5. **`src/components/Sidebar.tsx`** - Chapter sidebar
   - Hierarchical chapter list with Collapsible groups
   - Read status indicators
   - Active chapter highlighting
   - Auto-opens in Reader view
   - Chapter count + progress footer
   - Fetches from /data/chapters.json or accepts props

6. **`src/components/Providers.tsx`** - Client wrapper
   - ThemeProvider (next-themes, class-based, dark default)
   - QueryClientProvider (@tanstack/react-query)

### Modified Files

7. **`src/app/layout.tsx`** - Root layout
   - Inter (sans) + Playfair Display (serif) fonts
   - French metadata (title, description, keywords, author)
   - `lang="fr"` attribute
   - Providers wrapper + Sonner Toaster

8. **`src/app/globals.css`** - Custom theme
   - Kabbalistic color palette (gold #C5A55A, deep navy #1a1a3e, cream)
   - Custom CSS variables (--gold, --header, etc.)
   - Tailwind theme inline (--color-gold, --font-serif)
   - Custom scrollbar styling
   - .kabbalah-card hover effects
   - .gold-shimmer animation
   - Dark mode full support

9. **`src/app/page.tsx`** - Main page
   - Loading state with animated spinner
   - Error state with retry
   - Data init: /api/seed POST → /api/user GET
   - View routing via Zustand + VIEW_MAP
   - Conditional sidebar in Reader view
   - AnimatePresence page transitions
   - 6 placeholder views
   - Sticky footer

## Lint & Compilation

- ESLint: ✅ 0 errors, 0 warnings
- Page loads: ✅ HTTP 200
- Server log: ✅ No errors
- Seed API: ✅ Working
- User API: ✅ Working

## Design Decisions

1. **useSyncExternalStore** for ThemeToggle mounted state instead of useState+useEffect (lint compliance)
2. **Derived state** pattern for Sidebar chapters (propChapters ?? fetchedChapters) to avoid setState in useEffect
3. **Dark mode as default** - Kabbalistic theme feels more mystical in dark mode
4. **Gold (#C5A55A) as primary accent** - warm, scholarly, and mystical
5. **Playfair Display** for headings - elegant serif font fitting the scholarly theme
6. **Inter** for body text - clean, modern readability
