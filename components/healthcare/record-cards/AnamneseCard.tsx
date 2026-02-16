'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ChevronDownIcon, ChevronUpIcon, DocumentTextIcon } from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface AnamneseCardProps {
  record: {
    id: string;
    record_type: string;
    content: any;
    created_at?: string;
    professional?: string;
  };
  defaultExpanded?: boolean;
}

export default function AnamneseCard({ record, defaultExpanded = false }: AnamneseCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const c = record.content || {};
  const queixa = c.queixa_principal || c.queixa || '—';
  const historia = c.historia_doenca_atual || c.historia || '—';
  const antecedentes = c.antecedentes || '—';

  const summary = typeof queixa === 'string' ? queixa.slice(0, 80) + (queixa.length > 80 ? '...' : '') : '—';

  return (
    <Card className="border-none bg-white dark:bg-zinc-900 shadow-sm rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800 overflow-hidden">
      <CardHeader
        className="cursor-pointer py-4 px-5 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-violet-100 dark:bg-violet-900/40 flex items-center justify-center">
              <DocumentTextIcon className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            </div>
            <div>
              <p className="font-bold text-zinc-900 dark:text-white">Anamnese</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {record.created_at ? format(new Date(record.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : '—'} • {record.professional || 'Sistema'}
              </p>
            </div>
          </div>
          {expanded ? (
            <ChevronUpIcon className="h-5 w-5 text-zinc-400" />
          ) : (
            <ChevronDownIcon className="h-5 w-5 text-zinc-400" />
          )}
        </div>
      </CardHeader>
      {expanded && (
        <CardContent className="pt-0 px-5 pb-5 space-y-4 border-t border-zinc-100 dark:border-zinc-800">
          <div className="grid gap-3 text-sm">
            <div>
              <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest mb-0.5">Queixa principal</p>
              <p className="text-zinc-900 dark:text-zinc-100 font-medium">{queixa}</p>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest mb-0.5">História da doença atual</p>
              <p className="text-zinc-900 dark:text-zinc-100 font-medium whitespace-pre-wrap">{historia}</p>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest mb-0.5">Antecedentes</p>
              <p className="text-zinc-900 dark:text-zinc-100 font-medium whitespace-pre-wrap">{antecedentes}</p>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
