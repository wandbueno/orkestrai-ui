import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

/**
 * API route to clear invalid auth token and redirect to signin
 * This is called when a token is detected as invalid
 * 
 * Clears the cookie and redirects to signin with a flag to prevent loops
 */
export async function GET(request: Request) {
  const cookieStore = await cookies();
  
  // Clear the cookie by setting it to empty with maxAge: 0
  // Must match EXACTLY how it was set (including domain in production)
  const clearOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: 0,
    path: '/',
    expires: new Date(0),
    // CRITICAL: Must include domain if it was set during login
    ...(process.env.NODE_ENV === 'production' ? { domain: '.orkestrai.com.br' } : {}),
  };
  
  // Clear with matching options
  cookieStore.set('auth_token', '', clearOptions);
  
  // Also try to delete the cookie explicitly
  cookieStore.delete('auth_token');

  // Get the redirect URL from query params or use default
  const { searchParams } = new URL(request.url);
  const redirectTo = searchParams.get('redirect') || '/signin';

  // Build redirect URL - use relative path to avoid domain issues
  // The 'cleared' parameter prevents infinite loops
  const redirectPath = redirectTo.startsWith('/') ? redirectTo : `/${redirectTo}`;
  const separator = redirectPath.includes('?') ? '&' : '?';
  const finalPath = `${redirectPath}${separator}cleared=true`;
  
  // Use 303 See Other to ensure GET request and prevent caching
  return NextResponse.redirect(new URL(finalPath, request.url), { status: 303 });
}

