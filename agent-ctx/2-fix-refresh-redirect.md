# Task 2: Fix Page Refresh Redirect Bug

## Problem
On page refresh, the app would flash the AuthView/login page before showing the correct authenticated view. This happened because:

1. Zustand persist middleware rehydrates `isAuthenticated: true` from localStorage
2. But `page.tsx` had its own `loading` state starting at `true`, showing a spinner
3. During the spinner, the Supabase session check ran
4. If the Supabase session was temporarily stale or the check was slow, `setAuth({ isAuthenticated: false })` was called
5. When `loading` became `false`, the user saw AuthView briefly (flash), even though they were actually authenticated

Additionally, `activeView` from the persisted store could be lost during this flash.

## Root Cause
- The `loading` state blocked ALL rendering until the Supabase check completed
- There was no hydration detection — SSR default values (`isAuthenticated: false`) could mismatch with persisted localStorage values
- The catch block and null-session path both immediately set `isAuthenticated: false`, overriding the persisted state before the check was definitive

## Fix Applied

### 1. Store (`src/lib/store.ts`)
- Added `_hasHydrated: boolean` to the store state (defaults to `false`)
- Added `setHasHydrated` action
- Added `onRehydrateStorage` callback in persist config that calls `setHasHydrated(true)` after localStorage rehydration completes
- `_hasHydrated` is NOT persisted (it's not in `partialize`) — it resets to `false` on every fresh load and becomes `true` only after rehydration

### 2. Page (`src/app/page.tsx`)
Key changes:

**a. Replaced `loading` state with two-phase approach:**
- `_hasHydrated` (from store) — blocks rendering until Zustand has restored persisted values
- `authVerified` (local state) — tracks whether the Supabase session check has completed

**b. Optimistic rendering when persisted state says authenticated:**
- After hydration, if `isAuthenticated` is `true` (from localStorage), show the authenticated app immediately
- The Supabase check runs in the background
- Only redirect to AuthView after Supabase CONFIRMS there is no session (`authVerified && !isAuthenticated`)

**c. Error resilience:**
- On network/unexpected errors, do NOT override `isAuthenticated: true` from persisted state
- The optimistic UI stays visible; the user can keep using the app
- Only set `isAuthenticated: false` when Supabase definitively returns a null session

**d. Extracted `AuthenticatedApp` component:**
- Cleaner separation of concerns
- `activeView` and `sidebarOpen` are passed as props, which are read from the hydrated store

**e. Rendering logic flow:**
1. `!_hasHydrated` → LoadingScreen (avoids SSR/client mismatch)
2. `!supabaseReady || needsSetup` → SetupView
3. `error` → ErrorScreen
4. `isAuthenticated` → AuthenticatedApp (optimistic, even if auth check still in flight)
5. `authVerified && !isAuthenticated` → AuthView (only after confirmed no session)
6. Fallback → LoadingScreen (waiting for Supabase check)

## Files Modified
- `src/lib/store.ts` — Added `_hasHydrated` flag and `onRehydrateStorage` callback
- `src/app/page.tsx` — Rewrote auth flow with optimistic rendering and hydration gate
