'use client';

import { useEffect } from 'react';

/**
 * TokenSync - Sincroniza o token de autenticação do cookie (HttpOnly) para localStorage.
 *
 * O cookie auth_token é HttpOnly e não é acessível via JavaScript. A rota /api/auth/token
 * lê o cookie no servidor e retorna o token. Este componente chama essa rota no mount
 * e quando a janela ganha foco, e grava o token no localStorage para o apiClient usar.
 *
 * Não sincroniza quando cleared=true (após logout) ou quando está em /signin.
 */
export default function TokenSync() {
  useEffect(() => {
    const syncToken = async () => {
      try {
        if (typeof window === 'undefined') return;

        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('cleared') === 'true' || window.location.pathname === '/signin') {
          const { apiClient } = await import('@/lib/apiClient');
          apiClient.removeToken();
          localStorage.removeItem('orkestrai_sessions_cache');
          localStorage.removeItem('orkestrai_sessions_cache_timestamp');
          return;
        }

        const tokenResponse = await fetch('/api/auth/token');
        if (tokenResponse.ok) {
          const { token } = await tokenResponse.json();
          if (token) {
            const urlParamsNow = new URLSearchParams(window.location.search);
            if (urlParamsNow.get('cleared') === 'true' || window.location.pathname === '/signin') {
              const { apiClient } = await import('@/lib/apiClient');
              apiClient.removeToken();
              localStorage.removeItem('orkestrai_sessions_cache');
              localStorage.removeItem('orkestrai_sessions_cache_timestamp');
              return;
            }
            const { apiClient } = await import('@/lib/apiClient');
            apiClient.setToken(token);
          } else {
            const { apiClient } = await import('@/lib/apiClient');
            apiClient.removeToken();
            localStorage.removeItem('orkestrai_sessions_cache');
            localStorage.removeItem('orkestrai_sessions_cache_timestamp');
          }
        } else if (tokenResponse.status === 401) {
          const { apiClient } = await import('@/lib/apiClient');
          apiClient.removeToken();
          localStorage.removeItem('orkestrai_sessions_cache');
          localStorage.removeItem('orkestrai_sessions_cache_timestamp');
        }
      } catch (tokenError) {
        if (process.env.NODE_ENV === 'development') console.warn('TokenSync: could not sync auth token', tokenError);
      }
    };

    syncToken();

    const handleFocus = () => {
      syncToken();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  return null;
}
