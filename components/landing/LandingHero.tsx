'use client';

import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { HiOutlineRocketLaunch, HiOutlinePlay } from 'react-icons/hi2';

export default function LandingHero() {
    return (
        <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16 w-full">
            {/* Background Elements */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 rounded-full blur-[120px] opacity-30" />
                <div className="absolute bottom-0 right-0 w-[800px] h-[600px] bg-zinc-900/50 rounded-full blur-[100px] opacity-20" />
            </div>

            <div className="container mx-auto px-4 z-10 text-center">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/50 backdrop-blur-sm border border-border mb-8">
                        <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                        </span>
                        <span className="text-sm font-medium">Orkestrai 2.0 is live</span>
                    </div>
                </motion.div>

                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="text-5xl md:text-7xl font-bold tracking-tight mb-6 bg-clip-text text-transparent bg-gradient-to-b from-foreground to-foreground/70"
                >
                    Orchestrate Your <br />
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary via-purple-500 to-pink-500">
                        AI Workforce
                    </span>
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto mb-10"
                >
                    Deploy autonomous AI agents, chat with your documents using RAG, and automate complex workflows in minutes.
                </motion.p>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="flex flex-col sm:flex-row items-center justify-center gap-4"
                >
                    <Link href="/signup">
                        <Button size="lg" className="h-12 px-8 text-lg gap-2">
                            <HiOutlineRocketLaunch className="w-5 h-5" />
                            Start Building Free
                        </Button>
                    </Link>
                    <Link href="#features">
                        <Button size="lg" variant="outline" className="h-12 px-8 text-lg gap-2">
                            <HiOutlinePlay className="w-5 h-5" />
                            See How It Works
                        </Button>
                    </Link>
                </motion.div>

                {/* Dashboard Preview Mockup */}
                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.5 }}
                    className="mt-20 relative mx-auto max-w-5xl px-4"
                >
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 backdrop-blur-xl shadow-2xl overflow-hidden p-2">
                        <div className="rounded-lg bg-zinc-900/50 border border-zinc-800 overflow-hidden aspect-video relative">
                            {/* Placeholder for a real screenshot or UI representation */}
                            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-background to-secondary/20">
                                <div className="text-center">
                                    <div className="w-24 h-24 bg-primary/20 rounded-full mx-auto mb-4 flex items-center justify-center animate-pulse">
                                        <HiOutlineRocketLaunch className="w-12 h-12 text-primary" />
                                    </div>
                                    <p className="text-muted-foreground font-medium">Interactive Dashboard Preview</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    {/* Glow effect behind the dashboard */}
                    <div className="absolute -inset-4 bg-gradient-to-r from-primary to-purple-600 rounded-xl blur-2xl opacity-20 -z-10" />
                </motion.div>
            </div>
        </section>
    );
}
