'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    CalendarIcon,
    ClockIcon,
    UserIcon,
    MapPinIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    PlusIcon
} from '@heroicons/react/24/outline';
import { toast } from 'sonner';
import { format, addDays, subDays, isToday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { apiClient } from '@/lib/apiClient';

export default function ScheduleManagement() {
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [appointments, setAppointments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchAppointments = async () => {
        try {
            setLoading(true);
            const dateStr = format(selectedDate, 'yyyy-MM-dd');
            const data = await apiClient.getAppointments({
                date_from: dateStr,
                date_to: dateStr
            });
            if (data.appointments) {
                setAppointments(data.appointments);
            }
        } catch (error) {
            toast.error('Erro ao carregar agenda');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointments();
    }, [selectedDate]);

    const statusColors: any = {
        'agendado': 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
        'confirmado': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
        'em_atendimento': 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
        'concluido': 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400',
        'cancelado': 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500 max-w-[1200px] mx-auto pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                    <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Agenda Médica</h1>
                    <p className="text-zinc-500 dark:text-zinc-400 font-medium lowercase">
                        {format(selectedDate, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setSelectedDate(subDays(selectedDate, 1))}
                        className="rounded-xl border-zinc-200 dark:border-zinc-800"
                    >
                        <ChevronLeftIcon className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() => setSelectedDate(new Date())}
                        className="rounded-xl border-zinc-200 dark:border-zinc-800 font-bold uppercase text-[10px] tracking-widest"
                    >
                        Hoje
                    </Button>
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setSelectedDate(addDays(selectedDate, 1))}
                        className="rounded-xl border-zinc-200 dark:border-zinc-800"
                    >
                        <ChevronRightIcon className="h-4 w-4" />
                    </Button>
                    <Button className="h-10 px-4 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-xl font-bold flex items-center gap-2 ml-2 uppercase text-[10px] tracking-widest shadow-lg transition-all hover:opacity-90">
                        <PlusIcon className="h-4 w-4 stroke-[3]" />
                        Novo Agendamento
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Calendar Selector or Summary */}
                <div className="lg:col-span-1 space-y-6">
                    <Card className="border-none bg-white dark:bg-zinc-900 shadow-sm rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800 overflow-hidden">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-black uppercase tracking-widest text-zinc-400">Resumo do Dia</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl">
                                <span className="text-xs font-bold text-zinc-500 uppercase tracking-tight">Total</span>
                                <span className="text-lg font-black text-zinc-900 dark:text-white">{appointments.length}</span>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-emerald-50 dark:bg-emerald-900/10 rounded-xl">
                                <span className="text-xs font-bold text-emerald-600 uppercase tracking-tight">Confirmados</span>
                                <span className="text-lg font-black text-emerald-600">{appointments.filter(a => a.status === 'confirmado').length}</span>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-900/10 rounded-xl">
                                <span className="text-xs font-bold text-blue-600 uppercase tracking-tight">Pendentes</span>
                                <span className="text-lg font-black text-blue-600">{appointments.filter(a => a.status === 'agendado').length}</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Timeline */}
                <div className="lg:col-span-2 space-y-4">
                    {loading ? (
                        <div className="flex justify-center py-20">
                            <div className="h-8 w-8 border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 rounded-full animate-spin" />
                        </div>
                    ) : appointments.length > 0 ? (
                        <div className="space-y-3">
                            {appointments.map((apt) => (
                                <Card key={apt.id} className="border-none bg-white dark:bg-zinc-900 shadow-sm rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800 hover:ring-zinc-400 dark:hover:ring-zinc-600 transition-all overflow-hidden group">
                                    <div className="flex">
                                        {/* Status bar */}
                                        <div className={`w-1.5 ${apt.status === 'confirmado' ? 'bg-emerald-500' : apt.status === 'agendado' ? 'bg-blue-500' : 'bg-zinc-300'}`} />

                                        <CardContent className="p-5 flex-1 flex items-center justify-between">
                                            <div className="flex items-center gap-6">
                                                <div className="text-center min-w-[60px] space-y-1">
                                                    <p className="text-lg font-black text-zinc-900 dark:text-white tracking-tighter">
                                                        {apt.time ? apt.time.substring(0, 5) : '--:--'}
                                                    </p>
                                                    <ClockIcon className="h-3 w-3 mx-auto text-zinc-400" />
                                                </div>

                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <h3 className="font-bold text-zinc-900 dark:text-white">{apt.patient_name}</h3>
                                                        <Badge variant="outline" className={`text-[9px] font-black uppercase border-none px-2 py-0 ${statusColors[apt.status] || ''}`}>
                                                            {apt.status}
                                                        </Badge>
                                                    </div>
                                                    <div className="flex items-center gap-3 text-[10px] font-medium text-zinc-500 tracking-tight">
                                                        <span className="flex items-center gap-1">
                                                            <UserIcon className="h-3 w-3" />
                                                            {apt.professional_name || 'Dr(a). pendente'}
                                                        </span>
                                                        <span className="flex items-center gap-1">
                                                            <MapPinIcon className="h-3 w-3" />
                                                            {apt.type || 'Consulta'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button variant="ghost" size="sm" className="rounded-lg font-bold text-[10px] uppercase tracking-widest text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                                                    Detalhes
                                                </Button>
                                                <Button size="sm" className="bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-lg font-bold text-[10px] uppercase tracking-widest hover:bg-zinc-200 dark:hover:bg-zinc-700">
                                                    Confirmar
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <Card className="border-dashed border-2 border-zinc-200 dark:border-zinc-800 bg-transparent rounded-2xl p-20 text-center space-y-4">
                            <CalendarIcon className="h-12 w-12 text-zinc-300 mx-auto" />
                            <div className="space-y-1">
                                <p className="text-zinc-950 dark:text-white font-bold tracking-tight">Nenhum agendamento para este dia</p>
                                <p className="text-zinc-500 text-sm">Aproveite para organizar suas tarefas ou criar um novo horário.</p>
                            </div>
                            <Button variant="outline" className="rounded-xl font-bold uppercase text-[10px] tracking-widest">
                                Adicionar Horário
                            </Button>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}
