# Task 2: Fix theme colors - light/dark mode text readability issues

## Summary
Fixed all major text readability issues in both light and dark modes by updating CSS variables and component hardcoded color values.

## Key Changes

### CSS Variables (globals.css)
- Light mode `--gold`: `oklch(0.70 0.15 75)` → `oklch(0.55 0.16 55)` (much darker, more amber)
- Light mode `--primary`: same change as gold
- Light mode `--muted-foreground`: `oklch(0.45 0.02 60)` → `oklch(0.50 0.02 60)`
- Dark mode `--muted-foreground`: `oklch(0.65 0.015 80)` → `oklch(0.72 0.015 80)`
- All related variables (ring, chart-1, sidebar-primary, etc.) updated to match

### Hardcoded Color References (globals.css)
- All prose-kabbalah heading gradients, blockquote styles, list bullets, hr, links updated to use new darker gold
- Progress bar, text selection, citation toolbar, scroll-top-btn, section dividers all updated

### Component Fixes
- LearnView: Memorization table labels changed from dynamic `color` to `text-muted-foreground`
- DashboardView: Multiple `/30`-`/50` opacity values bumped to `/60`-`/80`
- ReaderView: Error icon and chapter count opacity increased
- LandingView: Scroll indicator, quote text, sephirah meaning opacity increased
- FlashcardsView: Card hint text opacity increased
- AuthView: Footer quote opacity increased

## Files Modified
- `/home/z/my-project/src/app/globals.css`
- `/home/z/my-project/src/components/views/LearnView.tsx`
- `/home/z/my-project/src/components/views/DashboardView.tsx`
- `/home/z/my-project/src/components/views/ReaderView.tsx`
- `/home/z/my-project/src/components/views/LandingView.tsx`
- `/home/z/my-project/src/components/views/FlashcardsView.tsx`
- `/home/z/my-project/src/components/views/AuthView.tsx`
