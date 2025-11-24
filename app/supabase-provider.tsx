'use client';

import { createContext, useContext } from 'react';

// SupabaseProvider is now optional - keeping for backward compatibility
// Components should use the new auth system instead
type SupabaseContext = {
  supabase: any; // Type kept for compatibility but not used
};

const Context = createContext<SupabaseContext | undefined>(undefined);

export default function SupabaseProvider({
  children
}: {
  children: React.ReactNode;
}) {
  // Return children directly without Supabase - using new backend auth system
  return <>{children}</>;
}

export const useSupabase = () => {
  const context = useContext(Context);

  if (context === undefined) {
    // Return a mock object to prevent errors in components that still use it
    return {
      supabase: {
        auth: {
          getUser: async () => ({ data: { user: null }, error: null }),
          signOut: async () => ({ error: null }),
        },
      },
    };
  }

  return context;
};
