'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronDownIcon, ChevronUpIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const RISCO_COLORS: Record<string, string> = {
  verde: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  amarelo: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  vermelho: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  sem_urgencia: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400',
};

interface TriagemCardProps {
  record: {
    id: string;
    record_type: string;
    content: any;
    created_at?: string;
    professional?: string;
  };
  defaultExpanded?: boolean;
}

export default function TriagemCard({ record, defaultExpanded = false }: TriagemCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const c = record.content || {};
  const classificacao = (c.classificacao_risco || c.classificacao || 'sem_urgencia').toLowerCase().replace(/\s/g, '_');
  const badgeClass = RISCO_COLORS[classificacao] || RISCO_COLORS.sem_urgencia;

  const paciente = c.paciente || {};
  const nome = paciente.nome || c.paciente_nome || '—';
  const queixa = c.queixa_principal || c.queixa || '—';
  const alergias = c.alergias || '—';
  const medicacao = c.medicacao_continua || c.medicacao || '—';
  const sinaisAlerta = c.sinais_alerta || '—';
  const resumo = c.resumo_texto || c.resumo || '—';

  return (
    <Card className="border-none bg-white dark:bg-zinc-900 shadow-sm rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800 overflow-hidden">
      <CardHeader
        className="cursor-pointer py-4 px-5 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
              <ExclamationTriangleIcon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="font-bold text-zinc-900 dark:text-white">Triagem</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {record.created_at ? format(new Date(record.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : '—'} • {record.professional || 'Sistema'}
              </p>
            </div>
            <Badge className={`${badgeClass} font-bold text-[10px] uppercase`}>
              {classificacao.replace('_', ' ')}
            </Badge>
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
              <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest mb-0.5">Alergias</p>
              <p className="text-zinc-900 dark:text-zinc-100 font-medium">{alergias}</p>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest mb-0.5">Medicamentos em uso</p>
              <p className="text-zinc-900 dark:text-zinc-100 font-medium">{medicacao}</p>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest mb-0.5">Sinais de alerta</p>
              <p className="text-zinc-900 dark:text-zinc-100 font-medium">{sinaisAlerta}</p>
            </div>
            {resumo && resumo !== '—' && (
              <div>
                <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest mb-0.5">Resumo</p>
                <p className="text-zinc-900 dark:text-zinc-100 font-medium">{resumo}</p>
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
