'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import {
  CheckCircleIcon,
  ClockIcon,
  ExclamationCircleIcon,
  ArrowsPointingOutIcon,
  QueueListIcon,
  ArrowPathIcon,
  ChevronRightIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import type { WorkflowExecution, WorkflowExecutionStatus, WorkflowExecutionType } from '@/types/workflow';

const STATUS_LABEL: Record<WorkflowExecutionStatus, string> = {
  running: 'Em andamento',
  completed: 'Concluído',
  error: 'Erro',
};

const TYPE_LABEL: Record<WorkflowExecutionType, string> = {
  parallel: 'Paralelo',
  sequential: 'Sequencial',
  loop: 'Loop',
};

const STATUS_STYLES: Record<WorkflowExecutionStatus, string> = {
  completed:
    'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  running:
    'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  error:
    'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
};

interface WorkflowResultCardProps {
  execution: WorkflowExecution;
  onViewDetails: () => void;
  onRerun?: () => void;
  className?: string;
}

export function WorkflowResultCard({ execution, onViewDetails, onRerun, className }: WorkflowResultCardProps) {
  const status = execution.status;
  const durationSec =
    execution.durationMs != null ? (execution.durationMs / 1000).toFixed(1) : null;
  const TypeIcon =
    execution.executionType === 'parallel'
      ? ArrowsPointingOutIcon
      : execution.executionType === 'sequential'
        ? QueueListIcon
        : ArrowPathIcon;

  return (
    <div
      className={cn(
        'rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900/70 shadow-sm',
        'overflow-hidden w-full max-w-2xl',
        className
      )}
      data-system-event="workflow"
    >
      <div className="px-4 py-3.5">
        {/* Top: status badge + objective */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium',
              STATUS_STYLES[status]
            )}
          >
            {status === 'completed' && <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" />}
            {status === 'running' && <ClockIcon className="h-3.5 w-3.5 shrink-0" />}
            {status === 'error' && <ExclamationCircleIcon className="h-3.5 w-3.5 shrink-0" />}
            {STATUS_LABEL[status]}
          </span>
          <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {execution.objective}
          </span>
        </div>

        {/* Meta: agentes, tipo, duração */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <UserGroupIcon className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
            {execution.agents.length} agente{execution.agents.length !== 1 ? 's' : ''}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <TypeIcon className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
            {TYPE_LABEL[execution.executionType]}
          </span>
          {durationSec != null && (
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
              {durationSec}s
            </span>
          )}
        </div>

        {/* Action */}
        <div className="mt-3 flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 -ml-1.5"
            onClick={onViewDetails}
          >
            Ver detalhes
            <ChevronRightIcon className="h-3.5 w-3.5 ml-0.5" />
          </Button>
          {onRerun && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-zinc-500 dark:text-zinc-450 hover:text-zinc-700 dark:hover:text-zinc-300"
              onClick={onRerun}
            >
              Reexecutar
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
