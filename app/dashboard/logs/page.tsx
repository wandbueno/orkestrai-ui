import { Card } from '@/components/ui/card';
import { ClipboardDocumentListIcon } from '@heroicons/react/24/outline';

export default function LogsPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-zinc-950 dark:text-white">Logs do Sistema</h1>
                <p className="text-zinc-500 dark:text-zinc-400">Monitoramento de eventos e auditoria.</p>
            </div>

            <Card className="p-12 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 border-dashed">
                <div className="flex flex-col items-center text-center space-y-4">
                    <div className="p-4 bg-orange-50 dark:bg-orange-950/20 rounded-full">
                        <ClipboardDocumentListIcon className="h-12 w-12 text-orange-500" />
                    </div>
                    <div className="max-w-md">
                        <h2 className="text-xl font-semibold text-zinc-950 dark:text-white">Em breve</h2>
                        <p className="text-zinc-500 dark:text-zinc-400 mt-2">
                            Histórico completo de ações administrativas, erros de sistema e traces de execução de agentes.
                        </p>
                    </div>
                </div>
            </Card>
        </div>
    );
}
