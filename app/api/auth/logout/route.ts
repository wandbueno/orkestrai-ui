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

  // Delete the cookie - must match how it was set (without explicit domain)
  // The cookie was set with: path: '/', no domain (Next.js uses current host)
  cookieStore.set('auth_token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0, // Expire immediately
    path: '/',
    expires: new Date(0), // Also set to past date for extra compatibility
  });

  // Redirect to sign-in page with cleared flag to prevent loops
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://orkestrai.com.br';
  const url = new URL('/signin', baseUrl);
  url.searchParams.set('cleared', 'true');
  
  return NextResponse.redirect(url.toString());
}

export async function POST() {
  return logout();
}

export async function GET() {
  return logout();
}

