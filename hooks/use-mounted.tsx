import { useEffect, useState } from 'react';

/**
 * Hook to detect if component is mounted on client-side
 * Useful for preventing hydration errors with components that generate
 * different IDs on server vs client (e.g., Radix UI components)
 */
export function useMounted() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return mounted;
}

