'use client';

import Link from 'next/link';
import { FaTwitter, FaGithub, FaDiscord } from 'react-icons/fa';

export default function LandingFooter() {
    return (
        <footer className="relative border-t border-zinc-200 dark:border-white/5 pt-20 pb-8 w-full overflow-hidden">
            {/* Background elements */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#e4e4e7_1px,transparent_1px),linear-gradient(to_bottom,#e4e4e7_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-10" />

            <div className="container mx-auto px-4 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
                    <div className="col-span-1 md:col-span-2">
                        <Link href="/" className="group w-fit block mb-6">
                            <span className="text-2xl font-bold text-zinc-900 dark:text-white transition-all">
                                OrkestrAI
                            </span>
                        </Link>
                        <p className="text-zinc-600 dark:text-zinc-400 max-w-sm leading-relaxed mb-6">
                            Capacitando desenvolvedores e empresas a construir, implantar e gerenciar agentes de IA autônomos com facilidade.
                        </p>

                    </div>

                    <div>
                        <h4 className="font-semibold mb-4 text-zinc-900 dark:text-white">Produto</h4>
                        <ul className="space-y-3">
                            <li>
                                <Link href="#features" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors text-sm">
                                    Funcionalidades
                                </Link>
                            </li>
                            <li>
                                <Link href="#pricing" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors text-sm">
                                    Preços
                                </Link>
                            </li>

                        </ul>
                    </div>

                    <div>
                        <h4 className="font-semibold mb-4 text-zinc-900 dark:text-white">Empresa</h4>
                        <ul className="space-y-3">
                            <li>
                                <Link href="/transparency" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors text-sm">
                                    Transparência
                                </Link>
                            </li>
                            <li>
                                <Link href="/privacy" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors text-sm">
                                    Privacidade
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-zinc-200 dark:border-white/5 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
                    <p className="text-sm text-zinc-600 dark:text-zinc-500">
                        © {new Date().getFullYear()} OrkestrAI. Todos os direitos reservados.
                    </p>

                    <div className="flex items-center gap-6 text-sm">
                        <Link href="/terms" className="text-zinc-600 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300 transition-colors">
                            Termos
                        </Link>
                        <Link href="/privacy" className="text-zinc-600 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300 transition-colors">
                            Privacidade
                        </Link>

                    </div>
                </div>
            </div>
        </footer>
    );
}
