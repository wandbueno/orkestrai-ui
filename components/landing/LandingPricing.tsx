'use client';

import { Button } from '@/components/ui/button';
import { CheckIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import Link from 'next/link';

const plans = [
    {
        name: 'Pro',
        subtitle: '(Individual)',
        price: 'R$ 95',
        period: '/mês',
        description: 'Para usuários avançados e pequenas equipes.',
        features: [
            'Agentes de IA Ilimitados',
            'Chat com Contexto e Memória',
            'RAG Avançado',
            'Múltiplos Modelos LLM',
            'Gerenciamento de Documentos',
            'Histórico de Conversas',
            'Auditoria Básica'
        ],
        cta: 'Assinar Agora',
        planSlug: 'pro'
    },
    {
        name: 'Business',
        subtitle: '',
        price: 'R$ 495',
        period: '/mês',
        description: 'Para empresas que precisam de escala e recursos avançados.',
        features: [
            'Tudo do Plano Pro, mais:',
            'Recursos Computacionais Dedicados',
            'Gerenciamento de Níveis de Acesso (RBAC)',
            'Módulos Especializados (Saúde, etc.)',
            'Infraestrutura Dedicada',
            'Suporte via WhatsApp',
            'Treinamento Personalizado de Agentes',
            'Auditoria Avançada e Rastreabilidade'
        ],
        cta: 'Assinar Agora',
        planSlug: 'business'
    }
];

export default function LandingPricing() {
    return (
        <section id="pricing" className="py-32 relative overflow-hidden w-full border-t border-zinc-200 dark:border-white/5">
            {/* Background elements */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#e4e4e7_1px,transparent_1px),linear-gradient(to_bottom,#e4e4e7_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-20" />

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
                        <h2 className="text-4xl md:text-5xl font-bold mb-6 text-zinc-900 dark:text-white">
                            <span>
                                Simples, Transparente
                            </span>
                            <br />
                            <span>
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
                            <div className="relative rounded-2xl p-8 flex flex-col h-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/20 transition-all duration-300">


                                <div className="mb-8">
                                    <div className="flex items-baseline gap-2 mb-2">
                                        <h3 className="text-2xl font-bold text-zinc-900 dark:text-white">{plan.name}</h3>
                                        {plan.subtitle && (
                                            <span className="text-sm text-zinc-600 dark:text-zinc-400">{plan.subtitle}</span>
                                        )}
                                    </div>
                                    <div className="flex items-baseline gap-1 mb-4">
                                        <span className="text-5xl font-bold text-zinc-900 dark:text-white">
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
                                            <div className="mt-0.5 w-5 h-5 rounded-full bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-white/10 flex items-center justify-center flex-shrink-0">
                                                <CheckIcon className="w-3 h-3 text-zinc-700 dark:text-zinc-300" />
                                            </div>
                                            <span className="text-zinc-700 dark:text-zinc-300">{feature}</span>
                                        </li>
                                    ))}
                                </ul>

                                <Link href={plan.planSlug === 'business' ? '/signup?plan=business' : '/signup?plan=pro'} className="w-full">
                                    <Button
                                        className="w-full h-12 bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 transition-all font-semibold"
                                    >
                                        {plan.cta}
                                    </Button>
                                </Link>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
