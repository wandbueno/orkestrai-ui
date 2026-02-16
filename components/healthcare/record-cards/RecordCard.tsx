'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import TriagemCard from './TriagemCard';
import PrescricaoCard from './PrescricaoCard';
import AnamneseCard from './AnamneseCard';

const RECORD_TYPE_LABELS: Record<string, string> = {
  triagem: 'Triagem',
  prescricao: 'Prescrição',
  anamnese: 'Anamnese',
  evolucao: 'Evolução',
  atestado: 'Atestado',
  laudo: 'Laudo',
  exame_fisico: 'Exame Físico',
};

interface RecordCardProps {
  record: {
    id: string;
    record_type: string;
    content: any;
    created_at?: string;
    professional?: string;
    appointment_id?: string;
  };
  defaultExpanded?: boolean;
}

export default function RecordCard({ record, defaultExpanded = false }: RecordCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const type = record.record_type || '';

  if (type === 'triagem') {
    return <TriagemCard record={record} defaultExpanded={defaultExpanded} />;
  }
  if (type === 'prescricao') {
    return <PrescricaoCard record={record} defaultExpanded={defaultExpanded} />;
  }
  if (type === 'anamnese') {
    return <AnamneseCard record={record} defaultExpanded={defaultExpanded} />;
  }

  const c = record.content || {};
  const label = RECORD_TYPE_LABELS[type] || type;

  return (
    <Card className="border-none bg-white dark:bg-zinc-900 shadow-sm rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800 overflow-hidden">
      <CardHeader
        className="cursor-pointer py-4 px-5 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-zinc-900 dark:text-white">{label}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {record.created_at ? format(new Date(record.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : '—'} • {record.professional || 'Sistema'}
            </p>
          </div>
          {expanded ? (
            <ChevronUpIcon className="h-5 w-5 text-zinc-400" />
          ) : (
            <ChevronDownIcon className="h-5 w-5 text-zinc-400" />
          )}
        </div>
      </CardHeader>
      {expanded && (
        <CardContent className="pt-0 px-5 pb-5 border-t border-zinc-100 dark:border-zinc-800">
          <pre className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap font-sans">
            {JSON.stringify(c, null, 2)}
          </pre>
        </CardContent>
      )}
    </Card>
  );
}
