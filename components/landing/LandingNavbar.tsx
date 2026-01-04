'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { UserResponse } from '@/lib/apiClient';
import { useTheme } from 'next-themes';
import { IoMoon, IoSunny } from 'react-icons/io5';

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
                    <Link href="/" className="group">
                        <span className={`text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r group-hover:from-purple-400 group-hover:to-blue-400 transition-all ${scrolled
                                ? 'from-white to-zinc-400'
                                : 'from-black to-zinc-800 dark:from-white dark:to-zinc-400'
                            }`}>
                            Orkestrai
                        </span>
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
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 w-full ${scrolled
                ? 'bg-zinc-950/80 backdrop-blur-xl border-b border-white/10'
                : 'bg-transparent'
                }`}
        >
            <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                <Link href="/" className="group">
                    <span className={`text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r group-hover:from-purple-400 group-hover:to-blue-400 transition-all ${scrolled
                        ? 'from-white to-zinc-400'
                        : 'from-black to-zinc-800 dark:from-white dark:to-zinc-400'
                        }`}>
                        Orkestrai
                    </span>
                </Link>

                <div className="flex items-center gap-3">
                    {/* Theme Toggle Button */}
                    <button
                        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                        className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 dark:bg-white/5 dark:border-white/10 dark:hover:bg-white/10 dark:hover:border-white/20 flex items-center justify-center transition-all group"
                        aria-label="Toggle theme"
                    >
                        {theme === 'light' ? (
                            <IoMoon className="h-5 w-5 text-zinc-900 group-hover:text-black transition-colors" />
                        ) : (
                            <IoSunny className="h-5 w-5 text-zinc-700 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors" />
                        )}
                    </button>

                    {user ? (
                        <Link href="/ai-chat">
                            <Button className="bg-white text-black hover:bg-zinc-200 dark:bg-white dark:text-black dark:hover:bg-zinc-200 transition-all">
                                Dashboard
                            </Button>
                        </Link>
                    ) : (
                        <>
                            <Link href="/signin">
                                <Button
                                    variant="ghost"
                                    className="bg-white text-black hover:bg-zinc-200 dark:text-zinc-300 dark:bg-transparent dark:hover:text-white dark:hover:bg-white/10 transition-all"
                                >
                                    Login
                                </Button>
                            </Link>
                            <Link href="/signup">
                                <Button className="bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 transition-all">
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
