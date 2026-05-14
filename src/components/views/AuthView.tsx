'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sparkles, Mail, Lock, User, ArrowRight, Loader2, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'

// ─── French error message translator ──────────────────────────────────────────

function translateAuthError(error: unknown): string {
  if (!(error instanceof Error)) return 'Une erreur inattendue est survenue.'

  const msg = error.message.toLowerCase()

  // Password errors
  if (msg.includes('invalid login credentials') || msg.includes('invalid password')) {
    return 'Email ou mot de passe incorrect. Veuillez réessayer.'
  }
  if (msg.includes('password') && msg.includes('weak')) {
    return 'Le mot de passe est trop faible. Utilisez au moins 6 caractères.'
  }
  if (msg.includes('password') && msg.includes('short')) {
    return 'Le mot de passe doit contenir au moins 6 caractères.'
  }

  // Email errors
  if (msg.includes('email not confirmed') || msg.includes('email_not_confirmed')) {
    return 'Votre email n\'a pas encore été confirmé. Vérifiez votre boîte de réception.'
  }
  if (msg.includes('already registered') || msg.includes('user already registered')) {
    return 'Cet email est déjà utilisé. Essayez de vous connecter.'
  }
  if (msg.includes('invalid email')) {
    return 'L\'adresse email n\'est pas valide.'
  }

  // Rate limiting
  if (msg.includes('rate limit') || msg.includes('too many requests') || msg.includes('too many')) {
    return 'Trop de tentatives. Veuillez patienter quelques instants avant de réessayer.'
  }

  // Network errors
  if (msg.includes('network') || msg.includes('fetch')) {
    return 'Erreur de connexion. Vérifiez votre connexion internet.'
  }

  // Database/trigger errors
  if (msg.includes('database error') || msg.includes('saving new user') || msg.includes('trigger')) {
    return 'Erreur technique lors de la création du compte. Veuillez réessayer.'
  }

  // Generic signup error
  if (msg.includes('signup') && msg.includes('disabled')) {
    return 'Les inscriptions sont temporairement désactivées.'
  }

  // OTP/Magic link errors
  if (msg.includes('otp') && msg.includes('expired')) {
    return 'Le lien a expiré. Veuillez en demander un nouveau.'
  }

  // Fallback - return a cleaned-up version
  return error.message || 'Une erreur est survenue. Veuillez réessayer.'
}

// ─── AuthView Component ──────────────────────────────────────────────────────

