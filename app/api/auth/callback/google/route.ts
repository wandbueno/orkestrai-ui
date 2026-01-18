import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const token = searchParams.get('token');
  const error = searchParams.get('error');
  const status = searchParams.get('status');

  // Handle OAuth errors
  if (error) {
    const errorDescription = searchParams.get('error_description') || error;
    return NextResponse.redirect(
      new URL(`/signin?error=${encodeURIComponent(error)}&error_description=${encodeURIComponent(errorDescription)}`, request.url)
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
      // Don't set domain here - let Next.js handle it automatically
      // Setting domain explicitly can cause issues with cookie deletion
    });

    // Redirect to dashboard
    return NextResponse.redirect(new URL('/ai-chat', request.url));
  }

  // Default redirect to signin
  return NextResponse.redirect(new URL('/signin', request.url));
}
