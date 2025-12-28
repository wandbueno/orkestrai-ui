'use client';

import { motion } from 'framer-motion';
import {
    HiOutlineDocumentText,
    HiOutlineCpuChip,
    HiOutlineChatBubbleLeftRight,
    HiOutlineBolt,
    HiOutlineLockClosed,
    HiOutlineCodeBracket
} from 'react-icons/hi2';

const features = [
    {
        icon: HiOutlineDocumentText,
        title: 'RAG & Document Insights',
        description: 'Upload PDFs, docs, and text files. Our AI analyzes them instantly, allowing you to chat with your data and extract hidden insights via Retrieval-Augmented Generation.',
        color: 'text-blue-500',
        bg: 'bg-blue-500/10'
    },
    {
        icon: HiOutlineCpuChip,
        title: 'Autonomous Agents',
        description: 'Create specialized AI agents with distinct personalities and instructions. Assign them tasks and watch them execute complex workflows autonomously.',
        color: 'text-purple-500',
        bg: 'bg-purple-500/10'
    },
    {
        icon: HiOutlineChatBubbleLeftRight,
        title: 'Context-Aware Chat',
        description: 'Experience natural conversations with memory. Our chat interface remembers context, making follow-up questions and complex discussions seamless.',
        color: 'text-green-500',
        bg: 'bg-green-500/10'
    },
    {
        icon: HiOutlineBolt,
        title: 'Lightning Fast',
        description: 'Powered by the latest LLMs and optimized infrastructure to ensure your interactions are snappy and responsive.',
        color: 'text-yellow-500',
        bg: 'bg-yellow-500/10'
    },
    {
        icon: HiOutlineLockClosed,
        title: 'Enterprise Security',
        description: 'Your data is encrypted at rest and in transit. We prioritize security and privacy in every layer of our infrastructure.',
        color: 'text-red-500',
        bg: 'bg-red-500/10'
    },
    {
        icon: HiOutlineCodeBracket,
        title: 'Developer API',
        description: 'Integrate Orkestrai capabilities into your own applications with our robust and well-documented API.',
        color: 'text-cyan-500',
        bg: 'bg-cyan-500/10'
    }
];

export default function LandingFeatures() {
    return (
        <section id="features" className="py-24 bg-zinc-950/50 relative w-full border-t border-zinc-900">
            <div className="container mx-auto px-4">
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <h2 className="text-3xl md:text-4xl font-bold mb-4">
                        Everything you need to build <br />
                        <span className="text-primary">Intelligent Applications</span>
                    </h2>
                    <p className="text-muted-foreground text-lg">
                        From document analysis to autonomous agents, Orkestrai provides the building blocks for the next generation of AI software.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {features.map((feature, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                            className="bg-zinc-900/20 border border-zinc-800 rounded-2xl p-8 hover:border-primary/50 hover:bg-zinc-900/40 transition-all group"
                        >
                            <div className={`w-12 h-12 rounded-xl ${feature.bg} ${feature.color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                                <feature.icon className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                            <p className="text-muted-foreground leading-relaxed">
                                {feature.description}
                            </p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
