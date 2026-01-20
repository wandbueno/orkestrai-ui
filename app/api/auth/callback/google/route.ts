import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

// Get the base URL for redirects - use production URL in production
function getBaseUrl(): string {
  // In production, always use the production URL
  if (process.env.NODE_ENV === 'production') {
    return process.env.NEXT_PUBLIC_SITE_URL || 'https://orkestrai.com.br';
  }
  // In development, use localhost
  return 'http://localhost:3000';
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const token = searchParams.get('token');
  const error = searchParams.get('error');
  const status = searchParams.get('status');

  const baseUrl = getBaseUrl();

  // Handle OAuth errors
  if (error) {
    const errorDescription = searchParams.get('error_description') || error;
    return NextResponse.redirect(
      new URL(`/signin?error=${encodeURIComponent(error)}&error_description=${encodeURIComponent(errorDescription)}`, baseUrl)
    );
  }

  // Handle successful OAuth callback
  if (token && status === 'success') {
    // Set token in HTTP-only cookie
    const cookieStore = await cookies();
    cookieStore.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: '/',
      // Use same domain as other login methods for consistency
      domain: process.env.NODE_ENV === 'production' ? '.orkestrai.com.br' : undefined,
    });

    // Redirect to dashboard using production URL
    return NextResponse.redirect(new URL('/ai-chat', baseUrl));
  }

  // Default redirect to signin
  return NextResponse.redirect(new URL('/signin', baseUrl));
}
