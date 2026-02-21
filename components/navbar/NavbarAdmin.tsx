'use client';

/* eslint-disable */
import AdminNavbarLinks from './NavbarLinksAdmin';
import NavLink from '@/components/link/NavLink';
import { usePathname, useRouter } from 'next/navigation';
import { useContext, useState, useEffect } from 'react';
import { OpenContext, SidebarCollapsedContext, AgentContext, UserContext } from '@/contexts/layout';
import { Bars3Icon, SparklesIcon, Cog6ToothIcon, ArrowLeftIcon, RocketLaunchIcon } from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import ModelSelector from './ModelSelector';
import FileSearchSelector from '@/components/dashboard/ai-chat/FileSearchSelector';
import * as HeroIcons from '@heroicons/react/24/outline';
import Image from 'next/image';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// Map pathnames to readable page titles
const getPageTitle = (pathname: string | null): string => {
  if (!pathname) return 'Dashboard';

  // Remove query parameters
  const path = pathname.split('?')[0];

  // Map common routes to titles
  const routeMap: Record<string, string> = {
    '/': 'Dashboard',
    '/dashboard': 'Dashboard',
    '/dashboard/main': 'Dashboard',
    '/settings': 'Settings',
    '/ai-chat': 'AI Chat',
    '/agents': 'Agents',
    '/agents/create': 'Create Agent',
    '/agents/[id]': 'Agent Details',
  };

  // Check exact matches first
  if (routeMap[path]) {
    return routeMap[path];
  }

  // Check dynamic routes
  if (path.startsWith('/agents/')) {
    const agentId = path.split('/agents/')[1];
    if (agentId && agentId !== 'create') {
      return 'Agent Details';
    }
  }

  if (path.startsWith('/settings')) {
    return 'Settings';
  }

  if (path.startsWith('/ai-chat')) {
    return 'AI Chat';
  }

  // Extract the last segment of the path and capitalize it
  const segments = path.split('/').filter(Boolean);
  if (segments.length > 0) {
    const lastSegment = segments[segments.length - 1];
    // Convert kebab-case or snake_case to Title Case
    return lastSegment
      .split(/[-_]/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  return 'Dashboard';
};

// Helper function to get agent icon component
function getAgentIcon(iconName: string | null | undefined) {
  if (!iconName || typeof iconName !== 'string') {
    return SparklesIcon;
  }
  try {
    const IconComponent = (HeroIcons as any)[iconName];
    if (IconComponent && (typeof IconComponent === 'function' || (typeof IconComponent === 'object' && IconComponent !== null))) {
      return IconComponent;
    }
  } catch (error) {
    // Ignore errors
  }
  return SparklesIcon;
}

// Helper function to format model name for display
function formatModelName(modelId: string): string {
  const modelName = modelId.includes('/') ? modelId.split('/')[1] : modelId;
  if (modelName === 'gemini-3-flash-preview') {
    return 'Gemini 3 Flash (Preview)';
  }
  return modelName
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Provider Logo Component
const ProviderLogo = ({ providerKey, className = "h-3 w-3" }: { providerKey: string; className?: string }) => {
  const normalizedKey = providerKey.toLowerCase();
  const sizeMatch = className.match(/h-(\d+)/);
  const size = sizeMatch ? parseInt(sizeMatch[1]) * 4 : 12;

  if (normalizedKey === 'openai') {
    return (
      <Image
        src="/img/openai.svg"
        alt="OpenAI"
        width={size}
        height={size}
        className={`${className} dark:invert dark:brightness-200`}
        style={{ flexShrink: 0 }}
      />
    );
  } else if (normalizedKey === 'gemini' || normalizedKey === 'google') {
    return (
      <Image
        src="/img/gemini-color.svg"
        alt="Gemini"
        width={size}
        height={size}
        className={className}
        style={{ flexShrink: 0 }}
      />
    );
  } else if (normalizedKey === 'meta' || normalizedKey === 'llama') {
    return (
      <Image
        src="/img/meta-color.svg"
        alt="Meta/Llama"
        width={size}
        height={size}
        className={className}
        style={{ flexShrink: 0 }}
      />
    );
  }
  return <SparklesIcon className={className} />;
};

import type { ClinicalAgentNavActions } from '@/contexts/layout';

export default function AdminNavbar(props: {
  brandText: string;
  clinicalAgentNavActions?: ClinicalAgentNavActions | null;
  [x: string]: any;
}) {
  const pathname = usePathname();
  const pageTitle = getPageTitle(pathname);
  const { brandText, clinicalAgentNavActions } = props;
  const router = useRouter();
  const openContext = useContext(OpenContext);
  const { open, setOpen } = openContext || { open: false, setOpen: () => { } };
  const agentContext = useContext(AgentContext);
  const agentInfo = agentContext?.agent;
  const fileSearchProps = agentContext?.fileSearchProps;
  const user = useContext(UserContext);

  // Sidebar context for dynamic width adjustment
  const sidebarContext = useContext(SidebarCollapsedContext);

  // Get isCollapsed from context, with localStorage fallback
  // Initialize with false for SSR, update after mount
  const [localIsCollapsed, setLocalIsCollapsed] = useState(false);

  // Listen for localStorage changes (when sidebar is toggled)
  useEffect(() => {
    // Read initial value from localStorage after mount
    const saved = localStorage.getItem('sidebar_collapsed');
    setLocalIsCollapsed(saved === 'true');

    const handleStorageChange = () => {
      const saved = localStorage.getItem('sidebar_collapsed');
      setLocalIsCollapsed(saved === 'true');
    };

    const handleSidebarToggle = () => {
      const saved = localStorage.getItem('sidebar_collapsed');
      setLocalIsCollapsed(saved === 'true');
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('sidebarToggle', handleSidebarToggle);

    // Poll localStorage every 100ms as a fallback
    const interval = setInterval(() => {
      const saved = localStorage.getItem('sidebar_collapsed');
      const newValue = saved === 'true';
      setLocalIsCollapsed(prev => prev !== newValue ? newValue : prev);
    }, 100);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('sidebarToggle', handleSidebarToggle);
      clearInterval(interval);
    };
  }, []);

  // Use context value if available, otherwise use local state
  const isCollapsed = sidebarContext?.isCollapsed ?? localIsCollapsed;

  // Detect if we're on xl screen (1280px+) for sidebar-aware positioning
  // Initialize with false for SSR, update after mount
  const [isXlScreen, setIsXlScreen] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsXlScreen(window.innerWidth >= 1280);
    };

    // Check initial size after mount
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  const isClinicalAgentPage = pathname === '/dashboard/clinical-agents/new' || (pathname?.startsWith('/dashboard/clinical-agents/') && pathname?.endsWith('/edit'));

  // Calculate navbar position and width based on sidebar state
  // Sidebar: collapsed = 64px, expanded = 300px
  // On clinical agent page: no gap (left = 64/300, right = 0); else add spacing
  const navbarStyle = isXlScreen ? {
    left: isClinicalAgentPage ? (isCollapsed ? '64px' : '300px') : (isCollapsed ? '98px' : '338px'),
    right: isClinicalAgentPage ? 0 : 18,
  } : {};

  return (
    <nav
      className={`fixed top-3 z-10 flex flex-row items-center justify-between rounded-lg bg-white/30 py-2.5 backdrop-blur-xl transition-all dark:bg-transparent md:top-4 md:p-2 xl:top-[20px] ${!isXlScreen ? 'right-3 w-[calc(100vw_-_24px)] max-w-[calc(100vw_-_24px)] md:right-[30px] md:w-[calc(100vw_-_8%)] md:max-w-none lg:w-[calc(100vw_-_6%)]' : ''}`}
      style={navbarStyle}
    >
      <div className="ml-[6px] flex items-center gap-2 md:gap-3 relative flex-1 min-w-0">
        {/* Mobile Menu Button */}
        <button
          onClick={() => setOpen(!open)}
          className="xl:hidden flex items-center justify-center h-12 w-12 md:h-11 md:w-11 flex-shrink-0 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors p-0 touch-manipulation"
          aria-label="Toggle menu"
        >
          <Bars3Icon className="h-7 w-7 md:h-6 md:w-6 text-zinc-600 dark:text-zinc-400 stroke-[1.5]" />
        </button>

        {/* Back button - clinical agent create/edit (left of title) */}
        {clinicalAgentNavActions && (
          <Button
            variant="ghost"
            size="icon"
            onClick={clinicalAgentNavActions.onBack}
            className="hidden md:flex h-8 w-8 shrink-0 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Voltar"
          >
            <ArrowLeftIcon className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
          </Button>
        )}

        {/* Page title (brand) - hidden on dashboard home (page has its own "Dashboard Executivo") */}
        {brandText ? (
          <h1 className="hidden md:block text-base font-semibold text-zinc-900 dark:text-white truncate min-w-0 max-w-[240px] xl:max-w-[320px]">
            {brandText}
          </h1>
        ) : null}

        {/* Model Selector - Show on AI Chat and Agent pages */}
        {(pathname?.startsWith('/ai-chat') || pathname?.startsWith('/agents/')) && (
          <div className="relative flex-shrink-0">
            <ModelSelector />
          </div>
        )}

        {/* Breadcrumb - Disabled for now, may be used in the future */}
        {/* {!pathname?.startsWith('/ai-chat') && !pathname?.startsWith('/agents/') && (
          <div className="h-6 md:mb-2 md:w-[224px] md:pt-1">
            <a
              className="hidden text-xs font-normal text-zinc-950 hover:underline dark:text-white dark:hover:text-white md:inline"
              href=""
            >
              Pages
              <span className="mx-1 text-xs text-zinc-950 hover:text-zinc-950 dark:text-white">
                {' '}
                /{' '}
              </span>
            </a>
            <NavLink
              className="text-xs font-normal text-zinc-950 hover:underline dark:text-white dark:hover:text-white"
              href="#"
            >
              {pageTitle || brandText}
            </NavLink>
          </div>
        )} */}
      </div>
      <div className="ml-auto flex items-center gap-2 md:gap-3 flex-shrink-0">
        {/* Agent Info - Show on Agent pages when agent info is available */}
        {pathname?.startsWith('/agents/') && agentInfo && (
          <div className="hidden md:flex items-center gap-2 min-w-0 flex-shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-transparent dark:border-zinc-800 flex-shrink-0">
              {(() => {
                const AgentIcon = getAgentIcon(agentInfo.icon);
                return (
                  <AgentIcon className="h-4 w-4 text-zinc-900 dark:text-zinc-100" />
                );
              })()}
            </div>
            <div className="min-w-0 flex-shrink">
              <h1 className="text-sm font-semibold text-zinc-950 dark:text-white truncate max-w-[120px] md:max-w-[180px]">
                {agentInfo.name}
              </h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <ProviderLogo providerKey={agentInfo.model.includes('/') ? agentInfo.model.split('/')[0] : ''} className="h-2.5 w-2.5" />
                <span className="text-xs text-zinc-600 dark:text-zinc-400 truncate max-w-[100px] md:max-w-[150px]">
                  {formatModelName(agentInfo.model)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* File Search Selector - Show on Agent pages when RAG is enabled */}
        {pathname?.startsWith('/agents/') && agentInfo?.use_file_search && fileSearchProps && (
          <div className="hidden md:block flex-shrink-0">
            <FileSearchSelector
              selectedStoreIds={fileSearchProps.selectedStoreIds}
              selectedFileIds={fileSearchProps.selectedFileIds}
              onStoreSelectionChange={fileSearchProps.onStoreSelectionChange}
              onFileSelectionChange={fileSearchProps.onFileSelectionChange}
              enabled={agentInfo.use_file_search || false}
            />
          </div>
        )}

        {/* Revisar e criar - clinical agent create/edit */}
        {clinicalAgentNavActions && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={clinicalAgentNavActions.onRevisar}
            disabled={clinicalAgentNavActions.isRevisarDisabled}
            className="hidden md:inline-flex border-zinc-300 dark:border-zinc-600 shrink-0"
          >
            <RocketLaunchIcon className="h-4 w-4 mr-1.5" />
            Revisar e criar
          </Button>
        )}

        {/* Config Menu - Show on Agent pages when agent is owned by user */}
        {pathname?.startsWith('/agents/') && agentInfo && agentInfo.user_id && user && agentInfo.user_id === user.id && agentContext?.configActions && (
          <div className="hidden md:block flex-shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                >
                  <Cog6ToothIcon className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                <DropdownMenuItem
                  onClick={agentContext.configActions.onConfigToggle}
                  className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                >
                  <span className="text-sm">Ver Configurações</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={agentContext.configActions.onEdit}
                  className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                >
                  <span className="text-sm">Editar Agente</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={agentContext.configActions.onDelete}
                  className="text-red-600 dark:text-red-400 focus:bg-red-50 dark:focus:bg-red-950/20 cursor-pointer"
                >
                  <span className="text-sm">Deletar Agente</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        <div className="w-[154px] min-w-max flex-shrink-0 md:w-[unset]">
          <AdminNavbarLinks />
        </div>
      </div>
    </nav>
  );
}
