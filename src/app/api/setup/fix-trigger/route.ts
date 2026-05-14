import { NextResponse } from 'next/server'
import postgres from 'postgres'

/**
 * POST /api/setup/fix-trigger
 *
 * Connects directly to the Supabase PostgreSQL database and fixes the
 * `handle_new_user` trigger so that:
 *   1. COALESCE is used for the email column (handles NULL emails)
 *   2. An EXCEPTION handler prevents trigger failure from blocking user creation
 *   3. Existing NULL values in profiles are cleaned up
 *   4. Missing profiles for existing auth users are backfilled
 *
 * Requires the SUPABASE_DB_PASSWORD environment variable.
 * Falls back to the Supabase pooler URL if available.
 */

const FIX_SQL = `
-- ═══════════════════════════════════════════════════════════════════════════
-- FIX: "Database error saving new user" / "column email contains null values"
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. Create/replace the handle_new_user trigger function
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

-- 2. Recreate the trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 3. Fix existing NULL values in profiles
UPDATE public.profiles SET email = '' WHERE email IS NULL;
UPDATE public.profiles SET name = 'Utilisateur' WHERE name IS NULL;
UPDATE public.profiles SET total_points = 0 WHERE total_points IS NULL;
UPDATE public.profiles SET level = 'Novice' WHERE level IS NULL;
UPDATE public.profiles SET is_admin = false WHERE is_admin IS NULL;
UPDATE public.profiles SET created_at = now() WHERE created_at IS NULL;

-- 4. Create SECURITY DEFINER function for admin check (breaks RLS recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql SECURITY DEFINER STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  );
$$;

-- 5. Drop and recreate profiles policies (fix RLS issues)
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
ON CONFLICT (id) DO NOTHING;
`

// Try multiple connection string formats
function getConnectionStrings(password: string): Array<{ name: string; url: string }> {
  const projectRef = 'gskfpenlpnhowbxgbfuo'

  return [
    {
      name: 'Direct connection',
      url: `postgresql://postgres:${encodeURIComponent(password)}@db.${projectRef}.supabase.co:5432/postgres?sslmode=require`,
    },
    {
      name: 'Pooler (EU West)',
      url: `postgresql://postgres.${projectRef}:${encodeURIComponent(password)}@aws-0-eu-west-3.pooler.supabase.com:5432/postgres?sslmode=require`,
    },
    {
      name: 'Pooler (US East)',
      url: `postgresql://postgres.${projectRef}:${encodeURIComponent(password)}@aws-0-us-east-1.pooler.supabase.com:5432/postgres?sslmode=require`,
    },
    {
      name: 'Pooler transaction (EU West)',
      url: `postgresql://postgres.${projectRef}:${encodeURIComponent(password)}@aws-0-eu-west-3.pooler.supabase.com:6543/postgres?sslmode=require`,
    },
    {
      name: 'Pooler transaction (US East)',
      url: `postgresql://postgres.${projectRef}:${encodeURIComponent(password)}@aws-0-us-east-1.pooler.supabase.com:6543/postgres?sslmode=require`,
    },
  ]
}

export async function POST(request: Request) {
  try {
    // Check for database password in env or request body
    let dbPassword = process.env.SUPABASE_DB_PASSWORD

    if (!dbPassword) {
      try {
        const body = await request.json()
        dbPassword = body.dbPassword
      } catch {
        // No body
      }
    }

    if (!dbPassword) {
      return NextResponse.json({
        success: false,
        needsPassword: true,
        message: 'Mot de passe de base de données requis. Vous pouvez le trouver dans le Dashboard Supabase → Settings → Database.',
        sqlFixUrl: `https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new`,
        sql: FIX_SQL.trim(),
      })
    }

    // Try connecting with each connection string
    const connectionStrings = getConnectionStrings(dbPassword)
    let lastError: string | null = null

    for (const { name, url } of connectionStrings) {
      let sql: ReturnType<typeof postgres> | null = null
      try {
        console.log(`[fix-trigger] Trying ${name}...`)
        sql = postgres(url, {
          connect_timeout: 10,
          idle_timeout: 0,
          max: 1,
          ssl: 'require',
        })

        // Test connection
        await sql`SELECT 1 as test`

        // Run the fix SQL
        console.log(`[fix-trigger] Connected via ${name}, running fix SQL...`)
        await sql.unsafe(FIX_SQL)

        // Verify the fix by checking the trigger function
        const result = await sql`
          SELECT proname, prosrc
          FROM pg_proc
          WHERE proname = 'handle_new_user' AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
        `

        await sql.end()

        const triggerFixed = result.length > 0 && (result[0] as { prosrc: string }).prosrc.includes('COALESCE')

        console.log(`[fix-trigger] Fix applied via ${name}. Trigger verified: ${triggerFixed}`)

        return NextResponse.json({
          success: true,
          message: triggerFixed
            ? 'Le trigger a été corrigé avec succès ! L\'inscription devrait maintenant fonctionner.'
            : 'Le SQL a été exécuté mais la vérification du trigger a échoué. Veuillez réessayer de vous inscrire.',
          connectionMethod: name,
          triggerVerified: triggerFixed,
        })
      } catch (err) {
        if (sql) {
          try { await sql.end() } catch { /* ignore */ }
        }
        const msg = err instanceof Error ? err.message : String(err)
        console.error(`[fix-trigger] ${name} failed:`, msg)
        lastError = msg
        continue
      }
    }

    // All connection attempts failed
    return NextResponse.json({
      success: false,
      needsPassword: false,
      connectionFailed: true,
      message: `Impossible de se connecter à la base de données: ${lastError}. Veuillez exécuter le SQL manuellement dans le Supabase SQL Editor.`,
      sqlFixUrl: `https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new`,
      sql: FIX_SQL.trim(),
      error: lastError,
    })
  } catch (error) {
    console.error('[fix-trigger] Error:', error)
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : 'Erreur inconnue',
    }, { status: 500 })
  }
}

/**
 * GET /api/setup/fix-trigger
 * Returns the fix SQL and instructions without executing anything.
 */
export async function GET() {
  return NextResponse.json({
    sql: FIX_SQL.trim(),
    sqlFixUrl: `https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new`,
    needsPassword: !process.env.SUPABASE_DB_PASSWORD,
    instructions: [
      'Option 1: Entrez le mot de passe de votre base de données Supabase pour une correction automatique',
      'Option 2: Ouvrez le SQL Editor Supabase, collez le SQL et cliquez Run',
    ],
  })
}
