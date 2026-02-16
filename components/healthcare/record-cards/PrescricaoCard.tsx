'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface PrescricaoCardProps {
  record: {
    id: string;
    record_type: string;
    content: any;
    created_at?: string;
    professional?: string;
  };
  defaultExpanded?: boolean;
}

export default function PrescricaoCard({ record, defaultExpanded = false }: PrescricaoCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const c = record.content || {};
  const medicamentos = Array.isArray(c.medicamentos) ? c.medicamentos : [];
  const orientacoes = c.orientacoes || '';

  const summary = medicamentos.length > 0
    ? medicamentos.map((m: any) => m.nome || m.medicamento || m).join(', ')
    : 'Sem medicamentos';

  return (
    <Card className="border-none bg-white dark:bg-zinc-900 shadow-sm rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800 overflow-hidden">
      <CardHeader
        className="cursor-pointer py-4 px-5 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-400 font-black text-xs">
              Rx
            </div>
            <div>
              <p className="font-bold text-zinc-900 dark:text-white">Prescrição</p>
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
        <CardContent className="pt-0 px-5 pb-5 border-t border-zinc-100 dark:border-zinc-800">
          {medicamentos.length > 0 ? (
            <div className="space-y-3">
              <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">Medicamentos</p>
              <div className="space-y-2">
                {medicamentos.map((m: any, i: number) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 text-sm"
                  >
                    <p className="font-bold text-zinc-900 dark:text-white">
                      {m.nome || m.medicamento || m}
                    </p>
                    {(m.dosagem || m.posologia || m.duracao) && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                        {[m.dosagem, m.posologia, m.duracao].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              {orientacoes && (
                <div className="pt-2">
                  <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest mb-1">Orientações</p>
                  <p className="text-sm text-zinc-700 dark:text-zinc-300">{orientacoes}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 italic">{summary}</p>
          )}
        </CardContent>
      )}
    </Card>
  );
}
