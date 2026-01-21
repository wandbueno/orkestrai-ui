'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { OpenContext, UserContext, UserDetailsContext } from '@/contexts/layout';
import { getRedirectMethod } from '@/utils/auth-helpers/settings';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import React, { useContext, useState } from 'react';
import { useMounted } from '@/hooks/use-mounted';
import {
  MoonIcon,
  SunIcon,
  InformationCircleIcon,
  ArrowRightOnRectangleIcon,
  UserIcon,
  PaintBrushIcon,
  CreditCardIcon,
  ShieldCheckIcon,
  ChartBarIcon,
  RocketLaunchIcon,
  Bars3Icon,
  LinkIcon,
} from '@heroicons/react/24/outline';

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
  const routerHook = useRouter();
  const router = getRedirectMethod() === 'client' ? routerHook : null;
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const onOpen = () => {
    setOpen(false);
  };

  const handleSignOut = async (e) => {
    e.preventDefault();
    try {
      // CRITICAL: Set logout timestamp FIRST to prevent token sync
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('logout_timestamp', Date.now().toString());
      }
      
      // CRITICAL: Clear ALL auth-related data from localStorage FIRST
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('orkestrai_sessions_cache');
        localStorage.removeItem('orkestrai_sessions_cache_timestamp');
        // Clear any other auth-related data
        localStorage.removeItem('selectedModel'); // Optional: clear model preference too
      }
      
      // Call logout API to clear server-side cookie
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store', // Prevent caching
      }).catch((fetchError) => {
        // Handle network errors (common on Safari)
        console.warn('Logout API call failed:', fetchError);
        return null;
      });
      
      // If API returned a redirect, follow it (server-side redirect)
      if (response && response.redirected) {
        // Force hard reload to clear all state
        window.location.replace(response.url);
        return;
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
    
    // Fallback: client-side redirect to signin with cleared flag
    // Use window.location.replace to prevent back button from restoring state
    window.location.replace('/signin?cleared=true');
  };

  const avatarUrl = getAvatarUrl(
    userDetails?.avatar_url ||
    (user && 'avatar_url' in user ? (user as any).avatar_url : null)
  );

  return (
    <div className="relative flex items-center justify-end gap-1 rounded-lg md:px-2 md:py-2 md:pl-3 xl:gap-2">
      {/* Dropdown Menu - Only render on client to avoid hydration mismatch */}
      {mounted && (
        <DropdownMenu modal={false} open={dropdownOpen} onOpenChange={setDropdownOpen}>
          <DropdownMenuTrigger asChild>
            <button className="flex-shrink-0 cursor-pointer rounded-full focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600">
              <Avatar className="h-8 w-8 md:h-10 md:w-10">
                <AvatarImage
                  src={avatarUrl || undefined}
                  className="object-cover"
                />
                <AvatarFallback className={avatarUrl ? "bg-zinc-200 dark:bg-zinc-700 text-zinc-950 dark:text-white font-bold text-xs md:text-sm" : "bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-bold text-xs md:text-sm"}>
                  {avatarUrl ? (
                    (userDetails?.name || (user && 'name' in user ? (user as any).name : null) || userDetails?.email || (user && 'email' in user ? (user as any).email : null) || 'U')[0].toUpperCase()
                  ) : (
                    <UserIcon className="h-4 w-4" />
                  )}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            side="bottom"
            sideOffset={8}
            className="w-56 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
            style={{ zIndex: 9999 }}
          >
            <DropdownMenuItem
              onClick={() => {
                setDropdownOpen(false);
                router?.push('/settings?tab=account');
              }}
              className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
            >
              <UserIcon className="h-4 w-4 mr-2" />
              <span>Conta</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setDropdownOpen(false);
                router?.push('/settings?tab=appearance');
              }}
              className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
            >
              <PaintBrushIcon className="h-4 w-4 mr-2" />
              <span>Aparência</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setDropdownOpen(false);
                router?.push('/settings?tab=payment');
              }}
              className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
            >
              <CreditCardIcon className="h-4 w-4 mr-2" />
              <span>Pagamentos</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setDropdownOpen(false);
                router?.push('/settings?tab=payment&upgrade=1');
              }}
              className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
            >
              <RocketLaunchIcon className="h-4 w-4 mr-2" />
              <span>Upgrade do Plano</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => {
                setDropdownOpen(false);
                router?.push('/settings?tab=tokens');
              }}
              className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
            >
              <ChartBarIcon className="h-4 w-4 mr-2" />
              <span>Uso de tokens</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setDropdownOpen(false);
                router?.push('/settings?tab=connectors');
              }}
              className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
            >
              <LinkIcon className="h-4 w-4 mr-2" />
              <span>Conectores</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setDropdownOpen(false);
                router?.push('/settings?tab=privacy');
              }}
              className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
            >
              <ShieldCheckIcon className="h-4 w-4 mr-2" />
              <span>Privacidade e Dados</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-zinc-200 dark:bg-zinc-800" />
            <DropdownMenuItem
              onClick={(e) => {
                e.preventDefault();
                setDropdownOpen(false);
                handleSignOut(e);
              }}
              className="text-red-600 dark:text-red-400 focus:bg-red-50 dark:focus:bg-red-950/20 cursor-pointer"
            >
              <ArrowRightOnRectangleIcon className="h-4 w-4 mr-2" />
              <span>Sair</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
