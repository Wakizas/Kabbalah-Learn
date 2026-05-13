import { NextResponse } from 'next/server'

/**
 * GET /api/setup/apply-fix
 * Returns the SQL fix script and instructions for manual execution.
 * 
 * The trigger fix cannot be applied programmatically from this environment
 * because we don't have direct database access. The user must run the SQL
 * in the Supabase SQL Editor.
 */

const FIX_SQL = `-- ═══════════════════════════════════════════════════════════════════════════
-- FIX: "Database error saving new user" / "column email contains null values"
-- ═══════════════════════════════════════════════════════════════════════════
-- Copy this ENTIRE script and paste it into the Supabase SQL Editor:
-- https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new
-- Then click RUN.
-- ═══════════════════════════════════════════════════════════════════════════

-- Step 1: Fix the trigger function to use correct column names,
-- handle NULL emails with COALESCE, and never block user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, total_points, level, is_admin, avatar_url, created_at)
  VALUES (
    new.id,
    COALESCE(new.email, ''),
    COALESCE(new.raw_user_meta_data->>'name', split_part(COALESCE(new.email, ''), '@', 1), 'Utilisateur'),
    0,
    'Novice',
    false,
    new.raw_user_meta_data->>'avatar_url',
    now()
  );
  RETURN new;
EXCEPTION WHEN OTHERS THEN
  -- Never block user creation even if profile insert fails
  RETURN new;
END;
$$;

-- Step 2: Recreate the trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Step 3: Fix any existing NULL values in profiles
UPDATE public.profiles SET email = '' WHERE email IS NULL;
UPDATE public.profiles SET name = 'Utilisateur' WHERE name IS NULL;
UPDATE public.profiles SET total_points = 0 WHERE total_points IS NULL;
UPDATE public.profiles SET level = 'Novice' WHERE level IS NULL;
UPDATE public.profiles SET is_admin = false WHERE is_admin IS NULL;
UPDATE public.profiles SET created_at = now() WHERE created_at IS NULL;

-- Step 4: Backfill profiles for existing auth users without one
INSERT INTO public.profiles (id, email, name, total_points, level, is_admin, created_at)
SELECT
  u.id,
  COALESCE(u.email, ''),
  COALESCE(u.raw_user_meta_data->>'name', split_part(COALESCE(u.email, ''), '@', 1), 'Utilisateur'),
  0,
  'Novice',
  false,
  now()
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM public.profiles p WHERE p.id = u.id
)
ON CONFLICT (id) DO NOTHING;`

export async function GET() {
  return NextResponse.json({
    sql: FIX_SQL,
    sqlFixUrl: 'https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new',
    instructions: [
      '1. Open the Supabase SQL Editor using the sqlFixUrl above',
      '2. Copy the SQL from the "sql" field',
      '3. Paste it into the editor and click RUN',
      '4. Wait for "Success" message',
      '5. Try signing up again',
    ],
  })
}

export async function POST() {
  return NextResponse.json({
    sql: FIX_SQL,
    sqlFixUrl: 'https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new',
    message: 'Run the SQL fix script in the Supabase SQL Editor to fix the trigger.',
  })
}
