'use client'

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Sparkles, ExternalLink, Copy, Check, AlertCircle, Database, Shield,
  Loader2, ChevronRight, ChevronDown, Zap, BookOpen, RefreshCw,
} from 'lucide-react'

type Step = 'check' | 'fix-rls' | 'seed' | 'done'
type RLSStatus = 'unknown' | 'ok' | 'broken' | 'fixing'
type SeedStatus = 'unknown' | 'empty' | 'seeding' | 'done'

export function SetupView() {
  const [step, setStep] = useState<Step>('check')
  const [rlsStatus, setRlsStatus] = useState<RLSStatus>('unknown')
  const [seedStatus, setSeedStatus] = useState<SeedStatus>('unknown')
  const [error, setError] = useState<string | null>(null)
  const [sqlCopied, setSqlCopied] = useState(false)
  const [seedResults, setSeedResults] = useState<string[]>([])
  const [showSQL, setShowSQL] = useState(false)
  const [tableCounts, setTableCounts] = useState<Record<string, number | string>>({})

  // Auto-check on mount
  useEffect(() => {
    let cancelled = false

    async function runHealthCheck() {
      setStep('check')
      setError(null)

      try {
        const res = await fetch('/api/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'health-check' }),
        })

        const data = await res.json()
        if (cancelled) return

        if (data.rlsBroken) {
          setRlsStatus('broken')
          setStep('fix-rls')
        } else {
          setRlsStatus('ok')
          if (data.tableCounts) {
            setTableCounts(data.tableCounts)
            const hasData = Object.values(data.tableCounts).some(v => (typeof v === 'number' ? v : 0) > 0)
            setSeedStatus(hasData ? 'done' : 'empty')
            setStep(hasData ? 'done' : 'seed')
          } else {
            setSeedStatus('empty')
            setStep('seed')
          }
        }
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Erreur de connexion')
        setRlsStatus('unknown')
        setStep('fix-rls')
      }
    }

    runHealthCheck()
    return () => { cancelled = true }
  }, [])

  const recheckHealth = useCallback(async () => {
    setStep('check')
    setError(null)

    try {
      const res = await fetch('/api/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'health-check' }),
      })

      const data = await res.json()

      if (data.rlsBroken) {
        setRlsStatus('broken')
        setStep('fix-rls')
      } else {
        setRlsStatus('ok')
        if (data.tableCounts) {
          setTableCounts(data.tableCounts)
          const hasData = Object.values(data.tableCounts).some(v => (typeof v === 'number' ? v : 0) > 0)
          setSeedStatus(hasData ? 'done' : 'empty')
          setStep(hasData ? 'done' : 'seed')
        } else {
          setSeedStatus('empty')
          setStep('seed')
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion')
      setRlsStatus('unknown')
      setStep('fix-rls')
    }
  }, [])

  const handleSeed = async () => {
    setSeedStatus('seeding')
    setError(null)

    try {
      const res = await fetch('/api/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'seed-data' }),
      })

      const data = await res.json()

      if (data.error) {
        setError(data.error)
        setSeedStatus('empty')
        return
      }

      setSeedResults(data.results || [])
      setSeedStatus('done')
      setStep('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de seed')
      setSeedStatus('empty')
    }
  }

  const copySQL = () => {
    navigator.clipboard.writeText(RLS_FIX_SQL)
    setSqlCopied(true)
    setTimeout(() => setSqlCopied(false), 3000)
  }

  // ─── Render: Checking ──────────────────────────────────────────────────

  if (step === 'check') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <Sparkles className="size-12 text-gold" />
            <div className="absolute inset-0 animate-spin">
              <div className="size-12 rounded-full border-2 border-transparent border-t-gold/50" />
            </div>
          </div>
          <div className="text-center">
            <h2 className="font-serif text-xl font-semibold text-foreground mb-1">
              Vérification de Supabase...
            </h2>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              <span>Connexion à la base de données...</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ─── Render: Fix RLS ──────────────────────────────────────────────────

  if (step === 'fix-rls') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-background to-background/50">
        <div className="w-full max-w-2xl">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center size-14 rounded-full bg-amber-500/10 border border-amber-500/20 mb-3">
              <Shield className="size-7 text-amber-500" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-foreground">
              Correction des politiques RLS
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Les politiques de sécurité causent une récursion infinie sur la table <code className="text-amber-600 bg-amber-500/10 px-1 rounded">profiles</code>
            </p>
          </div>

          {/* Issue explanation */}
          <Card className="border-amber-500/30 bg-amber-500/5 mb-4">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="size-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-sm space-y-2">
                  <p className="font-medium text-foreground">Problème détecté</p>
                  <p className="text-muted-foreground">
                    Les politiques RLS (Row Level Security) sur la table <code className="text-xs bg-amber-500/10 px-1 rounded">profiles</code>
                    se référencent elles-mêmes, créant une boucle infinie. Cela empêche le chargement des chapitres et des quiz.
                  </p>
                  <p className="text-muted-foreground">
                    <strong className="text-foreground">Solution :</strong> Exécutez le script SQL ci-dessous dans le SQL Editor de Supabase.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Steps */}
          <Card className="border-border/50 shadow-lg mb-4">
            <CardContent className="p-4 space-y-4">
              {/* Step 1: Open SQL Editor */}
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center size-7 rounded-full bg-gold/10 border border-gold/20 text-xs font-bold text-gold shrink-0">
                  1
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground mb-1">
                    Ouvrez le SQL Editor de votre projet Supabase
                  </p>
                  <a
                    href="https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="outline" size="sm" className="gap-1.5 text-amber-600 border-amber-500/30 hover:bg-amber-500/10">
                      <Database className="size-3.5" />
                      Ouvrir le SQL Editor
                      <ExternalLink className="size-3" />
                    </Button>
                  </a>
                </div>
              </div>

              <Separator />

              {/* Step 2: Copy SQL */}
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center size-7 rounded-full bg-gold/10 border border-gold/20 text-xs font-bold text-gold shrink-0">
                  2
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground mb-2">
                    Copiez le script SQL de correction
                  </p>
                  <Button
                    onClick={copySQL}
                    size="sm"
                    className={sqlCopied ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-amber-600 hover:bg-amber-700 text-white'}
                  >
                    {sqlCopied ? (
                      <><Check className="size-3.5 mr-1.5" /> Copié !</>
                    ) : (
                      <><Copy className="size-3.5 mr-1.5" /> Copier le SQL</>
                    )}
                  </Button>

                  {/* Collapsible SQL preview */}
                  <button
                    onClick={() => setShowSQL(!showSQL)}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mt-2 transition-colors"
                  >
                    {showSQL ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
                    {showSQL ? 'Masquer' : 'Aperçu'} du SQL
                  </button>
                  {showSQL && (
                    <pre className="mt-2 p-3 bg-muted/30 rounded-lg text-[10px] font-mono overflow-auto max-h-64 border border-border/50 text-muted-foreground">
                      {RLS_FIX_SQL}
                    </pre>
                  )}
                </div>
              </div>

              <Separator />

              {/* Step 3: Execute */}
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center size-7 rounded-full bg-gold/10 border border-gold/20 text-xs font-bold text-gold shrink-0">
                  3
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground mb-1">
                    Collez le SQL dans l&apos;éditeur et cliquez sur <strong>Run</strong>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Attendez que le message &quot;Success&quot; apparaisse, puis revenez ici.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {error && (
            <div className="flex items-center gap-2 text-sm text-red-500 bg-red-500/10 rounded-md px-3 py-2 mb-4">
              <AlertCircle className="size-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Verify button */}
          <div className="flex items-center gap-3">
            <Button
              onClick={recheckHealth}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              <RefreshCw className="size-4 mr-2" />
              Vérifier que la correction a fonctionné
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // ─── Render: Seed Data ──────────────────────────────────────────────

  if (step === 'seed') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-background to-background/50">
        <div className="w-full max-w-lg">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center size-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-3">
              <Database className="size-7 text-emerald-500" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-foreground">
              Chargement des données
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Les tables sont prêtes mais vides. Remplissez-les avec le contenu du livre.
            </p>
          </div>

          <Card className="border-border/50 shadow-lg mb-4">
            <CardContent className="p-4">
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between py-2 border-b border-border/30">
                  <span className="flex items-center gap-2"><BookOpen className="size-4 text-gold" /> Chapitres</span>
                  <Badge variant="outline" className="text-xs">{tableCounts.chapters ?? 0}</Badge>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border/30">
                  <span className="flex items-center gap-2"><Zap className="size-4 text-gold" /> Quiz</span>
                  <Badge variant="outline" className="text-xs">{tableCounts.quizzes ?? 0}</Badge>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border/30">
                  <span className="flex items-center gap-2"><Sparkles className="size-4 text-gold" /> Flashcards</span>
                  <Badge variant="outline" className="text-xs">{tableCounts.flashcards ?? 0}</Badge>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border/30">
                  <span className="flex items-center gap-2"><Shield className="size-4 text-gold" /> Badges</span>
                  <Badge variant="outline" className="text-xs">{tableCounts.badges ?? 0}</Badge>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="flex items-center gap-2"><Zap className="size-4 text-gold" /> Défis</span>
                  <Badge variant="outline" className="text-xs">{tableCounts.challenges ?? 0}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {error && (
            <div className="flex items-center gap-2 text-sm text-red-500 bg-red-500/10 rounded-md px-3 py-2 mb-4">
              <AlertCircle className="size-4 shrink-0" />
              {error}
            </div>
          )}

          <Button
            onClick={handleSeed}
            className="w-full bg-amber-600 hover:bg-amber-700 text-white"
            disabled={seedStatus === 'seeding'}
          >
            {seedStatus === 'seeding' ? (
              <><Loader2 className="size-4 mr-2 animate-spin" /> Chargement en cours...</>
            ) : (
              <><Database className="size-4 mr-2" /> Remplir les tables avec les données</>
            )}
          </Button>
        </div>
      </div>
    )
  }

  // ─── Render: Done ──────────────────────────────────────────────────

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md text-center">
        <div className="inline-flex items-center justify-center size-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-4">
          <Check className="size-8 text-emerald-500" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-foreground mb-2">
          Configuration terminée !
        </h1>
        <p className="text-sm text-muted-foreground mb-2">
          Supabase est connecté et les données sont chargées.
        </p>

        {seedResults.length > 0 && (
          <div className="text-left bg-muted/30 rounded-lg p-3 mb-4 text-xs space-y-1">
            {seedResults.map((r, i) => (
              <div key={i} className="flex items-center gap-2">
                <Check className="size-3 text-emerald-500 shrink-0" />
                <span>{r}</span>
              </div>
            ))}
          </div>
        )}

        <p className="text-sm text-muted-foreground mb-6">
          Créez un compte pour commencer votre voyage kabbalistique.
        </p>
        <Button
          onClick={() => window.location.reload()}
          className="bg-amber-600 hover:bg-amber-700 text-white"
        >
          <Sparkles className="size-4 mr-2" />
          Commencer
        </Button>
      </div>
    </div>
  )
}

// ─── SQL Fix Script ──────────────────────────────────────────────────────

const RLS_FIX_SQL = `-- ═══════════════════════════════════════════════════════════════════════════
-- FIX: RLS Infinite Recursion + "Database error saving new user" on signup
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

-- Drop old/wrong columns that the trigger might incorrectly reference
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

-- 4. Create SECURITY DEFINER function to check admin status (breaks recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql SECURITY DEFINER STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  );
$$;

-- 5. Drop ALL existing policies on profiles
DO $$
DECLARE pol record;
BEGIN
  FOR pol IN (SELECT policyname FROM pg_policies WHERE tablename = 'profiles' AND schemaname = 'public')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', pol.policyname);
  END LOOP;
END $$;

-- 6. Recreate clean, non-recursive policies on profiles
CREATE POLICY "Authenticated users can view profiles" ON public.profiles
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Service role can do anything on profiles" ON public.profiles
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- 7. Fix policies on chapters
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

-- 8. Fix policies on quizzes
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

-- 9. Add policies for user-scoped tables (if missing)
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

-- 10. Ensure RLS is enabled on all tables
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

-- 11. Backfill profiles for existing auth.users who don't have one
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
