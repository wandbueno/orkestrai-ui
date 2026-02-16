'use client';

import React, { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { passwordSchema } from '@/lib/auth-schemas';
import { IMaskInput } from 'react-imask';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';
import {
    apiClient,
    ProfessionalCreateInput,
    CargoResponse,
    ProfessionalResponse,
    ProfessionalWithPasswordResponse
} from '@/lib/apiClient';
import { toast } from 'sonner';
import {
    UserIcon,
    EnvelopeIcon,
    IdentificationIcon,
    BriefcaseIcon,
    ShieldCheckIcon,
    ChatBubbleLeftRightIcon,
    ArrowPathIcon as Loader2,
    CheckCircleIcon,
    KeyIcon,
    ClipboardIcon
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";

const professionalSchema = z.object({
    name: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres').max(100, 'Nome deve ter no máximo 100 caracteres'),
    email: z.string().email('E-mail inválido').max(255, 'E-mail deve ter no máximo 255 caracteres'),
    whatsapp: z.string().max(20, 'WhatsApp deve ter no máximo 20 caracteres').optional().or(z.literal('')),
    professional_register: z.string().max(50, 'Registro profissional deve ter no máximo 50 caracteres').optional().or(z.literal('')),
    cargo_id: z.string().min(1, 'Cargo é obrigatório'),
    role: z.string().min(1, 'Nível de acesso é obrigatório'),
    is_active: z.boolean().default(true),
    password: z
      .union([
        z.literal(''),
        passwordSchema
      ])
      .optional()
      .default(''),
});

type ProfessionalFormValues = z.infer<typeof professionalSchema>;

interface ProfessionalFormProps {
    branchId: string;
    organizationId: string;
    initialData?: ProfessionalResponse | null;
    onSuccess: (data: ProfessionalWithPasswordResponse) => void;
    onCancel: () => void;
}

export default function ProfessionalForm({ branchId, organizationId, initialData, onSuccess, onCancel }: ProfessionalFormProps) {
    const [loading, setLoading] = useState(false);
    const [cargos, setCargos] = useState<CargoResponse[]>([]);
    const [loadingCargos, setLoadingCargos] = useState(true);

    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm<ProfessionalFormValues>({
        resolver: zodResolver(professionalSchema),
        defaultValues: initialData ? {
            name: initialData.name,
            email: initialData.email,
            whatsapp: initialData.whatsapp || '',
            professional_register: initialData.professional_register || '',
            cargo_id: initialData.cargo_id?.toString() || '',
            role: initialData.role || 'PROFISSIONAL_SAUDE',
            is_active: initialData.is_active
        } : {
            role: 'PROFISSIONAL_SAUDE',
            is_active: true
        }
    });

    useEffect(() => {
        const fetchCargos = async () => {
            try {
                const data = await apiClient.getCargos(organizationId);
                // If no cargos, add some defaults locally or ask to seed
                if (data.length === 0) {
                    // Seed basic cargos if none exist (simplified for this task)
                    const defaults = [
                        { name: 'Médico(a)', is_medical: true },
                        { name: 'Enfermeiro(a)', is_medical: false },
                        { name: 'Técnico de Enfermagem', is_medical: false },
                        { name: 'Recepcionista', is_medical: false },
                        { name: 'Administrador(a)', is_medical: false },
                    ];

                    for (const d of defaults) {
                        await apiClient.createCargo(organizationId, d);
                    }
                    const updated = await apiClient.getCargos(organizationId);
                    setCargos(updated);
                } else {
                    setCargos(data);
                }
            } catch (error) {
                console.error('Erro ao buscar cargos:', error);
                toast.error('Não foi possível carregar a lista de cargos.');
            } finally {
                setLoadingCargos(false);
            }
        };

        fetchCargos();
    }, [organizationId]);

    const onSubmit = async (data: ProfessionalFormValues) => {
        setLoading(true);
        try {
            let result;
            if (initialData) {
                // Formatting data for update
                const updatePayload: any = {
                    name: data.name,
                    email: data.email,
                    whatsapp: data.whatsapp,
                    professional_register: data.professional_register,
                    cargo_id: data.cargo_id,
                    role: data.role,
                    is_active: data.is_active
                };
                if (data.password) updatePayload.password = data.password;

                result = await apiClient.updateProfessional(initialData.id, updatePayload);
                toast.success('Profissional atualizado com sucesso!');
            } else {
                result = await apiClient.createProfessional(branchId, {
                    name: data.name,
                    email: data.email,
                    whatsapp: data.whatsapp,
                    professional_register: data.professional_register,
                    cargo_id: data.cargo_id,
                    role: data.role,
                    is_active: data.is_active
                });
                toast.success('Profissional cadastrado com sucesso!');
            }
            onSuccess(result);
        } catch (error: any) {
            toast.error(error.message || 'Erro ao cadastrar profissional.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card className="border-none bg-white dark:bg-zinc-900 shadow-xl shadow-black/5 overflow-hidden rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800">
            <CardHeader className="bg-zinc-50/50 dark:bg-zinc-950/40 p-10 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-zinc-950 dark:bg-white rounded-xl shadow-lg shadow-black/10">
                        <UserIcon className="h-6 w-6 text-white dark:text-zinc-950" />
                    </div>
                    <div className="space-y-1">
                        <CardTitle className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight">
                            {initialData ? 'Editar Profissional' : 'Cadastro de Profissional'}
                        </CardTitle>
                        <CardDescription className="text-zinc-500 dark:text-zinc-400 font-medium lowercase">
                            {initialData ? `Alterando dados de ${initialData.name}` : 'Preencha os dados básicos para acesso do novo membro à unidade.'}
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>

            <form onSubmit={handleSubmit(onSubmit)}>
                <CardContent className="p-10 space-y-10">
                    {/* Seção 1: Dados Pessoais */}
                    <div className="space-y-6">
                        <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
                            <span className="flex items-center justify-center h-6 w-6 rounded-full bg-zinc-950 dark:bg-zinc-100 text-[10px] font-black text-white dark:text-zinc-950">01</span>
                            <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest">Identificação Básica</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="name" className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                                    <UserIcon className="h-3 w-3" />
                                    Nome Completo
                                </Label>
                                <Input
                                    id="name"
                                    placeholder="Ex: João Silva"
                                    maxLength={100}
                                    className={cn(
                                        "h-12 bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 rounded-lg font-bold transition-all focus:ring-zinc-950",
                                        errors.name && "border-red-500 focus:ring-red-500"
                                    )}
                                    {...register('name')}
                                />
                                {errors.name && <p className="text-[10px] text-red-500 font-bold ml-1">{errors.name.message}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="email" className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                                    <EnvelopeIcon className="h-3 w-3" />
                                    E-mail de Acesso
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="Ex: joao.silva@exemplo.com"
                                    maxLength={255}
                                    className={cn(
                                        "h-12 bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 rounded-lg font-bold transition-all focus:ring-zinc-950",
                                        errors.email && "border-red-500 focus:ring-red-500"
                                    )}
                                    {...register('email')}
                                />
                                {errors.email && <p className="text-[10px] text-red-500 font-bold ml-1">{errors.email.message}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="whatsapp" className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                                    <ChatBubbleLeftRightIcon className="h-3 w-3" />
                                    WhatsApp
                                </Label>
                                <Controller
                                    name="whatsapp"
                                    control={control}
                                    render={({ field }) => (
                                        <IMaskInput
                                            mask="(00) 00000-0000"
                                            maxLength={20}
                                            className={cn(
                                                "flex h-12 w-full rounded-lg border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-950/50 dark:ring-offset-zinc-950 dark:placeholder:text-zinc-400 dark:focus-visible:ring-zinc-300 font-bold ml-0 pl-3",
                                                errors.whatsapp && "border-red-500"
                                            )}
                                            placeholder="(00) 00000-0000"
                                            value={field.value}
                                            onAccept={(value) => field.onChange(value)}
                                        />
                                    )}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="professional_register" className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                                    <IdentificationIcon className="h-3 w-3" />
                                    Registro Profissional (CRM/COREM/etc)
                                </Label>
                                <Input
                                    id="professional_register"
                                    placeholder="Ex: CRM-SP 123456"
                                    maxLength={50}
                                    className={cn(
                                        "h-12 bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 rounded-lg font-bold transition-all focus:ring-zinc-950",
                                        errors.professional_register && "border-red-500"
                                    )}
                                    {...register('professional_register')}
                                />
                                {errors.professional_register && <p className="text-[10px] text-red-500 font-bold ml-1">{errors.professional_register.message}</p>}
                            </div>

                            {initialData && (
                                <div className="space-y-2">
                                    <Label htmlFor="password" className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                                        <KeyIcon className="h-3 w-3" />
                                        Alterar Senha (Opcional)
                                    </Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        placeholder="Digite uma nova senha ou deixe vazio (mín. 8, maiúscula, minúscula, número, especial)"
                                        maxLength={100}
                                        className={cn(
                                            "h-12 bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 rounded-lg font-bold transition-all focus:ring-zinc-950",
                                            errors.password && "border-red-500 focus:ring-red-500"
                                        )}
                                        {...register('password')}
                                    />
                                    {errors.password && <p className="text-[10px] text-red-500 font-bold ml-1">{errors.password.message}</p>}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Seção 2: Atribuições e Acesso */}
                    <div className="space-y-6">
                        <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
                            <span className="flex items-center justify-center h-6 w-6 rounded-full bg-zinc-950 dark:bg-zinc-100 text-[10px] font-black text-white dark:text-zinc-950">02</span>
                            <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest">Cargo e Permissões</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                                    <BriefcaseIcon className="h-3 w-3" />
                                    Cargo / Especialidade
                                </Label>
                                <Controller
                                    name="cargo_id"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className={cn(
                                                "h-12 bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 rounded-lg font-bold transition-all",
                                                errors.cargo_id && "border-red-500"
                                            )}>
                                                <SelectValue placeholder={loadingCargos ? "Carregando..." : "Selecione o cargo"} />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-xl border-zinc-100 dark:border-zinc-800 shadow-2xl">
                                                {cargos.map((cargo) => (
                                                    <SelectItem key={cargo.id} value={cargo.id.toString()} className="font-bold py-3">
                                                        {cargo.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                                {errors.cargo_id && <p className="text-[10px] text-red-500 font-bold ml-1">{errors.cargo_id.message}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                                    <ShieldCheckIcon className="h-3 w-3" />
                                    Nível de Acesso
                                </Label>
                                <Controller
                                    name="role"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="h-12 bg-zinc-50/50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 rounded-lg font-bold transition-all">
                                                <SelectValue placeholder="Selecione o acesso" />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-xl border-zinc-100 dark:border-zinc-800 shadow-2xl">
                                                <SelectItem value="PROFISSIONAL_SAUDE" className="font-bold py-3 lowercase tracking-tight">Profissional de Saúde</SelectItem>
                                                <SelectItem value="ATENDENTE" className="font-bold py-3 lowercase tracking-tight">Atendimento / Recepcionista</SelectItem>
                                                <SelectItem value="ADMIN" className="font-bold py-3 lowercase tracking-tight">Administrador da Unidade</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>

                            <div className="flex items-center justify-between p-6 bg-zinc-50/50 dark:bg-zinc-950/50 rounded-2xl md:col-span-2 border border-zinc-100 dark:border-zinc-800">
                                <div className="space-y-1">
                                    <Label className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-tight">Status do Acesso</Label>
                                    <p className="text-[10px] text-zinc-500 font-medium">Define se o profissional pode ou não realizar login no sistema.</p>
                                </div>
                                <Controller
                                    name="is_active"
                                    control={control}
                                    render={({ field }) => (
                                        <Switch
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                            className="data-[state=checked]:bg-zinc-950"
                                        />
                                    )}
                                />
                            </div>
                        </div>
                    </div>
                </CardContent>

                <CardFooter className="p-10 bg-zinc-50/30 dark:bg-zinc-950/20 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-4">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={onCancel}
                        disabled={loading}
                        className="h-12 px-8 rounded-xl font-black text-xs uppercase tracking-widest text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        disabled={loading}
                        className="h-12 px-10 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 text-white rounded-xl shadow-lg shadow-black/10 font-black text-xs uppercase tracking-wider transition-all hover:scale-[1.02] active:scale-[0.98]"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Cadastrando...
                            </>
                        ) : (
                            initialData ? 'Salvar Alterações' : 'Confirmar Cadastro'
                        )}
                    </Button>
                </CardFooter>
            </form>
        </Card>
    );
}

export function SuccessProfessionalModal({
    isOpen,
    onClose,
    professional
}: {
    isOpen: boolean,
    onClose: () => void,
    professional: ProfessionalWithPasswordResponse | null
}) {
    if (!professional) return null;

    const copyToClipboard = (text: string, label: string) => {
        navigator.clipboard.writeText(text);
        toast.success(`${label} copiado!`);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-md p-0 overflow-hidden border-none rounded-3xl shadow-2xl ring-1 ring-zinc-200 dark:ring-zinc-800">
                <div className="p-10 space-y-8">
                    <div className="flex flex-col items-center text-center space-y-4">
                        <div className="h-20 w-20 bg-emerald-50 dark:bg-emerald-950/30 rounded-full flex items-center justify-center text-emerald-500">
                            <CheckCircleIcon className="h-12 w-12" />
                        </div>
                        <div className="space-y-1">
                            <DialogTitle className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight">Profissional Cadastrado!</DialogTitle>
                            <DialogDescription className="text-zinc-500 font-medium lowercase italic">As credenciais de acesso foram geradas com sucesso.</DialogDescription>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="p-6 bg-zinc-50 dark:bg-zinc-950/40 rounded-2xl border border-zinc-100 dark:border-zinc-800 space-y-6">
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">E-mail de Login</Label>
                                <div className="flex items-center justify-between gap-4 p-3 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800">
                                    <span className="text-sm font-bold truncate text-zinc-900 dark:text-zinc-100">{professional.email}</span>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-zinc-400 hover:text-zinc-950"
                                        onClick={() => copyToClipboard(professional.email, 'E-mail')}
                                    >
                                        <ClipboardIcon className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Senha Temporária</Label>
                                <div className="flex items-center justify-between gap-4 p-3 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800">
                                    <div className="flex items-center gap-2">
                                        <KeyIcon className="h-4 w-4 text-zinc-400" />
                                        <span className="text-sm font-black text-zinc-950 dark:text-zinc-100 tracking-wider">
                                            {professional.generated_password}
                                        </span>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-zinc-400 hover:text-zinc-950"
                                        onClick={() => copyToClipboard(professional.generated_password, 'Senha')}
                                    >
                                        <ClipboardIcon className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 bg-amber-50 dark:bg-amber-950/20 rounded-xl border border-amber-100 dark:border-amber-900/30 flex gap-3">
                            <div className="h-5 w-5 rounded-full bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-600 font-black text-[10px]">!</div>
                            <p className="text-[10px] text-amber-700 dark:text-amber-400 font-bold leading-relaxed lowercase">
                                <span className="uppercase">Atenção:</span> Por segurança, esta senha será exibida apenas uma vez. Copie agora e envie ao profissional de forma segura.
                            </p>
                        </div>
                    </div>

                    <Button
                        onClick={onClose}
                        className="w-full h-14 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 text-white rounded-2xl shadow-xl font-black text-xs uppercase tracking-wider"
                    >
                        Entendido, fechar
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
