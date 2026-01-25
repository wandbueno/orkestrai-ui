'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

/**
 * Client-side component to clear auth data when cleared=true is in URL
 * This runs after React hydration to avoid serialization issues
 */
export default function ClearAuthData() {
  const searchParams = useSearchParams();
  const cleared = searchParams?.get('cleared');

  useEffect(() => {
    if (cleared === 'true') {
      // CRITICAL: Set logout timestamp to prevent token sync on back button
      try {
        sessionStorage.setItem('logout_timestamp', Date.now().toString());
      } catch (e) {
        console.error('[ClearAuthData] Error setting logout timestamp:', e);
      }
      
      // Clear all auth-related data from localStorage
      try {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('orkestrai_sessions_cache');
        localStorage.removeItem('orkestrai_sessions_cache_timestamp');
        localStorage.removeItem('selectedModel');
        console.log('[ClearAuthData] All auth data cleared from localStorage (cleared=true)');
        
        // Also try to delete cookie via document.cookie (for non-HttpOnly cookies)
        // This is a fallback, but HttpOnly cookies can only be deleted server-side
        document.cookie = 'auth_token=; Path=/; Domain=.orkestrai.com.br; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
        document.cookie = 'auth_token=; Path=/; Domain=www.orkestrai.com.br; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
        document.cookie = 'auth_token=; Path=/; Domain=orkestrai.com.br; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
        document.cookie = 'auth_token=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
      } catch (e) {
        console.error('[ClearAuthData] Error clearing auth data:', e);
      }
    }
  }, [cleared]);

  // This component doesn't render anything
  return null;
}
