'use client';

import React, { useContext, useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { UserDetailsContext } from '@/contexts/layout';
import { canCreateAppointments } from '@/lib/roles';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    CalendarIcon,
    ClockIcon,
    UserIcon,
    MapPinIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    PlusIcon,
    MagnifyingGlassIcon,
    XMarkIcon,
    CalendarDaysIcon,
    Squares2X2Icon,
    ListBulletIcon,
} from '@heroicons/react/24/outline';
import { toast } from 'sonner';
import { format, addDays, subDays, addWeeks, subWeeks, addMonths, subMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { apiClient } from '@/lib/apiClient';

type ViewMode = 'day' | 'week' | 'month';

export default function ScheduleManagement() {
    const router = useRouter();
    const userDetails = useContext(UserDetailsContext);
    const canCreate = canCreateAppointments(userDetails?.role);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [viewMode, setViewMode] = useState<ViewMode>('day');
    const [appointments, setAppointments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Filters
    const [searchPatient, setSearchPatient] = useState('');
    const [searchCpf, setSearchCpf] = useState('');
    const [filterStatus, setFilterStatus] = useState<string>('all');

    const getDateRange = () => {
        switch (viewMode) {
            case 'week':
                return {
                    from: startOfWeek(selectedDate, { weekStartsOn: 0 }),
                    to: endOfWeek(selectedDate, { weekStartsOn: 0 })
                };
            case 'month':
                return {
                    from: startOfMonth(selectedDate),
                    to: endOfMonth(selectedDate)
                };
            default:
                return {
                    from: selectedDate,
                    to: selectedDate
                };
        }
    };

    const fetchAppointments = async () => {
        try {
            setLoading(true);
            const range = getDateRange();
            const data = await apiClient.getAppointments({
                date_from: format(range.from, 'yyyy-MM-dd'),
                date_to: format(range.to, 'yyyy-MM-dd')
            });
            setAppointments(data?.appointments ?? []);
        } catch (error) {
            toast.error('Erro ao carregar agenda');
            setAppointments([]);
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointments();
    }, [selectedDate, viewMode]);

    const filteredAppointments = useMemo(() => {
        return appointments.filter((apt) => {
            const matchesPatient = !searchPatient.trim() ||
                apt.patient_name?.toLowerCase().includes(searchPatient.toLowerCase());
            const matchesCpf = !searchCpf.trim() ||
                (apt.patient_cpf || '').replace(/\D/g, '').includes(searchCpf.replace(/\D/g, ''));
            const matchesStatus = filterStatus === 'all' || apt.status === filterStatus;
            return matchesPatient && matchesCpf && matchesStatus;
        });
    }, [appointments, searchPatient, searchCpf, filterStatus]);

    const handleClearFilters = () => {
        setSearchPatient('');
        setSearchCpf('');
        setFilterStatus('all');
    };

    const hasActiveFilters = searchPatient || searchCpf || filterStatus !== 'all';

    const navigatePrevious = () => {
        switch (viewMode) {
            case 'week':
                setSelectedDate(subWeeks(selectedDate, 1));
                break;
            case 'month':
                setSelectedDate(subMonths(selectedDate, 1));
                break;
            default:
                setSelectedDate(subDays(selectedDate, 1));
        }
    };

    const navigateNext = () => {
        switch (viewMode) {
            case 'week':
                setSelectedDate(addWeeks(selectedDate, 1));
                break;
            case 'month':
                setSelectedDate(addMonths(selectedDate, 1));
                break;
            default:
                setSelectedDate(addDays(selectedDate, 1));
        }
    };

    const getDateLabel = () => {
        const range = getDateRange();
        switch (viewMode) {
            case 'week':
                return `${format(range.from, "dd MMM", { locale: ptBR })} - ${format(range.to, "dd MMM yyyy", { locale: ptBR })}`;
            case 'month':
                return format(selectedDate, "MMMM 'de' yyyy", { locale: ptBR });
            default:
                return format(selectedDate, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR });
        }
    };

    const statusColors: any = {
        'agendado': 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
        'confirmado': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
        'em_atendimento': 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
        'concluido': 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400',
        'cancelado': 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    };

    const statusLabels: any = {
        'agendado': 'Agendado',
        'confirmado': 'Confirmado',
        'em_atendimento': 'Em Atendimento',
        'concluido': 'Concluído',
        'cancelado': 'Cancelado',
    };

    // Group appointments by date for week/month views
    const appointmentsByDate = useMemo(() => {
        const grouped: { [key: string]: any[] } = {};
        filteredAppointments.forEach((apt) => {
            const dateKey = apt.date || '';
            if (!grouped[dateKey]) grouped[dateKey] = [];
            grouped[dateKey].push(apt);
        });
        return grouped;
    }, [filteredAppointments]);

    const renderDayView = () => (
        <div className="space-y-4">
            {loading ? (
                <div className="flex justify-center py-20">
                    <div className="h-8 w-8 border-4 border-zinc-200 dark:border-zinc-700 border-t-zinc-950 dark:border-t-zinc-100 rounded-full animate-spin" />
                </div>
            ) : filteredAppointments.length > 0 ? (
                filteredAppointments.map((apt) => (
                    <Card
                        key={apt.id}
                        className="bg-white dark:bg-zinc-900 shadow-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-600 transition-all overflow-hidden group cursor-pointer"
                        onClick={() => router.push(`/dashboard/schedule/${apt.id}`)}
                    >
                        <div className="flex">
                            <div className={`w-1.5 ${apt.status === 'confirmado' ? 'bg-emerald-500' : apt.status === 'agendado' ? 'bg-blue-500' : apt.status === 'cancelado' ? 'bg-red-500' : 'bg-zinc-300'}`} />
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
                                                {statusLabels[apt.status] || apt.status}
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
                                    {apt.status === 'agendado' || apt.status === 'confirmado' ? (
                                        <Button
                                            size="sm"
                                            className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-lg font-bold text-[10px] uppercase tracking-widest hover:bg-amber-200 dark:hover:bg-amber-900/50"
                                            onClick={async () => {
                                                try {
                                                    await apiClient.updateAppointmentStatus(apt.id, 'em_atendimento');
                                                    toast.success('Atendimento iniciado');
                                                    fetchAppointments();
                                                } catch (e: any) {
                                                    toast.error(e?.message || 'Erro ao iniciar atendimento');
                                                }
                                            }}
                                        >
                                            Iniciar Atendimento
                                        </Button>
                                    ) : null}
                                </div>
                            </CardContent>
                        </div>
                    </Card>
                ))
            ) : (
                    <Card className="border-dashed border-2 border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-900/30 rounded-2xl p-20 text-center space-y-4">
                    <CalendarIcon className="h-14 w-14 text-zinc-400 dark:text-zinc-500 mx-auto" />
                    <div className="space-y-1">
                        <p className="text-zinc-950 dark:text-white font-bold tracking-tight">Nenhum agendamento encontrado</p>
                        <p className="text-zinc-500 text-sm">
                            {hasActiveFilters ? 'Tente ajustar os filtros de busca.' : 'Aproveite para organizar suas tarefas ou criar um novo horário.'}
                        </p>
                    </div>
                    {canCreate && (
                        <Button
                            variant="outline"
                            className="rounded-xl font-bold uppercase text-[10px] tracking-widest"
                            onClick={() => router.push(`/dashboard/schedule/new?date=${format(selectedDate, 'yyyy-MM-dd')}`)}
                        >
                            Adicionar Horário
                        </Button>
                    )}
                </Card>
            )}
        </div>
    );

    const renderWeekView = () => {
        const range = getDateRange();
        const days = eachDayOfInterval({ start: range.from, end: range.to });

        return (
            <div className="space-y-4">
                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="h-8 w-8 border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 rounded-full animate-spin" />
                    </div>
                ) : (
                    <div className="grid grid-cols-7 gap-2">
                        {days.map((day) => {
                            const dateKey = format(day, 'yyyy-MM-dd');
                            const dayAppointments = appointmentsByDate[dateKey] || [];
                            const isCurrentDay = isToday(day);

                            return (
                                <div
                                    key={dateKey}
                                    className={`min-h-[200px] rounded-xl p-3 border transition-all duration-200 ${
                                        isCurrentDay
                                            ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 ring-2 ring-blue-400/50'
                                            : 'bg-white dark:bg-zinc-900/80 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                                    }`}
                                >
                                    <div className="text-center mb-3">
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                                            {format(day, 'EEE', { locale: ptBR })}
                                        </p>
                                        <p className={`text-lg font-black ${isCurrentDay ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-900 dark:text-white'}`}>
                                            {format(day, 'd')}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        {dayAppointments.slice(0, 3).map((apt) => (
                                            <div
                                                key={apt.id}
                                                className={`text-[9px] p-2 rounded-lg truncate ${statusColors[apt.status] || 'bg-zinc-100'}`}
                                            >
                                                <span className="font-bold">{apt.time?.substring(0, 5)}</span>
                                                <span className="ml-1 opacity-70">{apt.patient_name}</span>
                                            </div>
                                        ))}
                                        {dayAppointments.length > 3 && (
                                            <p className="text-[9px] text-center text-zinc-500 font-medium">
                                                +{dayAppointments.length - 3} mais
                                            </p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        );
    };

    const renderMonthView = () => {
        const range = getDateRange();
        const days = eachDayOfInterval({ start: range.from, end: range.to });
        const startPadding = range.from.getDay();

        return (
            <div className="space-y-4">
                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="h-8 w-8 border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 rounded-full animate-spin" />
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-7 gap-1 text-center border-b border-zinc-200 dark:border-zinc-800 pb-2 mb-1">
                            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
                                <p key={d} className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400 py-2">{d}</p>
                            ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                            {Array.from({ length: startPadding }).map((_, i) => (
                                <div key={`pad-${i}`} className="min-h-[88px] rounded-lg bg-zinc-50/50 dark:bg-zinc-900/30" />
                            ))}
                            {days.map((day) => {
                                const dateKey = format(day, 'yyyy-MM-dd');
                                const dayAppointments = appointmentsByDate[dateKey] || [];
                                const isCurrentDay = isToday(day);

                                return (
                                    <div
                                        key={dateKey}
                                        className={`min-h-[88px] rounded-lg p-2 cursor-pointer transition-all duration-200 border ${
                                            isCurrentDay
                                                ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 ring-1 ring-blue-400/50 hover:bg-blue-100 dark:hover:bg-blue-950/50'
                                                : 'bg-white dark:bg-zinc-900/80 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700'
                                        }`}
                                        onClick={() => {
                                            setSelectedDate(day);
                                            setViewMode('day');
                                        }}
                                    >
                                        <p className={`text-sm font-bold ${isCurrentDay ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-900 dark:text-white'}`}>
                                            {format(day, 'd')}
                                        </p>
                                        {dayAppointments.length > 0 && (
                                            <div className="mt-1 space-y-0.5">
                                                {dayAppointments.slice(0, 2).map((apt) => (
                                                    <div
                                                        key={apt.id}
                                                        className={`text-[8px] px-1 py-0.5 rounded truncate ${statusColors[apt.status] || 'bg-zinc-100'}`}
                                                    >
                                                        {apt.time?.substring(0, 5)} {apt.patient_name?.split(' ')[0]}
                                                    </div>
                                                ))}
                                                {dayAppointments.length > 2 && (
                                                    <p className="text-[8px] text-zinc-500 font-medium">+{dayAppointments.length - 2}</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
        );
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-700 w-full min-w-0 pb-20">
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 pb-4">
                <div className="space-y-2">
                    <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Agenda Médica</h1>
                    <p className="text-zinc-500 dark:text-zinc-400 font-medium lowercase capitalize-first">
                        {getDateLabel()}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {/* View Mode Toggle */}
                    <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 rounded-xl p-1">
                        <Button
                            variant={viewMode === 'day' ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => setViewMode('day')}
                            className={`rounded-lg font-bold text-[10px] uppercase tracking-widest ${viewMode === 'day' ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-sm' : ''}`}
                        >
                            <ListBulletIcon className="h-4 w-4 mr-1" />
                            Dia
                        </Button>
                        <Button
                            variant={viewMode === 'week' ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => setViewMode('week')}
                            className={`rounded-lg font-bold text-[10px] uppercase tracking-widest ${viewMode === 'week' ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-sm' : ''}`}
                        >
                            <Squares2X2Icon className="h-4 w-4 mr-1" />
                            Semana
                        </Button>
                        <Button
                            variant={viewMode === 'month' ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => setViewMode('month')}
                            className={`rounded-lg font-bold text-[10px] uppercase tracking-widest ${viewMode === 'month' ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-sm' : ''}`}
                        >
                            <CalendarDaysIcon className="h-4 w-4 mr-1" />
                            Mês
                        </Button>
                    </div>

                    {/* Navigation */}
                    <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl p-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={navigatePrevious}
                            className="rounded-lg h-9 w-9 hover:bg-white dark:hover:bg-zinc-700"
                        >
                            <ChevronLeftIcon className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedDate(new Date())}
                            className="rounded-lg font-bold text-[10px] uppercase tracking-widest min-w-[70px] hover:bg-white dark:hover:bg-zinc-700"
                        >
                            Hoje
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={navigateNext}
                            className="rounded-lg h-9 w-9 hover:bg-white dark:hover:bg-zinc-700"
                        >
                            <ChevronRightIcon className="h-4 w-4" />
                        </Button>
                    </div>
                    {canCreate && (
                        <Button
                            className="h-10 px-4 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-xl font-bold flex items-center gap-2 ml-2 uppercase text-[10px] tracking-widest shadow-lg transition-all hover:opacity-90"
                            onClick={() => router.push(`/dashboard/schedule/new?date=${format(selectedDate, 'yyyy-MM-dd')}`)}
                        >
                            <PlusIcon className="h-4 w-4 stroke-[3]" />
                            Novo Agendamento
                        </Button>
                    )}
                </div>
            </div>

            {/* Filters */}
            <Card className="bg-white dark:bg-zinc-900 shadow-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                <CardContent className="p-4">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative flex-1 min-w-[200px]">
                            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                            <Input
                                placeholder="Buscar por nome do paciente..."
                                value={searchPatient}
                                onChange={(e) => setSearchPatient(e.target.value)}
                                className="pl-10 h-10 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-xl font-medium placeholder:text-zinc-400"
                            />
                        </div>
                        <div className="relative w-[180px]">
                            <Input
                                placeholder="CPF do paciente..."
                                value={searchCpf}
                                onChange={(e) => setSearchCpf(e.target.value)}
                                className="h-10 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-xl font-medium placeholder:text-zinc-400"
                            />
                        </div>
                        <Select value={filterStatus} onValueChange={setFilterStatus}>
                            <SelectTrigger className="w-[160px] h-10 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-xl font-medium">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos os status</SelectItem>
                                <SelectItem value="agendado">Agendado</SelectItem>
                                <SelectItem value="confirmado">Confirmado</SelectItem>
                                <SelectItem value="em_atendimento">Em Atendimento</SelectItem>
                                <SelectItem value="concluido">Concluído</SelectItem>
                                <SelectItem value="cancelado">Cancelado</SelectItem>
                            </SelectContent>
                        </Select>
                        {hasActiveFilters && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleClearFilters}
                                className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white rounded-xl font-bold text-[10px] uppercase tracking-widest"
                            >
                                <XMarkIcon className="h-4 w-4 mr-1" />
                                Limpar
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Summary Sidebar */}
                <div className="lg:col-span-1 space-y-4">
                    <Card className="bg-white dark:bg-zinc-900 shadow-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-black uppercase tracking-widest text-zinc-400">Resumo</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl">
                                <span className="text-xs font-bold text-zinc-500 uppercase tracking-tight">Total</span>
                                <span className="text-lg font-black text-zinc-900 dark:text-white">{filteredAppointments.length}</span>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-900/10 rounded-xl">
                                <span className="text-xs font-bold text-emerald-600 uppercase tracking-tight">Confirmados</span>
                                <span className="text-lg font-black text-emerald-600">{filteredAppointments.filter(a => a.status === 'confirmado').length}</span>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/10 rounded-xl">
                                <span className="text-xs font-bold text-blue-600 uppercase tracking-tight">Pendentes</span>
                                <span className="text-lg font-black text-blue-600">{filteredAppointments.filter(a => a.status === 'agendado').length}</span>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/10 rounded-xl">
                                <span className="text-xs font-bold text-amber-600 uppercase tracking-tight">Em Atendimento</span>
                                <span className="text-lg font-black text-amber-600">{filteredAppointments.filter(a => a.status === 'em_atendimento').length}</span>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-xl">
                                <span className="text-xs font-bold text-red-600 uppercase tracking-tight">Cancelados</span>
                                <span className="text-lg font-black text-red-600">{filteredAppointments.filter(a => a.status === 'cancelado').length}</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Appointments View */}
                <div className="lg:col-span-3">
                    {viewMode === 'day' && renderDayView()}
                    {viewMode === 'week' && renderWeekView()}
                    {viewMode === 'month' && renderMonthView()}
                </div>
            </div>

        </div>
    );
}
