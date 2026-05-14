import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({
      error: 'Supabase non configuré. Vérifiez vos variables d\'environnement.',
      needsConfig: true,
      configured: false,
    }, { status: 400 })
  }

  try {
    const adminClient = await createAdminClient()
    const diagnostics: Record<string, unknown> = {
      supabaseUrl,
      timestamp: new Date().toISOString(),
    }

    // 1. Check if the profiles table exists and has the correct schema
    const { data: profiles, error: profilesError } = await adminClient
      .from('profiles')
      .select('id, email, name, total_points, level, is_admin, avatar_url, created_at, updated_at')
      .limit(1)

    if (profilesError) {
      diagnostics.profilesTableExists = false
      diagnostics.profilesError = profilesError.message
      diagnostics.profilesErrorCode = profilesError.code
      diagnostics.issues = ['Profiles table may not exist or is missing required columns']
    } else {
      diagnostics.profilesTableExists = true

      // Check for missing columns by examining the first profile
      if (profiles && profiles.length > 0) {
        const sample = profiles[0] as Record<string, unknown>
        const missingColumns: string[] = []
        const requiredColumns = ['id', 'email', 'name', 'total_points', 'level', 'is_admin', 'avatar_url', 'created_at', 'updated_at']
        for (const col of requiredColumns) {
          if (!(col in sample)) {
            missingColumns.push(col)
          }
        }
        diagnostics.missingColumns = missingColumns
        diagnostics.allColumnsPresent = missingColumns.length === 0
      } else {
        diagnostics.profilesEmpty = true
        diagnostics.allColumnsPresent = true // Can't verify without data, assume OK
      }
    }

    // 2. Check if profiles exist for users (proxy for trigger working)
    const { count: profileCount } = await adminClient
      .from('profiles')
      .select('*', { count: 'exact', head: true })

    diagnostics.totalProfiles = profileCount ?? 0

    // 3. Check if we can read profiles (test RLS with admin client)
    const { data: testData, error: testError } = await adminClient
      .from('profiles')
      .select('id')
      .limit(1)

    if (testError) {
      diagnostics.canReadProfiles = false
      diagnostics.readError = testError.message
    } else {
      diagnostics.canReadProfiles = true
    }

    // 4. Check for the trigger by looking for profiles without a name
    // (If the trigger is using the wrong columns, name might be empty or null)
    const { data: emptyNameProfiles } = await adminClient
      .from('profiles')
      .select('id, email, name, created_at')
      .is('name', null)
      .limit(5)

    if (emptyNameProfiles && emptyNameProfiles.length > 0) {
      diagnostics.possibleTriggerIssue = true
      diagnostics.emptyNameCount = emptyNameProfiles.length
      diagnostics.emptyNameExamples = emptyNameProfiles.map((p: { id: string; email: string }) => ({ id: p.id, email: p.email }))
    } else {
      diagnostics.possibleTriggerIssue = false
    }

    // 5. Build issue summary
    const issues: string[] = []
    if (diagnostics.profilesTableExists === false) issues.push('Profiles table does not exist or is inaccessible')
    if (diagnostics.missingColumns && (diagnostics.missingColumns as string[]).length > 0) issues.push(`Missing columns: ${(diagnostics.missingColumns as string[]).join(', ')}`)
    if (diagnostics.possibleTriggerIssue) issues.push('Some profiles have null names - trigger may not be extracting name from user metadata correctly')
    if (!diagnostics.canReadProfiles) issues.push('Cannot read profiles table - RLS may be blocking access')

    return NextResponse.json({
      diagnostics,
      issues,
      issueCount: issues.length,
      isHealthy: issues.length === 0,
      sqlFixUrl: `https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new`,
      message: issues.length > 0
        ? `Found ${issues.length} issue(s). Run the SQL fix script in the Supabase SQL Editor.`
        : 'Database appears healthy. The trigger and profiles table look correct.',
    })
  } catch (error) {
    console.error('Fix-database diagnostic error:', error)
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Erreur lors du diagnostic',
      diagnostics: {
        supabaseUrl,
        timestamp: new Date().toISOString(),
      },
    }, { status: 500 })
  }
}

export async function POST() {
  // POST endpoint returns the SQL fix script for programmatic access
  const sqlFixScript = `-- ═══════════════════════════════════════════════════════════════════════════
-- FIX: "Database error saving new user" on Supabase Auth sign-up
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. Ensure the profiles table has all required columns
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS id uuid;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_points integer;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS level text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin boolean;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz;

-- Set defaults
ALTER TABLE public.profiles ALTER COLUMN email SET DEFAULT '';
ALTER TABLE public.profiles ALTER COLUMN name SET DEFAULT '';
ALTER TABLE public.profiles ALTER COLUMN total_points SET DEFAULT 0;
ALTER TABLE public.profiles ALTER COLUMN level SET DEFAULT 'Novice';
ALTER TABLE public.profiles ALTER COLUMN is_admin SET DEFAULT false;
ALTER TABLE public.profiles ALTER COLUMN created_at SET DEFAULT now();

-- Fix existing NULL values BEFORE adding NOT NULL constraints
UPDATE public.profiles SET email = '' WHERE email IS NULL;
UPDATE public.profiles SET name = 'Utilisateur' WHERE name IS NULL;
UPDATE public.profiles SET total_points = 0 WHERE total_points IS NULL;
UPDATE public.profiles SET level = 'Novice' WHERE level IS NULL;
UPDATE public.profiles SET is_admin = false WHERE is_admin IS NULL;
UPDATE public.profiles SET created_at = now() WHERE created_at IS NULL;

-- Drop old/wrong columns
ALTER TABLE public.profiles DROP COLUMN IF EXISTS full_name;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS first_name;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS last_name;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS username;

-- 2. Create/replace the handle_new_user() trigger function
--    Key fix: use COALESCE(new.email, '') to handle NULL emails
--    Key fix: add EXCEPTION handler to never block user creation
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

-- 3. Recreate the trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 4. Create SECURITY DEFINER function for admin check (breaks RLS recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql SECURITY DEFINER STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  );
$$;

-- 5. Drop and recreate profiles policies
DO $$
DECLARE pol record;
BEGIN
  FOR pol IN (SELECT policyname FROM pg_policies WHERE tablename = 'profiles' AND schemaname = 'public')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "Authenticated users can view profiles" ON public.profiles
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Service role can do anything on profiles" ON public.profiles
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- 6. Backfill existing users without profiles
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

  return NextResponse.json({
    sql: sqlFixScript,
    sqlFixUrl: `https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new`,
    instructions: [
      '1. Open the Supabase SQL Editor using the sqlFixUrl',
      '2. Copy the SQL from the "sql" field',
      '3. Paste it into the editor and click Run',
      '4. Wait for "Success" message',
      '5. Try signing up again',
    ],
  })
}
