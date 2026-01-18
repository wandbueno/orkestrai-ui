import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxy route for Google OAuth callback
 * 
 * Google redirects to: orkestrai.com.br/api/auth/oauth/google/callback
 * This route proxies the request to the backend: api.orkestrai.com.br/api/auth/oauth/google/callback
 * The backend processes the OAuth flow and redirects back to the frontend with token
 * 
 * Flow:
 * 1. Google -> orkestrai.com.br/api/auth/oauth/google/callback (this route)
 * 2. This route -> api.orkestrai.com.br/api/auth/oauth/google/callback (backend)
 * 3. Backend -> orkestrai.com.br/api/auth/callback/google?token=...&status=success (frontend callback)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  // Get all query parameters from the request
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');
  const error_description = searchParams.get('error_description');
  
  // Build backend URL
  // Use NEXT_PUBLIC_API_BASE_URL or fallback to production API URL
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.orkestrai.com.br';
  const backendCallbackUrl = new URL('/api/auth/oauth/google/callback', apiBaseUrl);
  
  // Copy all query parameters to backend URL
  if (code) backendCallbackUrl.searchParams.set('code', code);
  if (state) backendCallbackUrl.searchParams.set('state', state);
  if (error) backendCallbackUrl.searchParams.set('error', error);
  if (error_description) backendCallbackUrl.searchParams.set('error_description', error_description);
  
  // Redirect to backend - backend will process OAuth and redirect back to frontend
  // The backend will redirect to /api/auth/callback/google with token
  return NextResponse.redirect(backendCallbackUrl.toString());
}
