/**
 * Authentication utilities for managing user sessions
 */

import { apiClient, UserResponse, LoginResponse } from './apiClient';

export interface AuthUser {
  id: number;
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
 * Logout current user
 */
export function logout(): void {
  apiClient.removeToken();
  // Redirect to login page
  if (typeof window !== 'undefined') {
    window.location.href = '/dashboard/signin/password_signin';
  }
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

