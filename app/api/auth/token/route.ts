import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

/**
 * API route to get the current auth token
 * This allows client-side components to access the token stored in HttpOnly cookies
 */
export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;

  if (!token) {
    return NextResponse.json({ token: null }, { status: 401 });
  }

  // Return token so client can store it in localStorage
  return NextResponse.json({ token });
}

