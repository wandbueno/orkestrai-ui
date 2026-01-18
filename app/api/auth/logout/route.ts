import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

/**
 * API route to logout and clear auth token
 * Supports both POST (from forms/buttons) and GET (direct navigation)
 * 
 * IMPORTANT: Deletes cookie in ALL possible ways to ensure complete removal
 */
async function logout() {
  const cookieStore = await cookies();

  // Delete cookie in multiple ways to ensure it's removed regardless of how it was set
  // Try with domain (production) - for cookies set with domain
  cookieStore.delete({
    name: 'auth_token',
    path: '/',
    domain: process.env.NODE_ENV === 'production' ? '.orkestrai.com.br' : undefined,
  });
  
  // Try without domain (development/local) - for cookies set without domain
  cookieStore.delete({
    name: 'auth_token',
    path: '/',
  });
  
  // Also try simple delete as fallback
  cookieStore.delete('auth_token');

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

