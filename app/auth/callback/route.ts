import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  // OAuth callback route - Supabase removed, redirect to dashboard
  const requestUrl = new URL(request.url);
  
  // URL to redirect to after sign in process completes
  return NextResponse.redirect(`${requestUrl.origin}/dashboard/main`);
}
