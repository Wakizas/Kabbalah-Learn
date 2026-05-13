# Task 8: Fix "Database error saving new user"

## Summary
Fixed the "Database error saving new user" error that occurs when users try to sign up via Supabase Auth. The root cause was the `handle_new_user()` trigger on `auth.users` referencing wrong column names and missing required columns in the `profiles` table.

## Files Created
- `scripts/fix-database.sql` - Comprehensive 7-step SQL fix script
- `src/app/api/setup/fix-database/route.ts` - Diagnostic endpoint (GET) and SQL script endpoint (POST)

## Files Modified
- `src/app/api/setup/route.ts` - Added `fix-database` and `check-trigger` actions
- `src/components/views/AuthView.tsx` - Added database error detection, helpful error message, SQL Editor link, and Copy SQL button
- `src/components/views/SetupView.tsx` - Updated RLS_FIX_SQL with trigger fix, column additions, service_role policies, and backfill

## Key Changes
1. SQL fix script covers: column additions, trigger function replacement, trigger recreation, RLS policy fixes, service_role policies, and user backfill
2. AuthView detects database-specific errors and shows actionable UI with copy-to-clipboard SQL
3. Two new API endpoints provide diagnostics and SQL scripts programmatically
4. All changes pass lint with 0 errors
