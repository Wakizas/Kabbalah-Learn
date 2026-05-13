'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sparkles, Mail, Lock, User, ArrowRight, Loader2, Eye, Database, Copy, Check, ExternalLink, AlertTriangle, Key, Zap } from 'lucide-react'

const SUPABASE_SQL_EDITOR_URL = 'https://supabase.com/dashboard/project/gskfpenlpnhowbxgbfuo/sql/new'

const DATABASE_FIX_SQL = `-- Fix: "Database error saving new user" / "column email contains null values"
-- Run this in the Supabase SQL Editor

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

-- 3. Add missing columns to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS id uuid;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_points integer;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS level text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin boolean;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz;

-- 4. Set defaults
ALTER TABLE public.profiles ALTER COLUMN email SET DEFAULT '';
ALTER TABLE public.profiles ALTER COLUMN name SET DEFAULT '';
ALTER TABLE public.profiles ALTER COLUMN total_points SET DEFAULT 0;
ALTER TABLE public.profiles ALTER COLUMN level SET DEFAULT 'Novice';
ALTER TABLE public.profiles ALTER COLUMN is_admin SET DEFAULT false;
ALTER TABLE public.profiles ALTER COLUMN created_at SET DEFAULT now();

-- 4b. Fix existing NULL values BEFORE adding NOT NULL constraints
UPDATE public.profiles SET email = '' WHERE email IS NULL;
UPDATE public.profiles SET name = 'Utilisateur' WHERE name IS NULL;
UPDATE public.profiles SET total_points = 0 WHERE total_points IS NULL;
UPDATE public.profiles SET level = 'Novice' WHERE level IS NULL;
UPDATE public.profiles SET is_admin = false WHERE is_admin IS NULL;
UPDATE public.profiles SET created_at = now() WHERE created_at IS NULL;

-- 5. Drop old wrong columns
ALTER TABLE public.profiles DROP COLUMN IF EXISTS full_name;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS first_name;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS last_name;

-- 6. Fix RLS: Add service_role policy for admin access
CREATE POLICY "Service role can do anything on profiles" ON public.profiles
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- 7. Backfill existing users without profiles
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
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id)
ON CONFLICT (id) DO NOTHING;`

