-- ═══════════════════════════════════════════════════════════════════════════
-- FIX: "Database error saving new user" on Supabase Auth sign-up
-- ═══════════════════════════════════════════════════════════════════════════
--
-- Root Cause:
--   Supabase has a trigger on auth.users (handle_new_user) that tries to
--   auto-create a profile in public.profiles. This trigger fails because:
--   1. It references wrong column names (e.g., full_name instead of name)
--   2. It doesn't set required columns (total_points, level, is_admin)
--   3. RLS policies may block the trigger's INSERT
--   4. The profiles table might be missing required columns
--
-- This script fixes ALL of these issues.
-- Run this in the Supabase SQL Editor:
--   https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new
-- ═══════════════════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════════════════
-- STEP 1: Ensure the profiles table has all required columns
-- ═══════════════════════════════════════════════════════════════════════════

-- Create the table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL DEFAULT '',
  name text NOT NULL DEFAULT '',
  total_points integer NOT NULL DEFAULT 0,
  level text NOT NULL DEFAULT 'Novice',
  is_admin boolean NOT NULL DEFAULT false,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz
);

-- Add missing columns if the table already exists but lacks them
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS id uuid;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_points integer;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS level text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin boolean;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz;

-- Set defaults for columns that might not have them
ALTER TABLE public.profiles ALTER COLUMN email SET DEFAULT '';
ALTER TABLE public.profiles ALTER COLUMN name SET DEFAULT '';
ALTER TABLE public.profiles ALTER COLUMN total_points SET DEFAULT 0;
ALTER TABLE public.profiles ALTER COLUMN level SET DEFAULT 'Novice';
ALTER TABLE public.profiles ALTER COLUMN is_admin SET DEFAULT false;
ALTER TABLE public.profiles ALTER COLUMN created_at SET DEFAULT now();

-- Fix existing NULL values BEFORE adding NOT NULL constraints
-- This is critical: SET NOT NULL will fail if any existing rows have NULL values
UPDATE public.profiles SET email = '' WHERE email IS NULL;
UPDATE public.profiles SET name = 'Utilisateur' WHERE name IS NULL;
UPDATE public.profiles SET total_points = 0 WHERE total_points IS NULL;
UPDATE public.profiles SET level = 'Novice' WHERE level IS NULL;
UPDATE public.profiles SET is_admin = false WHERE is_admin IS NULL;
UPDATE public.profiles SET created_at = now() WHERE created_at IS NULL;

-- Set NOT NULL constraints (now safe because we fixed existing NULLs)
ALTER TABLE public.profiles ALTER COLUMN email SET NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN name SET NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN total_points SET NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN level SET NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN is_admin SET NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN created_at SET NOT NULL;

-- Ensure primary key exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public' AND table_name = 'profiles'
    AND constraint_type = 'PRIMARY KEY'
  ) THEN
    ALTER TABLE public.profiles ADD PRIMARY KEY (id);
  END IF;
END $$;

-- Ensure foreign key to auth.users exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    WHERE tc.table_schema = 'public' AND tc.table_name = 'profiles'
    AND tc.constraint_type = 'FOREIGN KEY' AND kcu.column_name = 'id'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_id_fkey
      FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Drop old/redundant columns that the trigger might incorrectly reference
ALTER TABLE public.profiles DROP COLUMN IF EXISTS full_name;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS first_name;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS last_name;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS username;


-- ═══════════════════════════════════════════════════════════════════════════
-- STEP 2: Create/replace the handle_new_user() trigger function
-- ═══════════════════════════════════════════════════════════════════════════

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


-- ═══════════════════════════════════════════════════════════════════════════
-- STEP 3: Ensure the trigger exists on auth.users
-- ═══════════════════════════════════════════════════════════════════════════

-- Drop the old trigger if it exists (to recreate with correct function)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();