export function AuthView() {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string; name?: string }>({})

  const supabase = createClient()
  const setAuth = useAppStore((s) => s.setAuth)

  const validate = (): boolean => {
    const errors: { email?: string; password?: string; name?: string } = {}

    if (!email.trim()) {
      errors.email = 'L\'email est requis'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Adresse email invalide'
    }

    if (!password) {
      errors.password = 'Le mot de passe est requis'
    } else if (password.length < 6) {
      errors.password = 'Au moins 6 caractères requis'
    }

    if (!isLogin && !name.trim()) {
      errors.name = 'Le nom est requis'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validate()) return

    setLoading(true)
    setSuccessMessage(null)
    setFieldErrors({})

    try {
      if (isLogin) {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (authError) throw authError

        toast.success('Connexion réussie !', {
          description: 'Bienvenue sur la plateforme.',
        })
      } else {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, name: name || undefined }),
        })
        const data = await res.json()

        if (!res.ok) {
          const errorMsg = data.error || 'Erreur lors de l\'inscription'

          // Show specific field error or general error
          if (errorMsg.toLowerCase().includes('email') && errorMsg.toLowerCase().includes('déjà')) {
            setFieldErrors({ email: 'Cet email est déjà utilisé' })
          } else if (errorMsg.toLowerCase().includes('mot de passe') || errorMsg.toLowerCase().includes('password')) {
            setFieldErrors({ password: errorMsg })
          } else {
            toast.error(errorMsg)
          }
          return
        }

        if (data.success) {
          if (data.needsConfirmation) {
            setSuccessMessage('Un email de confirmation vous a été envoyé. Vérifiez votre boîte de réception !')
            toast.success('Inscription réussie !', {
              description: 'Vérifiez votre email pour confirmer votre compte.',
              duration: 6000,
            })
          } else {
            // Auto-login after signup
            const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
            if (loginError) {
              setSuccessMessage('Compte créé ! Veuillez vous connecter avec vos identifiants.')
              setIsLogin(true)
            } else {
              toast.success('Compte créé avec succès !', {
                description: 'Bienvenue sur la plateforme !',
              })
            }
          }
        }
      }
    } catch (err: unknown) {
      const message = translateAuthError(err)
      toast.error(message, { duration: 5000 })
    } finally {
      setLoading(false)
    }
  }

  const handleMagicLink = async () => {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldErrors({ email: 'Entrez un email valide pour recevoir le lien' })
      return
    }

    setLoading(true)
    try {
      const { error: authError } = await supabase.auth.signInWithOtp({ email })
      if (authError) throw authError

      setSuccessMessage('Lien magique envoyé ! Vérifiez votre email.')
      toast.success('Lien magique envoyé !', {
        description: 'Vérifiez votre boîte de réception.',
        duration: 5000,
      })
    } catch (err: unknown) {
      toast.error(translateAuthError(err))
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
    toast.info('Mode invité activé', {
      description: 'Certaines fonctionnalités nécessitent un compte.',
    })
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-background via-background to-muted/20">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center size-16 rounded-2xl bg-gradient-to-br from-amber-500/15 to-amber-600/5 border border-amber-500/20 mb-4 shadow-lg shadow-amber-500/5">
            <Sparkles className="size-8 text-amber-500" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-foreground">
            De l&apos;Homme à Dieu
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Plateforme d&apos;Apprentissage de la Kabbale
          </p>
        </div>

        <Card className="border-border/40 shadow-xl shadow-black/5">
          <CardHeader className="pb-4">
            <CardTitle className="text-center text-lg font-serif">
              {isLogin ? 'Connexion' : 'Créer un compte'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleEmailAuth} className="space-y-4">
              {!isLogin && (
                <div className="space-y-1.5">
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Votre nom"
                      value={name}
                      onChange={(e) => { setName(e.target.value); setFieldErrors((p) => ({ ...p, name: undefined })) }}
                      className={`pl-9 ${fieldErrors.name ? 'border-red-400 focus-visible:ring-red-400/30' : ''}`}
                      required={!isLogin}
                    />
                  </div>
                  {fieldErrors.name && (
                    <p className="text-xs text-red-500 pl-1">{fieldErrors.name}</p>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setFieldErrors((p) => ({ ...p, email: undefined })) }}
                    className={`pl-9 ${fieldErrors.email ? 'border-red-400 focus-visible:ring-red-400/30' : ''}`}
                    required
                  />
                </div>
                {fieldErrors.email && (
                  <p className="text-xs text-red-500 pl-1">{fieldErrors.email}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Mot de passe"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setFieldErrors((p) => ({ ...p, password: undefined })) }}
                    className={`pl-9 pr-10 ${fieldErrors.password ? 'border-red-400 focus-visible:ring-red-400/30' : ''}`}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-xs text-red-500 pl-1">{fieldErrors.password}</p>
                )}
              </div>

              {successMessage && (
                <div className="flex items-start gap-2 text-sm text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2.5">
                  <Sparkles className="size-4 shrink-0 mt-0.5 text-emerald-500" />
                  <span>{successMessage}</span>
                </div>
              )}

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-white shadow-md shadow-amber-500/20"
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
              className="w-full mb-3 border-border/50 hover:border-amber-500/30 hover:bg-amber-500/5"
              onClick={handleMagicLink}
              disabled={loading || !email}
            >
              <Mail className="size-4 mr-2" />
              Recevoir un lien magique
            </Button>

            {/* Guest mode */}
            <Button
              variant="outline"
              className="w-full mb-3 border-border/50 hover:border-emerald-500/30 hover:bg-emerald-500/5"
              onClick={handleGuestMode}
            >
              <Eye className="size-4 mr-2" />
              Explorer en tant qu&apos;invité
            </Button>

            {/* Toggle login/signup */}
            <div className="text-center mt-4">
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin)
                  setFieldErrors({})
                  setSuccessMessage(null)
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
