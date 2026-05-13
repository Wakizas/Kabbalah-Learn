'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sparkles, Mail, Lock, User, ArrowRight, Loader2, Eye } from 'lucide-react'

export function AuthView() {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const supabase = createClient()
  const setAuth = useAppStore((s) => s.setAuth)

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)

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
    } finally {
      setLoading(false)
    }
  }

  const handleMagicLink = async () => {
    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email,
      })
      if (authError) throw authError
      setSuccess('Lien magique envoyé ! Vérifiez votre email.')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Une erreur est survenue'
      setError(message)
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

              {error && (
                <div className="text-sm text-red-500 bg-red-500/10 rounded-md px-3 py-2">
                  {error}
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
