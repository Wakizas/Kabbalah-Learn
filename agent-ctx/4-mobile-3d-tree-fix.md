# Task 4: Fix Mobile 3D Tree Issues

## Summary
Fixed the mobile sephira info card overlapping/conflicting with the 3D tree, making it unreadable on mobile.

## Changes Made

### 1. Mobile Info Panel — Bottom Sheet with Limited Height
- **Before**: Panel used `top-[35%]` which covered 65% of screen, leaving only 35% for the 3D tree
- **After**: Changed to a proper bottom sheet anchored to `bottom-0` with `max-h-[45vh]`, leaving 55% of the screen visible for the tree
- The Card inside also has `max-h-[45vh]` with `overflow-y-auto` for scrolling within the limited height
- Added `scrollbar-thin` class for better scrollbar appearance

### 2. Enhanced Drag Handle
- **Before**: Small 10px wide, 4px tall handle (`w-10 h-1 bg-amber-500/30`)
- **After**: Larger 48px wide, 6px tall handle (`w-12 h-1.5 bg-amber-500/40`) with more padding (`pt-2.5 pb-1`)
- Makes the drag handle more visible and professional-looking

### 3. Backdrop Overlay — Subtle Gradient Instead of Full Opaque
- **Before**: `bg-black/40` covering the entire viewport, making tree completely dark/invisible
- **After**: `bg-gradient-to-t from-black/30 to-transparent` covering only the bottom 45vh where the panel sits
- The gradient fades to transparent at the top, so the 3D tree above remains fully visible
- Also added `pointer-events-auto` so tapping outside the panel (in the gradient area) still closes it

### 4. Zoom Buttons — Repositioned for Mobile
- **Before**: `bottom-6 left-4` — conflicted with instruction text at the bottom center
- **After**: `bottom-20` on mobile (pushed up above instruction text), `md:bottom-6` on desktop (original position)
- Also changed `z-10` to `z-30` so zoom buttons always appear above the backdrop overlay
- Slightly adjusted left position: `left-3` on mobile, `md:left-4` on desktop

### 5. Instruction Text — More Responsive
- **Before**: Fixed `text-[10px] md:text-xs` with `max-w-lg` and `px-4`
- **After**: Three-tier responsive sizing:
  - Very small screens: `text-[9px]` with `max-w-xs` and `px-3`
  - Small screens (sm): `text-[10px]` with `max-w-sm` and `px-4`
  - Medium+ (md): `text-xs` with `max-w-lg` (original)
- Added `leading-tight` for tighter line spacing on small screens
- Padding also responsive: `px-2.5 py-1` → `sm:px-3 sm:py-1.5` → `md:px-4 md:py-2`
- Bottom position: `bottom-4` on mobile, `md:bottom-6` on desktop

## Files Modified
- `/home/z/my-project/src/components/SefiroticTree.tsx`

## Lint Status
✅ Passes cleanly with no errors
