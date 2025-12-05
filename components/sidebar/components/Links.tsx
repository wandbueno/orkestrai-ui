'use client';

/* eslint-disable */
import NavLink from '@/components/link/NavLink';
import { IRoute } from '@/types/types';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { PropsWithChildren, useCallback, useState, useEffect, useRef, useMemo } from 'react';
import { apiClient, SessionInfo, ConversationHistory } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import { HiChevronDown, HiChevronRight } from 'react-icons/hi2';
import { MoreHorizontal, Pencil, Trash2, Check, X } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface SidebarLinksProps extends PropsWithChildren {
  routes: IRoute[];
  isCollapsed?: boolean;
  [x: string]: any;
}

// Global refs to persist across component recreations
// These prevent duplicate loads when CollapsibleSessionsMenu is recreated
const globalHasMountedRef = { current: false };
const globalHasInitialLoadAttemptedRef = { current: false };
const globalIsLoadingRef = { current: false };
const globalLastLoadTimeRef = { current: 0 };

export function SidebarLinks(props: SidebarLinksProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { routes, isCollapsed = false } = props;

  // Get current session ID from URL params - memoize to prevent unnecessary re-renders
  const currentSessionId = useMemo(() => {
    return searchParams?.get('session') || null;
  }, [searchParams?.get('session')]);

  // verifies if routeName is the one active (in browser input)
  const activeRoute = useCallback(
    (routeName: string, isSessionsMenu: boolean = false) => {
      // For sessions menu, never highlight it (it's just a container)
      if (isSessionsMenu) {
        return false;
      }
      
      // For "Novo Chat", only highlight if we're on /ai-chat without session param
      if (routeName === '/ai-chat' && !isSessionsMenu) {
        return pathname === '/ai-chat' && !currentSessionId;
      }
      
      // For other routes, check exact match
      return pathname === routeName;
    },
    [pathname, currentSessionId]
  );
  const activeLayout = useCallback(
    (routeName: string) => {
      return pathname?.includes('/ai');
    },
    [pathname]
  );

  // Component for collapsible menu with sessions
  const CollapsibleSessionsMenu = ({ route }: { route: IRoute }) => {
    const router = useRouter();
    // Open automatically if there's a session in the URL, or keep expanded by default
    const [isOpen, setIsOpen] = useState(true);
    const [sessions, setSessions] = useState<Array<{ 
      id: string; 
      title: string; 
      lastActivity?: string | null;
      dateLabel?: string;
    }>>([]);
    const [loading, setLoading] = useState(false);
    const [hasLoaded, setHasLoaded] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [currentOffset, setCurrentOffset] = useState(0);
    // Reduce limit on mobile devices to save space
    const [isMobile, setIsMobile] = useState(false);
    
    useEffect(() => {
      const checkMobile = () => {
        setIsMobile(window.innerWidth < 768);
      };
      checkMobile();
      window.addEventListener('resize', checkMobile);
      return () => window.removeEventListener('resize', checkMobile);
    }, []);
    
    const limit = isMobile ? 5 : 12;
    const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
    const [editingTitle, setEditingTitle] = useState<string>('');
    
    // Use global refs to track loading state that persists across component recreations
    const isLoadingRef = globalIsLoadingRef;
    const lastLoadTimeRef = globalLastLoadTimeRef;
    const LOAD_COOLDOWN = 2000; // 2 seconds cooldown between loads

    // Update isOpen when currentSessionId changes
    useEffect(() => {
      if (currentSessionId) {
        setIsOpen(true);
      }
    }, [currentSessionId]);

    // Helper function to get date label
    const getDateLabel = (dateString: string | null | undefined): string => {
      if (!dateString) return '';
      
      try {
        const date = new Date(dateString);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        
        // Reset time to compare only dates
        const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const yesterdayOnly = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());
        
        if (dateOnly.getTime() === todayOnly.getTime()) {
          return 'Hoje';
        } else if (dateOnly.getTime() === yesterdayOnly.getTime()) {
          return 'Ontem';
        } else {
          // Return month name in Portuguese
          const months = [
            'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
            'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
          ];
          return months[date.getMonth()];
        }
      } catch {
        return '';
      }
    };

    const loadSessions = async (reset: boolean = false) => {
      // Prevent concurrent requests using global ref
      if (isLoadingRef.current) {
        return;
      }
      
      // Prevent loading if we just loaded recently (cooldown) - but allow initial load
      const timeSinceLastLoad = Date.now() - lastLoadTimeRef.current;
      if (timeSinceLastLoad < LOAD_COOLDOWN && !reset && hasInitialLoadAttemptedRef.current) {
        return;
      }
      
      if (!getToken() || (loading && !reset) || (loadingMore && !reset)) {
        return;
      }
      
      // Prevent duplicate initial loads using global ref
      if (reset && hasLoaded && !loading && hasInitialLoadAttemptedRef.current) {
        return;
      }

      try {
        isLoadingRef.current = true;
        lastLoadTimeRef.current = Date.now();
        if (reset) {
          setLoading(true);
          setCurrentOffset(0);
        } else {
          setLoadingMore(true);
        }

        const offset = reset ? 0 : currentOffset;
        // Use /api/sessions/rank endpoint which returns all needed data in one call
        const rankedSessions = await apiClient.get<Array<{
          id: string;
          session_id: string;
          title: string;
          rank: number;
          message_count: number;
          last_activity: string | null;
        }>>(
          `/api/sessions/rank?limit=${limit}&offset=${offset}`
        );

        if (!rankedSessions || rankedSessions.length === 0) {
          if (reset) {
            setSessions([]);
            setHasLoaded(true);
          }
          setHasMore(false);
          return;
        }

        // Convert ranked sessions to the format we need
        const sessionsWithInfo = rankedSessions.map((session) => {
          const rawTitle = session.title || 'Nova conversa';
          // Capitalize first letter
          const title = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);
          
          return {
            id: session.id,
            title: title.length > 40 ? title + '...' : title,
            lastActivity: session.last_activity,
            dateLabel: getDateLabel(session.last_activity),
          };
        });

        // Sessions are already sorted by last_activity from the API
        if (reset) {
          setSessions(sessionsWithInfo);
          setHasLoaded(true);
          // Mark that initial load was attempted (using global ref)
          if (!hasInitialLoadAttemptedRef.current) {
            hasInitialLoadAttemptedRef.current = true;
          }
        } else {
          // Combine and sort all sessions together, avoiding duplicates
          setSessions(prev => {
            const existingIds = new Set(prev.map(s => s.id));
            const newSessions = sessionsWithInfo.filter(s => !existingIds.has(s.id));
            const combined = [...prev, ...newSessions];
            // Sort by last_activity (most recent first)
            combined.sort((a, b) => {
              if (!a.lastActivity && !b.lastActivity) return 0;
              if (!a.lastActivity) return 1;
              if (!b.lastActivity) return -1;
              return new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime();
            });
            return combined;
          });
        }

        // Update hasMore and offset
        // If we got fewer sessions than requested, there are no more
        setHasMore(rankedSessions.length >= limit);
        setCurrentOffset(offset + rankedSessions.length);
          } catch (error: any) {
          if (reset) {
          setSessions([]);
          setHasLoaded(true);
        }
        setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        isLoadingRef.current = false;
      }
    };

    const loadMoreSessions = () => {
      if (!loadingMore && hasMore) {
        loadSessions(false);
      }
    };

    // Track previous isOpen to prevent unnecessary re-renders
    const prevIsOpenRef = useRef(isOpen);
    
    // Use global refs to persist across component recreations
    const hasMountedRef = globalHasMountedRef;
    const hasInitialLoadAttemptedRef = globalHasInitialLoadAttemptedRef;
    
    // Load sessions on initial mount - only once (using global refs)
    useEffect(() => {
      // Only run once globally (across all component recreations)
      if (hasMountedRef.current || hasInitialLoadAttemptedRef.current) {
        return;
      }
      hasMountedRef.current = true;
      hasInitialLoadAttemptedRef.current = true;
      
      // Load sessions if user has token (always load on mount if logged in)
      // Menu is open by default (isOpen = true), so we should load
      if (getToken() && !hasLoaded && !loading && !isLoadingRef.current) {
        // Small delay to ensure component is fully mounted
        setTimeout(() => {
          // Double-check conditions before loading
          if (!hasLoaded && !isLoadingRef.current && getToken()) {
            loadSessions(true);
          }
        }, 100);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Only run once on mount
    
    // Check for token availability periodically to handle login after component mount
    // This ensures sessions load when user logs in even if component was already mounted
    useEffect(() => {
      const checkTokenAndLoad = async () => {
        // First, try to sync token from cookie to localStorage if needed
        // This handles the case where login was done server-side and token is only in cookie
        let token = getToken();
        if (!token && typeof window !== 'undefined') {
          try {
            // Try to get token from API route that reads the HttpOnly cookie
            const response = await fetch('/api/auth/token', {
              method: 'GET',
              credentials: 'same-origin',
            }).catch((fetchError) => {
              // Handle network errors (common on Safari)
              return null;
            });
            
            if (response && response.ok) {
              try {
                const text = await response.text();
                if (text) {
                  const data = JSON.parse(text);
                  if (data.token) {
                    // Save to localStorage so getToken() can find it
                    localStorage.setItem('auth_token', data.token);
                    token = data.token;
                  }
                }
              } catch (parseError) {
              }
            }
          } catch (error) {
            // Ignore errors, just continue with check
          }
        }
        
        // If token is available, we haven't loaded, and not currently loading
        if (token && !hasLoaded && !loading && !isLoadingRef.current) {
          const timeSinceLastLoad = Date.now() - lastLoadTimeRef.current;
          // Allow loading if cooldown has passed or if we haven't attempted initial load yet
          if (timeSinceLastLoad >= LOAD_COOLDOWN || !hasInitialLoadAttemptedRef.current) {
            if (!hasInitialLoadAttemptedRef.current) {
              hasInitialLoadAttemptedRef.current = true;
            }
            loadSessions(true);
          }
        }
      };
      
      // Check immediately
      checkTokenAndLoad();
      
      // Also check periodically (every 500ms) to catch login events
      // Stop checking once we've loaded sessions
      const interval = setInterval(() => {
        if (!hasLoaded) {
          checkTokenAndLoad();
        } else {
          clearInterval(interval);
        }
      }, 500);
      
      return () => clearInterval(interval);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasLoaded, loading]); // Re-run when hasLoaded or loading changes
    
    
    // Load sessions when menu opens (if not already loaded)
    // But only if initial load was already attempted (menu was closed and reopened)
    useEffect(() => {
      // Only proceed if isOpen actually changed
      if (isOpen === prevIsOpenRef.current) {
        return;
      }
      prevIsOpenRef.current = isOpen;
      
      // Only load if:
      // 1. Menu is open
      // 2. Hasn't loaded yet
      // 3. Not currently loading
      // 4. Initial load was already attempted (to avoid duplicate initial loads)
      // 5. Not in cooldown
      if (isOpen && !hasLoaded && !loading && !isLoadingRef.current && hasInitialLoadAttemptedRef.current) {
        const timeSinceLastLoad = Date.now() - lastLoadTimeRef.current;
        if (timeSinceLastLoad >= LOAD_COOLDOWN) {
          loadSessions(true);
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    // Listen for new session creation events
    useEffect(() => {
      const handleNewSession = (event: Event) => {
        const customEvent = event as CustomEvent<{ sessionId: string }>;
        // Open menu if not already open
        setIsOpen(true);
        // Reset loaded state to force reload
        setHasLoaded(false);
        setCurrentOffset(0);
        // Small delay to ensure state is updated before loading
        setTimeout(() => {
          loadSessions(true);
        }, 100);
      };

      window.addEventListener('newSessionCreated', handleNewSession);
      return () => {
        window.removeEventListener('newSessionCreated', handleNewSession);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Handle session click - redirect to agent page if it's an agent session
    const handleSessionClick = async (sessionId: string, e?: React.MouseEvent) => {
      // Don't navigate if clicking on the dropdown button or its menu
      if (e && (e.target as HTMLElement).closest('[data-dropdown-trigger]') || 
          (e.target as HTMLElement).closest('[role="menu"]')) {
        return;
      }
      
      try {
        // First, fetch session info to check if it has an agent_id
        const sessionInfo = await apiClient.get<{
          session_id: string;
          message_count: number;
          last_activity?: string | null;
          agent_id?: string | null;  // UUID
        }>(`/api/conversations/sessions/${sessionId}/info`);
        
        if (sessionInfo && sessionInfo.agent_id) {
          // If session has an agent, redirect to agent page with session param
          router.push(`/agents/${sessionInfo.agent_id}?session=${sessionId}`);
        } else {
          // Otherwise, redirect to general chat page
          router.push(`/ai-chat?session=${sessionId}`);
        }
      } catch (error) {
        // Fallback to general chat page on error
        router.push(`/ai-chat?session=${sessionId}`);
      }
    };

    // Handle delete session
    const handleDeleteSession = async (sessionId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      
      try {
        await apiClient.delete(`/api/conversations/sessions/${sessionId}`);
        // Remove from local state
        setSessions(prev => prev.filter(s => s.id !== sessionId));
        // If deleted session was active, redirect to new chat
        if (currentSessionId === sessionId) {
          router.push('/ai-chat');
        }
      } catch (error: any) {
        console.error('Erro ao deletar sessão:', error);
        // Silently fail or show a toast notification if available
      }
    };

    // Handle rename session
    const handleRenameSession = async (sessionId: string, newTitle: string) => {
      if (!newTitle.trim()) {
        // If empty, restore original title
        const originalSession = sessions.find(s => s.id === sessionId);
        if (originalSession) {
          setEditingTitle(originalSession.title.replace(/\.\.\.$/, ''));
        } else {
          setEditingSessionId(null);
          setEditingTitle('');
        }
        return;
      }
      
      try {
        // Try /api/sessions/{session_id} first (consistent with /api/sessions/rank)
        // Fallback to /api/conversations/sessions/{session_id} if needed
        try {
          await apiClient.put(`/api/sessions/${sessionId}`, {
            title: newTitle.trim()
          });
        } catch (error: any) {
          // Fallback to conversations endpoint
          await apiClient.put(`/api/conversations/sessions/${sessionId}`, {
            title: newTitle.trim()
          });
        }
        // Update local state
        const trimmedTitle = newTitle.trim();
        const displayTitle = trimmedTitle.length > 40 ? trimmedTitle.substring(0, 40) + '...' : trimmedTitle;
        setSessions(prev => prev.map(s => 
          s.id === sessionId 
            ? { ...s, title: displayTitle }
            : s
        ));
        setEditingSessionId(null);
        setEditingTitle('');
      } catch (error: any) {
        console.error('Erro ao renomear sessão:', error);
        // Keep editing mode on error so user can try again
      }
    };

    // Start editing session title
    const startEditing = (sessionId: string, currentTitle: string) => {
      setEditingSessionId(sessionId);
      // Remove ellipsis if present
      const cleanTitle = currentTitle.replace(/\.\.\.$/, '');
      setEditingTitle(cleanTitle);
    };

    // Cancel editing and restore original title
    const cancelEditing = (sessionId: string) => {
      const originalSession = sessions.find(s => s.id === sessionId);
      if (originalSession) {
        // Restore original title (already in state, just exit editing mode)
        setEditingSessionId(null);
        setEditingTitle('');
      } else {
        setEditingSessionId(null);
        setEditingTitle('');
      }
    };

    // Don't highlight "Chats" button - it's just a container for sessions
    const isChatsRouteActive = false;

    const menuContent = (
      <div
        onClick={() => !isCollapsed && setIsOpen(!isOpen)}
        className={cn(
          "flex items-center rounded-lg font-medium transition-all duration-300 cursor-pointer",
          isCollapsed ? "justify-center px-2 py-3" : "w-full px-4 py-3 justify-between",
          isChatsRouteActive
            ? 'bg-zinc-950 dark:bg-white font-semibold text-white dark:text-zinc-950'
            : 'text-zinc-600 dark:text-zinc-400'
        )}
      >
        <div className={cn(
          "flex items-center",
          isCollapsed ? "justify-center" : "w-full justify-start"
        )}>
          <div
            className={cn(
              "flex items-center justify-center",
              isCollapsed ? "w-10 h-10" : "mr-3 flex-shrink-0",
              isChatsRouteActive
                ? 'font-semibold text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400'
            )}
          >
            {route.icon}
          </div>
          {!isCollapsed && (
            <>
              <p
                className={cn(
                  "text-sm flex-1",
                  isChatsRouteActive
                    ? 'font-semibold text-white dark:text-zinc-950'
                    : 'font-medium text-zinc-600 dark:text-zinc-400'
                )}
              >
                {route.name}
              </p>
              <div className="ml-2">
                {isOpen ? (
                  <HiChevronDown className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                ) : (
                  <HiChevronRight className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );

    // Hide Chats menu completely when sidebar is collapsed
    if (isCollapsed) {
      return null;
    }

    return (
      <div>
        {menuContent}
        {isOpen && (
          <div className="ml-2 border-l border-zinc-200 dark:border-zinc-800 flex flex-col">
            <div 
              className="flex-1 max-h-[400px] overflow-y-auto pr-2 sessions-scrollbar"
            >
              {loading ? (
                <div className="py-1 pl-2 text-xs text-zinc-500 dark:text-zinc-400">
                  Carregando...
                </div>
              ) : sessions.length === 0 ? (
                <div className="py-1 pl-2 text-xs text-zinc-500 dark:text-zinc-400">
                  Nenhuma sessão encontrada
                </div>
              ) : (
                (() => {
                  // Group sessions by date label
                  const grouped: Record<string, typeof sessions> = {};
                  sessions.forEach((session) => {
                    const label = session.dateLabel || 'Outras';
                    if (!grouped[label]) {
                      grouped[label] = [];
                    }
                    grouped[label].push(session);
                  });

                  // Define order for labels (Hoje first, then Ontem, then months)
                  const labelOrder: Record<string, number> = {
                    'Hoje': 0,
                    'Ontem': 1,
                    'Janeiro': 2, 'Fevereiro': 3, 'Março': 4, 'Abril': 5,
                    'Maio': 6, 'Junho': 7, 'Julho': 8, 'Agosto': 9,
                    'Setembro': 10, 'Outubro': 11, 'Novembro': 12, 'Dezembro': 13,
                    'Outras': 999
                  };

                  // Sort groups by label order
                  const sortedGroups = Object.entries(grouped).sort(([labelA], [labelB]) => {
                    const orderA = labelOrder[labelA] ?? 999;
                    const orderB = labelOrder[labelB] ?? 999;
                    return orderA - orderB;
                  });

                  // Render grouped sessions
                  return sortedGroups.map(([label, labelSessions]) => (
                    <div key={label}>
                      {label && (
                        <div className="py-1 pl-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                          {label}
                        </div>
                      )}
                      {labelSessions.map((session) => {
                        const isActive = currentSessionId === session.id;
                        const isEditing = editingSessionId === session.id;
                        
                        return (
                          <div
                            key={session.id}
                            onClick={(e) => !isEditing && handleSessionClick(session.id, e)}
                            className={`group relative cursor-pointer rounded-lg py-1.5 pl-2 ${isEditing ? 'pr-2' : 'pr-4'} text-xs mb-0.5 ml-2 flex items-center ${isEditing ? '' : 'justify-between'} ${
                              isActive
                                ? 'bg-zinc-100 dark:bg-zinc-800 font-medium'
                                : ''
                            }`}
                          >
                            {isEditing ? (
                              <div className="flex items-center gap-1.5 flex-1 min-w-0" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="text"
                                  value={editingTitle}
                                  onChange={(e) => setEditingTitle(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleRenameSession(session.id, editingTitle);
                                  } else if (e.key === 'Escape') {
                                    cancelEditing(session.id);
                                  }
                                  }}
                                  autoFocus
                                  className="flex-1 min-w-0 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-600 rounded px-2 py-1 text-xs font-medium text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:focus:ring-zinc-400 placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                                />
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRenameSession(session.id, editingTitle);
                                  }}
                                  className="p-1.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors flex-shrink-0 flex items-center justify-center"
                                  title="Confirmar"
                                  type="button"
                                >
                                  <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    cancelEditing(session.id);
                                  }}
                                  className="p-1.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors flex-shrink-0 flex items-center justify-center"
                                  title="Cancelar"
                                  type="button"
                                >
                                  <X className="h-4 w-4 text-red-600 dark:text-red-400" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className={`truncate font-medium flex-1 ${
                                  isActive
                                    ? 'text-zinc-950 dark:text-white'
                                    : 'text-zinc-600 dark:text-zinc-400'
                                }`}>
                                  {session.title}
                                </div>
                                <DropdownMenu>
                                  <DropdownMenuTrigger
                                    data-dropdown-trigger
                                    asChild
                                    onClick={(e: React.MouseEvent) => e.stopPropagation()}
                                  >
                                    <button
                                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 flex-shrink-0 ml-2"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <MoreHorizontal className="h-3.5 w-3.5 text-zinc-600 dark:text-zinc-300" />
                                    </button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent 
                                    align="end" 
                                    className="w-40 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
                                  >
                                    <DropdownMenuItem
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        startEditing(session.id, session.title);
                                      }}
                                      className="cursor-pointer text-zinc-900 dark:text-zinc-100 focus:bg-zinc-100 dark:focus:bg-zinc-800 focus:text-zinc-900 dark:focus:text-zinc-100"
                                    >
                                      <Pencil className="h-4 w-4 mr-2 text-zinc-600 dark:text-zinc-400" />
                                      Renomear
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={(e) => handleDeleteSession(session.id, e)}
                                      className="cursor-pointer text-red-600 dark:text-red-400 focus:bg-red-50 dark:focus:bg-red-900/20 focus:text-red-600 dark:focus:text-red-400"
                                    >
                                      <Trash2 className="h-4 w-4 mr-2 text-red-600 dark:text-red-400" />
                                      Deletar
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ));
                })()
              )}
            </div>
            {/* Ver mais button fixed at the bottom */}
            {hasMore && !loading && sessions.length > 0 && (
              <div className="flex-shrink-0 py-1 px-2">
                <button
                  onClick={loadMoreSessions}
                  disabled={loadingMore}
                  type="button"
                  className="inline-flex items-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-60 disabled:cursor-not-allowed transition-colors duration-100 select-none text-zinc-500 dark:text-zinc-400 bg-transparent hover:text-zinc-700 dark:hover:text-zinc-300 disabled:hover:text-zinc-400 dark:disabled:hover:text-zinc-500 w-full justify-start px-2 text-xs font-semibold pb-2 mt-1"
                >
                  {loadingMore ? 'Carregando...' : 'Ver mais...'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // this function creates the links and collapses that appear in the sidebar (left menu)
  const createLinks = useCallback((routes: IRoute[]) => {
    return routes.map((route, key) => {
      if (route.disabled) {
        return (
          <div
            key={key}
            className={cn(
              "flex items-center rounded-lg font-medium transition-all duration-300 cursor-not-allowed",
              isCollapsed ? "justify-center px-2 py-3 hover:bg-zinc-100 dark:hover:bg-zinc-800" : "w-full pl-2 py-3"
            )}
          >
            <div className={cn(
              "w-full flex items-center",
              isCollapsed ? "justify-center" : "justify-start"
            )}>
              <div
                className={cn(
                  "flex items-center justify-center",
                  isCollapsed ? "w-10 h-10" : "mr-3 flex-shrink-0",
                  "text-zinc-400 dark:text-zinc-500"
                )}
              >
                {route.icon}
              </div>
              {!isCollapsed && (
                <p
                  className="text-sm text-zinc-400 dark:text-zinc-500"
                >
                  {route.name}
                </p>
              )}
            </div>
          </div>
        );
      } else if (route.isSessionsMenu) {
        // Special handling for sessions menu
        return <CollapsibleSessionsMenu key={key} route={route} />;
      } else {
        const linkContent = (
          <div
            className={cn(
              "flex items-center rounded-lg transition-all duration-300",
              isCollapsed ? "justify-center pt-1 hover:bg-zinc-100 dark:hover:bg-zinc-800" : "w-full px-4 py-3",
              // Only show background when expanded and active
              !isCollapsed && activeRoute(route.path.toLowerCase(), route.isSessionsMenu)
                ? 'bg-zinc-950 dark:bg-zinc-700 font-semibold text-white dark:text-white'
                : !isCollapsed ? 'font-medium text-zinc-600 dark:text-zinc-400' : ''
            )}
          >
            <NavLink
              href={route.layout ? route.layout + route.path : route.path}
              key={key}
              styles={{ width: '100%' }}
            >
              <div className={cn(
                "w-full flex items-center",
                isCollapsed ? "justify-center" : "justify-start"
              )}>
                <div
                  className={cn(
                    "flex items-center justify-center",
                    isCollapsed ? "w-10 h-10" : "mr-3 flex-shrink-0",
                    // When collapsed, no color change for active state
                    isCollapsed 
                      ? 'text-zinc-600 dark:text-zinc-400'
                      : activeRoute(route.path.toLowerCase(), route.isSessionsMenu)
                        ? 'font-semibold text-white dark:text-white'
                        : 'text-zinc-600 dark:text-zinc-400'
                  )}
                >
                  {route.icon}
                </div>
                {!isCollapsed && (
                  <p
                    className={cn(
                      "text-sm",
                      activeRoute(route.path.toLowerCase(), route.isSessionsMenu)
                        ? 'font-semibold text-white dark:text-white'
                        : 'font-medium text-zinc-600 dark:text-zinc-400'
                    )}
                  >
                    {route.name}
                  </p>
                )}
              </div>
            </NavLink>
          </div>
        );

        return (
          <div key={key}>
            {isCollapsed ? (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    {linkContent}
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    <p>{route.name}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              linkContent
            )}
          </div>
        );
      }
    });
  }, [activeRoute, currentSessionId, pathname]); // Memoize createLinks
  
  // Memoize the links result to prevent recreation on every render
  const links = useMemo(() => createLinks(routes), [createLinks, routes]);
  
  //  BRAND
  return <>{links}</>;
}

export default SidebarLinks;
