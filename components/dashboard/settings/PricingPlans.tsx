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
  idealFor?: string;
}

interface PricingPlansProps {
  currentPlan?: string;
  onPlanSelect?: (planName: string) => void;
}

const plans: Plan[] = [
  {
    name: 'plus',
    displayName: 'Creator (PF)',
    price: 19,
    priceLabel: 'US$ 19 / mês',
    description: 'Para quem cria conteúdo sozinho e precisa de velocidade, consistência e clareza.',
    features: [
      'Acesso a diversos agentes de IA',
      'Agentes pré-configurados para roteiros de conteúdo',
      'Copy para Instagram, TikTok e Reels',
      'Busca em arquivos',
      'Chat com histórico',
      'Execução de tarefas assistidas por IA',
      'Limite mensal de 800.000 tokens',
      'Atualizações contínuas da plataforma',
      'Suporte via comunidade ou e-mail'
    ],
    tokenLimit: 800000,
    idealFor: 'Ideal para: criadores de conteúdo, infoprodutores solo, freelancers e profissionais autônomos.'
  },
  {
    name: 'business',
    displayName: 'Business',
    price: 99,
    priceLabel: 'US$ 99 / mês',
    description: 'Para empresas que querem produtividade, padronização e escala com IA.',
    features: [
      'Tudo do Plano Creator, mais:',
      'Funcionalidades exclusivas adaptadas ao nicho da empresa',
      'Integrações com ferramentas externas',
      'Logs detalhados, histórico e controle de uso',
      'Suporte prioritário'
    ],
    tokenLimit: 10000000,
    idealFor: 'Ideal para: empresas, agências, equipes de marketing e operações.'
  }
];

export default function PricingPlans({ currentPlan, onPlanSelect }: PricingPlansProps) {
  const [loading, setLoading] = useState<string | null>(null);

  const handleSubscribe = async (planName: string) => {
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
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 max-w-4xl mx-auto">
      {plans.map((plan) => {
        const isCurrentPlan = currentPlan === plan.name;
        
        return (
          <div
            key={plan.name}
            className="relative rounded-xl border-2 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-6 flex flex-col h-full"
          >
            <div className="text-center mb-4">
              <h3 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-white mb-2">
                {plan.displayName}
              </h3>
              <div className="mb-2">
                <span className="text-3xl sm:text-4xl font-bold text-zinc-950 dark:text-white">
                  {plan.priceLabel}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
                {plan.description}
              </p>
            </div>

            <div className="mb-3">
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                Inclui:
              </p>
            </div>

            <ul className="space-y-2 mb-4 flex-1 min-h-0">
              {plan.features.map((feature, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckIcon className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    {feature}
                  </span>
                </li>
              ))}
            </ul>

            {plan.idealFor && (
              <div className="mb-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-600 dark:text-zinc-400 italic leading-relaxed">
                  {plan.idealFor}
                </p>
              </div>
            )}

            <div className="mt-auto pt-3">
              <Button
                onClick={() => handleSubscribe(plan.name)}
                disabled={isCurrentPlan || loading === plan.name}
                className="w-full py-2.5 sm:py-3 text-sm sm:text-base font-semibold bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                {loading === plan.name ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    <span>Processando...</span>
                  </div>
                ) : isCurrentPlan ? (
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


