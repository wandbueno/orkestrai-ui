'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { HomeIcon, ArrowLeftIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';

export default function NotFound() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-50 via-white to-zinc-100 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-zinc-200/30 dark:bg-zinc-800/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-zinc-300/20 dark:bg-zinc-700/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 text-center max-w-lg mx-auto">
        {/* Animated 404 */}
        <div className="relative mb-8">
          <h1 className="text-[150px] md:text-[200px] font-black text-transparent bg-clip-text bg-gradient-to-b from-zinc-300 to-zinc-400 dark:from-zinc-700 dark:to-zinc-800 leading-none select-none">
            404
          </h1>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-6xl md:text-7xl animate-bounce">
              🔍
            </div>
          </div>
        </div>

        {/* Message */}
        <div className="space-y-4 mb-10">
          <h2 className="text-2xl md:text-3xl font-bold text-zinc-900 dark:text-white">
            Oops! Página não encontrada
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 text-base md:text-lg max-w-md mx-auto">
            Parece que você se perdeu no caminho. A página que você está procurando não existe ou foi movida.
          </p>
        </div>

        {/* Fun message */}
        <div className="mb-10 px-6 py-4 bg-zinc-100/80 dark:bg-zinc-800/50 rounded-2xl border border-zinc-200/50 dark:border-zinc-700/50 backdrop-blur-sm">
          <p className="text-sm text-zinc-600 dark:text-zinc-400 italic">
            "Nem toda jornada leva ao destino esperado, mas toda aventura traz aprendizado." 
            <span className="block mt-1 text-xs text-zinc-500 dark:text-zinc-500">— Um robô filosófico 🤖</span>
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => router.back()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Voltar
          </button>
          
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-zinc-900 dark:bg-white dark:text-zinc-900 rounded-xl hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <HomeIcon className="h-4 w-4" />
            Ir para o início
          </Link>
        </div>

        {/* Helpful links */}
        <div className="mt-10 pt-8 border-t border-zinc-200 dark:border-zinc-800">
          <p className="text-xs text-zinc-500 dark:text-zinc-500 mb-4">
            Talvez você estivesse procurando por:
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/ai-chat"
              className="px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            >
              Chat com IA
            </Link>
            <Link
              href="/agents"
              className="px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            >
              Agentes
            </Link>
            <Link
              href="/library"
              className="px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            >
              Biblioteca
            </Link>
            <Link
              href="/settings"
              className="px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            >
              Configurações
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
