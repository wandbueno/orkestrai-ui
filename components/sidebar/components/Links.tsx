'use client';

/* eslint-disable */
import NavLink from '@/components/link/NavLink';
import { IRoute } from '@/types/types';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { PropsWithChildren, useCallback, useState, useEffect, useRef, useMemo } from 'react';
import { apiClient, SessionInfo, ConversationHistory } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import { ChevronDownIcon, ChevronRightIcon, EllipsisHorizontalIcon, PencilIcon, TrashIcon, CheckIcon, XMarkIcon } from '@heroicons/react/24/outline';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { UserDetailsContext } from '@/contexts/layout';
import { OpenContext } from '@/contexts/layout';
import { useContext } from 'react';

// Session Actions Menu Component
interface SessionActionsMenuProps {
  sessionId: string;
  sessionTitle: string;
  onRename: () => void;
  onDelete: () => void;
}

const SessionActionsMenu: React.FC<SessionActionsMenuProps> = ({
  sessionId,
  sessionTitle,
  onRename,
  onDelete,
}) => {
  const handleRenameClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRename();
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  const handleTriggerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        asChild
      >
        <button
          type="button"
          className="opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 flex-shrink-0 ml-2 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600 focus:ring-offset-1"
          onClick={handleTriggerClick}
          aria-label={`Ações da sessão ${sessionTitle}`}
          aria-haspopup="true"
        >
          <EllipsisHorizontalIcon className="h-3.5 w-3.5 text-zinc-600 dark:text-zinc-300" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={4}
        alignOffset={0}
        className="w-40 !bg-white dark:!bg-zinc-900 !border !border-zinc-200 dark:!border-zinc-800 !shadow-lg z-[9999]"
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <DropdownMenuItem
          onSelect={(e) => {
            e.preventDefault();
            handleRenameClick(e as unknown as React.MouseEvent);
          }}
          className="cursor-pointer !text-zinc-900 dark:!text-zinc-100 hover:!bg-zinc-100 dark:hover:!bg-zinc-800 focus:!bg-zinc-100 dark:focus:!bg-zinc-800 focus:!text-zinc-900 dark:focus:!text-zinc-100"
        >
          <PencilIcon className="h-4 w-4 mr-2 !text-zinc-600 dark:!text-zinc-400 flex-shrink-0" />
          <span className="!text-zinc-900 dark:!text-zinc-100">Renomear</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={(e) => {
            e.preventDefault();
            handleDeleteClick(e as unknown as React.MouseEvent);
          }}
          className="cursor-pointer !text-red-600 dark:!text-red-400 hover:!bg-red-50 dark:hover:!bg-red-900/20 focus:!bg-red-50 dark:focus:!bg-red-900/20 focus:!text-red-600 dark:focus:!text-red-400"
        >
          <TrashIcon className="h-4 w-4 mr-2 !text-red-600 dark:!text-red-400 flex-shrink-0" />
          <span className="!text-red-600 dark:!text-red-400">Deletar</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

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

// Cache key for localStorage
const SESSIONS_CACHE_KEY = 'orkestrai_sessions_cache';
const SESSIONS_CACHE_TIMESTAMP_KEY = 'orkestrai_sessions_cache_timestamp';
const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes cache expiry

// Helper functions for cache management
const getCachedSessions = (): Array<{
  id: string;
  title: string;
  lastActivity?: string | null;
  dateLabel?: string;
}> | null => {
  if (typeof window === 'undefined') return null;

  try {
    const cached = localStorage.getItem(SESSIONS_CACHE_KEY);
    const timestamp = localStorage.getItem(SESSIONS_CACHE_TIMESTAMP_KEY);

    if (!cached || !timestamp) return null;

    const cacheAge = Date.now() - parseInt(timestamp, 10);
    if (cacheAge > CACHE_EXPIRY_MS) {
      // Cache expired, clear it
      localStorage.removeItem(SESSIONS_CACHE_KEY);
      localStorage.removeItem(SESSIONS_CACHE_TIMESTAMP_KEY);
      return null;
    }

    return JSON.parse(cached);
  } catch (e) {
    return null;
  }
};

const setCachedSessions = (sessions: Array<{
  id: string;
  title: string;
  lastActivity?: string | null;
  dateLabel?: string;
}>): void => {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(SESSIONS_CACHE_KEY, JSON.stringify(sessions));
    localStorage.setItem(SESSIONS_CACHE_TIMESTAMP_KEY, Date.now().toString());
  } catch (e) {
    // Ignore errors (e.g., quota exceeded)
  }
};

