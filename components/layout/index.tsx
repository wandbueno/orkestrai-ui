'use client';

import Navbar from '@/components/navbar/NavbarAdmin';
import { routes as defaultRoutes } from '@/components/routes';
import Sidebar from '@/components/sidebar/Sidebar';
import { Toaster } from '@/components/ui/sonner';
import { getActiveRoute } from '@/utils/navigation';
import { usePathname } from 'next/navigation';
import {
  OpenContext,
  UserContext,
  UserDetailsContext,
  SidebarCollapsedContext,
  AgentContext
} from '@/contexts/layout';
import React from 'react';

interface Props {
  children: React.ReactNode;
  title: string;
  description: string;
  user: any | null | undefined;
  userDetails: any | null | undefined;
  agentInfo?: {
    agent: {
      id: string;
      name: string;
      icon?: string | null;
      model: string;
      use_file_search?: boolean;
      user_id?: number;
    } | null;
    fileSearchProps: {
      selectedStoreIds: number[];
      selectedFileIds: number[];
      onStoreSelectionChange: (storeIds: number[]) => void;
      onFileSelectionChange: (fileIds: number[]) => void;
    } | null;
    configActions?: {
      onConfigToggle: () => void;
      onEdit: () => void;
      onDelete: () => void;
    } | null;
  };
  customRoutes?: any[];
}

const DashboardLayout: React.FC<Props> = (props: Props) => {
  const pathname = usePathname();
  const routes = props.customRoutes || defaultRoutes;
  // Sidebar starts closed on mobile by default
  const [open, setOpen] = React.useState(false);

  // Sidebar collapsed state - initialize as false to avoid hydration mismatch
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  // Load from localStorage only after mount to avoid hydration mismatch
  React.useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sidebar_collapsed');
      if (saved === 'true') {
        setIsCollapsed(true);
      }
    }
  }, []);

  // Save to localStorage when collapsed state changes (only after mount)
  React.useEffect(() => {
    if (mounted && typeof window !== 'undefined') {
      localStorage.setItem('sidebar_collapsed', isCollapsed.toString());
    }
  }, [isCollapsed, mounted]);

  // Hide footer on AI Chat page, Agent pages, Library page, and Files page
  const isChatPage = pathname?.includes('/ai-chat');
  const isAgentListPage = pathname === '/agents'; // List of agents page
  const isAgentPage = pathname?.includes('/agents/') && !pathname?.includes('/agents/new') && !pathname?.includes('/edit');
  const isNewAgentPage = pathname?.includes('/agents/new');
  const isEditAgentPage = pathname?.includes('/agents/') && pathname?.includes('/edit');
  const isLibraryPage = pathname?.includes('/library');
  const isFilesPage = pathname?.includes('/files');
  const isChatLikePage = isChatPage || isAgentPage; // Pages with chat-like layout
  const isScrollablePage = isLibraryPage || isFilesPage || isNewAgentPage || isEditAgentPage || isAgentListPage;

  return (
    <UserContext.Provider value={props.user}>
      <UserDetailsContext.Provider value={props.userDetails}>
        <OpenContext.Provider value={{ open, setOpen }}>
          <SidebarCollapsedContext.Provider value={{ isCollapsed, setIsCollapsed }}>
            <AgentContext.Provider value={props.agentInfo || { agent: null, fileSearchProps: null }}>
              <div className="dark:bg-background-900 flex h-full w-full bg-white">
                <Toaster />
                <Sidebar routes={routes} open={open} setOpen={setOpen} />
                <div className={`h-full w-full dark:bg-zinc-950 ${isScrollablePage ? 'overflow-y-auto' : 'overflow-hidden'}`}>
                  <main
                    className={`mx-2.5 flex-none transition-all duration-300 dark:bg-zinc-950 md:pr-2 ${isCollapsed ? 'xl:ml-[88px]' : 'xl:ml-[328px]'
                      }`}
                  >
                    <div className={`mx-auto ${isChatLikePage ? 'h-screen' : isScrollablePage ? 'min-h-screen' : ''} ${isChatLikePage ? 'px-2 pb-0 !pt-[70px] md:!pt-[80px]' : 'p-2 !pt-[90px] md:!pt-[118px]'} max-w-full ${isScrollablePage ? 'overflow-y-auto' : isChatLikePage ? 'overflow-hidden' : 'overflow-y-auto'
                      }`}>
                      {props.children}
                    </div>
                    <Navbar brandText={getActiveRoute(routes, pathname)} />
                  </main>
                </div>
              </div>
            </AgentContext.Provider>
          </SidebarCollapsedContext.Provider>
        </OpenContext.Provider>
      </UserDetailsContext.Provider>
    </UserContext.Provider>
  );
};

export default DashboardLayout;
