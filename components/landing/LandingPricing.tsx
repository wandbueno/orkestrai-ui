'use client';

import { Button } from '@/components/ui/button';
import { HiCheck, HiSparkles } from 'react-icons/hi2';
import { motion } from 'framer-motion';

const plans = [
    {
        name: 'Pro',
        subtitle: '(Individual)',
        price: '$19',
        period: '/mês',
        description: 'Para usuários avançados e pequenas equipes.',
        features: [
            'Agentes de IA Ilimitados',
            'Mensagens de Chat Ilimitadas',
            'RAG Avançado (100MB limite)',
            'Suporte Prioritário',
            'Acesso à API'
        ],
        cta: 'Iniciar Teste Grátis'
    },
    {
        name: 'Business',
        subtitle: '',
        price: '$99',
        period: '/mês',
        description: 'Para empresas que precisam de escala e recursos avançados.',
        features: [
            'Treinamento Personalizado de Agentes',
            'Infraestrutura Dedicada',
            'SSO & Segurança Avançada',
            'Garantia de SLA',
            'Gerente de Conta Dedicado',
            'Suporte 24/7'
        ],
        cta: 'Falar com Vendas'
    }
];

export default function LandingPricing() {
    return (
        <section id="pricing" className="py-32 relative overflow-hidden w-full border-t border-zinc-200 dark:border-white/5">
            {/* Background elements */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#e4e4e7_1px,transparent_1px),linear-gradient(to_bottom,#e4e4e7_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-20" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-purple-500/10 via-blue-500/10 to-cyan-500/10 rounded-full blur-[120px]" />

            <div className="container mx-auto px-4 relative z-10">
                <div className="text-center max-w-3xl mx-auto mb-20">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5 }}
                    >
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-100 dark:bg-white/5 backdrop-blur-sm border border-zinc-200 dark:border-white/10 mb-6">
                            <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Preços</span>
                        </div>
                        <h2 className="text-4xl md:text-5xl font-bold mb-6">
                            <span className="bg-clip-text text-transparent bg-gradient-to-b from-zinc-900 to-zinc-600 dark:from-white dark:to-zinc-400">
                                Simples, Transparente
                            </span>
                            <br />
                            <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-blue-400 to-cyan-400">
                                Sem Taxas Ocultas
                            </span>
                        </h2>
                        <p className="text-zinc-600 dark:text-zinc-400 text-lg">
                            Escolha o plano que se adapta às suas necessidades.
                        </p>
                    </motion.div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                    {plans.map((plan, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                            className="relative flex flex-col"
                        >


                            {/* Card content */}
                            <div className="relative rounded-2xl p-8 flex flex-col h-full bg-gradient-to-br from-zinc-100 via-zinc-50 to-zinc-100 dark:from-zinc-900 dark:via-zinc-800 dark:to-zinc-900 border border-zinc-200 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/20 transition-all duration-300">


                                <div className="mb-8">
                                    <div className="flex items-baseline gap-2 mb-2">
                                        <h3 className="text-2xl font-bold text-zinc-900 dark:text-white">{plan.name}</h3>
                                        {plan.subtitle && (
                                            <span className="text-sm text-zinc-600 dark:text-zinc-400">{plan.subtitle}</span>
                                        )}
                                    </div>
                                    <div className="flex items-baseline gap-1 mb-4">
                                        <span className="text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-zinc-900 to-zinc-700 dark:from-white dark:to-zinc-300">
                                            {plan.price}
                                        </span>
                                        {plan.period && (
                                            <span className="text-zinc-600 dark:text-zinc-400 text-lg">{plan.period}</span>
                                        )}
                                    </div>
                                    <p className="text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed">{plan.description}</p>
                                </div>

                                <ul className="space-y-4 mb-8 flex-1">
                                    {plan.features.map((feature, i) => (
                                        <li key={i} className="flex items-start gap-3 text-sm">
                                            <div className="mt-0.5 w-5 h-5 rounded-full bg-gradient-to-br from-green-500/20 to-emerald-500/20 border border-green-500/30 flex items-center justify-center flex-shrink-0">
                                                <HiCheck className="w-3 h-3 text-green-400" />
                                            </div>
                                            <span className="text-zinc-700 dark:text-zinc-300">{feature}</span>
                                        </li>
                                    ))}
                                </ul>

                                <Button
                                    className="w-full h-12 bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 transition-all font-semibold"
                                >
                                    {plan.cta}
                                </Button>

                                {/* Shimmer effect */}
                                <div className="absolute inset-0 bg-gradient-to-br from-white/0 via-white/0 to-white/0 hover:from-white/5 hover:via-white/2 hover:to-white/0 transition-all duration-500 pointer-events-none rounded-2xl" />
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>

            <style jsx>{`
                @keyframes gradient-shift {
                    0%, 100% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                }
            `}</style>
        </section>
    );
}
