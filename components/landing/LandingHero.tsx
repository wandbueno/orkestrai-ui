'use client';

import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { CpuChipIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';

export default function LandingHero() {
    return (
        <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16 w-full">
            {/* Animated Grid Background */}
            <div className="absolute inset-0 z-0">
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#e4e4e7_1px,transparent_1px),linear-gradient(to_bottom,#e4e4e7_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
            </div>

            <div className="container mx-auto px-4 z-10 text-center max-w-6xl">


                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-6 text-zinc-900 dark:text-white"
                >
                    <span>
                        Orquestre sua
                    </span>
                    <br />
                    <span>
                        Operação com IA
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

                    <Link href="#features">
                        <Button
                            size="lg"
                            variant="outline"
                            className="h-14 px-8 text-lg gap-2 border-zinc-300 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 dark:border-white/20 dark:bg-white/5 dark:hover:bg-white/10 dark:text-white backdrop-blur-sm"
                        >
                            <CpuChipIcon className="w-5 h-5" />
                            Ver Funcionalidades
                        </Button>
                    </Link>
                </motion.div>
            </div>
        </section>
    );
}
