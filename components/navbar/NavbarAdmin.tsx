'use client';

/* eslint-disable */
import AdminNavbarLinks from './NavbarLinksAdmin';
import NavLink from '@/components/link/NavLink';
import { usePathname } from 'next/navigation';
import { useContext, useState, useEffect } from 'react';
import { OpenContext, SidebarCollapsedContext } from '@/contexts/layout';
import { HiOutlineBars3 } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import ModelSelector from './ModelSelector';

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

export default function AdminNavbar(props: {
  brandText: string;
  [x: string]: any;
}) {
  const pathname = usePathname();
  const pageTitle = getPageTitle(pathname);
  const { brandText } = props;
  const openContext = useContext(OpenContext);
  const { open, setOpen } = openContext || { open: false, setOpen: () => {} };
  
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
  
  // Calculate navbar position and width based on sidebar state
  // Sidebar: collapsed = 64px, expanded = 300px
  // Add spacing: collapsed = 64px + 34px = 98px, expanded = 300px + 38px = 338px
  const navbarStyle = isXlScreen ? {
    left: isCollapsed ? '98px' : '338px',
    right: '18px'
  } : {};

  return (
    <nav
      className={`fixed top-3 z-[0] flex flex-row items-center justify-between rounded-lg bg-white/30 py-2.5 backdrop-blur-xl transition-all dark:bg-transparent md:top-4 md:p-2 xl:top-[20px] ${!isXlScreen ? 'right-3 w-[calc(100vw_-_24px)] max-w-[calc(100vw_-_24px)] md:right-[30px] md:w-[calc(100vw_-_8%)] md:max-w-none lg:w-[calc(100vw_-_6%)]' : ''}`}
      style={navbarStyle}
    >
      <div className="ml-[6px] flex items-center gap-3 relative">
        {/* Mobile Menu Button */}
        <button
          onClick={() => setOpen(!open)}
          className="xl:hidden flex items-center justify-center h-12 w-12 md:h-11 md:w-11 flex-shrink-0 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors p-0 touch-manipulation"
          aria-label="Toggle menu"
        >
          <HiOutlineBars3 className="h-7 w-7 md:h-6 md:w-6 text-zinc-600 dark:text-zinc-400 stroke-[1.5]" />
        </button>
        
        {/* Model Selector - Show on AI Chat and Agent pages */}
        {(pathname?.startsWith('/ai-chat') || pathname?.startsWith('/agents/')) && (
          <div className="relative">
            <ModelSelector />
          </div>
        )}
        
        {/* Breadcrumb - Hide on AI Chat page */}
        {!pathname?.startsWith('/ai-chat') && !pathname?.startsWith('/agents/') && (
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
        )}
      </div>
      <div className="ml-auto w-[154px] min-w-max flex-shrink-0 md:w-[unset]">
        <AdminNavbarLinks />
      </div>
    </nav>
  );
}
