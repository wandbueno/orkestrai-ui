'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ChevronLeftIcon,
  UserIcon,
  CalendarIcon,
  ClockIcon,
  ChatBubbleLeftRightIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { apiClient } from '@/lib/apiClient';
import { RecordCard } from '@/components/healthcare/record-cards';

const STATUS_COLORS: Record<string, string> = {
  agendado: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  confirmado: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  em_atendimento: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  concluido: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400',
  cancelado: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

export default function AppointmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const appointmentId = params.id as string;
  const [appointment, setAppointment] = useState<any | null>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [apt, recordsRes] = await Promise.all([
          apiClient.getAppointmentDetails(appointmentId),
          apiClient.getAppointmentRecords(appointmentId).catch(() => ({ records: [] })),
        ]);
        setAppointment(apt);
        setRecords(recordsRes?.records || []);
      } catch (error) {
        toast.error('Consulta não encontrada');
        router.push('/dashboard/schedule');
      } finally {
        setLoading(false);
      }
    };
    if (appointmentId) fetchData();
  }, [appointmentId, router]);

  const handleStartTriage = () => {
    // Navigate to clinical agents with session_metadata for triagem
    // When user opens chat with triagem agent, session_metadata will be passed to backend
    const metadata = { appointment_id: appointmentId, patient_id: appointment?.patient_id };
    router.push(`/dashboard/clinical-agents?triage=1&appointment_id=${appointmentId}&patient_id=${appointment?.patient_id}`);
  };

  if (loading || !appointment) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 rounded-full border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 animate-spin" />
      </div>
    );
  }

  const triagem = records.find((r) => r.record_type === 'triagem');
  const outrosRegistros = records.filter((r) => r.record_type !== 'triagem');
  const statusColor = STATUS_COLORS[appointment.status] || '';

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1000px] w-full min-w-0 mx-auto pb-20">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/schedule">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-lg">
            <ChevronLeftIcon className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">
            Consulta
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium text-sm">
            {appointment.patient_name} • {appointment.date} às {appointment.time}
          </p>
        </div>
      </div>

      <Card className="bg-white dark:bg-zinc-900 shadow-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <UserIcon className="h-5 w-5 text-zinc-400" />
              <span className="font-bold text-zinc-900 dark:text-white">{appointment.patient_name}</span>
            </div>
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-zinc-400" />
              <span className="text-zinc-700 dark:text-zinc-300">
                {appointment.date} às {appointment.time}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ClockIcon className="h-5 w-5 text-zinc-400" />
              <span className="text-zinc-700 dark:text-zinc-300">
                {appointment.professional_name || 'Profissional pendente'}
              </span>
            </div>
            <Badge className={`${statusColor} font-bold text-[10px] uppercase`}>
              {appointment.status}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-zinc-950 dark:text-white">Registros desta consulta</h2>
          {(appointment.status === 'agendado' || appointment.status === 'confirmado' || appointment.status === 'em_atendimento') && (
            <Button
              className="bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 rounded-xl font-bold uppercase text-[10px] tracking-widest hover:bg-amber-200 dark:hover:bg-amber-900/50"
              onClick={handleStartTriage}
            >
              <ChatBubbleLeftRightIcon className="h-4 w-4 mr-2" />
              Iniciar triagem
            </Button>
          )}
        </div>

        {records.length > 0 ? (
          <div className="space-y-4">
            {triagem && (
              <div>
                <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest mb-2">Triagem</p>
                <RecordCard
                  record={triagem}
                  defaultExpanded={true}
                />
              </div>
            )}
            {outrosRegistros.map((r) => (
              <RecordCard key={r.id} record={r} defaultExpanded={false} />
            ))}
          </div>
        ) : (
          <Card className="border-dashed border-2 border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-900/30 rounded-2xl p-16 text-center">
            <ExclamationTriangleIcon className="h-14 w-14 text-zinc-400 dark:text-zinc-500 mx-auto mb-4" />
            <p className="text-zinc-950 dark:text-white font-bold tracking-tight">Nenhum registro nesta consulta</p>
            <p className="text-zinc-500 text-sm mt-1 mb-4">
              Inicie a triagem com o agente para registrar os dados do paciente.
            </p>
            <Button
              className="bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 rounded-xl font-bold"
              onClick={handleStartTriage}
            >
              Iniciar triagem
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