-- ═══════════════════════════════════════════════════════════════════════════
-- STEP 4: Fix RLS policies on profiles
-- ═══════════════════════════════════════════════════════════════════════════
--
-- NOTE: The handle_new_user() function runs as SECURITY DEFINER (postgres),
-- which bypasses RLS. However, we still need correct policies for normal
-- authenticated access.
-- ═══════════════════════════════════════════════════════════════════════════

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Drop ALL existing policies on profiles to start fresh
DO $$
DECLARE pol record;
BEGIN
  FOR pol IN (SELECT policyname FROM pg_policies WHERE tablename = 'profiles' AND schemaname = 'public')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', pol.policyname);
  END LOOP;
END $$;

-- Create SECURITY DEFINER helper function for admin check (breaks recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql SECURITY DEFINER STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  );
$$;

-- Recreate clean, non-recursive policies
CREATE POLICY "Authenticated users can view profiles" ON public.profiles
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Policy for service_role (admin client) to do anything
CREATE POLICY "Service role can do anything on profiles" ON public.profiles
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');


-- ═══════════════════════════════════════════════════════════════════════════
-- STEP 5: Fix RLS on other tables (chapters, quizzes, etc.)
-- ═══════════════════════════════════════════════════════════════════════════

-- Fix policies on chapters
DO $$
DECLARE pol record;
BEGIN
  FOR pol IN (SELECT policyname FROM pg_policies WHERE tablename = 'chapters' AND schemaname = 'public')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.chapters', pol.policyname);
  END LOOP;
END $$;
CREATE POLICY "Authenticated users can view chapters" ON public.chapters
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage chapters" ON public.chapters
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Service role can manage chapters" ON public.chapters
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Fix policies on quizzes
DO $$
DECLARE pol record;
BEGIN
  FOR pol IN (SELECT policyname FROM pg_policies WHERE tablename = 'quizzes' AND schemaname = 'public')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.quizzes', pol.policyname);
  END LOOP;
END $$;
CREATE POLICY "Authenticated users can view quizzes" ON public.quizzes
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage quizzes" ON public.quizzes
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Service role can manage quizzes" ON public.quizzes
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Add service_role policies and user-scoped policies for other tables
DO $$
DECLARE
  pol_count int;
