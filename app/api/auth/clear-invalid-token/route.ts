import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getURL } from '@/utils/helpers';

/**
 * API route to clear invalid auth token and redirect to signin
 * This is called when a token is detected as invalid
 * 
 * IMPORTANT: This route must clear the cookie in ALL possible ways to prevent loops
 */
export async function GET(request: Request) {
  const cookieStore = await cookies();
  
  // Delete cookie in multiple ways to ensure it's removed regardless of how it was set
  // Try with domain (production)
  cookieStore.delete({
    name: 'auth_token',
    path: '/',
    domain: process.env.NODE_ENV === 'production' ? '.orkestrai.com.br' : undefined,
  });
  
  // Try without domain (development/local)
  cookieStore.delete({
    name: 'auth_token',
    path: '/',
  });
  
  // Also try simple delete as fallback
  cookieStore.delete('auth_token');

  // Get the redirect URL from query params or use default
  const { searchParams } = new URL(request.url);
  const redirectTo = searchParams.get('redirect') || '/signin';

  // Prevent redirect loops - if redirecting to signin and we're already clearing, go directly
  // Use absolute URL to avoid any relative path issues
  const redirectUrl = redirectTo.startsWith('http') ? redirectTo : getURL(redirectTo);
  
  // Add a query parameter to prevent loops
  const finalUrl = new URL(redirectUrl);
  finalUrl.searchParams.set('cleared', 'true');
  
  return NextResponse.redirect(finalUrl.toString());
}

