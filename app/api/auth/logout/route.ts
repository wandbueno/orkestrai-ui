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

  // Delete the cookie - must match EXACTLY how it was set
  // In production, cookie was set with domain: '.orkestrai.com.br'
  // In development, cookie was set without domain
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: 0, // Expire immediately
    path: '/',
    expires: new Date(0), // Also set to past date for extra compatibility
    // CRITICAL: Must include domain if it was set during login
    ...(process.env.NODE_ENV === 'production' ? { domain: '.orkestrai.com.br' } : {}),
  };
  
  // Delete with matching options
  cookieStore.set('auth_token', '', cookieOptions);
  
  // Also try explicit delete as fallback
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

