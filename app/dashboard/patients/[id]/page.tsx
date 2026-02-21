'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ChevronLeftIcon,
  UserIcon,
  DocumentTextIcon,
  CalendarDaysIcon,
  ExclamationTriangleIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import { RecordCard } from '@/components/healthcare/record-cards';

export default function PatientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params.id as string;
  const [patient, setPatient] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPatient = async () => {
      try {
        setLoading(true);
        const data = await apiClient.getPatientDetails(patientId);
        setPatient(data);
      } catch (error) {
        toast.error('Erro ao carregar paciente');
        router.push('/dashboard/patients');
      } finally {
        setLoading(false);
      }
    };
    if (patientId) fetchPatient();
  }, [patientId, router]);

  if (loading || !patient) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 rounded-full border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 animate-spin" />
      </div>
    );
  }

  const records = patient.medical_records || [];
  const triagens = records.filter((r: any) => r.type === 'triagem');
  const hasAllergies = patient.allergies && patient.allergies !== 'nega' && patient.allergies.toLowerCase() !== 'não';
  const lastRecord = records[0];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1200px] w-full min-w-0 mx-auto pb-20">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/patients">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-lg">
            <ChevronLeftIcon className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">
            {patient.name}
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium text-sm">
            {patient.cpf_masked || patient.cpf || '—'} • {patient.phone || '—'}
          </p>
        </div>
      </div>

      {/* Resumo fixo - data nascimento, último atendimento, alergias */}
      <Card className="bg-white dark:bg-zinc-900 shadow-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <CardContent className="p-5">
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <CalendarDaysIcon className="h-4 w-4 text-zinc-400" />
              <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {patient.birth_date ? `Nasc: ${patient.birth_date}` : '—'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <UserCircleIcon className="h-4 w-4 text-zinc-400 shrink-0" />
              <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {lastRecord?.professional && lastRecord?.date ? (
                  <>
                    Último atendimento: {lastRecord.professional} em {format(new Date(lastRecord.date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    {lastRecord.appointment_id && (
                      <Link
                        href={`/dashboard/schedule/${lastRecord.appointment_id}`}
                        className="ml-1 text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                      >
                        (ver consulta)
                      </Link>
                    )}
                  </>
                ) : (
                  '—'
                )}
              </span>
            </div>
            {hasAllergies && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-red-100 dark:bg-red-900/30">
                <ExclamationTriangleIcon className="h-4 w-4 text-red-600 dark:text-red-400" />
                <span className="text-sm font-bold text-red-700 dark:text-red-300">
                  Alergias: {patient.allergies}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="prontuario" className="space-y-4">
        <TabsList className="bg-zinc-100 dark:bg-zinc-800 rounded-xl p-1">
          <TabsTrigger value="prontuario" className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-900">
            <DocumentTextIcon className="h-4 w-4 mr-2" />
            Prontuário
          </TabsTrigger>
          <TabsTrigger value="dados" className="rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-900">
            <UserIcon className="h-4 w-4 mr-2" />
            Dados do Paciente
          </TabsTrigger>
        </TabsList>

        <TabsContent value="prontuario" className="space-y-4 mt-4">
          <p className="text-zinc-500 dark:text-zinc-400 font-medium text-sm">
            Timeline cronológica dos registros médicos. Clique para expandir.
          </p>
          {records.length > 0 ? (
            <div className="space-y-4">
              {records.map((r: any) => (
                <RecordCard
                  key={r.id}
                  record={{
                    id: r.id,
                    record_type: r.type,
                    content: r.content,
                    created_at: r.date,
                    professional: r.professional,
                    appointment_id: r.appointment_id,
                  }}
                  defaultExpanded={false}
                />
              ))}
            </div>
          ) : (
            <Card className="border-dashed border-2 border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-900/30 rounded-2xl p-16 text-center">
              <DocumentTextIcon className="h-14 w-14 text-zinc-400 dark:text-zinc-500 mx-auto mb-4" />
              <p className="text-zinc-950 dark:text-white font-bold tracking-tight">Nenhum registro no prontuário</p>
              <p className="text-zinc-500 text-sm mt-1">
                Os registros de triagem, anamnese e prescrições aparecerão aqui.
              </p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="dados" className="mt-4">
          <Card className="bg-white dark:bg-zinc-900 shadow-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">Nome</p>
                  <p className="font-bold text-zinc-900 dark:text-white">{patient.name}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">CPF</p>
                  <p className="font-bold text-zinc-900 dark:text-white">{patient.cpf_masked || patient.cpf || '—'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">Data de nascimento</p>
                  <p className="font-bold text-zinc-900 dark:text-white">{patient.birth_date || '—'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">Telefone</p>
                  <p className="font-bold text-zinc-900 dark:text-white">{patient.phone || '—'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">E-mail</p>
                  <p className="font-bold text-zinc-900 dark:text-white">{patient.email || '—'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">Alergias</p>
                  <p className="font-bold text-zinc-900 dark:text-white">{patient.allergies || '—'}</p>
                </div>
              </div>
              <Link href={`/dashboard/patients?edit=${patient.id}`}>
                <Button variant="outline" className="rounded-xl font-bold uppercase text-[10px] tracking-widest">
                  Editar dados
                </Button>
              </Link>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
