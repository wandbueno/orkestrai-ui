'use client';

import { motion } from 'framer-motion';
import {
    HiOutlineDocumentText,
    HiOutlineCpuChip,
    HiOutlineChatBubbleLeftRight,
    HiOutlineBolt,
    HiOutlineLockClosed,
    HiOutlinePuzzlePiece
} from 'react-icons/hi2';

const features = [
    {
        icon: HiOutlineDocumentText,
        title: 'RAG & Document Insights',
        description: 'Faça upload de PDFs, docs e arquivos de texto. Nossa IA analisa instantaneamente, permitindo conversar com seus dados e extrair insights via Retrieval-Augmented Generation.',
        gradient: 'from-blue-500/20 to-cyan-500/20'
    },
    {
        icon: HiOutlineCpuChip,
        title: 'Agentes Autônomos',
        description: 'Crie agentes de IA especializados com personalidades e instruções distintas. Atribua tarefas e observe-os executar fluxos complexos autonomamente.',
        gradient: 'from-purple-500/20 to-pink-500/20'
    },
    {
        icon: HiOutlineChatBubbleLeftRight,
        title: 'Chat com Contexto',
        description: 'Experimente conversas naturais com memória. Nossa interface de chat lembra o contexto, tornando perguntas de acompanhamento e discussões complexas perfeitas.',
        gradient: 'from-green-500/20 to-emerald-500/20'
    },
    {
        icon: HiOutlineBolt,
        title: 'Extremamente Rápido',
        description: 'Alimentado pelos LLMs mais recentes e infraestrutura otimizada para garantir que suas interações sejam ágeis e responsivas.',
        gradient: 'from-yellow-500/20 to-orange-500/20'
    },
    {
        icon: HiOutlineLockClosed,
        title: 'Segurança Empresarial',
        description: 'Seus dados são criptografados em repouso e em trânsito. Priorizamos segurança e privacidade em cada camada de nossa infraestrutura.',
        gradient: 'from-red-500/20 to-rose-500/20'
    },
    {
        icon: HiOutlinePuzzlePiece,
        title: 'Integrações Poderosas',
        description: 'Conecte seus agentes às ferramentas que você já usa, como Google Calendar, Microsoft Teams e muito mais.',
        gradient: 'from-indigo-500/20 to-violet-500/20'
    }
];

export default function LandingFeatures() {
    return (
        <section id="features" className="py-32 relative w-full border-t border-zinc-200 dark:border-white/5">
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
                            <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Funcionalidades</span>
                        </div>
                        <h2 className="text-4xl md:text-5xl font-bold mb-6 text-zinc-900 dark:text-white">
                            <span>
                                Tudo que você precisa para construir
                            </span>
                            <br />
                            <span>
                                Aplicações Inteligentes
                            </span>
                        </h2>
                        <p className="text-zinc-600 dark:text-zinc-400 text-lg leading-relaxed">
                            De análise de documentos a agentes autônomos, OrkestrAI fornece os blocos de construção para a próxima geração de software de IA.
                        </p>
                    </motion.div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
                    {features.map((feature, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                            className="relative group"
                        >
                            {/* Border on hover */}
                            <div
                                className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 p-[1px] bg-zinc-300 dark:bg-zinc-700"
                            >
                                <div className="w-full h-full rounded-2xl bg-zinc-950" />
                            </div>

                            {/* Card content */}
                            <div className="relative bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-2xl p-8 hover:border-zinc-300 dark:hover:border-white/20 transition-all group-hover:shadow-2xl h-full flex flex-col">
                                {/* Icon */}
                                <div className={`w-14 h-14 rounded-xl bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-white/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                                    <feature.icon className="w-7 h-7 text-zinc-700 dark:text-zinc-300" />
                                </div>

                                <h3 className="text-xl font-bold mb-3 text-zinc-900 dark:text-white transition-all">
                                    {feature.title}
                                </h3>

                                <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed text-sm flex-1">
                                    {feature.description}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
