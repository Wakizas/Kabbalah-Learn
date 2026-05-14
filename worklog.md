---
Task ID: 1
Agent: Main Agent
Task: Complete UI/UX Redesign of Kabbalah Learning Application

Work Log:
- Analyzed entire codebase structure (src/ with 80+ files)
- Examined uploaded screenshots via VLM - identified 3D tree layout bug, hamburger menu conflict, and reader styling issues
- Redesigned complete color system in globals.css - warm parchment light theme, deep matte dark theme with gold accents
- Simplified typography - removed excessive gradient animations, improved readability
- Fixed 3D Tree layout: changed to `fixed inset-0` for true fullscreen, removed minHeight hack
- Fixed Navbar: added `transparent` prop for 3D view overlay mode, redesigned mobile menu with dark theme for 3D context
- Fixed page.tsx: 3D view uses `fixed inset-0` container with transparent navbar overlay
- Extracted LearnView data to separate file (lib/learn-data.tsx) for mobile performance - reduced from 3007 to 2312 lines
- Verified all changes pass lint check

Stage Summary:
- globals.css: Complete redesign of color system, typography, and component styles
- page.tsx: 3D tree view now uses fixed fullscreen with transparent navbar
- Tree3DView.tsx: Removed minHeight, uses w-full h-full
- SefiroticTree.tsx: Canvas fills full container with w-full h-full
- Navbar.tsx: Dual mode (standard + transparent for 3D), premium dark theme for mobile menu
- lib/learn-data.tsx: New file with extracted chapter synthesis data (708 lines)
- LearnView.tsx: Reduced from 3007 to 2312 lines
- All changes pass `bun run lint`
