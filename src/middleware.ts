import { NextResponse, type NextRequest } from 'next/server'

/**
 * Lightweight middleware that refreshes Supabase auth sessions.
 * Uses a minimal approach to reduce memory footprint.
 */

export async function middleware(request: NextRequest) {
  // Simply pass through - auth is handled client-side and in API routes
  // This avoids the heavy Supabase SSR client in middleware which causes
  // memory issues in resource-constrained environments
  return NextResponse.next({
    request,
  })
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
