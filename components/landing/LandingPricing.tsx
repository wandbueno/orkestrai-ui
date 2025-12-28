'use client';

import { Button } from '@/components/ui/button';
import { HiCheck } from 'react-icons/hi2';

const plans = [
    {
        name: 'Starter',
        price: 'Free',
        description: 'Perfect for exploring Orkestrai capabilities.',
        features: [
            '5 AI Agents',
            '100 Chat Messages/mo',
            'Basic RAG (5MB limit)',
            'Community Support'
        ],
        cta: 'Get Started',
        popular: false
    },
    {
        name: 'Pro',
        price: '$29',
        period: '/month',
        description: 'For power users and small teams.',
        features: [
            'Unlimited AI Agents',
            'Unlimited Chat Messages',
            'Advanced RAG (100MB limit)',
            'Priority Support',
            'API Access'
        ],
        cta: 'Start Free Trial',
        popular: true
    },
    {
        name: 'Enterprise',
        price: 'Custom',
        description: 'For large organizations requiring scale.',
        features: [
            'Custom Agent Training',
            'Dedicated Infrastructure',
            'SSO & Advanced Security',
            'SLA Guarantee',
            'Dedicated Account Manager'
        ],
        cta: 'Contact Sales',
        popular: false
    }
];

export default function LandingPricing() {
    return (
        <section id="pricing" className="py-24 relative overflow-hidden w-full">
            <div className="container mx-auto px-4">
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <h2 className="text-3xl md:text-4xl font-bold mb-4">
                        Simple, Transparent <span className="text-primary">Pricing</span>
                    </h2>
                    <p className="text-muted-foreground text-lg">
                        Choose the plan that fits your needs. No hidden fees.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
                    {plans.map((plan, index) => (
                        <div
                            key={index}
                            className={`relative rounded-2xl p-8 border ${plan.popular
                                    ? 'border-primary bg-primary/5 shadow-2xl scale-105 z-10'
                                    : 'border-zinc-800 bg-zinc-900/20 hover:border-zinc-700'
                                } transition-all duration-300 flex flex-col`}
                        >
                            {plan.popular && (
                                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-primary text-primary-foreground text-sm font-medium px-4 py-1 rounded-full">
                                    Most Popular
                                </div>
                            )}

                            <div className="mb-8">
                                <h3 className="text-xl font-semibold mb-2">{plan.name}</h3>
                                <div className="flex items-baseline gap-1 mb-4">
                                    <span className="text-4xl font-bold">{plan.price}</span>
                                    {plan.period && (
                                        <span className="text-muted-foreground">{plan.period}</span>
                                    )}
                                </div>
                                <p className="text-muted-foreground text-sm">{plan.description}</p>
                            </div>

                            <ul className="space-y-4 mb-8 flex-1">
                                {plan.features.map((feature, i) => (
                                    <li key={i} className="flex items-center gap-3 text-sm">
                                        <HiCheck className="w-5 h-5 text-green-500 flex-shrink-0" />
                                        <span>{feature}</span>
                                    </li>
                                ))}
                            </ul>

                            <Button
                                variant={plan.popular ? 'default' : 'outline'}
                                className={`w-full ${!plan.popular && 'bg-transparent border-zinc-700 hover:bg-zinc-800'}`}
                            >
                                {plan.cta}
                            </Button>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
