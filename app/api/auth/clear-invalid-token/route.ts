import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getURL } from '@/utils/helpers';

/**
 * API route to clear invalid auth token and redirect to signin
 * This is called when a token is detected as invalid
 */
export async function GET(request: Request) {
  const cookieStore = await cookies();
  cookieStore.delete('auth_token');

  // Get the redirect URL from query params or use default
  const { searchParams } = new URL(request.url);
  const redirectTo = searchParams.get('redirect') || '/signin';

  // Redirect to signin page using the robust getURL helper
  return NextResponse.redirect(getURL(redirectTo));
}

