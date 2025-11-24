import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

/**
 * API route to logout and clear auth token
 */
export async function POST() {
  const cookieStore = await cookies();
  cookieStore.delete('auth_token');
  
  return NextResponse.json({ success: true });
}

