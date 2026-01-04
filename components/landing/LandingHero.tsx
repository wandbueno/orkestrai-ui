'use client';

import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { HiSparkles, HiArrowRight, HiCpuChip } from 'react-icons/hi2';

export default function LandingHero() {
    return (
        <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16 w-full">
            {/* Animated Grid Background */}
            <div className="absolute inset-0 z-0">
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#e4e4e7_1px,transparent_1px),linear-gradient(to_bottom,#e4e4e7_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-gradient-to-r from-purple-500/20 via-blue-500/20 to-cyan-500/20 rounded-full blur-[120px] opacity-30 animate-pulse" />
            </div>

            <div className="container mx-auto px-4 z-10 text-center max-w-6xl">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-100 dark:bg-white/5 backdrop-blur-sm border border-zinc-200 dark:border-white/10 mb-8 group hover:bg-zinc-200 dark:hover:bg-white/10 transition-all">
                        <div className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
                        </div>
                        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Powered by Advanced AI Models</span>
                        <HiSparkles className="w-4 h-4 text-purple-400 group-hover:rotate-12 transition-transform" />
                    </div>
                </motion.div>

                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-6"
                >
                    <span className="bg-clip-text text-transparent bg-gradient-to-b from-zinc-900 to-zinc-600 dark:from-white dark:to-zinc-400">
                        Orquestre sua
                    </span>
                    <br />
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-blue-400 to-cyan-400 animate-gradient bg-[length:200%_auto]">
                        Força de Trabalho IA
                    </span>
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="text-xl md:text-2xl text-zinc-600 dark:text-zinc-400 max-w-3xl mx-auto mb-12 leading-relaxed"
                >
                    Crie agentes de IA autônomos, converse com seus documentos usando RAG e automatize fluxos complexos em minutos.
                </motion.p>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="flex flex-col sm:flex-row items-center justify-center gap-4"
                >
                    <Link href="/signup">
                        <Button
                            size="lg"
                            className="h-14 px-8 text-lg gap-2 bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 transition-all group relative overflow-hidden"
                        >
                            <span className="relative z-10 flex items-center gap-2">
                                <HiSparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                                Começar Gratuitamente
                                <HiArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                            </span>
                        </Button>
                    </Link>
                    <Link href="#features">
                        <Button
                            size="lg"
                            variant="outline"
                            className="h-14 px-8 text-lg gap-2 border-zinc-300 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 dark:border-white/20 dark:bg-white/5 dark:hover:bg-white/10 dark:text-white backdrop-blur-sm"
                        >
                            <HiCpuChip className="w-5 h-5" />
                            Ver Funcionalidades
                        </Button>
                    </Link>
                </motion.div>

                {/* Dashboard Preview with Gradient Border */}
                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.5 }}
                    className="mt-24 relative mx-auto max-w-6xl px-4"
                >
                    {/* Gradient Border Container */}
                    <div className="relative p-[2px] rounded-2xl overflow-hidden group">
                        {/* Animated gradient border */}
                        <div
                            className="absolute inset-0 opacity-75 group-hover:opacity-100 transition-opacity"
                            style={{
                                background: 'linear-gradient(90deg, #a78bfa, #60a5fa, #c084fc, #3b82f6, #a78bfa)',
                                backgroundSize: '200% 100%',
                                animation: 'gradient-shift 3s ease infinite',
                            }}
                        />

                        {/* Content */}
                        <div className="relative rounded-2xl bg-zinc-950 overflow-hidden">
                            <div className="rounded-xl bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 border border-zinc-800 overflow-hidden aspect-video relative">
                                {/* Metallic gradient overlay */}
                                <div className="absolute inset-0 bg-gradient-to-br from-zinc-900/50 via-transparent to-zinc-900/50" />

                                {/* Grid pattern */}
                                <div className="absolute inset-0 bg-[linear-gradient(to_right,#27272a_1px,transparent_1px),linear-gradient(to_bottom,#27272a_1px,transparent_1px)] bg-[size:2rem_2rem] opacity-20" />

                                {/* Center content */}
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="text-center space-y-6">
                                        <div className="relative inline-block">
                                            <div className="w-24 h-24 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-2xl mx-auto flex items-center justify-center backdrop-blur-sm border border-white/10">
                                                <HiCpuChip className="w-12 h-12 text-white/80" />
                                            </div>
                                            {/* Pulsing rings */}
                                            <div className="absolute inset-0 rounded-2xl border-2 border-purple-500/30 animate-ping" />
                                        </div>
                                        <div>
                                            <p className="text-white/90 font-semibold text-lg mb-2">Plataforma de Agentes IA</p>
                                            <p className="text-zinc-400 text-sm">Interface intuitiva e poderosa</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Glow effect */}
                    <div className="absolute -inset-8 bg-gradient-to-r from-purple-600/20 via-blue-600/20 to-cyan-600/20 rounded-3xl blur-3xl opacity-50 -z-10" />
                </motion.div>
            </div>

            {/* Add gradient animation keyframes */}
            <style jsx>{`
                @keyframes gradient-shift {
                    0%, 100% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                }
                @keyframes animate-gradient {
                    0% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                    100% { background-position: 0% 50%; }
                }
                .animate-gradient {
                    animation: animate-gradient 3s ease infinite;
                }
            `}</style>
        </section>
    );
}
