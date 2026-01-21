'use client';

import { Button } from '../ui/button';
import {
  renderThumb,
  renderTrack,
  renderView
} from '@/components/scrollbar/Scrollbar';
import Links from '@/components/sidebar/components/Links';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { IRoute } from '@/types/types';
import { useRouter } from 'next/navigation';
import React, { PropsWithChildren, useContext, useState, useEffect } from 'react';
import { Scrollbars } from 'react-custom-scrollbars-2';
import {
  XMarkIcon,
  BoltIcon,
  ArrowRightOnRectangleIcon,
  UserIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PaintBrushIcon,
  CreditCardIcon,
  ChartBarIcon,
  RocketLaunchIcon,
  LinkIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { getRedirectMethod } from '@/utils/auth-helpers/settings';
import { UserContext, UserDetailsContext, SidebarCollapsedContext } from '@/contexts/layout';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { useMounted } from '@/hooks/use-mounted';
import { Logo } from '@/components/ui/Logo';

export interface SidebarProps extends PropsWithChildren {
  routes: IRoute[];
  open?: boolean;
  setOpen?: (open: boolean) => void;
  [x: string]: any;
}

function Sidebar(props: SidebarProps) {
  const router = useRouter();
  const { routes, open = false, setOpen = () => { } } = props;
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleDropdownOpenChange = (open: boolean) => {
    setDropdownOpen(open);
  };

  const user = useContext(UserContext);
  const userDetails = useContext(UserDetailsContext);
  const { theme } = useTheme();
  const sidebarContext = useContext(SidebarCollapsedContext);
  const mounted = useMounted();

  // Use context if available, otherwise use local state
  // Always initialize with false to avoid hydration mismatch
  const [localCollapsed, setLocalCollapsed] = useState(false);

  // Load from localStorage only after mount to avoid hydration mismatch
  useEffect(() => {
    if (mounted && typeof window !== 'undefined') {
      const saved = localStorage.getItem('sidebar_collapsed');
      if (saved === 'true') {
        setLocalCollapsed(true);
      }
    }
  }, [mounted]);

  // Use context value if available, otherwise use local state
  // During SSR and initial render, always use false to match server HTML
  const isCollapsed = mounted ? (sidebarContext?.isCollapsed ?? localCollapsed) : false;
  const setIsCollapsed = sidebarContext?.setIsCollapsed ?? setLocalCollapsed;

  // Save to localStorage when collapsed state changes (only after mount)
  useEffect(() => {
    if (mounted && typeof window !== 'undefined') {
      localStorage.setItem('sidebar_collapsed', isCollapsed.toString());
    }
  }, [isCollapsed, mounted]);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  // Get avatar URL - construct full URL if it's a relative path
  const getAvatarUrl = (url: string | null | undefined): string | null => {
    if (!url) return null;
    // If it's already a full URL (starts with http:// or https://), return as is
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    // If it's a relative path, construct full URL using API base URL
    const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8001';
    return `${apiBaseUrl}${url.startsWith('/') ? url : `/${url}`}`;
  };

  const avatarUrl = getAvatarUrl(
    userDetails?.avatar_url ||
    (user && 'avatar_url' in user ? (user as any).avatar_url : null)
  );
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
  // SIDEBAR
  return (
    <>
      {/* Mobile Overlay */}
      {open && !dropdownOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-[9998] xl:hidden transition-opacity duration-300"
          onClick={() => setOpen(false)}
          aria-hidden="true"
          style={{ pointerEvents: 'auto' }}
        />
      )}
      <div
        className={cn(
          "fixed !z-[9999] h-screen transition-all duration-300 xl:!z-[9999]",
          isCollapsed ? "w-[64px]" : "w-[300px]",
          props.variant === 'auth' ? 'xl:hidden' : 'xl:block',
          open ? 'translate-x-0' : '-translate-x-[120%] xl:translate-x-[unset]'
        )}
      >
        <Card
          onClick={() => isCollapsed && setIsCollapsed(false)}
          className={cn(
            "h-full w-full overflow-hidden !rounded-none !border-0 !border-r !shadow-none relative flex flex-col",
            "bg-white border-r-zinc-200 dark:bg-zinc-900 dark:border-r-zinc-800",
            isCollapsed && "cursor-pointer"
          )}
        >
          {/* Mobile Close Button */}
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 z-10 h-8 w-8 text-zinc-950 dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 xl:hidden"
            onClick={() => setOpen(false)}
            aria-label="Fechar menu"
          >
            <XMarkIcon className="h-5 w-5" />
          </Button>
          <div className={cn(
            "flex h-full flex-col py-6 min-h-0",
            isCollapsed ? "px-2" : "px-4"
          )}>
            {/* Fixed Header - Logo */}
            <div className="flex-shrink-0">
              <div className={cn(
                "transition-all duration-300",
                isCollapsed ? "flex flex-col items-center gap-3" : "flex items-center justify-between"
              )}>
                <div className="flex items-center gap-2">
                  {isCollapsed ? (
                    <Logo showIcon className="h-[40px] w-[40px]" />
                  ) : (
                    <Logo size="md" />
                  )}
                </div>
                {/* Toggle button - replaces FREE badge */}
                <Button
                  onClick={toggleCollapse}
                  variant="ghost"
                  size="sm"
                  className="hidden xl:flex h-8 w-8 p-0 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex-shrink-0"
                  title={isCollapsed ? "Expandir sidebar" : "Recolher sidebar"}
                >
                  {isCollapsed ? (
                    <ChevronRightIcon className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                  ) : (
                    <ChevronLeftIcon className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                  )}
                </Button>
              </div>
              <div className="mb-8 mt-8 h-px bg-zinc-200 dark:bg-zinc-800" />
            </div>

            {/* Scrollable Content - Menu Items */}
            <div className="flex-1 min-h-0 overflow-hidden">
              {isCollapsed ? (
                // When collapsed, no scrollbar needed - just show icons centered
                <div className="h-full overflow-y-auto overflow-x-hidden">
                  <ul className="w-full flex flex-col items-center gap-0.5">
                    <Links routes={routes} isCollapsed={isCollapsed} />
                  </ul>
                </div>
              ) : (
                // When expanded, use custom scrollbar
                <Scrollbars
                  autoHide
                  renderTrackVertical={renderTrack}
                  renderThumbVertical={renderThumb}
                  renderView={renderView}
                  universal={true}
                  style={{ height: '100%' }}
                >
                  <ul>
                    <Links routes={routes} isCollapsed={isCollapsed} />
                  </ul>
                </Scrollbars>
              )}
            </div>

            {/* Fixed Footer - Profile */}
            <div className="flex-shrink-0 pt-4 border-t border-zinc-200 dark:border-zinc-800 mt-auto">
              <div className={cn(
                isCollapsed ? "" : ""
              )}>



                {/* Sidebar profile info */}
                {mounted && (
                  <DropdownMenu open={dropdownOpen} onOpenChange={handleDropdownOpenChange}>
                    <DropdownMenuTrigger asChild>
                      <div
                        className={cn(
                          "flex items-center transition-all duration-300 cursor-pointer",
                          isCollapsed
                            ? "justify-center mx-auto w-10 h-10 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            : "w-full rounded-lg border p-3 xl:p-4 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                        )}
                        onClick={(e) => {
                          // Prevent sidebar from closing when clicking on dropdown trigger
                          e.stopPropagation();
                        }}
                      >
                        <Avatar className={cn(
                          "flex-shrink-0",
                          isCollapsed ? "h-8 w-8" : "min-h-9 min-w-9 xl:min-h-10 xl:min-w-10"
                        )}>
                          <AvatarImage src={avatarUrl || undefined} />
                          <AvatarFallback className={cn(
                            "font-bold flex items-center justify-center",
                            !avatarUrl && "bg-zinc-950 dark:bg-white text-white dark:text-zinc-950",
                            avatarUrl && "bg-zinc-200 dark:bg-zinc-700 text-zinc-950 dark:text-white"
                          )}>
                            {avatarUrl ? (
                              (userDetails?.name || (user && 'name' in user ? (user as any).name : null) || userDetails?.email || (user && 'email' in user ? (user as any).email : null) || 'U')[0].toUpperCase()
                            ) : (
                              <UserIcon className={cn(isCollapsed ? "h-4 w-4" : "h-4 w-4 xl:h-5 xl:w-5")} />
                            )}
                          </AvatarFallback>
                        </Avatar>
                        {!isCollapsed && (
                          <p className="ml-2 mr-3 flex items-center text-sm font-semibold leading-none text-zinc-950 dark:text-white whitespace-nowrap truncate">
                            {userDetails?.name || (user && 'name' in user ? (user as any).name : null) || userDetails?.email || (user && 'email' in user ? (user as any).email : null) || 'User'}
                          </p>
                        )}
                      </div>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align={isCollapsed ? "center" : "start"}
                      side="top"
                      sideOffset={8}
                      collisionPadding={8}
                      className="w-56 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
                      style={{ zIndex: 9999, maxWidth: 'calc(100vw - 32px)' }}
                      onCloseAutoFocus={(e) => {
                        // Prevent body scroll lock and focus issues
                        e.preventDefault();
                      }}
                      onEscapeKeyDown={(e) => {
                        // Prevent any side effects
                        e.preventDefault();
                      }}
                    >
                      <DropdownMenuItem
                        onClick={() => router.push('/settings?tab=account')}
                        className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                      >
                        <UserIcon className="h-4 w-4 mr-2" />
                        <span>Conta</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => router.push('/settings?tab=appearance')}
                        className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                      >
                        <PaintBrushIcon className="h-4 w-4 mr-2" />
                        <span>Aparência</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => router.push('/settings?tab=payment')}
                        className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                      >
                        <CreditCardIcon className="h-4 w-4 mr-2" />
                        <span>Pagamentos</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => router.push('/settings?tab=payment&upgrade=1')}
                        className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                      >
                        <RocketLaunchIcon className="h-4 w-4 mr-2" />
                        <span>Upgrade do Plano</span>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        onClick={() => router.push('/settings?tab=tokens')}
                        className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                      >
                        <ChartBarIcon className="h-4 w-4 mr-2" />
                        <span>Uso de tokens</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => router.push('/settings?tab=connectors')}
                        className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                      >
                        <LinkIcon className="h-4 w-4 mr-2" />
                        <span>Conectores</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => router.push('/settings?tab=privacy')}
                        className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                      >
                        <ShieldCheckIcon className="h-4 w-4 mr-2" />
                        <span>Privacidade e Dados</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-zinc-200 dark:bg-zinc-800" />
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.preventDefault();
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
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

// PROPS

export default Sidebar;
