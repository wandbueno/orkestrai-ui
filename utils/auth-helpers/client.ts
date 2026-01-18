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
    // If client-side router is provided, use it to redirect
    return router.push(redirectUrl);
  } else {
    // Otherwise, redirect server-side
    return await redirectToPath(redirectUrl);
  }
}

export async function signInWithOAuth(e: React.FormEvent<HTMLFormElement>, invitationCode?: string) {
  // Prevent default form submission refresh
  e.preventDefault();
  
  const formData = new FormData(e.currentTarget);
  const provider = formData.get('provider') as string;
  
  if (!provider) {
    alert('Provedor OAuth não especificado.');
    return;
  }
  
  // Use invitation code from prop or try to get from URL
  let codeToUse = invitationCode;
  if (!codeToUse) {
    const urlParams = new URLSearchParams(window.location.search);
    codeToUse = urlParams.get('invitation_code') || urlParams.get('code') || undefined;
  }
  
  // Build OAuth URL
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';
  let oauthUrl = `${apiBaseUrl}/api/auth/oauth/${provider}`;
  
  // Add invitation code if present
  if (codeToUse) {
    oauthUrl += `?invitation_code=${encodeURIComponent(codeToUse)}`;
  }
  
  // Redirect to OAuth provider
  window.location.href = oauthUrl;
}