export function AuthView() {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isDbError, setIsDbError] = useState(false)
  const [sqlCopied, setSqlCopied] = useState(false)

  // Auto-fix state
  const [showAutoFix, setShowAutoFix] = useState(false)
  const [dbPassword, setDbPassword] = useState('')
  const [autoFixLoading, setAutoFixLoading] = useState(false)
  const [autoFixResult, setAutoFixResult] = useState<{ success: boolean; message: string } | null>(null)

  const supabase = createClient()
  const setAuth = useAppStore((s) => s.setAuth)

  const isDatabaseError = (errMsg: string): boolean => {
    const lower = errMsg.toLowerCase()
    return (
      lower.includes('database error') ||
      lower.includes('saving new user') ||
      lower.includes('error saving new user') ||
      lower.includes('new row violates') ||
      lower.includes('violates check constraint') ||
      lower.includes('null value') && lower.includes('violates not-null') ||
      lower.includes('column') && lower.includes('contains null') ||
      lower.includes('column') && lower.includes('does not exist') ||
      lower.includes('23502') // PostgreSQL not-null violation error code
    )
  }

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)
    setIsDbError(false)
    setAutoFixResult(null)

    try {
      if (isLogin) {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (authError) throw authError
        // Auth state change will be handled by the listener in page.tsx
      } else {
        const { error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name },
          },
        })
        if (authError) throw authError
        setSuccess('Vérifiez votre email pour confirmer votre inscription !')
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Une erreur est survenue'
      setError(message)
      setIsDbError(isDatabaseError(message))
    } finally {
      setLoading(false)
    }
  }

  const handleMagicLink = async () => {
    setLoading(true)
    setError(null)
    setSuccess(null)
    setIsDbError(false)

    try {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email,
      })
      if (authError) throw authError
      setSuccess('Lien magique envoyé ! Vérifiez votre email.')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Une erreur est survenue'
      setError(message)
      setIsDbError(isDatabaseError(message))
    } finally {
      setLoading(false)
    }
  }

  const handleGuestMode = () => {
    setAuth({
      isAuthenticated: true,
      email: null,
      name: 'Invité',
    })
  }

  const copySQLFix = () => {
    navigator.clipboard.writeText(DATABASE_FIX_SQL)
    setSqlCopied(true)
    setTimeout(() => setSqlCopied(false), 3000)
  }

  const handleAutoFix = async () => {
    if (!dbPassword) return
    setAutoFixLoading(true)
    setAutoFixResult(null)

    try {
      const res = await fetch('/api/setup/apply-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dbPassword }),
      })
      const data = await res.json()
      setAutoFixResult({
        success: data.success,
        message: data.message || data.error || 'Résultat inconnu',
      })
      if (data.success) {
        // Clear the DB error so user can try signing up again
        setError(null)
        setIsDbError(false)
      }
    } catch (err) {
      setAutoFixResult({
        success: false,
        message: err instanceof Error ? err.message : 'Erreur de connexion',
      })
    } finally {
      setAutoFixLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4 bg-gradient-to-b from-background to-background/50">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center size-16 rounded-full bg-amber-500/10 border border-amber-500/20 mb-4">
            <Sparkles className="size-8 text-amber-500" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-foreground">
            De l&apos;Homme à Dieu
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Plateforme d&apos;Apprentissage de la Kabbale
          </p>
        </div>

        <Card className="border-border/50 shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle className="text-center text-lg">
              {isLogin ? 'Connexion' : 'Inscription'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleEmailAuth} className="space-y-4">
              {!isLogin && (
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Votre nom"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-9"
                    required={!isLogin}
                  />
                </div>
              )}

              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  required
                />
              </div>

              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  type="password"
                  placeholder="Mot de passe"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                  required
                  minLength={6}
                />
              </div>

              {error && !isDbError && (
                <div className="text-sm text-red-500 bg-red-500/10 rounded-md px-3 py-2">
                  {error}
                </div>
              )}

              {error && isDbError && (
                <div className="space-y-3">
                  <div className="flex items-start gap-2 text-sm text-red-500 bg-red-500/10 rounded-md px-3 py-2">
                    <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Erreur de base de données</p>
                      <p className="text-red-400 text-xs mt-1">
                        Le trigger <code className="bg-red-500/10 px-1 rounded">handle_new_user</code> échoue car la colonne <code className="bg-red-500/10 px-1 rounded">email</code> reçoit une valeur NULL. Le trigger doit être corrigé.
                      </p>
                      <p className="text-red-400 text-xs mt-1 font-mono break-all">{error}</p>
                    </div>
                  </div>

                  {/* Auto-fix option */}
                  <div className="bg-blue-500/10 border border-blue-500/30 rounded-md p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <Zap className="size-3.5 text-blue-500" />
                      <p className="text-xs font-medium text-blue-600">
                        Correction automatique
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Entrez le mot de passe de votre base de données Supabase (Dashboard → Settings → Database) pour corriger le trigger automatiquement.
                    </p>

                    {!showAutoFix ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 text-blue-600 border-blue-500/30 hover:bg-blue-500/10"
                        onClick={() => setShowAutoFix(true)}
                      >
                        <Key className="size-3.5" />
                        Correction automatique
                      </Button>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <Input
                            type="password"
                            placeholder="Mot de passe DB"
                            value={dbPassword}
                            onChange={(e) => setDbPassword(e.target.value)}
                            className="text-xs h-8"
                          />
                          <Button
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700 text-white h-8 shrink-0"
                            onClick={handleAutoFix}
                            disabled={autoFixLoading || !dbPassword}
                          >
                            {autoFixLoading ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              'Corriger'
                            )}
                          </Button>
                        </div>
                        {autoFixResult && (
                          <div className={`text-xs px-2 py-1.5 rounded ${autoFixResult.success ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-500'}`}>
                            {autoFixResult.message}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Manual fix option */}
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-md p-3 space-y-2">
                    <p className="text-xs font-medium text-amber-600">
                      Ou corriger manuellement :
                    </p>
                    <ol className="text-xs text-muted-foreground space-y-1.5 list-decimal list-inside">
                      <li>Ouvrez le SQL Editor de Supabase</li>
                      <li>Copiez le script SQL de correction</li>
                      <li>Collez-le dans l&apos;éditeur et cliquez Run</li>
                    </ol>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <a
                        href={SUPABASE_SQL_EDITOR_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="outline" size="sm" className="gap-1.5 text-amber-600 border-amber-500/30 hover:bg-amber-500/10">
                          <Database className="size-3.5" />
                          SQL Editor
                          <ExternalLink className="size-3" />
                        </Button>
                      </a>
                      <Button
                        size="sm"
                        className={sqlCopied ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-amber-600 hover:bg-amber-700 text-white'}
                        onClick={copySQLFix}
                      >
                        {sqlCopied ? (
                          <><Check className="size-3.5 mr-1.5" /> Copié !</>
                        ) : (
                          <><Copy className="size-3.5 mr-1.5" /> Copier le SQL</>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {success && (
                <div className="text-sm text-green-600 bg-green-500/10 rounded-md px-3 py-2">
                  {success}
                </div>
              )}

              <Button
                type="submit"
                className="w-full bg-amber-600 hover:bg-amber-700 text-white"
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="size-4 animate-spin mr-2" />
                ) : (
                  <ArrowRight className="size-4 mr-2" />
                )}
                {isLogin ? 'Se connecter' : "S'inscrire"}
              </Button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border/50" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">ou</span>
              </div>
            </div>

            {/* Magic link */}
            <Button
              variant="outline"
              className="w-full mb-3"
              onClick={handleMagicLink}
              disabled={loading || !email}
            >
              <Mail className="size-4 mr-2" />
              Recevoir un lien magique
            </Button>

            {/* Guest mode */}
            <Button
              variant="outline"
              className="w-full border-amber-500/30 text-amber-600 hover:bg-amber-500/10 hover:text-amber-600"
              onClick={handleGuestMode}
            >
              <Eye className="size-4 mr-2" />
              Explorer en tant qu&apos;invité
            </Button>

            {/* Toggle login/signup */}
            <div className="text-center mt-6">
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin)
                  setError(null)
                  setSuccess(null)
                  setIsDbError(false)
                  setAutoFixResult(null)
                  setShowAutoFix(false)
                }}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {isLogin ? (
                  <>
                    Pas encore de compte ?{' '}
                    <span className="text-amber-600 font-medium">S&apos;inscrire</span>
                  </>
                ) : (
                  <>
                    Déjà un compte ?{' '}
                    <span className="text-amber-600 font-medium">Se connecter</span>
                  </>
                )}
              </button>
            </div>
          </CardContent>
        </Card>

        <p className="text-[10px] text-muted-foreground/50 text-center mt-4">
          La connaissance est un voyage, non une destination
        </p>
      </div>
    </div>
  )
}