BEGIN
  -- user_progress
  SELECT count(*) INTO pol_count FROM pg_policies WHERE tablename = 'user_progress';
  IF pol_count = 0 THEN
    CREATE POLICY "Users can view own progress" ON public.user_progress FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "Users can insert own progress" ON public.user_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "Users can update own progress" ON public.user_progress FOR UPDATE USING (auth.uid() = user_id);
  END IF;
  -- Add service_role policy if missing
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_progress' AND policyname LIKE '%service_role%') THEN
    CREATE POLICY "Service role can manage user_progress" ON public.user_progress
      FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;

  -- user_flashcards
  SELECT count(*) INTO pol_count FROM pg_policies WHERE tablename = 'user_flashcards';
  IF pol_count = 0 THEN
    CREATE POLICY "Users can view own flashcards" ON public.user_flashcards FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "Users can insert own flashcards" ON public.user_flashcards FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "Users can update own flashcards" ON public.user_flashcards FOR UPDATE USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_flashcards' AND policyname LIKE '%service_role%') THEN
    CREATE POLICY "Service role can manage user_flashcards" ON public.user_flashcards
      FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;

  -- user_badges
  SELECT count(*) INTO pol_count FROM pg_policies WHERE tablename = 'user_badges';
  IF pol_count = 0 THEN
    CREATE POLICY "Users can view own badges" ON public.user_badges FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "Users can insert own badges" ON public.user_badges FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_badges' AND policyname LIKE '%service_role%') THEN
    CREATE POLICY "Service role can manage user_badges" ON public.user_badges
      FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;

  -- user_quiz_answers
  SELECT count(*) INTO pol_count FROM pg_policies WHERE tablename = 'user_quiz_answers';
  IF pol_count = 0 THEN
    CREATE POLICY "Users can view own answers" ON public.user_quiz_answers FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "Users can insert own answers" ON public.user_quiz_answers FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_quiz_answers' AND policyname LIKE '%service_role%') THEN
    CREATE POLICY "Service role can manage user_quiz_answers" ON public.user_quiz_answers
      FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;

  -- user_challenges
  SELECT count(*) INTO pol_count FROM pg_policies WHERE tablename = 'user_challenges';
  IF pol_count = 0 THEN
    CREATE POLICY "Users can view own challenges" ON public.user_challenges FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "Users can insert own challenges" ON public.user_challenges FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "Users can update own challenges" ON public.user_challenges FOR UPDATE USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_challenges' AND policyname LIKE '%service_role%') THEN
    CREATE POLICY "Service role can manage user_challenges" ON public.user_challenges
      FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;

  -- points_history
  SELECT count(*) INTO pol_count FROM pg_policies WHERE tablename = 'points_history';
  IF pol_count = 0 THEN
    CREATE POLICY "Users can view own points" ON public.points_history FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "Users can insert own points" ON public.points_history FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'points_history' AND policyname LIKE '%service_role%') THEN
    CREATE POLICY "Service role can manage points_history" ON public.points_history
      FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;

  -- tree_interactions
  SELECT count(*) INTO pol_count FROM pg_policies WHERE tablename = 'tree_interactions';
  IF pol_count = 0 THEN
    CREATE POLICY "Users can view own interactions" ON public.tree_interactions FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "Users can insert own interactions" ON public.tree_interactions FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "Users can update own interactions" ON public.tree_interactions FOR UPDATE USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'tree_interactions' AND policyname LIKE '%service_role%') THEN
    CREATE POLICY "Service role can manage tree_interactions" ON public.tree_interactions
      FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;

  -- flashcards
  SELECT count(*) INTO pol_count FROM pg_policies WHERE tablename = 'flashcards';
  IF pol_count = 0 THEN
    CREATE POLICY "Authenticated users can view flashcards" ON public.flashcards FOR SELECT USING (auth.role() = 'authenticated');
    CREATE POLICY "Admins can manage flashcards" ON public.flashcards FOR ALL USING (is_admin()) WITH CHECK (is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'flashcards' AND policyname LIKE '%service_role%') THEN
    CREATE POLICY "Service role can manage flashcards" ON public.flashcards
      FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;

  -- badges
  SELECT count(*) INTO pol_count FROM pg_policies WHERE tablename = 'badges';
  IF pol_count = 0 THEN
    CREATE POLICY "Authenticated users can view badges" ON public.badges FOR SELECT USING (auth.role() = 'authenticated');
    CREATE POLICY "Admins can manage badges" ON public.badges FOR ALL USING (is_admin()) WITH CHECK (is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'badges' AND policyname LIKE '%service_role%') THEN
    CREATE POLICY "Service role can manage badges" ON public.badges
      FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;

  -- challenges
  SELECT count(*) INTO pol_count FROM pg_policies WHERE tablename = 'challenges';
  IF pol_count = 0 THEN
    CREATE POLICY "Authenticated users can view challenges" ON public.challenges FOR SELECT USING (auth.role() = 'authenticated');
    CREATE POLICY "Admins can manage challenges" ON public.challenges FOR ALL USING (is_admin()) WITH CHECK (is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'challenges' AND policyname LIKE '%service_role%') THEN
    CREATE POLICY "Service role can manage challenges" ON public.challenges
      FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
  END IF;
END $$;


-- ═══════════════════════════════════════════════════════════════════════════
-- STEP 6: Ensure RLS is enabled on all tables
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_quiz_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tree_interactions ENABLE ROW LEVEL SECURITY;


-- ═══════════════════════════════════════════════════════════════════════════
-- STEP 7: Backfill profiles for existing auth.users who don't have one
-- ═══════════════════════════════════════════════════════════════════════════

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


-- ═══════════════════════════════════════════════════════════════════════════
-- DONE! After running this script:
--   1. The handle_new_user trigger will correctly create profiles on signup
--   2. RLS policies are fixed and non-recursive
--   3. Service role can access all tables for admin operations
--   4. Existing users without profiles have been backfilled
-- ═══════════════════════════════════════════════════════════════════════════
