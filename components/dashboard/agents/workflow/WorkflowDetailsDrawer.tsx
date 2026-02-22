'use client';

import React from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { CheckCircleIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline';
import { cn, cleanStreamContentForDisplay } from '@/lib/utils';
import type { WorkflowExecution, WorkflowExecutionType } from '@/types/workflow';

const TYPE_LABEL: Record<WorkflowExecutionType, string> = {
  parallel: 'Paralelo',
  sequential: 'Sequencial',
  loop: 'Loop',
};

interface WorkflowDetailsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  execution: WorkflowExecution | null;
}

export function WorkflowDetailsDrawer({
  open,
  onOpenChange,
  execution,
}: WorkflowDetailsDrawerProps) {
  if (!execution) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md flex flex-col bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
      >
        <SheetHeader className="text-left border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <SheetTitle className="text-base font-semibold text-zinc-900 dark:text-white">
            {execution.objective}
          </SheetTitle>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Execução {TYPE_LABEL[execution.executionType]} · {execution.agents.length} agente
            {execution.agents.length !== 1 ? 's' : ''}
            {execution.durationMs != null &&
              ` · ${(execution.durationMs / 1000).toFixed(1)}s`}
          </p>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto py-4 space-y-6">
          {/* O que cada agente retornou */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-3">
              Retorno de cada agente
            </h3>
            <ul className="space-y-4">
              {execution.agents.map((agent) => {
                const output = cleanStreamContentForDisplay(agent.summary || '');
                return (
                  <li
                    key={agent.id}
                    className={cn(
                      'rounded-lg border px-3 py-3',
                      'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900/80'
                    )}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      {agent.status === 'completed' ? (
                        <CheckCircleIcon className="h-4 w-4 text-zinc-500 dark:text-zinc-450 shrink-0" />
                      ) : (
                        <ExclamationCircleIcon className="h-4 w-4 text-amber-500 dark:text-amber-450 shrink-0" />
                      )}
                      <span className="text-sm font-medium text-zinc-900 dark:text-white">
                        {agent.name}
                      </span>
                    </div>
                    {output ? (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 pl-6 leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto">
                        {output}
                      </p>
                    ) : (
                      <p className="text-xs text-zinc-400 dark:text-zinc-500 pl-6 italic">
                        Sem output registrado
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Resumo do resultado */}
          {execution.finalSummary && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-3">
                Resumo do resultado
              </h3>
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900/80 px-3 py-3">
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                  {cleanStreamContentForDisplay(execution.finalSummary)}
                </p>
              </div>
            </section>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
