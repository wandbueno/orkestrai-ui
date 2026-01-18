import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getURL } from '@/utils/helpers';

/**
 * API route to clear invalid auth token and redirect to signin
 * This is called when a token is detected as invalid
 * 
 * IMPORTANT: Cookie was set without explicit domain, so must be deleted WITHOUT domain
 */
export async function GET(request: Request) {
  const cookieStore = await cookies();
  
  // Clear the cookie by setting it to empty with maxAge: 0
  // Must match how it was set (without explicit domain)
  cookieStore.set('auth_token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
    expires: new Date(0),
  });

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

