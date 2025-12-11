import Footer from '@/components/footer/FooterAdmin';
import Navbar from '@/components/navbar/NavbarAdmin';
import { routes } from '@/components/routes';
import Sidebar from '@/components/sidebar/Sidebar';
import { Toaster } from '@/components/ui/sonner';
import { getActiveRoute } from '@/utils/navigation';
// Removed Supabase User import - using backend auth system
import { usePathname } from 'next/navigation';
import {
  OpenContext,
  UserContext,
  UserDetailsContext,
  SidebarCollapsedContext
} from '@/contexts/layout';
import { ModelProvider } from '@/contexts/ModelContext';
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
  const isAgentPage = pathname?.includes('/agents/') && /\/agents\/\d+/.test(pathname || '');
  const isNewAgentPage = pathname?.includes('/agents/new');
  const isLibraryPage = pathname?.includes('/library');
  const isFilesPage = pathname?.includes('/files');

  return (
    <UserContext.Provider value={props.user}>
      <UserDetailsContext.Provider value={props.userDetails}>
        <OpenContext.Provider value={{ open, setOpen }}>
          <SidebarCollapsedContext.Provider value={{ isCollapsed, setIsCollapsed }}>
            <ModelProvider>
              <div className="dark:bg-background-900 flex h-full w-full bg-white overflow-x-hidden">
                <Toaster />
                <Sidebar routes={routes} open={open} setOpen={setOpen} />
                <div className={`h-full w-full dark:bg-zinc-950 ${isLibraryPage || isFilesPage || isNewAgentPage ? 'overflow-y-auto' : 'overflow-hidden'}`}>
                  <main
                    className={`mx-2.5 flex-none transition-all duration-300 dark:bg-zinc-950 md:pr-2 overflow-x-hidden ${
                      isCollapsed ? 'xl:ml-[88px]' : 'xl:ml-[328px]'
                    }`}
                  >
                  <div className={`mx-auto ${isLibraryPage || isFilesPage || isNewAgentPage ? 'min-h-screen' : 'h-screen md:min-h-screen'} p-2 !pt-[90px] md:p-2 md:!pt-[118px] ${isLibraryPage || isFilesPage || isNewAgentPage ? '' : 'md:h-full'} overflow-x-hidden max-w-full ${
                    isLibraryPage || isFilesPage || isNewAgentPage ? 'overflow-y-auto' : 'overflow-y-hidden md:overflow-y-auto'
                  }`}>
                    {props.children}
                  </div>
                  <Navbar brandText={getActiveRoute(routes, pathname)} />
                  {!isChatPage && !isAgentPage && !isNewAgentPage && !isLibraryPage && !isFilesPage && (
                    <div className="p-3">
                      <Footer />
                    </div>
                  )}
                  </main>
                </div>
              </div>
            </ModelProvider>
          </SidebarCollapsedContext.Provider>
        </OpenContext.Provider>
      </UserDetailsContext.Provider>
    </UserContext.Provider>
  );
};

export default DashboardLayout;
