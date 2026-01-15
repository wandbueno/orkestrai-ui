'use client';

import { Button } from '@/components/ui/button';
import { CheckIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';
import { apiClient } from '@/lib/apiClient';
import { toast } from 'sonner';

interface Plan {
  name: string;
  displayName: string;
  price: number;
  priceLabel: string;
  description: string;
  features: string[];
  tokenLimit: number;
  popular?: boolean;
}

interface PricingPlansProps {
  currentPlan?: string;
  onPlanSelect?: (planName: string) => void;
}

const plans: Plan[] = [
  {
    name: 'free',
    displayName: 'Free',
    price: 0,
    priceLabel: 'Grátis',
    description: 'Plano gratuito com recursos básicos',
    features: [
      '100,000 tokens por mês',
      'Acesso a todos os modelos',
      'Chat com agentes',
      'Suporte básico'
    ],
    tokenLimit: 100000
  },
  {
    name: 'plus',
    displayName: 'Plus',
    price: 19,
    priceLabel: '$19/mês',
    description: 'Recursos avançados para uso pessoal',
    features: [
      '1,000,000 tokens por mês',
      'Acesso prioritário',
      'Recursos avançados',
      'Suporte por email',
      'Sem limites de uso'
    ],
    tokenLimit: 1000000,
    popular: true
  },
  {
    name: 'business',
    displayName: 'Business',
    price: 99,
    priceLabel: '$99/mês',
    description: 'Solução completa para empresas',
    features: [
      '10,000,000 tokens por mês',
      'Acesso prioritário',
      'Recursos empresariais',
      'Suporte prioritário',
      'API dedicada',
      'Gestão de equipe'
    ],
    tokenLimit: 10000000
  }
];

export default function PricingPlans({ currentPlan = 'free', onPlanSelect }: PricingPlansProps) {
  const [loading, setLoading] = useState<string | null>(null);

  const handleSubscribe = async (planName: string) => {
    if (planName === 'free') {
      toast.info('Você já está no plano Free');
      return;
    }

    if (currentPlan === planName) {
      toast.info(`Você já está no plano ${plans.find(p => p.name === planName)?.displayName}`);
      return;
    }

    try {
      setLoading(planName);
      const response = await apiClient.createCheckoutSession(planName);
      
      if (response.checkout_url) {
        // Redirect to Stripe checkout
        window.location.href = response.checkout_url;
      } else {
        throw new Error('No checkout URL received');
      }
    } catch (error: any) {
      toast.error(error.message || 'Erro ao criar sessão de checkout. Tente novamente.');
      setLoading(null);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {plans.map((plan) => {
        const isCurrentPlan = currentPlan === plan.name;
        const isPopular = plan.popular;
        
        return (
          <div
            key={plan.name}
            className={`relative rounded-xl border-2 p-8 flex flex-col h-full ${
              isPopular
                ? 'border-zinc-950 dark:border-white bg-zinc-50 dark:bg-zinc-900 shadow-lg'
                : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900'
            }`}
          >
            {isPopular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span className="bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 px-4 py-1.5 rounded-full text-xs font-semibold">
                  Mais Popular
                </span>
              </div>
            )}

            <div className="text-center mb-6">
              <h3 className="text-2xl font-bold text-zinc-950 dark:text-white mb-3">
                {plan.displayName}
              </h3>
              <div className="mb-3">
                <span className="text-4xl font-bold text-zinc-950 dark:text-white">
                  {plan.priceLabel}
                </span>
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {plan.description}
              </p>
            </div>

            <ul className="space-y-3 mb-6 flex-1">
              {plan.features.map((feature, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <CheckIcon className="h-5 w-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-zinc-700 dark:text-zinc-300">
                    {feature}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-4">
              <Button
                onClick={() => handleSubscribe(plan.name)}
                disabled={isCurrentPlan || loading === plan.name}
                className={`w-full py-3 text-base font-semibold ${
                  isPopular
                    ? 'bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200'
                    : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-950 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-white'
                }`}
              >
                {loading === plan.name ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    <span>Processando...</span>
                  </div>
                ) : isCurrentPlan ? (
                  'Plano Atual'
                ) : plan.name === 'free' ? (
                  'Plano Atual'
                ) : (
                  'Assinar'
                )}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}


