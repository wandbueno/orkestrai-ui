'use client';

import { useEffect } from 'react';
import { apiClient } from '@/lib/apiClient';

/**
 * TokenSync Component
 * 
 * Ensures localStorage auth_token is synchronized with the HttpOnly cookie.
 * This component should be placed in the root layout.
 * 
 * Flow:
 * 1. On mount, checks if there's a token in localStorage
 * 2. Fetches the current token from cookie via API
 * 3. If cookie has token but localStorage doesn't → sync to localStorage
 * 4. If cookie doesn't have token but localStorage does → clear localStorage (stale token)
 * 5. If both have tokens but they differ → use cookie as source of truth
 */
export default function TokenSync() {
  useEffect(() => {
    const syncToken = async () => {
      try {
        // CRITICAL: Don't sync if we're on signin page with cleared=true (after logout)
        if (typeof window !== 'undefined') {
          const urlParams = new URLSearchParams(window.location.search);
          if (urlParams.get('cleared') === 'true') {
            console.debug('[TokenSync] Skipping sync - logout in progress (cleared=true)');
            return;
          }
        }
        
        // Get token from localStorage
        const localToken = localStorage.getItem('auth_token');
        
        // Fetch current token from cookie (via API route)
        const response = await fetch('/api/auth/token', {
          method: 'GET',
          credentials: 'same-origin',
        });
        
        if (response.ok) {
          const data = await response.json();
          const cookieToken = data.token;
          
          // Double-check: if we're on signin page, don't restore token
          if (typeof window !== 'undefined') {
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.get('cleared') === 'true' || window.location.pathname === '/signin') {
              // On signin page - don't restore token even if cookie exists
              if (localToken) {
                apiClient.removeToken();
                localStorage.removeItem('orkestrai_sessions_cache');
                localStorage.removeItem('orkestrai_sessions_cache_timestamp');
                console.debug('[TokenSync] Cleared token - on signin page');
              }
              return;
            }
          }
          
          if (cookieToken) {
            // Cookie has a valid token
            if (localToken !== cookieToken) {
              // Sync cookie token to localStorage
              apiClient.setToken(cookieToken);
              console.debug('[TokenSync] Token synchronized from cookie to localStorage');
            }
          } else {
            // Cookie doesn't have token - CRITICAL: Clear ALL auth data
            if (localToken) {
              // Clear stale token from localStorage
              apiClient.removeToken();
              // Also clear sessions cache
              localStorage.removeItem('orkestrai_sessions_cache');
              localStorage.removeItem('orkestrai_sessions_cache_timestamp');
              console.debug('[TokenSync] All auth data cleared from localStorage (no cookie token)');
            }
          }
        } else if (response.status === 401) {
          // No valid cookie token
          if (localToken) {
            // Clear stale token from localStorage
            apiClient.removeToken();
            localStorage.removeItem('orkestrai_sessions_cache');
            localStorage.removeItem('orkestrai_sessions_cache_timestamp');
            console.debug('[TokenSync] Stale token cleared from localStorage (401)');
          }
        }
      } catch (error) {
        // Network error - don't clear token, might be offline
        console.debug('[TokenSync] Network error, skipping sync');
      }
    };
    
    // Run on mount
    syncToken();
    
    // Also run when window gains focus (user returns to tab)
    const handleFocus = () => {
      syncToken();
    };
    
    window.addEventListener('focus', handleFocus);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);
  
  // This component doesn't render anything
  return null;
}
