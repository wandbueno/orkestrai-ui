'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { XCircleIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function StripeCancelPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-4">
      <div className="max-w-md w-full bg-white dark:bg-zinc-900 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-800 p-8 text-center">
        <div className="mb-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 mb-4">
            <XCircleIcon className="h-10 w-10 text-zinc-600 dark:text-zinc-400" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-950 dark:text-white mb-2">
            Pagamento Cancelado
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Você cancelou o processo de pagamento. Nenhuma cobrança foi realizada.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            onClick={() => router.push('/settings?tab=payment')}
            className="flex-1 bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            Ver Planos Disponíveis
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


