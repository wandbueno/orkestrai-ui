import Navbar from '@/components/navbar/NavbarAdmin';
import { routes } from '@/components/routes';
import Sidebar from '@/components/sidebar/Sidebar';
import { Toaster } from '@/components/ui/sonner';
import { getActiveRoute } from '@/utils/navigation';
import { usePathname } from 'next/navigation';
import {
  OpenContext,
  UserContext,
  UserDetailsContext,
  SidebarCollapsedContext
} from '@/contexts/layout';
import React from 'react';

interface Props {
  children: React.ReactNode;
  title: string;
  description: string;
  user: any | null | undefined;
  userDetails: any | null | undefined;
}

const DashboardLayout: React.FC<Props> = (props: Props) => {
  const pathname = usePathname();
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
            <SidebarCollapsedContext.Provider value={{ isCollapsed, setIsCollapsed }}>
              <div className="dark:bg-background-900 flex h-full w-full bg-white">
                <Toaster />
                <Sidebar routes={routes} open={open} setOpen={setOpen} />
                <div className={`h-full w-full dark:bg-zinc-950 ${isScrollablePage ? 'overflow-y-auto' : 'overflow-hidden'}`}>
                  <main
                    className={`mx-2.5 flex-none transition-all duration-300 dark:bg-zinc-950 md:pr-2 ${isCollapsed ? 'xl:ml-[88px]' : 'xl:ml-[328px]'
                      }`}
                  >
                    <div className={`mx-auto ${isScrollablePage ? 'min-h-screen' : isChatLikePage ? 'h-screen' : 'h-[calc(100vh-90px)] md:h-[calc(100vh-118px)]'} ${isChatLikePage ? 'px-2 pb-0 !pt-[70px] md:!pt-[80px]' : 'p-2 !pt-[90px] md:!pt-[118px]'} max-w-full ${isScrollablePage ? 'overflow-y-auto' : 'overflow-hidden'
                      }`}>
                      {props.children}
                    </div>
                    <Navbar brandText={getActiveRoute(routes, pathname)} />
                  </main>
                </div>
              </div>
            </SidebarCollapsedContext.Provider>
          </SidebarCollapsedContext.Provider>
        </OpenContext.Provider>
      </UserDetailsContext.Provider>
    </UserContext.Provider>
  );
};

export default DashboardLayout;
