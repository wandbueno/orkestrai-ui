import { type NextRequest, NextResponse } from 'next/server';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Skip proxy for API routes (except auth routes that need special handling)
  if (pathname.startsWith('/api/') && !pathname.startsWith('/api/auth/clear-invalid-token')) {
    return NextResponse.next();
  }
  
  // Protected routes that require authentication
  const protectedRoutes = ['/dashboard'];
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  const isAuthRoute = pathname.startsWith('/signin') || pathname.startsWith('/auth');
  
  // Check for auth token in cookies
  const authToken = request.cookies.get('auth_token')?.value;
  
  // If accessing protected route without token, redirect to login
  if (isProtectedRoute && !isAuthRoute && !authToken) {
    return NextResponse.redirect(new URL('/signin', request.url));
  }
  
  // If accessing auth route with valid token, redirect to ai-chat
  // Skip redirect for update_password page, status/error redirects, and cleared flag
  if (isAuthRoute && authToken && !pathname.includes('update_password')) {
    const url = new URL(request.url);
    // Don't redirect if:
    // - There are status/error messages in URL (let them display first)
    // - cleared=true is present (user just logged out, cookie deletion in progress)
    if (!url.searchParams.has('status') && !url.searchParams.has('error') && !url.searchParams.has('cleared')) {
      return NextResponse.redirect(new URL('/ai-chat', request.url));
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images - .svg, .png, .jpg, .jpeg, .gif, .webp
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'
  ]
};