const invalidateSessionsCache = (): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SESSIONS_CACHE_KEY);
  localStorage.removeItem(SESSIONS_CACHE_TIMESTAMP_KEY);
};

// Export for use in other components (e.g., logout)
export { invalidateSessionsCache };

export function SidebarLinks(props: SidebarLinksProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const userDetails = useContext(UserDetailsContext);

  const { routes, isCollapsed = false } = props;

  // Close sidebar on mobile when navigating
  const openCtx = useContext(OpenContext);
  const closeMobileMenu = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1280) {
      openCtx?.setOpen(false);
    }
  };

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
    // Start closed - will open if there's a session in URL or if sessions are loaded
    const [isOpen, setIsOpen] = useState(false);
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
    const [isMobile, setIsMobile] = useState<boolean>(
      () => typeof window !== 'undefined' ? window.innerWidth < 768 : false
    );

    useEffect(() => {
      const checkMobile = () => setIsMobile(window.innerWidth < 768);
      window.addEventListener('resize', checkMobile);
      return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const limit = isMobile ? 5 : 7;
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

    // Auto-open/close menu based on sessions availability
    useEffect(() => {
      // If we've loaded sessions and there are sessions, open the menu
      if (hasLoaded && sessions.length > 0) {
        setIsOpen(true);
      }
      // If we've loaded sessions and there are none, and no active session, close the menu
      else if (hasLoaded && sessions.length === 0 && !currentSessionId && !loading) {
        setIsOpen(false);
      }
    }, [hasLoaded, sessions.length, currentSessionId, loading]);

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

    const loadSessions = async (reset: boolean = false, useCache: boolean = true) => {
      // Prevent concurrent requests using global ref
      if (isLoadingRef.current) {
        return;
      }

      // If reset and we have cached sessions, load from cache first (instant display)
      if (reset && useCache) {
        const cachedSessions = getCachedSessions();
        if (cachedSessions && cachedSessions.length > 0) {
          setSessions(cachedSessions);
          setHasLoaded(true);
          // Continue to load fresh data in background
        }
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
      // But allow if we're loading from cache (useCache = false means force refresh)
      if (reset && hasLoaded && !loading && hasInitialLoadAttemptedRef.current && useCache) {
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
            // Clear cache if no sessions
            invalidateSessionsCache();
          }
          setHasMore(false);
          return;
        }

        // Convert ranked sessions to the format we need
        const sessionsWithInfo = rankedSessions.map((session) => {
          // Use title from backend (should be from first message)
          let rawTitle = session.title;
          // Only use 'Nova conversa' if title is truly empty
          if (!rawTitle || rawTitle.trim() === '') {
            rawTitle = 'Nova conversa';
          }
          // Capitalize first letter
          const title = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);

          // CRITICAL: Use session_id (UUID) instead of id (numeric database ID)
          // The session_id is the UUID used in URLs and should be used throughout the frontend
          return {
            id: session.session_id,  // Use UUID, not numeric ID
            title: title.length > 40 ? title.substring(0, 40) + '...' : title,
            lastActivity: session.last_activity,
            dateLabel: getDateLabel(session.last_activity),
          };
        });

        // Sessions are already sorted by last_activity from the API
        if (reset) {
          setSessions(sessionsWithInfo);
          setHasLoaded(true);
          // Save to cache
          setCachedSessions(sessionsWithInfo);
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
            // Update cache with combined list
            setCachedSessions(combined);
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
      // Try to load from cache first
      const cachedSessions = getCachedSessions();
      if (cachedSessions && cachedSessions.length > 0) {
        setSessions(cachedSessions.slice(0, limit));
        setHasLoaded(true);
      }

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
            loadSessions(true, true); // Load with cache
          }
        }, 100);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Only run once on mount

    // Check for token availability periodically to handle login after component mount
    // This ensures sessions load when user logs in even if component was already mounted
    useEffect(() => {
      const checkTokenAndLoad = async () => {
        // CRITICAL: Don't sync token if we're on signin page with cleared=true (after logout)
        if (typeof window !== 'undefined') {
          const urlParams = new URLSearchParams(window.location.search);
          if (urlParams.get('cleared') === 'true' || window.location.pathname === '/signin') {
            if (process.env.NODE_ENV === 'development') console.debug('[Links] Skipping token sync - on signin page');
            return;
          }
        }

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
                    // Double-check: if we're on signin page, don't restore token
                    if (typeof window !== 'undefined') {
                      const urlParams = new URLSearchParams(window.location.search);
                      if (urlParams.get('cleared') === 'true' || window.location.pathname === '/signin') {
                        return;
                      }
                    }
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
            loadSessions(true, true); // Load with cache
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
          loadSessions(true, true); // Load with cache
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    // Debounce ref to prevent multiple rapid calls
    const newSessionDebounceRef = useRef<NodeJS.Timeout | null>(null);
    const pendingSessionIdsRef = useRef<Set<string>>(new Set());

    // Function to add new session locally without full reload
    const addNewSessionLocally = async (sessionId: string) => {
      // Validate UUID format (basic check)
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(sessionId)) {
        if (process.env.NODE_ENV === 'development') console.warn(`Invalid session ID format: ${sessionId}`);
        return;
      }

      // Check if session already exists in state
      if (sessions.some(s => s.id === sessionId)) {
        // Session exists, but might need title update - continue to fetch title
        // Don't return early, allow title refresh
      } else {
        // Add session immediately with placeholder title
        const tempSession = {
          id: sessionId,
          title: 'Carregando...',
          lastActivity: new Date().toISOString(),
          dateLabel: 'Agora'
        };

        // Update state
        setSessions(prev => {
          // Check again to avoid duplicates
          if (prev.some(s => s.id === sessionId)) {
            return prev;
          }
          return [tempSession, ...prev];
        });

        // Also add to cache immediately
        const currentCached = getCachedSessions() || [];
        if (!currentCached.some(s => s.id === sessionId)) {
          setCachedSessions([tempSession, ...currentCached]);
        }
      }

      // Fetch title from backend
      try {
        // Wait a moment for backend to save (increased delay for agent sessions)
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Try to get session info with title - retry up to 3 times
        let sessionInfo: any = null;
        let title: string | null = null;

        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            sessionInfo = await apiClient.get<{
              session_id: string;
              message_count: number;
              last_activity?: string | null;
              title?: string | null;
            }>(`/api/conversations/sessions/${sessionId}/info`);

            title = sessionInfo.title;

            // If we have a valid title, break
            if (title && title.trim() !== '' && title !== 'Nova conversa') {
              break;
            }

            // If no title yet, wait a bit more and try again
            if (attempt < 2) {
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
          } catch (e) {
            // If error, wait and retry
            if (attempt < 2) {
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
          }
        }

        // If still no title, get from first message
        if (!title || title.trim() === '' || title === 'Nova conversa') {
          try {
            const history: ConversationHistory = await apiClient.get(
              `/api/conversations/sessions/${sessionId}?limit=1`
            );
            const firstUserMessage = history.messages.find((m) => m.role === 'user');
            if (firstUserMessage?.content) {
              title = firstUserMessage.content.trim().substring(0, 50);
            }
          } catch (e) {
            // Ignore
          }
        }

        // Fallback
        if (!title || title.trim() === '') {
          title = 'Nova conversa';
        }

        // Format title
        const formattedTitle = title.charAt(0).toUpperCase() + title.slice(1);
        const displayTitle = formattedTitle.length > 40 ? formattedTitle.substring(0, 40) + '...' : formattedTitle;

        // Update session in list and cache
        const updatedSession = {
          id: sessionId,
          title: displayTitle,
          lastActivity: sessionInfo.last_activity || new Date().toISOString(),
          dateLabel: getDateLabel(sessionInfo.last_activity || null)
        };

        // Update state
        setSessions(prev => {
          const existingIndex = prev.findIndex(s => s.id === sessionId);
          let updated: typeof prev;

          if (existingIndex >= 0) {
            // Update existing session
            updated = prev.map(s =>
              s.id === sessionId ? updatedSession : s
            );
          } else {
            // Add new session at the beginning
            updated = [updatedSession, ...prev];
          }

          // Sort by lastActivity (most recent first)
          return updated.sort((a, b) => {
            if (!a.lastActivity && !b.lastActivity) return 0;
            if (!a.lastActivity) return 1;
            if (!b.lastActivity) return -1;
            return new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime();
          });
        });

        // Update cache - ensure session is added/updated in cache
        const currentCached = getCachedSessions() || [];
        const cachedIndex = currentCached.findIndex(s => s.id === sessionId);

        let updatedCache: typeof currentCached;
        if (cachedIndex >= 0) {
          // Update existing session in cache
          updatedCache = currentCached.map(s =>
            s.id === sessionId ? updatedSession : s
          );
        } else {
          // Add new session to cache
          updatedCache = [updatedSession, ...currentCached];
        }

        // Sort cache by lastActivity
        updatedCache.sort((a, b) => {
          if (!a.lastActivity && !b.lastActivity) return 0;
          if (!a.lastActivity) return 1;
          if (!b.lastActivity) return -1;
          return new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime();
        });

        setCachedSessions(updatedCache);
      } catch (error) {
        // If error, update to fallback title
        const fallbackSession = {
          id: sessionId,
          title: 'Nova conversa',
          lastActivity: new Date().toISOString(),
          dateLabel: getDateLabel(new Date().toISOString())
        };

        setSessions(prev => {
          const existingIndex = prev.findIndex(s => s.id === sessionId);
          let updated: typeof prev;

          if (existingIndex >= 0) {
            // Update existing session with fallback title
            updated = prev.map(s =>
              s.id === sessionId
                ? { ...s, title: 'Nova conversa' }
                : s
            );
          } else {
            // Add new session with fallback title
            updated = [fallbackSession, ...prev];
          }

          // Sort by lastActivity
          updated.sort((a, b) => {
            if (!a.lastActivity && !b.lastActivity) return 0;
            if (!a.lastActivity) return 1;
            if (!b.lastActivity) return -1;
            return new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime();
          });

          return updated;
        });

        // Update cache with fallback session
        const currentCached = getCachedSessions() || [];
        const cachedIndex = currentCached.findIndex(s => s.id === sessionId);

        let updatedCache: typeof currentCached;
        if (cachedIndex >= 0) {
          updatedCache = currentCached.map(s =>
            s.id === sessionId ? fallbackSession : s
          );
        } else {
          updatedCache = [fallbackSession, ...currentCached];
        }

        updatedCache.sort((a, b) => {
          if (!a.lastActivity && !b.lastActivity) return 0;
          if (!a.lastActivity) return 1;
          if (!b.lastActivity) return -1;
          return new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime();
        });

        setCachedSessions(updatedCache);

        if (!hasLoaded) {
          setHasLoaded(true);
        }
      }
    };

    // Listen for new session creation events
    useEffect(() => {
      const handleNewSession = (event: Event) => {
        const customEvent = event as CustomEvent<{ sessionId: string }>;
        const sessionId = customEvent.detail?.sessionId;

        if (!sessionId) return;

        // Open menu if not already open
        setIsOpen(true);

        // Add to pending set
        pendingSessionIdsRef.current.add(sessionId);

        // Clear existing debounce
        if (newSessionDebounceRef.current) {
          clearTimeout(newSessionDebounceRef.current);
        }

        // Debounce: wait a bit to collect multiple events, then process all at once
        newSessionDebounceRef.current = setTimeout(() => {
          const pendingIds = Array.from(pendingSessionIdsRef.current);
          pendingSessionIdsRef.current.clear();

          // Process all pending sessions
          pendingIds.forEach(id => {
            addNewSessionLocally(id);
          });
        }, 300); // 300ms debounce
      };

      window.addEventListener('newSessionCreated', handleNewSession);
      return () => {
        window.removeEventListener('newSessionCreated', handleNewSession);
        if (newSessionDebounceRef.current) {
          clearTimeout(newSessionDebounceRef.current);
        }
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
          closeMobileMenu();
          router.push(`/agents/${sessionInfo.agent_id}?session=${sessionId}`);
        } else {
          // Otherwise, redirect to general chat page
          closeMobileMenu();
          router.push(`/ai-chat?session=${sessionId}`);
        }
      } catch (error) {
        // Fallback to general chat page on error
        closeMobileMenu();
        router.push(`/ai-chat?session=${sessionId}`);
      }
    };

    // Handle delete session
    const handleDeleteSession = async (sessionId: string) => {
      try {
        await apiClient.delete(`/api/conversations/sessions/${sessionId}`);

        // Remove from local state
        setSessions(prev => {
          return prev.filter(s => s.id !== sessionId);
        });

        // Update cache - remove deleted session
        const currentCached = getCachedSessions() || [];
        const filteredCache = currentCached.filter(s => s.id !== sessionId);
        setCachedSessions(filteredCache);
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
        setSessions(prev => {
          const updated = prev.map(s =>
            s.id === sessionId
              ? { ...s, title: displayTitle }
              : s
          );
          // Update cache
          setCachedSessions(updated);
          return updated;
        });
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
          "flex items-center rounded-xl font-medium transition-all duration-300 cursor-pointer",
          isCollapsed ? "justify-center px-2 py-3" : "w-full px-4 py-3 justify-between",
          isChatsRouteActive
            ? 'bg-zinc-950 dark:bg-white font-semibold text-white dark:text-zinc-950 hover:bg-zinc-900 dark:hover:bg-zinc-100'
            : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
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
                  <ChevronDownIcon className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                ) : (
                  <ChevronRightIcon className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );

    // Hide Chats menu completely when sidebar is collapsed
    if (isCollapsed) {
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div
                onClick={() => router.push('/ai-chat')}
                className={cn(
                  "flex items-center justify-center mx-auto w-10 h-10 rounded-xl transition-all duration-300 cursor-pointer",
                  "hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                )}
              >
                {route.icon}
              </div>
            </TooltipTrigger>
            <TooltipContent side="right" className="bg-zinc-950 text-white dark:bg-zinc-800 dark:text-zinc-400 border-zinc-950 dark:border-zinc-800">
              <p>{route.name}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    return (
      <div>
        {menuContent}
        {isOpen && (
          <div className="ml-6 border-l border-zinc-200 dark:border-zinc-800 flex flex-col">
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
                            className={`group relative cursor-pointer rounded-lg py-1.5 pl-2 ${isEditing ? 'pr-2' : 'pr-4'} text-xs mb-0.5 ml-2 flex items-center ${isEditing ? '' : 'justify-between'} ${isActive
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
                                  <CheckIcon className="h-4 w-4 text-green-600 dark:text-green-400" />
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
                                  <XMarkIcon className="h-4 w-4 text-red-600 dark:text-red-400" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className={`truncate font-medium flex-1 ${isActive
                                  ? 'text-zinc-950 dark:text-white'
                                  : 'text-zinc-600 dark:text-zinc-400'
                                  }`}>
                                  {session.title}
                                </div>
                                <SessionActionsMenu
                                  sessionId={session.id}
                                  sessionTitle={session.title}
                                  onRename={() => startEditing(session.id, session.title)}
                                  onDelete={() => handleDeleteSession(session.id)}
                                />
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
      // Filter routes based on role
      if (route.role && userDetails?.role !== route.role) {
        return null;
      }

      if (route.disabled) {
        return (
          <li key={key} className="w-full list-none">
            <div
              className={cn(
                "flex items-center rounded-xl font-medium transition-all duration-300 cursor-not-allowed",
                isCollapsed ? "justify-center mx-auto w-10 h-10 hover:bg-zinc-100 dark:hover:bg-zinc-800" : "w-full px-4 py-3"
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
          </li>
        );
      } else if (route.isSessionsMenu) {
        // Special handling for sessions menu
        return (
          <li key={key} className="w-full list-none">
            <CollapsibleSessionsMenu route={route} />
          </li>
        );
      } else {
        const linkContent = (
          <NavLink
            href={route.layout ? route.layout + route.path : route.path}
            key={key}
            className={cn(
              "flex items-center rounded-xl font-medium transition-all duration-300 cursor-pointer",
              isCollapsed
                ? "justify-center mx-auto w-10 h-10 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                : "w-full px-4 py-3",
              // Only show background when expanded and active
              !isCollapsed && activeRoute(route.path.toLowerCase(), route.isSessionsMenu)
                ? 'bg-zinc-950 dark:bg-zinc-700 font-semibold text-white dark:text-white hover:bg-zinc-900 dark:hover:bg-zinc-600'
                : !isCollapsed
                  ? 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  : 'text-zinc-600 dark:text-zinc-400'
            )}
            styles={{ width: '100%' }}
            onClick={closeMobileMenu}
          >
            <div className={cn(
              "flex items-center",
              isCollapsed ? "justify-center" : "w-full justify-start"
            )}>
              <div
                className={cn(
                  "flex items-center justify-center",
                  isCollapsed ? "w-10 h-10" : "mr-3 flex-shrink-0",
                  // When collapsed, check active state for color
                  isCollapsed
                    ? activeRoute(route.path.toLowerCase(), route.isSessionsMenu)
                      ? 'text-zinc-950 dark:text-white'
                      : 'text-zinc-600 dark:text-zinc-400'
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
                    "text-sm flex-1",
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
        );

        return (
          <li key={key} className="w-full list-none">
            {isCollapsed ? (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    {linkContent}
                  </TooltipTrigger>
                  <TooltipContent side="right" className="bg-zinc-950 text-white dark:bg-zinc-800 dark:text-zinc-400 border-zinc-950 dark:border-zinc-800">
                    <p>{route.name}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              linkContent
            )}
          </li>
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
