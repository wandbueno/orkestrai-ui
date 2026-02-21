'use client';

import Navbar from '@/components/navbar/NavbarAdmin';
import { routes as defaultRoutes } from '@/components/routes';
import Sidebar from '@/components/sidebar/Sidebar';
import { getActiveRoute } from '@/utils/navigation';
import { usePathname } from 'next/navigation';
import {
  OpenContext,
  UserContext,
  UserDetailsContext,
  SidebarCollapsedContext,
  AgentContext,
  ClinicalAgentNavContext,
  type ClinicalAgentNavActions,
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
      user_id?: string;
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
  const [clinicalAgentNavTitle, setClinicalAgentNavTitle] = React.useState<string | null>(null);
  const [clinicalAgentNavActions, setClinicalAgentNavActions] = React.useState<ClinicalAgentNavActions | null>(null);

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

  // Auto-collapse sidebar on clinical agent create/edit pages to maximize canvas and form space
  const isClinicalAgentNewPage = pathname === '/dashboard/clinical-agents/new';
  const isClinicalAgentEditPage = pathname?.startsWith('/dashboard/clinical-agents/') && pathname?.endsWith('/edit');
  React.useEffect(() => {
    if (mounted && (isClinicalAgentNewPage || isClinicalAgentEditPage)) {
      setIsCollapsed(true);
    }
  }, [mounted, isClinicalAgentNewPage, isClinicalAgentEditPage]);

  // Clear clinical agent navbar title and actions when leaving the page
  React.useEffect(() => {
    if (!(isClinicalAgentNewPage || isClinicalAgentEditPage)) {
      setClinicalAgentNavTitle(null);
      setClinicalAgentNavActions(null);
    }
  }, [pathname, isClinicalAgentNewPage, isClinicalAgentEditPage]);

  // Hide footer on AI Chat page, Agent pages, Library page, and Files page
  const isChatPage = pathname?.includes('/ai-chat');
  const isAgentListPage = pathname === '/agents'; // List of agents page
  const isClinicalAgentsListPage = pathname === '/dashboard/clinical-agents'; // List of clinical agents (not new/edit)
  const isAgentPage = pathname?.includes('/agents/') && !pathname?.includes('/agents/new') && !pathname?.includes('/edit');
  const isNewAgentPage = pathname?.includes('/agents/new');
  const isEditAgentPage = pathname?.includes('/agents/') && pathname?.includes('/edit');
  const isLibraryPage = pathname?.includes('/library');
  const isFilesPage = pathname?.includes('/files');
  const isChatLikePage = isChatPage || isAgentPage; // Pages with chat-like layout
  // Scrollable pages get proper top padding (below navbar) and horizontal margins; canvas pages (new/edit) use different layout
  const isScrollablePage = isLibraryPage || isFilesPage || isNewAgentPage || isEditAgentPage || isAgentListPage || isClinicalAgentsListPage || isClinicalAgentNewPage || isClinicalAgentEditPage;

  const isDashboardSection = pathname?.startsWith('/dashboard');
  const hideNavbarTitle =
    isDashboardSection ||
    isChatPage ||
    isAgentListPage ||
    isNewAgentPage ||
    isAgentPage ||
    isLibraryPage ||
    isFilesPage;
  const navbarBrandText =
    isClinicalAgentNewPage
      ? (clinicalAgentNavTitle || 'Novo Agente')
      : isClinicalAgentEditPage
        ? (clinicalAgentNavTitle || 'Editar Agente Clínico')
        : hideNavbarTitle
          ? ''
          : getActiveRoute(routes, pathname);

  return (
    <UserContext.Provider value={props.user}>
      <UserDetailsContext.Provider value={props.userDetails}>
        <OpenContext.Provider value={{ open, setOpen }}>
          <SidebarCollapsedContext.Provider value={{ isCollapsed, setIsCollapsed }}>
            <AgentContext.Provider value={props.agentInfo || { agent: null, fileSearchProps: null }}>
              <ClinicalAgentNavContext.Provider
                value={React.useMemo(
                  () => ({
                    setTitle: setClinicalAgentNavTitle,
                    setNavActions: setClinicalAgentNavActions,
                  }),
                  []
                )}
              >
                <div className="dark:bg-background-900 flex h-full w-full min-w-0 bg-white">
                  <Sidebar routes={routes} open={open} setOpen={setOpen} />
                  {/* Content wrapper: canvas uses full width; all other pages on xl+ use margin+calc so width = viewport - sidebar (sidebar is fixed) and content is never clipped */}
                  <div
                    className={
                      (isClinicalAgentNewPage || isClinicalAgentEditPage)
                        ? 'h-full min-w-0 w-full overflow-hidden dark:bg-zinc-950 transition-[margin,width] duration-300'
                        : `h-full min-w-0 w-full dark:bg-zinc-950 transition-[margin,width] duration-300 ${isCollapsed ? 'xl:ml-[64px] xl:w-[calc(100%-64px)]' : 'xl:ml-[300px] xl:w-[calc(100%-300px)]'} ${isScrollablePage ? 'overflow-y-auto overflow-x-hidden' : 'overflow-hidden'}`
                    }
                  >
                    <main
                      className={`flex-none min-w-0 transition-all duration-300 dark:bg-zinc-950 relative w-full max-w-full
                        ${(isClinicalAgentNewPage || isClinicalAgentEditPage)
                          ? 'mx-0 pr-0 pl-0 overflow-hidden xl:ml-0'
                          : 'px-5 md:px-6 overflow-x-hidden'}
                        ${(isClinicalAgentNewPage || isClinicalAgentEditPage) ? (isCollapsed ? 'xl:ml-[64px]' : 'xl:ml-[300px]') : ''}`}
                    >
                      <div className={`max-w-full min-w-0 ${isChatLikePage ? 'h-screen px-2 pb-0 !pt-[70px] md:!pt-[80px]' : (isClinicalAgentNewPage || isClinicalAgentEditPage) ? 'h-screen overflow-hidden p-0 !pt-[80px] md:!pt-[88px] w-full' : isScrollablePage ? 'min-h-screen py-2 !pt-[90px] md:!pt-[118px] w-full overflow-x-hidden' : 'min-h-screen py-2 !pt-[90px] md:!pt-[118px] w-full overflow-x-hidden'} ${(isClinicalAgentNewPage || isClinicalAgentEditPage) ? '' : isChatLikePage ? 'overflow-hidden' : 'overflow-y-auto overflow-x-hidden'}
                        }`}>
                        {props.children}
                      </div>
                      <Navbar brandText={navbarBrandText} clinicalAgentNavActions={clinicalAgentNavActions} />
                    </main>
                  </div>
                </div>
              </ClinicalAgentNavContext.Provider>
            </AgentContext.Provider>
          </SidebarCollapsedContext.Provider>
        </OpenContext.Provider>
      </UserDetailsContext.Provider>
    </UserContext.Provider>
  );
};

export default DashboardLayout;
