'use client'
import { redirectToPath } from './server';
import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';

export async function handleRequest(
  e: React.FormEvent<HTMLFormElement>,
  requestFunc: (formData: FormData) => Promise<string>,
  router: AppRouterInstance | null = null
): Promise<boolean | void> {
  // Prevent default form submission refresh
  e.preventDefault();

  const formData = new FormData(e.currentTarget);
  const redirectUrl: string = await requestFunc(formData);

  if (router) {
    // CRITICAL: Use hard navigation to bypass Next.js Router Cache.
    // router.push() uses client-side cache and may show stale user data
    // after logging out and logging in with a different account.
    window.location.href = redirectUrl;
    return;
  } else {
    // Otherwise, redirect server-side
    return await redirectToPath(redirectUrl);
  }
}

export async function signInWithOAuth(e: React.FormEvent<HTMLFormElement>) {
  // Prevent default form submission refresh
  e.preventDefault();
  
  const formData = new FormData(e.currentTarget);
  const provider = formData.get('provider') as string;
  
  if (!provider) {
    alert('Provedor OAuth não especificado.');
    return;
  }
  
  // Build OAuth URL
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';
  const oauthUrl = `${apiBaseUrl}/api/auth/oauth/${provider}`;
  
  // Redirect to OAuth provider
  window.location.href = oauthUrl;
}
