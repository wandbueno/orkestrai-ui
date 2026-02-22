'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

/**
 * Client-side safety net that runs on the signin page when `cleared=true`.
 *
 * Even though `performFullLogout()` already clears everything before
 * navigating here, this component acts as a second pass to catch edge cases
 * (e.g. the user landed on /signin?cleared=true via a bookmark or back
 * button).
 */
export default function ClearAuthData() {
  const searchParams = useSearchParams();
  const cleared = searchParams?.get('cleared');

  useEffect(() => {
    if (cleared !== 'true') return;

    try {
      // Prevent TokenSync from restoring the token
      sessionStorage.setItem('logout_timestamp', Date.now().toString());
    } catch {
      // sessionStorage might be blocked in some privacy modes
    }

    try {
      // ── localStorage cleanup ──
      localStorage.removeItem('auth_token');
      localStorage.removeItem('orkestrai_sessions_cache');
      localStorage.removeItem('orkestrai_sessions_cache_timestamp');
      localStorage.removeItem('selectedModel');

      // ── Cookie cleanup (document.cookie can only delete non-HttpOnly) ──
      const cookieDomains = [
        '.orkestrai.com.br',
        'orkestrai.com.br',
        'www.orkestrai.com.br',
      ];
      for (const domain of cookieDomains) {
        document.cookie = `auth_token=; Path=/; Domain=${domain}; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
        document.cookie = `preferredSignInView=; Path=/; Domain=${domain}; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
      }
      // Without domain (dev / fallback)
      document.cookie =
        'auth_token=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
      document.cookie =
        'preferredSignInView=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';

      if (process.env.NODE_ENV === 'development') console.debug('[ClearAuthData] All auth data cleared (cleared=true)');
    } catch (e) {
      console.error('[ClearAuthData] Error clearing auth data:', e);
    }
  }, [cleared]);

  return null;
}
