import { type NextRequest, NextResponse } from 'next/server';
import { shouldShowDashboardSidebar } from '@/lib/roles';

/**
 * Proxy (Next.js 16) - Proteção de rotas usando o cookie auth_token.
 * NÃO configura nem grava cookies; apenas LÊ request.cookies.get('auth_token')
 * para redirecionar: sem token em /dashboard ou /ai-chat -> /signin; com token em /signin -> /ai-chat.
 * Cookies são definidos em: signin, OAuth callbacks, auth-helpers/server.ts, lib/auth.ts.
 */
export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip proxy for API routes (except auth routes that need special handling)
  // CRITICAL: Also skip OAuth callback routes to avoid interfering with OAuth flow
  if (pathname.startsWith('/api/') &&
    !pathname.startsWith('/api/auth/clear-invalid-token') &&
    !pathname.startsWith('/api/auth/callback/')) {
    return NextResponse.next();
  }

  // Protected routes that require authentication
  const protectedRoutes = ['/dashboard', '/ai-chat'];
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  const isAuthRoute = pathname.startsWith('/signin') || pathname.startsWith('/auth');

  // Check for auth token in cookies
  const authToken = request.cookies.get('auth_token')?.value;

  // CRITICAL: If accessing protected route without token, redirect to login
  // This includes /ai-chat which should require authentication
  if (isProtectedRoute && !isAuthRoute && !authToken) {
    const response = NextResponse.redirect(new URL('/signin', request.url));
    // Add no-cache headers to prevent browser from caching the redirect
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    return response;
  }

  // If accessing auth route with valid token, redirect to dashboard or ai-chat by role
  // Skip redirect for update_password page, status/error redirects, cleared flag, and OAuth callbacks
  if (isAuthRoute && authToken && !pathname.includes('update_password') && !pathname.startsWith('/api/auth/callback/')) {
    const url = new URL(request.url);
    // Don't redirect if:
    // - There are status/error messages in URL (let them display first)
    // - cleared=true is present (user just logged out, cookie deletion in progress)
    // - token parameter is present (OAuth callback in progress)
    if (!url.searchParams.has('status') &&
      !url.searchParams.has('error') &&
      !url.searchParams.has('cleared') &&
      !url.searchParams.has('token')) {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.orkestrai.com.br';
      let targetPath = '/ai-chat';
      try {
        const meRes = await fetch(`${apiBase}/api/auth/me`, {
          headers: { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' },
          cache: 'no-store',
        });
        if (meRes.ok) {
          const user = await meRes.json();
          targetPath = user?.role && shouldShowDashboardSidebar(user.role) ? '/dashboard' : '/ai-chat';
        }
      } catch {
        // keep default /ai-chat
      }
      const response = NextResponse.redirect(new URL(targetPath, request.url));
      response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      response.headers.set('Pragma', 'no-cache');
      response.headers.set('Expires', '0');
      return response;
    }
  }

  // Add no-cache headers for protected routes to prevent stale authentication state
  if (isProtectedRoute) {
    const response = NextResponse.next();
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images - .svg, .png, .jpg, .jpeg, .gif, .webp
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'
  ]
};


