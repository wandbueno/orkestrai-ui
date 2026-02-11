'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { CheckCircleIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import { apiClient } from '@/lib/apiClient';

export default function StripeSuccessPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<{ plan?: { name?: string } } | null>(null);
  const [subscriptionLoaded, setSubscriptionLoaded] = useState(false);

  useEffect(() => {
    const sessionIdParam = searchParams?.get('session_id');
    if (sessionIdParam) {
      setSessionId(sessionIdParam);
    }
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    const loadSubscription = async () => {
      try {
        const tokenResponse = await fetch('/api/auth/token');
        if (tokenResponse.ok) {
          const { token } = await tokenResponse.json();
          if (token) apiClient.setToken(token);
        }
        const data = await apiClient.getSubscription();
        if (!cancelled) {
          setSubscription(data);
        }
      } catch {
        if (!cancelled) setSubscription(null);
      } finally {
        if (!cancelled) setSubscriptionLoaded(true);
      }
    };
    loadSubscription();
    return () => { cancelled = true; };
  }, []);

  const planName = subscription?.plan?.name;
  const displayPlanName = planName && planName !== 'free' ? planName.charAt(0).toUpperCase() + planName.slice(1) : null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-4">
      <div className="max-w-md w-full bg-white dark:bg-zinc-900 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-800 p-8 text-center">
        <div className="mb-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20 mb-4">
            <CheckCircleIcon className="h-10 w-10 text-green-600 dark:text-green-400" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-950 dark:text-white mb-2">
            Pagamento Confirmado!
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {displayPlanName
              ? `Sua assinatura do plano ${displayPlanName} foi ativada. Você já pode usar todos os recursos do seu novo plano.`
              : 'Sua assinatura foi ativada com sucesso. Você já pode usar todos os recursos do seu novo plano.'}
          </p>
          {subscriptionLoaded && !displayPlanName && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
              Se o seu plano ainda não aparecer na página de assinatura, aguarde alguns segundos e atualize a página.
            </p>
          )}
        </div>

        {sessionId && (
          <div className="mb-6 p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              ID da Sessão: {sessionId}
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            onClick={() => router.push('/settings?tab=payment')}
            className="flex-1 bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            Ver Minha Assinatura
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push('/')}
            className="flex-1"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Voltar ao Início
          </Button>
        </div>
      </div>
    </div>
  );
}


