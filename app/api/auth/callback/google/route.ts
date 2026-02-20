import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { shouldShowDashboardSidebar } from '@/lib/roles';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.orkestrai.com.br';

// Get the base URL for redirects - use production URL in production
function getBaseUrl(): string {
  // In production, always use the production URL
  if (process.env.NODE_ENV === 'production') {
    return process.env.NEXT_PUBLIC_SITE_URL || 'https://orkestrai.com.br';
  }
  // In development, use localhost
  return 'http://localhost:3000';
}

async function getRedirectPathForToken(token: string): Promise<string> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return '/ai-chat';
    const user = await res.json();
    return user?.role && shouldShowDashboardSidebar(user.role) ? '/dashboard' : '/ai-chat';
  } catch {
    return '/ai-chat';
  }
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const token = searchParams.get('token');
  const error = searchParams.get('error');
  const status = searchParams.get('status');
  const cleared = searchParams.get('cleared');

  const baseUrl = getBaseUrl();

  // Handle OAuth errors FIRST (before checking cleared flag)
  if (error) {
    const errorDescription = searchParams.get('error_description') || error;
    return NextResponse.redirect(
      new URL(`/signin?error=${encodeURIComponent(error)}&error_description=${encodeURIComponent(errorDescription)}`, baseUrl)
    );
  }

  // Handle successful OAuth callback
  // CRITICAL: Only check cleared flag if we DON'T have a valid token
  // If we have token+status=success, this is a legitimate OAuth callback and should proceed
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

    const targetPath = await getRedirectPathForToken(token);
    return NextResponse.redirect(new URL(targetPath, baseUrl));
  }

  // CRITICAL: Only handle cleared=true if we DON'T have a valid OAuth callback
  // This prevents blocking legitimate OAuth flows
  if (cleared === 'true' && !token) {
    // Explicitly delete any existing cookie
    const cookieStore = await cookies();
    const baseOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      maxAge: 0,
      path: '/',
      expires: new Date(0),
    };
    
    if (process.env.NODE_ENV === 'production') {
      cookieStore.set('auth_token', '', {
        ...baseOptions,
        domain: '.orkestrai.com.br',
      });
      cookieStore.delete({
        name: 'auth_token',
        path: '/',
        domain: '.orkestrai.com.br',
      });
    }
    
    cookieStore.set('auth_token', '', baseOptions);
    cookieStore.delete({
      name: 'auth_token',
      path: '/',
    });
    cookieStore.delete('auth_token');
    
    return NextResponse.redirect(new URL('/signin?cleared=true', baseUrl));
  }

  // Default redirect to signin
  return NextResponse.redirect(new URL('/signin', baseUrl));
}
