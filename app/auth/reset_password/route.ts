import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  // Password reset callback route - Supabase removed, redirect to signin
  const requestUrl = new URL(request.url);
  
  return NextResponse.redirect(`${requestUrl.origin}/signin/password_signin`);
}
