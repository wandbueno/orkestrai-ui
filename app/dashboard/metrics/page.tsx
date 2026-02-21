import { Card } from '@/components/ui/card';
import { ChartPieIcon } from '@heroicons/react/24/outline';

export default function MetricsPage() {
    return (
        <div className="space-y-6 animate-in fade-in duration-700 w-full min-w-0 pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-4">
                <div className="space-y-1">
                    <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Métricas</h1>
                    <p className="text-zinc-500 dark:text-zinc-400 font-medium">Análise de uso e desempenho da plataforma.</p>
                </div>
            </div>

            <div className="space-y-12">
                <Card className="p-16 border-2 border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-950/20 rounded-2xl shadow-sm overflow-hidden">
                    <div className="flex flex-col items-center text-center space-y-6">
                        <div className="h-20 w-20 bg-white dark:bg-zinc-900 rounded-2xl flex items-center justify-center shadow-md border border-zinc-200 dark:border-zinc-800">
                            <ChartPieIcon className="h-10 w-10 text-green-500 dark:text-green-400" />
                        </div>
                        <div className="max-w-md space-y-3">
                            <h2 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans">Em breve</h2>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium leading-relaxed">
                                Visualização detalhada de consumo de tokens, hits de cache e métricas de engajamento por agente e usuário.
                            </p>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
}
