import { NextRequest, NextResponse } from 'next/server';

/**
 * API route to logout and clear auth token.
 *
 * IMPORTANT: We do NOT use the Next.js `cookies()` (cookieStore) API here
 * because it deduplicates Set-Cookie headers by cookie name, keeping only the
 * last call. Since the auth_token cookie may have been created WITH or WITHOUT
 * a domain attribute (depending on the login method), we need to send MULTIPLE
 * Set-Cookie headers — one for each domain variation — to guarantee deletion.
 *
 * Instead, we build a plain NextResponse (JSON, not redirect) and append every
 * Set-Cookie header we need manually. The client-side handler is responsible
 * for clearing localStorage / sessionStorage and performing the redirect.
 */
async function logout(request: NextRequest) {
  // Build a JSON response (NOT a redirect) so the client keeps control.
  const response = NextResponse.json(
    { success: true, message: 'Logged out' },
    { status: 200 },
  );

  // ── Set-Cookie headers to delete auth_token in ALL domain variations ──
  // A cookie can only be deleted by a Set-Cookie whose Path + Domain match
  // exactly how the cookie was originally created.

  const expires = 'Expires=Thu, 01 Jan 1970 00:00:00 GMT';
  const common = `Path=/; Max-Age=0; ${expires}; HttpOnly; SameSite=Lax`;

  if (process.env.NODE_ENV === 'production') {
    // 1. Domain=.orkestrai.com.br (wildcard — matches login via password/signup)
    response.headers.append(
      'Set-Cookie',
      `auth_token=; ${common}; Domain=.orkestrai.com.br; Secure`,
    );
    // 2. Domain=orkestrai.com.br (no leading dot)
    response.headers.append(
      'Set-Cookie',
      `auth_token=; ${common}; Domain=orkestrai.com.br; Secure`,
    );
    // 3. Domain=www.orkestrai.com.br (specific subdomain)
    response.headers.append(
      'Set-Cookie',
      `auth_token=; ${common}; Domain=www.orkestrai.com.br; Secure`,
    );
  }

  // 4. Without domain (development + OAuth fallback)
  response.headers.append('Set-Cookie', `auth_token=; ${common}`);

  // Also delete the preferredSignInView cookie
  response.headers.append(
    'Set-Cookie',
    `preferredSignInView=; Path=/; Max-Age=0; ${expires}; SameSite=Lax`,
  );

  // Prevent browsers / proxies from caching this response
  response.headers.set(
    'Cache-Control',
    'no-store, no-cache, must-revalidate, proxy-revalidate',
  );
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');

  return response;
}

export async function POST(request: NextRequest) {
  return logout(request);
}

export async function GET(request: NextRequest) {
  return logout(request);
}
