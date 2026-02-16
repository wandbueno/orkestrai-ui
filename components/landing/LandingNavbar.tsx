'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { UserResponse } from '@/lib/apiClient';
import { shouldShowDashboardSidebar } from '@/lib/roles';
import { useTheme } from 'next-themes';
import { MoonIcon, SunIcon } from '@heroicons/react/24/outline';
import { Logo } from '@/components/ui/Logo';

interface LandingNavbarProps {
    user: UserResponse | null;
}

export default function LandingNavbar({ user }: LandingNavbarProps) {
    const { theme, setTheme } = useTheme();
    const [scrolled, setScrolled] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);

        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    if (!mounted) {
        return (
            <nav
                className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 w-full ${scrolled
                    ? 'bg-zinc-950/80 backdrop-blur-xl border-b border-white/10'
                    : 'bg-transparent'
                    }`}
            >
                <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                    <Link href="/" className="group flex items-center gap-2">
                        <Logo size="md" />
                    </Link>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10" />
                    </div>
                </div>
            </nav>
        );
    }

    return (
        <nav
            className="fixed top-0 left-0 right-0 z-50 transition-all duration-300 w-full bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 shadow-sm"
        >
            <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                <Link href="/" className="group flex items-center gap-2">
                    <Logo size="md" />
                </Link>

                <div className="flex items-center gap-3">
                    {/* Theme Toggle Button */}
                    <button
                        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                        className="w-10 h-10 rounded-lg flex items-center justify-center transition-all group bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                        aria-label="Toggle theme"
                    >
                        {theme === 'light' ? (
                            <MoonIcon className="h-5 w-5 transition-colors text-zinc-900 dark:text-white" />
                        ) : (
                            <SunIcon className="h-5 w-5 transition-colors text-zinc-900 dark:text-white" />
                        )}
                    </button>

                    {user ? (
                        <Link href={shouldShowDashboardSidebar(user.role) ? '/dashboard' : '/ai-chat'}>
                            <Button className="transition-all bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-100">
                                {shouldShowDashboardSidebar(user.role) ? 'Dashboard' : 'AI Chat'}
                            </Button>
                        </Link>
                    ) : (
                        <>
                            <Link href="/signin">
                                <Button
                                    variant="ghost"
                                    className="transition-all text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                >
                                    Login
                                </Button>
                            </Link>
                            <Link href="/signup">
                                <Button className="transition-all bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-100">
                                    Começar
                                </Button>
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}
