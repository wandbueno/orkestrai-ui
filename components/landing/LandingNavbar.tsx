'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { UserResponse } from '@/lib/apiClient';
import { useTheme } from 'next-themes';
import { MoonIcon, SunIcon } from '@heroicons/react/24/outline';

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
                        <Image
                            src="/img/light/ai-chat/logo-black.png"
                            alt="OrkestrAI Logo"
                            width={120}
                            height={40}
                            className="h-8 w-auto object-contain dark:hidden"
                        />
                        <Image
                            src="/img/dark/ai-chat/logo-white.png"
                            alt="OrkestrAI Logo"
                            width={120}
                            height={40}
                            className="h-8 w-auto object-contain hidden dark:block"
                        />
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
            className="fixed top-0 left-0 right-0 z-50 transition-all duration-300 w-full bg-white border-b border-zinc-200 shadow-sm"
        >
            <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                <Link href="/" className="group flex items-center gap-2">
                    <Image
                        src="/img/light/ai-chat/logo-black.png"
                        alt="OrkestrAI Logo"
                        width={120}
                        height={40}
                        className="h-8 w-auto object-contain"
                    />
                </Link>

                <div className="flex items-center gap-3">
                    {/* Theme Toggle Button */}
                    <button
                        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                        className="w-10 h-10 rounded-lg flex items-center justify-center transition-all group bg-zinc-100 border border-zinc-200 hover:bg-zinc-200"
                        aria-label="Toggle theme"
                    >
                        {theme === 'light' ? (
                            <MoonIcon className="h-5 w-5 transition-colors text-zinc-900" />
                        ) : (
                            <SunIcon className="h-5 w-5 transition-colors text-zinc-900" />
                        )}
                    </button>

                    {user ? (
                        <Link href="/ai-chat">
                            <Button className="transition-all bg-zinc-900 text-white hover:bg-zinc-800">
                                Dashboard
                            </Button>
                        </Link>
                    ) : (
                        <>
                            <Link href="/signin">
                                <Button
                                    variant="ghost"
                                    className="transition-all text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
                                >
                                    Login
                                </Button>
                            </Link>
                            <Link href="/signup">
                                <Button className="transition-all bg-zinc-900 text-white hover:bg-zinc-800">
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
