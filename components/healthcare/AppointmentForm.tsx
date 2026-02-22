'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    apiClient,
    AppointmentCreateInput,
    BranchResponse,
    ProfessionalResponse,
} from '@/lib/apiClient';
import { toast } from 'sonner';
import {
    ArrowPathIcon as Loader2,
    PlusIcon,
    MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import PatientForm from './PatientForm';

const appointmentSchema = z.object({
    branch_id: z.string().min(1, 'Unidade é obrigatória'),
    patient_id: z.string().min(1, 'Paciente é obrigatório'),
    professional_id: z.string().optional().or(z.literal('')),
    specialty: z.string().optional().or(z.literal('')),
    appointment_type: z.string().optional().or(z.literal('consulta')),
    urgency: z.string().optional().or(z.literal('')),
    consultation_type: z.string().optional().or(z.literal('')),
    health_insurance_name: z.string().optional().or(z.literal('')),
    health_insurance_plan: z.string().optional().or(z.literal('')),
    health_insurance_number: z.string().optional().or(z.literal('')),
    health_insurance_validity: z.string().optional().or(z.literal('')),
    scheduled_date: z.string().min(1, 'Data é obrigatória'),
    scheduled_time: z.string().min(1, 'Horário é obrigatório'),
    reason: z.string().optional().or(z.literal('')),
    notes: z.string().optional().or(z.literal('')),
});

type AppointmentFormValues = z.infer<typeof appointmentSchema>;

interface AppointmentFormProps {
    initialData?: any | null;
    preselectDate?: string;
    preselectBranchId?: string;
    onSuccess: (data: { id: string }) => void;
    onCancel: () => void;
}

export default function AppointmentForm({
    initialData,
    preselectDate,
    preselectBranchId,
    onSuccess,
    onCancel,
}: AppointmentFormProps) {
    const [loading, setLoading] = useState(false);
    const [branches, setBranches] = useState<BranchResponse[]>([]);
    const [professionals, setProfessionals] = useState<ProfessionalResponse[]>([]);
    const [loadingProfessionals, setLoadingProfessionals] = useState(false);
    const [loadingBranches, setLoadingBranches] = useState(true);
    const [patientSearch, setPatientSearch] = useState('');
    const [patientResults, setPatientResults] = useState<any[]>([]);
    const [showPatientForm, setShowPatientForm] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState<any | null>(null);

    const {
        register,
        handleSubmit,
        control,
        watch,
        setValue,
        formState: { errors },
    } = useForm<AppointmentFormValues>({
        resolver: zodResolver(appointmentSchema),
        defaultValues: {
            branch_id: preselectBranchId || '',
            patient_id: initialData?.patient_id || '',
            professional_id: initialData?.professional_id || '',
            specialty: initialData?.specialty || '',
            appointment_type: initialData?.appointment_type || 'consulta',
            urgency: initialData?.urgency || '',
            consultation_type: initialData?.consultation_type || '',
            scheduled_date: preselectDate || initialData?.scheduled_date || '',
            scheduled_time: initialData?.scheduled_time || '',
            reason: initialData?.reason || '',
            notes: initialData?.notes || '',
        },
    });

    const branchId = watch('branch_id');

    useEffect(() => {
        let cancelled = false;
        const loadBranches = async () => {
            setLoadingBranches(true);
            try {
                const org = await apiClient.getMyOrganization();
                if (cancelled) return;
                let branchesList: BranchResponse[] = org?.branches ?? [];
                if (!branchesList.length && org?.id) {
                    try {
                        branchesList = await apiClient.getBranches(String(org.id));
                    } catch {
                        /* fallback */
                    }
                }
                if (cancelled) return;
                setBranches(branchesList);
                const branchIds = branchesList.map((b: BranchResponse) => String(b.id));
                if (preselectBranchId && branchIds.includes(String(preselectBranchId))) {
                    setValue('branch_id', String(preselectBranchId));
                } else if (branchesList.length === 1) {
                    setValue('branch_id', String(branchesList[0].id));
                }
            } catch {
                if (!cancelled) toast.error('Erro ao carregar unidades');
            } finally {
                if (!cancelled) setLoadingBranches(false);
            }
        };
        loadBranches();
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        if (!branchId) {
            setProfessionals([]);
            setValue('professional_id', '');
            return;
        }
        const load = async () => {
            setLoadingProfessionals(true);
            setValue('professional_id', '');
            try {
                const data = await apiClient.getProfessionals(String(branchId), { page_size: 100, only_medical: true });
                setProfessionals(data.items || []);
            } catch {
                setProfessionals([]);
            } finally {
                setLoadingProfessionals(false);
            }
        };
        load();
    }, [branchId]);

    const searchPatients = useCallback(async (term: string) => {
        if (!term.trim()) {
            setPatientResults([]);
            return;
        }
        const digitsOnly = term.replace(/\D/g, '');
        const isCpf = digitsOnly.length >= 3;
        try {
            const params = isCpf
                ? { cpf: digitsOnly, limit: 10 }
                : { name: term.trim(), limit: 10 };
            const data = await apiClient.getPatients(params);
            setPatientResults(data.patients || []);
        } catch {
            setPatientResults([]);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            searchPatients(patientSearch);
        }, 300);
        return () => clearTimeout(timer);
    }, [patientSearch, searchPatients]);

    useEffect(() => {
        if (!patientSearch.trim() && selectedPatient) {
            setSelectedPatient(null);
            setValue('patient_id', '');
        }
    }, [patientSearch]);

    const onSubmit = async (values: AppointmentFormValues) => {
        setLoading(true);
        try {
            const payload: AppointmentCreateInput = {
                branch_id: values.branch_id,
                patient_id: values.patient_id,
                professional_id: values.professional_id || undefined,
                specialty: values.specialty || undefined,
                appointment_type: values.appointment_type || 'consulta',
                urgency: values.urgency || undefined,
                consultation_type: values.consultation_type || undefined,
                health_insurance_name: values.consultation_type === 'plano' ? values.health_insurance_name || undefined : undefined,
                health_insurance_plan: values.consultation_type === 'plano' ? values.health_insurance_plan || undefined : undefined,
                health_insurance_number: values.consultation_type === 'plano' ? values.health_insurance_number || undefined : undefined,
                health_insurance_validity: values.consultation_type === 'plano' ? values.health_insurance_validity || undefined : undefined,
                scheduled_date: values.scheduled_date,
                scheduled_time: values.scheduled_time,
                reason: values.reason || undefined,
                notes: values.notes || undefined,
            };

            const result = await apiClient.createAppointment(payload);
            toast.success(result.message || 'Consulta agendada');
            onSuccess({ id: result.id });
        } catch (error: any) {
            toast.error(error instanceof Error ? error.message : 'Erro ao agendar');
        } finally {
            setLoading(false);
        }
    };

    const consultationType = watch('consultation_type');

    return (
        <>
            <Dialog open onOpenChange={() => onCancel()}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto modal-scrollbar pr-2">
                    <DialogHeader>
                        <DialogTitle>Agendar Consulta</DialogTitle>
                        <DialogDescription>
                            Preencha os dados da consulta. Selecione a unidade e o paciente.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        {/* Unidade */}
                        <div>
                            <Label htmlFor="branch_id">Unidade *</Label>
                            <Controller
                                name="branch_id"
                                control={control}
                                render={({ field }) => (
                                    <Select
                                        onValueChange={field.onChange}
                                        value={field.value || undefined}
                                        disabled={loadingBranches}
                                    >
                                        <SelectTrigger className="mt-1">
                                            <SelectValue
                                                placeholder={
                                                    loadingBranches
                                                        ? 'Carregando unidades...'
                                                        : branches.length === 0
                                                            ? 'Nenhuma unidade cadastrada'
                                                            : 'Selecione a unidade'
                                                }
                                            />
                                        </SelectTrigger>
                                        <SelectContent className="dropdown-scrollbar">
                                            {branches.map((b) => (
                                                <SelectItem key={b.id} value={String(b.id)}>
                                                    {b.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                            {errors.branch_id && <p className="text-red-500 text-xs mt-1">{errors.branch_id.message}</p>}
                        </div>

                        {/* Paciente */}
                        <div>
                            <Label>Paciente *</Label>
                            <div className="flex gap-2 mt-1">
                                <div className="relative flex-1">
                                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                                    <Input
                                        placeholder="Buscar por nome ou CPF..."
                                        value={patientSearch}
                                        onChange={(e) => setPatientSearch(e.target.value)}
                                        autoComplete="off"
                                        className="pl-10"
                                    />
                                </div>
                                <Button type="button" variant="outline" onClick={() => setShowPatientForm(true)}>
                                    <PlusIcon className="h-4 w-4 mr-1" />
                                    Novo
                                </Button>
                            </div>
                            {patientResults.length > 0 && (
                                <div className="mt-2 border rounded-lg max-h-32 overflow-y-auto custom-scrollbar">
                                    {patientResults.map((p) => (
                                        <div
                                            key={p.id}
                                            role="button"
                                            tabIndex={0}
                                            className={`w-full text-left px-4 py-2.5 cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors border-b border-zinc-100 dark:border-zinc-800 last:border-0 ${selectedPatient?.id === p.id ? 'bg-zinc-100 dark:bg-zinc-800' : ''}`}
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                setSelectedPatient(p);
                                                setValue('patient_id', p.id);
                                                setPatientSearch(p.name);
                                                setPatientResults([]);
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    setSelectedPatient(p);
                                                    setValue('patient_id', p.id);
                                                    setPatientSearch(p.name);
                                                    setPatientResults([]);
                                                }
                                            }}
                                        >
                                            {p.name} {p.cpf_masked ? `(${p.cpf_masked})` : ''}
                                        </div>
                                    ))}
                                </div>
                            )}
                            {selectedPatient && (
                                <p className="text-sm text-emerald-600 mt-1 font-medium">Paciente: {selectedPatient.name}</p>
                            )}
                            <Controller
                                name="patient_id"
                                control={control}
                                render={({ field }) => <input type="hidden" {...field} />}
                            />
                            {errors.patient_id && <p className="text-red-500 text-xs mt-1">{errors.patient_id.message}</p>}
                        </div>

                        {/* Médico */}
                        <div>
                            <Label htmlFor="professional_id">Médico responsável</Label>
                            <Controller
                                name="professional_id"
                                control={control}
                                render={({ field }) => (
                                    <Select
                                        onValueChange={field.onChange}
                                        value={field.value ? String(field.value) : undefined}
                                        disabled={!branchId || loadingProfessionals}
                                    >
                                        <SelectTrigger className="mt-1">
                                            <SelectValue
                                                placeholder={
                                                    !branchId
                                                        ? 'Selecione a unidade primeiro'
                                                        : loadingProfessionals
                                                            ? 'Carregando...'
                                                            : professionals.length === 0
                                                                ? 'Nenhum médico cadastrado nesta unidade'
                                                                : 'Selecione o médico'
                                                }
                                            />
                                        </SelectTrigger>
                                        <SelectContent className="dropdown-scrollbar">
                                            {professionals.map((p) => (
                                                <SelectItem key={p.id} value={String(p.id)}>
                                                    {p.name}{p.cargo?.name ? ` (${p.cargo.name})` : ''}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <Label htmlFor="specialty">Especialidade</Label>
                                <Input id="specialty" {...register('specialty')} placeholder="Ex: Cardiologia" className="mt-1" />
                            </div>
                            <div>
                                <Label htmlFor="appointment_type">Tipo</Label>
                                <Controller
                                    name="appointment_type"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value || 'consulta'}>
                                            <SelectTrigger className="mt-1">
                                                <SelectValue placeholder="Consulta" />
                                            </SelectTrigger>
                                            <SelectContent className="dropdown-scrollbar">
                                                <SelectItem value="consulta">Consulta</SelectItem>
                                                <SelectItem value="retorno">Retorno</SelectItem>
                                                <SelectItem value="exame">Exame</SelectItem>
                                                <SelectItem value="procedimento">Procedimento</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div>
                                <Label htmlFor="urgency">Urgência</Label>
                                <Controller
                                    name="urgency"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value || undefined}>
                                            <SelectTrigger className="mt-1">
                                                <SelectValue placeholder="Selecione a urgência" />
                                            </SelectTrigger>
                                            <SelectContent className="dropdown-scrollbar">
                                                <SelectItem value="emergencia">Emergência</SelectItem>
                                                <SelectItem value="urgencia">Urgência</SelectItem>
                                                <SelectItem value="rotina">Rotina</SelectItem>
                                                <SelectItem value="eletivo">Eletivo</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div>
                                <Label htmlFor="consultation_type">Particular ou Plano</Label>
                                <Controller
                                    name="consultation_type"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value || undefined}>
                                            <SelectTrigger className="mt-1">
                                                <SelectValue placeholder="Particular ou Plano" />
                                            </SelectTrigger>
                                            <SelectContent className="dropdown-scrollbar">
                                                <SelectItem value="particular">Particular</SelectItem>
                                                <SelectItem value="plano">Plano</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                        </div>

                        {consultationType === 'plano' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl">
                                <div>
                                    <Label htmlFor="health_insurance_name">Convênio</Label>
                                    <Input id="health_insurance_name" {...register('health_insurance_name')} className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="health_insurance_plan">Plano</Label>
                                    <Input id="health_insurance_plan" {...register('health_insurance_plan')} className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="health_insurance_number">Número carteirinha</Label>
                                    <Input id="health_insurance_number" {...register('health_insurance_number')} className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="health_insurance_validity">Validade</Label>
                                    <Input id="health_insurance_validity" type="date" {...register('health_insurance_validity')} className="mt-1" />
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <Label htmlFor="scheduled_date">Data *</Label>
                                <Input id="scheduled_date" type="date" {...register('scheduled_date')} className="mt-1" />
                                {errors.scheduled_date && <p className="text-red-500 text-xs mt-1">{errors.scheduled_date.message}</p>}
                            </div>
                            <div>
                                <Label htmlFor="scheduled_time">Horário *</Label>
                                <Input id="scheduled_time" type="time" {...register('scheduled_time')} className="mt-1" />
                                {errors.scheduled_time && <p className="text-red-500 text-xs mt-1">{errors.scheduled_time.message}</p>}
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="reason">Motivo</Label>
                            <Textarea id="reason" {...register('reason')} placeholder="Motivo da consulta" className="mt-1" rows={2} />
                        </div>

                        <div>
                            <Label htmlFor="notes">Observações</Label>
                            <Textarea id="notes" {...register('notes')} placeholder="Observações" className="mt-1" rows={2} />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onCancel}>
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={loading}>
                                {loading ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                        Agendando...
                                    </>
                                ) : (
                                    'Agendar'
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {showPatientForm && (
                <PatientForm
                    initialData={null}
                    onSuccess={(data) => {
                        setSelectedPatient({ id: data.id, name: data.name });
                        setValue('patient_id', data.id);
                        setShowPatientForm(false);
                        toast.success('Paciente cadastrado. Continue o agendamento.');
                    }}
                    onCancel={() => setShowPatientForm(false)}
                />
            )}
        </>
    );
}
