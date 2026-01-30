import { Card } from '@/components/ui/card';
import { ChartPieIcon } from '@heroicons/react/24/outline';

export default function MetricsPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-zinc-950 dark:text-white">Métricas</h1>
                <p className="text-zinc-500 dark:text-zinc-400">Análise de uso e desempenho da plataforma.</p>
            </div>

            <Card className="p-12 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 border-dashed">
                <div className="flex flex-col items-center text-center space-y-4">
                    <div className="p-4 bg-green-50 dark:bg-green-950/20 rounded-full">
                        <ChartPieIcon className="h-12 w-12 text-green-500" />
                    </div>
                    <div className="max-w-md">
                        <h2 className="text-xl font-semibold text-zinc-950 dark:text-white">Em breve</h2>
                        <p className="text-zinc-500 dark:text-zinc-400 mt-2">
                            Visualização detalhada de consumo de tokens, hits de cache e métricas de engajamento por agente e usuário.
                        </p>
                    </div>
                </div>
            </Card>
        </div>
    );
}
