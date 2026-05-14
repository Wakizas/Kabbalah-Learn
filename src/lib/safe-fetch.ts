/**
 * Safe fetch utility that handles HTML error pages gracefully.
 * 
 * When a Next.js server crashes or returns an error page (HTML),
 * calling res.json() on it throws "Unexpected token '<'".
 * This utility prevents that by checking content-type before parsing.
 */

/**
 * Safely fetch and parse JSON from an API endpoint.
 * Returns null if the response is not OK or not JSON.
 */
export async function safeFetchJson<T>(
  url: string,
  options?: RequestInit
): Promise<{ data: T | null; error: string | null; ok: boolean }> {
  try {
    const res = await fetch(url, options)

    // Check if response is OK
    if (!res.ok) {
      // Try to get error message from JSON body
      try {
        const contentType = res.headers.get('content-type')
        if (contentType?.includes('application/json')) {
          const errorData = await res.json()
          return {
            data: null,
            error: errorData.error || `Erreur serveur (${res.status})`,
            ok: false,
          }
        }
      } catch {
        // Ignore JSON parse errors on error responses
      }
      return {
        data: null,
        error: `Erreur serveur (${res.status})`,
        ok: false,
      }
    }

    // Check content-type before parsing JSON
    const contentType = res.headers.get('content-type')
    if (!contentType?.includes('application/json')) {
      console.warn(`[safeFetch] Non-JSON response from ${url}: ${contentType}`)
      return {
        data: null,
        error: 'Réponse inattendue du serveur',
        ok: false,
      }
    }

    const data = await res.json() as T
    return { data, error: null, ok: true }
  } catch (err) {
    // Network errors, CORS, etc.
    console.error(`[safeFetch] Error fetching ${url}:`, err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Erreur de connexion',
      ok: false,
    }
  }
}

/**
 * Safely parse a Response as JSON.
 * Checks content-type header before parsing and wraps the JSON parse
 * in a try/catch that converts "Unexpected token" SyntaxError into a
 * user-friendly French error message.
 */
export async function safeResJson<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type')
  if (!contentType?.includes('application/json')) {
    throw new Error('Le serveur a retourné une réponse inattendue. Veuillez réessayer.')
  }
  try {
    return await res.json() as Promise<T>
  } catch (err) {
    if (err instanceof SyntaxError && err.message.includes('Unexpected token')) {
      throw new Error('Le serveur a retourné une réponse inattendue. Veuillez réessayer.')
    }
    throw err
  }
}

/**
 * Safe JSON parse that handles HTML responses
 */
export function safeJsonParse(text: string): { data: unknown; error: string | null } {
  try {
    const data = JSON.parse(text)
    return { data, error: null }
  } catch {
    if (text.trim().startsWith('<') || text.trim().startsWith('<!DOCTYPE')) {
      return { data: null, error: 'Le serveur a retourné une page HTML au lieu de JSON' }
    }
    return { data: null, error: 'Erreur de parsing JSON' }
  }
}
