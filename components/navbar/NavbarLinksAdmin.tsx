'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { OpenContext, UserContext, UserDetailsContext } from '@/contexts/layout';
import { getRedirectMethod } from '@/utils/auth-helpers/settings';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import React, { useContext } from 'react';
import { useMounted } from '@/hooks/use-mounted';
import { FiAlignJustify } from 'react-icons/fi';
import {
  HiOutlineMoon,
  HiOutlineSun,
  HiOutlineInformationCircle,
  HiOutlineArrowRightOnRectangle
} from 'react-icons/hi2';
// Removed Supabase import - using new auth system

// Helper function to get avatar URL
const getAvatarUrl = (url: string | null | undefined): string | null => {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  // If it's a relative path, construct full URL using API base URL
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8001';
  // Ensure the URL starts with / if it doesn't already
  const cleanUrl = url.startsWith('/') ? url : `/${url}`;
  return `${apiBaseUrl}${cleanUrl}`;
};

export default function HeaderLinks(props: { [x: string]: any }) {
  const { open, setOpen } = useContext(OpenContext);
  const user = useContext(UserContext);
  const userDetails = useContext(UserDetailsContext);
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const router = getRedirectMethod() === 'client' ? useRouter() : null;
  const onOpen = () => {
    setOpen(false);
  };

  const handleSignOut = async (e) => {
    e.preventDefault();
    try {
      // Call logout API to clear server-side cookie
      await fetch('/api/auth/logout', { 
        method: 'POST',
        credentials: 'same-origin',
      }).catch((fetchError) => {
        // Handle network errors (common on Safari)
        console.warn('Logout fetch error (non-critical):', fetchError);
        return null;
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
    // Remove token from localStorage
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
    // Redirect to sign in
    if (router) {
      router.push('/signin/password_signin');
      // Refresh to clear server-side session
      router.refresh();
    }
  };
  return (
    <div className="relative flex items-center justify-end gap-1 rounded-lg md:px-2 md:py-2 md:pl-3 xl:gap-2">
      {/* Dropdown Menu */}
      
      <a className="flex-shrink-0" href="/settings">
        <Avatar className="h-8 w-8 md:h-10 md:w-10">
          <AvatarImage 
            src={getAvatarUrl(
              userDetails?.avatar_url || 
              (user && 'avatar_url' in user ? (user as any).avatar_url : null)
            ) || undefined} 
            className="object-cover"
          />
          <AvatarFallback className="font-bold text-xs md:text-sm">
            {(userDetails?.name || (user && 'name' in user ? (user as any).name : null) || userDetails?.email || (user && 'email' in user ? (user as any).email : null) || 'U')[0].toUpperCase()}
          </AvatarFallback>
        </Avatar>
      </a>
    </div>
  );
}
