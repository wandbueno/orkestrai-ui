import DefaultAuth from '@/components/auth';
import AuthUI from '@/components/auth/AuthUI';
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

  // CRITICAL: If token was just cleared, don't process any tokens or check user
  // This prevents cookie recreation after logout
  // NOTE: Cookie deletion is handled by the logout API route via Set-Cookie headers
  // We don't delete cookies here to avoid server-side errors
  if (resolvedSearchParams.cleared === 'true') {
    const viewProp = 'password_signin';
    return (
      <DefaultAuth viewProp={viewProp}>
        <div>
        {/* Script to clear all auth data when cleared=true - runs before React hydration */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                // CRITICAL: Set logout timestamp to prevent token sync on back button
                try {
                  sessionStorage.setItem('logout_timestamp', Date.now().toString());
                } catch (e) {
                  console.error('[SignIn] Error setting logout timestamp:', e);
                }
                
                // Clear all auth-related data from localStorage
                try {
                  localStorage.removeItem('auth_token');
                  localStorage.removeItem('orkestrai_sessions_cache');
                  localStorage.removeItem('orkestrai_sessions_cache_timestamp');
                  localStorage.removeItem('selectedModel');
                  console.log('[SignIn] All auth data cleared from localStorage (cleared=true script)');
                  
                  // Also try to delete cookie via document.cookie (for non-HttpOnly cookies)
                  // This is a fallback, but HttpOnly cookies can only be deleted server-side
                  document.cookie = 'auth_token=; Path=/; Domain=.orkestrai.com.br; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
                  document.cookie = 'auth_token=; Path=/; Domain=www.orkestrai.com.br; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
                  document.cookie = 'auth_token=; Path=/; Domain=orkestrai.com.br; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
                  document.cookie = 'auth_token=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
                } catch (e) {
                  console.error('[SignIn] Error clearing auth data:', e);
                }
              })();
            `,
          }}
        />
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

  // Handle OAuth callback token (only if NOT cleared)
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
