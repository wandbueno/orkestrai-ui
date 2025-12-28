'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { UserResponse } from '@/lib/apiClient';

interface LandingNavbarProps {
    user: UserResponse | null;
}

export default function LandingNavbar({ user }: LandingNavbarProps) {
    const { theme } = useTheme();
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);

        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <nav
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 w-full ${scrolled
                ? 'bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800'
                : 'bg-transparent'
                }`}
        >
            <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold text-xl">
                        O
                    </div>
                    <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-purple-600">
                        Orkestrai
                    </span>
                </div>

                <div className="flex items-center gap-4">
                    {user ? (
                        <Link href="/ai-chat">
                            <Button>Dashboard</Button>
                        </Link>
                    ) : (
                        <>
                            <Link href="/signin">
                                <Button variant="ghost">Login</Button>
                            </Link>
                            <Link href="/signup">
                                <Button>Get Started</Button>
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}
