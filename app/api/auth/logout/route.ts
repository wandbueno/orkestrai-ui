import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

/**
 * API route to logout and clear auth token
 * Supports both POST (from forms/buttons) and GET (direct navigation)
 * 
 * IMPORTANT: Cookie was set without explicit domain, so must be deleted WITHOUT domain
 */
async function logout(request: NextRequest) {
  const cookieStore = await cookies();

  // PROBLEMA: Cookie pode ter sido criado COM ou SEM domain dependendo do método de login
  // - signInWithPassword/signUp: COM domain em produção
  // - OAuth callbacks: SEM domain (comentário diz "Don't set domain")
  // 
  // SOLUÇÃO: Tentar deletar de TODAS as formas possíveis
  
  const baseOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: 0,
    path: '/',
    expires: new Date(0),
  };

  // 1. Tentar deletar COM domain (para cookies criados via signInWithPassword/signUp)
  if (process.env.NODE_ENV === 'production') {
    cookieStore.set('auth_token', '', {
      ...baseOptions,
      domain: '.orkestrai.com.br',
    });
  }

  // 2. Tentar deletar SEM domain (para cookies criados via OAuth)
  cookieStore.set('auth_token', '', baseOptions);

  // 3. Tentar delete() com domain
  if (process.env.NODE_ENV === 'production') {
    cookieStore.delete({
      name: 'auth_token',
      path: '/',
      domain: '.orkestrai.com.br',
    });
  }

  // 4. Tentar delete() sem domain
  cookieStore.delete({
    name: 'auth_token',
    path: '/',
  });

  // 5. Último recurso: delete simples
  cookieStore.delete('auth_token');

  // Redirect to sign-in page with cleared flag to prevent loops
  // CRITICAL: Use Host header instead of origin to avoid 0.0.0.0 issues
  const redirectUrl = '/signin?cleared=true';
  
  // Get the host from the request headers (more reliable than nextUrl.origin)
  const host = request.headers.get('host') || request.headers.get('x-forwarded-host') || 'www.orkestrai.com.br';
  const protocol = request.headers.get('x-forwarded-proto') || 'https';
  
  // Build URL using host header to avoid issues with 0.0.0.0
  const baseUrl = `${protocol}://${host}`;
  const finalUrl = new URL(redirectUrl, baseUrl);
  
  // Create response with redirect and headers to prevent caching
  const response = NextResponse.redirect(finalUrl, { 
    status: 303 
  });
  
  // CRITICAL: Explicitly set Set-Cookie headers to delete the cookie
  // This ensures the cookie is deleted even if cookieStore methods don't work
  // IMPORTANT: Try ALL possible domain variations
  if (process.env.NODE_ENV === 'production') {
    // Delete with .orkestrai.com.br (subdomain wildcard)
    response.headers.append('Set-Cookie', 'auth_token=; Path=/; Domain=.orkestrai.com.br; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax');
    // Delete with www.orkestrai.com.br (specific subdomain)
    response.headers.append('Set-Cookie', 'auth_token=; Path=/; Domain=www.orkestrai.com.br; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax');
    // Delete with orkestrai.com.br (no subdomain)
    response.headers.append('Set-Cookie', 'auth_token=; Path=/; Domain=orkestrai.com.br; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax');
  }
  // Delete without domain (for development and as fallback)
  response.headers.append('Set-Cookie', 'auth_token=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax');
  
  // Add headers to prevent browser caching and ensure cookie deletion
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  
  return response;
}

export async function POST(request: NextRequest) {
  return logout(request);
}

export async function GET(request: NextRequest) {
  return logout(request);
}

