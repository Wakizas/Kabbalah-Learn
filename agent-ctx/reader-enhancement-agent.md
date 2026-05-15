# Reader Enhancement Task - Work Record

## Task ID: reader-enhancement
## Agent: main-agent
## Date: 2026-03-04

## Summary
Enhanced the ReaderView component in `src/components/views/ReaderView.tsx` and added CSS in `src/app/globals.css` to make the reading experience more immersive and dynamic.

## Changes Made

### 1. Scroll-Triggered Section Animations
- Added `@keyframes prose-reveal` animation in `globals.css`
- Added `.prose-reveal` and `.prose-visible` CSS classes
- Added staggered animation delays (0ms, 80ms, 160ms, 240ms, 320ms) via `data-reveal-index` attribute
- In `ReaderView.tsx`, added a `useEffect` that:
  - Finds all `h2`, `h3`, `p`, `blockquote` elements in the content container
  - Adds `.prose-reveal` class and `data-reveal-index` attribute
  - Creates an `IntersectionObserver` to add `.prose-visible` class when elements enter viewport
  - Uses the scroll container as the observer root

### 2. Decorative SVG Ornaments Between Sections
- Created `SVG_ORNAMENTS` array with 4 mystical SVG ornaments:
  - Tree of Life minimalist silhouette (sephiroth dots + connecting lines)
  - Star of David with inner glow (two overlapping triangles + center dot)
  - Sacred geometry / Flower of Life fragment (overlapping circles)
  - Hebrew letter Shin (ש) in decorative frame
- Added `.prose-ornament` CSS class with pulse animation
- `useEffect` inserts ornaments after each `<h2>` element, rotating through the 4 designs

### 3. Chapter Illustration Header Banner
- Created `ChapterIllustration` component with:
  - CSS gradient background using the chapter's sephirah color
  - Inner SVG pattern (concentric circles + cross lines)
  - Chapter number display with decorative dot separators
  - Uses `getChapterSephirahColor()` to map chapter title to color
- Added `getChapterSephirahColor()` function matching LearnView's sephirah color logic
- Added `.chapter-illustration` CSS class with animated dot patterns and radial gradient overlay

### 4. Improved Reading Progress Indicator
- Replaced thin progress bar with 4px `.reader-progress-bar` with gradient fill and glow
- Added floating scroll-to-top button (appears after scrolling 400px+)
  - Uses Framer Motion `AnimatePresence` for smooth show/hide
  - Styled as circular button with gold color and backdrop blur
- Added reading percentage display:
  - Mobile: shown in toolbar next to read status badge
  - Desktop: shown in sidebar toggle bar

### 5. Visual Breathing Room
- Increased `line-height` from `1.85` to `2` in `.prose-kabbalah`
- Increased paragraph `margin-bottom` from `1.5em` to `1.75em`
- Increased heading `margin-top` from `2.5em` to `3em` and `margin-bottom` from `0.75em` to `1em`
- Added `.prose-section-divider` CSS class for horizontal rules between major sections
- `useEffect` inserts ornamental dividers before each `<h2>` (except the first)
- Added decorative dot pattern (`✦`) in the center of section dividers

### 6. Citation Highlight Effect
- Added custom `::selection` styling for `.prose-kabbalah` with gold tint
- Implemented floating citation toolbar that appears on text selection:
  - "Copier" button: copies selected text to clipboard
  - "Prendre note" button: appends selected text as citation to notes
- Uses `mouseup`/`mousedown` event listeners
- Toolbar positioned at selection location with Framer Motion animation
- Added `.citation-toolbar` CSS class with glass morphism effect
- Added `Copy` and `PenLine` lucide icons for toolbar buttons

## New Imports
- `ArrowUp` from lucide-react (scroll-to-top button)
- `Copy` from lucide-react (citation toolbar)
- `PenLine` from lucide-react (citation toolbar)

## New State Variables
- `showScrollTop`: boolean for scroll-to-top visibility
- `citationToolbar`: object with x, y, text or null for citation toolbar

## New Refs
- `contentRef`: ref for the article content container
- `observerRef`: ref for the IntersectionObserver instance

## Files Modified
- `src/components/views/ReaderView.tsx` - Main component with all enhancements
- `src/app/globals.css` - CSS animations, styles for new features

## Backward Compatibility
- All existing functionality preserved (notes, chapter navigation, auto-read detection, mobile TOC, etc.)
- Existing `prose-kabbalah` styling maintained, only enhanced
- Dark/light theme support for all new styles
