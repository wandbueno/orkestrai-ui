import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

/**
 * API route to logout and clear auth token
 * Supports both POST (from forms/buttons) and GET (direct navigation)
 * 
 * IMPORTANT: Cookie was set without explicit domain, so must be deleted WITHOUT domain
 */
async function logout() {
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
  // Use relative path to avoid domain/cors issues
  const redirectUrl = '/signin?cleared=true';
  
  // Use 303 See Other to ensure GET request and prevent caching
  return NextResponse.redirect(new URL(redirectUrl, process.env.NEXT_PUBLIC_SITE_URL || 'https://orkestrai.com.br'), { 
    status: 303 
  });
}

export async function POST() {
  return logout();
}

export async function GET() {
  return logout();
}

