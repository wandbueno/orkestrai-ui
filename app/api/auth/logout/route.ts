import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

/**
 * API route to logout and clear auth token
 * Supports both POST (from forms/buttons) and GET (direct navigation)
 */
async function logout() {
  const cookieStore = await cookies();

  // Delete auth token cookie with the correct domain to ensure it's removed
  // across all subdomains (www and root)
  cookieStore.delete({
    name: 'auth_token',
    path: '/',
    domain: process.env.NODE_ENV === 'production' ? '.orkestrai.com.br' : undefined,
  });

  // Redirect to sign-in page
  const url = new URL('/signin', process.env.NEXT_PUBLIC_SITE_URL || 'https://orkestrai.com.br');
  return NextResponse.redirect(url.toString());
}

export async function POST() {
  return logout();
}

export async function GET() {
  return logout();
}

