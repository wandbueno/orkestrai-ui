import DefaultAuth from '@/components/auth';
import AuthUI from '@/components/auth/AuthUI';
import ClearAuthData from '@/components/auth/ClearAuthData';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getUser } from '@/utils/auth/queries';
import {
  getAuthTypes,
  getViewTypes,
  getDefaultSignInView,
  getRedirectMethod
} from '@/utils/auth-helpers/settings';

export default async function SignIn({
  searchParams
}: {
  searchParams: Promise<{
    disable_button?: boolean;
    error?: string;
    error_description?: string;
    status?: string;
    status_description?: string;
    token?: string;
    cleared?: string;
  }>;
}) {
  const { allowOauth, allowEmail, allowPassword } = getAuthTypes();
  const redirectMethod = getRedirectMethod();

  // Debug: Log auth types in production (will be visible in server logs)
  if (process.env.NODE_ENV === 'production') {
    console.log('[SignIn] Auth types:', { allowOauth, allowEmail, allowPassword });
  }

  // Debug: Log auth types in production (will appear in server logs)
  if (process.env.NODE_ENV === 'production') {
    console.log('[SignIn] Auth types:', { allowOauth, allowEmail, allowPassword });
  }

  // Await searchParams in Next.js 15
  const resolvedSearchParams = await searchParams;

  // CRITICAL: Handle OAuth callback token FIRST (before checking cleared flag)
  // This ensures legitimate OAuth flows are not blocked by cleared=true
  if (resolvedSearchParams.token && resolvedSearchParams.status === 'success') {
    const cookieStore = await cookies();
    cookieStore.set('auth_token', resolvedSearchParams.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: '/',
      // Use same domain as other login methods for consistency
      domain: process.env.NODE_ENV === 'production' ? '.orkestrai.com.br' : undefined,
    });
    return redirect('/ai-chat');
  }

  // CRITICAL: If token was just cleared, don't process any tokens or check user
  // This prevents cookie recreation after logout
  // NOTE: Cookie deletion is handled by the logout API route via Set-Cookie headers
  // We don't delete cookies here to avoid server-side errors
  // Only check cleared if we DON'T have a valid OAuth token
  if (resolvedSearchParams.cleared === 'true' && !resolvedSearchParams.token) {
    const viewProp = 'password_signin';
    return (
      <DefaultAuth viewProp={viewProp}>
        <div>
          {/* Client-side component to clear auth data when cleared=true */}
          <ClearAuthData />
          <AuthUI
            viewProp={viewProp}
            user={null}
            allowPassword={allowPassword}
            allowEmail={allowEmail}
            redirectMethod={redirectMethod}
            disableButton={resolvedSearchParams.disable_button}
            allowOauth={allowOauth}
            error={resolvedSearchParams.error}
            errorDescription={resolvedSearchParams.error_description}
            status={resolvedSearchParams.status}
            statusDescription={resolvedSearchParams.status_description}
          />
        </div>
      </DefaultAuth>
    );
  }

  // Check if the user is already logged in and redirect to ai-chat if so
  // Only check if we're not in a cleared state
  const user = await getUser();

  if (user) {
    return redirect('/ai-chat');
  }

  // Default to password_signin view
  const viewProp = 'password_signin';

  return (
    <DefaultAuth viewProp={viewProp}>
      <div>
        <AuthUI
          viewProp={viewProp}
          user={user}
          allowPassword={allowPassword}
          allowEmail={allowEmail}
          redirectMethod={redirectMethod}
          disableButton={resolvedSearchParams.disable_button}
          allowOauth={allowOauth}
          error={resolvedSearchParams.error}
          errorDescription={resolvedSearchParams.error_description}
          status={resolvedSearchParams.status}
          statusDescription={resolvedSearchParams.status_description}
        />
      </div>
    </DefaultAuth>
  );
}
