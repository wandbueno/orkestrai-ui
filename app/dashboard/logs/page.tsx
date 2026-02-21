import { Card } from '@/components/ui/card';
import { ClipboardDocumentListIcon } from '@heroicons/react/24/outline';

export default function LogsPage() {
    return (
        <div className="space-y-6 animate-in fade-in duration-700 w-full min-w-0 pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-4">
                <div className="space-y-1">
                    <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Logs do Sistema</h1>
                    <p className="text-zinc-500 dark:text-zinc-400 font-medium">Monitoramento de eventos e auditoria.</p>
                </div>
            </div>

            <div className="space-y-12">
                <Card className="p-12 border-2 border-dashed border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-2xl">
                <div className="flex flex-col items-center text-center space-y-4">
                    <div className="p-4 bg-orange-50 dark:bg-orange-950/20 rounded-full">
                        <ClipboardDocumentListIcon className="h-12 w-12 text-orange-500" />
                    </div>
                    <div className="max-w-md">
                        <h2 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans">Em breve</h2>
                        <p className="text-zinc-500 dark:text-zinc-400 mt-2">
                            Histórico completo de ações administrativas, erros de sistema e traces de execução de agentes.
                        </p>
                    </div>
                </div>
            </Card>
            </div>
        </div>
    );
}
