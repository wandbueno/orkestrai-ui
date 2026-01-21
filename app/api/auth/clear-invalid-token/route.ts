import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

/**
 * API route to clear invalid auth token and redirect to signin
 * This is called when a token is detected as invalid
 * 
 * Clears the cookie and redirects to signin with a flag to prevent loops
 */
export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  
  // PROBLEMA: Cookie pode ter sido criado COM ou SEM domain dependendo do método de login
  // - signInWithPassword/signUp: COM domain em produção
  // - OAuth callbacks: SEM domain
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

  // Get the redirect URL from query params or use default
  const { searchParams } = new URL(request.url);
  const redirectTo = searchParams.get('redirect') || '/signin';

  // Build redirect URL - use relative path to avoid domain issues
  // The 'cleared' parameter prevents infinite loops
  const redirectPath = redirectTo.startsWith('/') ? redirectTo : `/${redirectTo}`;
  const separator = redirectPath.includes('?') ? '&' : '?';
  const finalPath = `${redirectPath}${separator}cleared=true`;
  
  // CRITICAL: Use Host header instead of request.url to avoid 0.0.0.0 issues
  const host = request.headers.get('host') || request.headers.get('x-forwarded-host') || 'www.orkestrai.com.br';
  const protocol = request.headers.get('x-forwarded-proto') || 'https';
  const baseUrl = `${protocol}://${host}`;
  const finalUrl = new URL(finalPath, baseUrl);
  
  // Use 303 See Other to ensure GET request and prevent caching
  const response = NextResponse.redirect(finalUrl, { status: 303 });
  
  // Add no-cache headers
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  
  return response;
}

