import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

/**
 * API route to get the current auth token
 * This allows client-side components to access the token stored in HttpOnly cookies
 * 
 * IMPORTANT: Returns null if cleared=true is in URL (after logout)
 */
export async function GET(request: NextRequest) {
  // CRITICAL: Don't return token if we're on signin page with cleared=true
  const url = new URL(request.url);
  if (url.searchParams.get('cleared') === 'true' || url.pathname === '/signin') {
    return NextResponse.json({ token: null }, { status: 401 });
  }
  
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;

  if (!token) {
    return NextResponse.json({ token: null }, { status: 401 });
  }

  // Return token so client can store it in localStorage
  return NextResponse.json({ token });
}

