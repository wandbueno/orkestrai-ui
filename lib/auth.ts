/**
 * Authentication utilities for managing user sessions
 */

import { apiClient, UserResponse, LoginResponse } from './apiClient';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  is_active: boolean;
  avatar_url?: string | null;
  preferences?: Record<string, any>;
}

/**
 * Login with email and password
 */
export async function login(email: string, password: string): Promise<AuthUser> {
  const response = await apiClient.post<LoginResponse>(
    '/api/auth/login',
    { email, password },
    false // Don't require auth for login
  );

  // Store token
  apiClient.setToken(response.access_token);

  // Set cookie for Next.js middleware and API routes
  if (typeof document !== 'undefined') {
    document.cookie = `auth_token=${response.access_token}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
  }

  // Get user info
  const user = await apiClient.get<UserResponse>('/api/auth/me');
  return user;
}

/**
 * Register a new user
 */
export async function register(
  name: string,
  email: string,
  password: string,
  password_confirm: string
): Promise<AuthUser> {
  const user = await apiClient.post<UserResponse>(
    '/api/auth/register',
    { name, email, password, password_confirm },
    false // Don't require auth for registration
  );

  // After registration, login automatically
  const loginResponse = await apiClient.post<LoginResponse>(
    '/api/auth/login',
    { email, password },
    false
  );

  apiClient.setToken(loginResponse.access_token);

  // Set cookie for Next.js middleware and API routes
  if (typeof document !== 'undefined') {
    document.cookie = `auth_token=${loginResponse.access_token}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
  }

  return user;
}

/**
 * Get current authenticated user
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const user = await apiClient.get<UserResponse>('/api/auth/me');
    return user;
  } catch (error) {
    // Token might be invalid or expired
    logout();
    return null;
  }
}

/**
 * Logout current user (simple — used by getCurrentUser on 401)
 */
export function logout(): void {
  apiClient.removeToken();

  // Clear cookie
  if (typeof document !== 'undefined') {
    document.cookie = 'auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  }

  // Call server logout to clear HttpOnly cookies if present
  fetch('/api/auth/logout', { method: 'POST' }).catch(console.error);

  // Redirect to login page
  if (typeof window !== 'undefined') {
    window.location.href = '/signin';
  }
}

/**
 * Perform a full, thorough logout:
 *  1. Mark logout timestamp in sessionStorage (prevents TokenSync from restoring)
 *  2. Clear ALL auth-related keys from localStorage
 *  3. Delete auth cookies via document.cookie (covers non-HttpOnly copies)
 *  4. Call the server-side /api/auth/logout which sends Set-Cookie headers
 *     for every Domain variation so the HttpOnly cookie is guaranteed deleted
 *  5. Hard-navigate to /signin?cleared=true (bypasses Router Cache)
 *
 * This function is designed to be called from any UI logout button.
 */
export async function performFullLogout(): Promise<void> {
  try {
    // ── 1. Prevent TokenSync / ModelContext from restoring the token ──
    sessionStorage.setItem('logout_timestamp', Date.now().toString());

    // ── 2. Wipe localStorage auth data ──
    localStorage.removeItem('auth_token');
    localStorage.removeItem('orkestrai_sessions_cache');
    localStorage.removeItem('orkestrai_sessions_cache_timestamp');
    localStorage.removeItem('selectedModel');

    // ── 3. Delete cookie client-side (covers non-HttpOnly copies) ──
    const cookieDomains = [
      '.orkestrai.com.br',
      'orkestrai.com.br',
      'www.orkestrai.com.br',
    ];
    for (const domain of cookieDomains) {
      document.cookie = `auth_token=; Path=/; Domain=${domain}; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
    }
    // Without domain (dev / fallback)
    document.cookie =
      'auth_token=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';

    // ── 4. Call server route (sends HttpOnly Set-Cookie deletions) ──
    //    redirect: 'manual' so fetch doesn't follow 3xx automatically
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'manual',
    }).catch(() => {
      // Network error is non-fatal — client-side cleanup already done
    });
  } catch (err) {
    console.error('[performFullLogout] error:', err);
  }

  // ── 5. Hard navigate (full page reload — no Router Cache) ──
  window.location.replace('/signin?cleared=true');
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  return apiClient['getToken']() !== null;
}

/**
 * Get authentication token
 */
export function getToken(): string | null {
  return apiClient['getToken']();
}

