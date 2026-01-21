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
  if (resolvedSearchParams.cleared === 'true') {
    // Explicitly delete any existing cookie to ensure cleanup
    const cookieStore = await cookies();
    const baseOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      maxAge: 0,
      path: '/',
      expires: new Date(0),
    };
    
    // Try deleting with domain (production)
    if (process.env.NODE_ENV === 'production') {
      cookieStore.set('auth_token', '', {
        ...baseOptions,
        domain: '.orkestrai.com.br',
      });
      cookieStore.delete({
        name: 'auth_token',
        path: '/',
        domain: '.orkestrai.com.br',
      });
    }
    
    // Try deleting without domain
    cookieStore.set('auth_token', '', baseOptions);
    cookieStore.delete({
      name: 'auth_token',
      path: '/',
    });
    cookieStore.delete('auth_token');
    
    const viewProp = 'password_signin';
    return (
      <DefaultAuth viewProp={viewProp}>
        <div>
        {/* Script to clear all auth data when cleared=true - runs before React hydration */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                // Clear all auth-related data from localStorage
                try {
                  localStorage.removeItem('auth_token');
                  localStorage.removeItem('orkestrai_sessions_cache');
                  localStorage.removeItem('orkestrai_sessions_cache_timestamp');
                  localStorage.removeItem('selectedModel');
                  console.log('[SignIn] All auth data cleared from localStorage (cleared=true script)');
                } catch (e) {
                  console.error('[SignIn] Error clearing localStorage:', e);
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
    const viewProp = 'password_signin';
    return (
      <DefaultAuth viewProp={viewProp}>
        <div>
        {/* Script to clear all auth data when cleared=true - runs before React hydration */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                // Clear all auth-related data from localStorage
                try {
                  localStorage.removeItem('auth_token');
                  localStorage.removeItem('orkestrai_sessions_cache');
                  localStorage.removeItem('orkestrai_sessions_cache_timestamp');
                  localStorage.removeItem('selectedModel');
                  console.log('[SignIn] All auth data cleared from localStorage (cleared=true script)');
                } catch (e) {
                  console.error('[SignIn] Error clearing localStorage:', e);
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
