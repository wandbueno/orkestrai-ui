/**
 * Server-side authentication queries using the backend API
 */

import { cookies } from 'next/headers';
import { UserResponse } from '@/lib/apiClient';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

/**
 * Get authentication token from cookies
 */
export async function getAuthToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get('auth_token')?.value || null;
}

/**
 * Get current user from backend
 */
export async function getUser(): Promise<UserResponse | null> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return null;
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store', // Always fetch fresh data
    });

    if (!response.ok) {
      // Token might be invalid
      // Note: Cannot delete cookies in Server Components in Next.js 15
      // The middleware or Route Handler should handle cookie cleanup
      if (response.status === 401) {
        // Just return null, let middleware handle redirect
        return null;
      }
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching user:', error);
    return null;
  }
}

/**
 * Get user details (same as user for now, can be extended)
 */
export async function getUserDetails(): Promise<Record<string, any> | null> {
  const user = await getUser();
  if (!user) {
    return null;
  }

  // Return user data as userDetails format
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    is_active: user.is_active,
    avatar_url: user.avatar_url || null,
    preferences: user.preferences || {},
  };
}

