'use client';

import {Button} from '@/components/ui/button';
import { signInWithOAuth } from '@/utils/auth-helpers/client';
// Google icon SVG (Heroicons doesn't have brand-specific icons)
const GoogleIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);
import { useState, useEffect } from 'react';
import { Input } from '../ui/input';

type OAuthProviders = {
  name: string;
  displayName: string;
  icon: React.ReactElement;
};

export default function OauthSignIn() {
  const oAuthProviders: OAuthProviders[] = [
    {
      name: 'google',
      displayName: 'Google',
      icon: <GoogleIcon className="h-5 w-5" />
    }
    /* Add desired OAuth providers here */
  ];
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Debug: Log when component renders (client-side only)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') console.log('[OauthSignIn] Component mounted with providers:', oAuthProviders.length);
    if (process.env.NODE_ENV === 'development') console.log('[OauthSignIn] Providers:', oAuthProviders.map(p => p.name));
  }, []);
  
  // Ensure we have at least one provider
  if (!oAuthProviders || oAuthProviders.length === 0) {
    if (process.env.NODE_ENV === 'development') console.warn('[OauthSignIn] No OAuth providers configured');
    return null;
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    setIsSubmitting(true); // Disable the button while the request is being handled
    await signInWithOAuth(e);
    setIsSubmitting(false);
  };

  return (
    <div className="mt-8">
      {oAuthProviders.map((provider) => (
        <form
          key={provider.name}
          className="pb-2"
          onSubmit={(e) => handleSubmit(e)}
        >
          <Input type="hidden" name="provider" value={provider.name} />
          <Button
            variant="outline"
            type="submit"
            disabled={isSubmitting}
            className="w-full text-zinc-950 py-6 dark:text-white" 
          >
            <span className="mr-2">{provider.icon}</span>
            <span>{isSubmitting ? 'Redirecionando...' : provider.displayName}</span>
          </Button>
        </form>
      ))}
    </div>
  );
}
