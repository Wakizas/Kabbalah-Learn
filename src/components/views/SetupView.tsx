'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sparkles, ExternalLink, Copy, Check, AlertCircle } from 'lucide-react'

export function SetupView() {
  const [supabaseUrl, setSupabaseUrl] = useState('')
  const [anonKey, setAnonKey] = useState('')
  const [serviceRoleKey, setServiceRoleKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const handleSave = async () => {
    setSaving(true)
    setError(null)

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      setError('Tous les champs sont obligatoires.')
      setSaving(false)
      return
    }

    if (!supabaseUrl.startsWith('https://') || !supabaseUrl.includes('.supabase.co')) {
      setError('L\'URL doit être au format https://xxxxx.supabase.co')
      setSaving(false)
      return
    }

    try {
      const res = await fetch('/api/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supabaseUrl,
          anonKey,
          serviceRoleKey,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Erreur lors de la sauvegarde')
      }

      setSaved(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
    } finally {
      setSaving(false)
    }
  }

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 2000)
  }

  if (saved) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="w-full max-w-md text-center">
          <div className="inline-flex items-center justify-center size-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-4">
            <Check className="size-8 text-emerald-500" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-foreground mb-2">
            Configuration sauvegardée !
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            Les variables d&apos;environnement ont été enregistrées. La page va se recharger automatiquement.
          </p>
          <Button
            onClick={() => window.location.reload()}
            className="bg-amber-600 hover:bg-amber-700 text-white"
          >
            Recharger la page
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-background to-background/50">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center size-16 rounded-full bg-amber-500/10 border border-amber-500/20 mb-4">
            <Sparkles className="size-8 text-amber-500" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-foreground">
            Configuration de Supabase
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Connectez votre projet Supabase pour commencer
          </p>
        </div>

        <Card className="border-border/50 shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle className="text-center text-lg">
              Étape 1 : Récupérez vos clés Supabase
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted/30 rounded-lg p-3 text-sm space-y-2">
              <p className="font-medium text-foreground">Où trouver ces informations :</p>
              <ol className="list-decimal list-inside space-y-1 text-muted-foreground text-xs">
                <li>
                  Allez sur{' '}
                  <a
                    href="https://supabase.com/dashboard"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-600 hover:underline inline-flex items-center gap-0.5"
                  >
                    supabase.com/dashboard
                    <ExternalLink className="size-3" />
                  </a>
                </li>
                <li>Sélectionnez votre projet</li>
                <li>Cliquez sur <strong>⚙️ Settings</strong> (en bas à gauche)</li>
                <li>Cliquez sur <strong>API</strong> dans le menu</li>
                <li>Copiez les valeurs ci-dessous</li>
              </ol>
            </div>

            {/* Project URL */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                Project URL
                <button
                  onClick={() => copyToClipboard('Collez ici votre Project URL', 'url')}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {copiedField === 'url' ? <Check className="size-3" /> : <Copy className="size-3" />}
                </button>
              </label>
              <Input
                type="text"
                placeholder="https://votre-projet.supabase.co"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                className="font-mono text-xs"
              />
              <p className="text-[10px] text-muted-foreground">
                Settings → API → Project URL
              </p>
            </div>

            {/* Anon Key */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                Clé Anon (publique)
                <button
                  onClick={() => copyToClipboard('Collez ici votre anon key', 'anon')}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {copiedField === 'anon' ? <Check className="size-3" /> : <Copy className="size-3" />}
                </button>
              </label>
              <Input
                type="text"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
                className="font-mono text-xs"
              />
              <p className="text-[10px] text-muted-foreground">
                Settings → API → Project API keys → anon → Key
              </p>
            </div>

            {/* Service Role Key */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                Clé Service Role (secrète)
                <button
                  onClick={() => copyToClipboard('Collez ici votre service_role key', 'service')}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {copiedField === 'service' ? <Check className="size-3" /> : <Copy className="size-3" />}
                </button>
              </label>
              <Input
                type="password"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={serviceRoleKey}
                onChange={(e) => setServiceRoleKey(e.target.value)}
                className="font-mono text-xs"
              />
              <p className="text-[10px] text-muted-foreground">
                ⚠️ Settings → API → Project API keys → service_role → Key
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-red-500 bg-red-500/10 rounded-md px-3 py-2">
                <AlertCircle className="size-4 shrink-0" />
                {error}
              </div>
            )}

            <Button
              onClick={handleSave}
              className="w-full bg-amber-600 hover:bg-amber-700 text-white"
              disabled={saving || !supabaseUrl || !anonKey || !serviceRoleKey}
            >
              {saving ? 'Sauvegarde en cours...' : 'Sauvegarder la configuration'}
            </Button>
          </CardContent>
        </Card>

        <p className="text-[10px] text-muted-foreground/50 text-center mt-4">
          Vos clés sont stockées dans le fichier .env.local du serveur et ne sont jamais exposées au client.
        </p>
      </div>
    </div>
  )
}
