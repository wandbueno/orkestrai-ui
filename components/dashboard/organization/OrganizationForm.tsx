'use client';

import React, { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { IMaskInput } from 'react-imask';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiClient, OrganizationCreateInput, OrganizationUpdateInput, OrganizationWithBranchesResponse, VerticalOption } from '@/lib/apiClient';
import { toast } from 'sonner';
import { BuildingOfficeIcon, MapPinIcon, PhoneIcon, EnvelopeIcon, IdentificationIcon, ArrowPathIcon as Loader2, ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';

const organizationSchema = z.object({
    name: z.string().min(3, 'Nome Fantasia deve ter pelo menos 3 caracteres'),
    legal_name: z.string().min(3, 'Razão Social deve ter pelo menos 3 caracteres'),
    cnpj: z.string().refine((val) => val.replace(/\D/g, '').length === 14, 'CNPJ inválido'),
    vertical: z.string().optional().or(z.literal('')),
    phone: z.string().optional().or(z.literal('')),
    whatsapp: z.string().optional().or(z.literal('')),
    email: z.string().email('E-mail inválido').optional().or(z.literal('')),
    cep: z.string().refine((val) => val.replace(/\D/g, '').length === 8, 'CEP inválido'),
    address: z.string().min(3, 'Endereço obrigatório'),
    number: z.string().min(1, 'Número obrigatório'),
    complement: z.string().optional(),
    neighborhood: z.string().min(2, 'Bairro obrigatório'),
    city: z.string().min(2, 'Cidade obrigatória'),
    state: z.string().length(2, 'UF deve ter 2 caracteres'),
});

type OrganizationFormValues = z.infer<typeof organizationSchema>;

interface OrganizationFormProps {
    onSuccess: () => void;
    initialData?: OrganizationWithBranchesResponse | null;
    onCancel?: () => void;
}

export default function OrganizationForm({ onSuccess, initialData, onCancel }: OrganizationFormProps) {
    const [loading, setLoading] = useState(false);
    const [fetchingCep, setFetchingCep] = useState(false);
    const [verticals, setVerticals] = useState<VerticalOption[]>([]);
    const [currentStep, setCurrentStep] = useState(1);
    const isEdit = Boolean(initialData?.id);

    useEffect(() => {
        apiClient.getVerticals().then(setVerticals).catch(() => setVerticals([]));
    }, []);

    const {
        register,
        handleSubmit,
        setValue,
        trigger,
        control,
        formState: { errors },
    } = useForm<OrganizationFormValues>({
        resolver: zodResolver(organizationSchema),
        mode: 'onChange',
        defaultValues: initialData ? {
            name: initialData.name,
            legal_name: initialData.legal_name,
            cnpj: initialData.cnpj,
            vertical: (initialData as { vertical?: string }).vertical || '',
            phone: initialData.phone || '',
            whatsapp: initialData.whatsapp || '',
            email: initialData.email || '',
            cep: initialData.cep || '',
            address: initialData.address || '',
            number: initialData.number || '',
            complement: initialData.complement || '',
            neighborhood: initialData.neighborhood || '',
            city: initialData.city || '',
            state: initialData.state || '',
        } : undefined,
    });

    const handleCepBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
        const cep = e.target.value.replace(/\D/g, '');
        if (cep.length === 8) {
            setFetchingCep(true);
            try {
                const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
                const data = await response.json();
                if (!data.erro) {
                    setValue('address', data.logradouro);
                    setValue('neighborhood', data.bairro);
                    setValue('city', data.localidade);
                    setValue('state', data.uf);
                }
            } catch (error) {
                console.error('Erro ao buscar CEP');
            } finally {
                setFetchingCep(false);
            }
        }
    };

    const nextStep = async () => {
        if (currentStep === 1) {
            const result = await trigger(['name', 'legal_name', 'cnpj']);
            if (result) setCurrentStep(2);
        }
    };

    const prevStep = () => {
        setCurrentStep(1);
    };

    const onSubmit = async (data: OrganizationFormValues) => {
        setLoading(true);
        try {
            const payload = { ...data };
            if (payload.vertical === '') (payload as Record<string, unknown>).vertical = undefined;
            if (isEdit && initialData?.id) {
                await apiClient.updateOrganization(initialData.id, payload as OrganizationUpdateInput);
                toast.success('Organização atualizada com sucesso!');
            } else {
                await apiClient.createOrganization(payload as OrganizationCreateInput);
                toast.success('Organização cadastrada com sucesso!');
            }
            onSuccess();
        } catch (error: any) {
            toast.error(error.message || (isEdit ? 'Erro ao atualizar organização' : 'Erro ao cadastrar organização'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full animate-in fade-in slide-in-from-bottom-2 duration-500">
            {/* Stepper Minimalista */}
            <div className="flex items-center justify-center mb-10 px-4">
                <div className="flex items-center gap-4">
                    <div className="flex flex-col items-center">
                        <div className={cn(
                            "h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all duration-300",
                            currentStep === 1 ? "bg-zinc-950 border-zinc-950 text-white shadow-xl scale-110" : "bg-white border-zinc-200 text-zinc-400 dark:bg-zinc-900 dark:border-zinc-800"
                        )}>
                            1
                        </div>
                        <span className={cn(
                            "text-[10px] uppercase tracking-tighter mt-2 font-bold transition-colors",
                            currentStep === 1 ? "text-zinc-950 dark:text-white" : "text-zinc-400"
                        )}>
                            Identificação
                        </span>
                    </div>

                    <div className="w-20 h-[2px] bg-zinc-100 dark:bg-zinc-800 mb-6" />

                    <div className="flex flex-col items-center">
                        <div className={cn(
                            "h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all duration-300",
                            currentStep === 2 ? "bg-zinc-950 border-zinc-950 text-white shadow-xl scale-110" : "bg-white border-zinc-200 text-zinc-400 dark:bg-zinc-900 dark:border-zinc-800"
                        )}>
                            2
                        </div>
                        <span className={cn(
                            "text-[10px] uppercase tracking-tighter mt-2 font-bold transition-colors",
                            currentStep === 2 ? "text-zinc-950 dark:text-white" : "text-zinc-400"
                        )}>
                            Endereço & Contato
                        </span>
                    </div>
                </div>
            </div>

            <form
                onSubmit={(e) => {
                    if (currentStep !== 2) {
                        e.preventDefault();
                        nextStep();
                        return;
                    }
                    handleSubmit(onSubmit)(e);
                }}
            >
                <Card className="border-none bg-white dark:bg-zinc-900 shadow-xl shadow-black/5 overflow-hidden rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800">
                    <CardHeader className="bg-zinc-50/50 dark:bg-zinc-950/40 p-10 border-b border-zinc-100 dark:border-zinc-800">
                        <div className="space-y-1">
                            <CardTitle className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight">
                                {currentStep === 1 ? 'Dados da Empresa' : 'Localização & Contato'}
                            </CardTitle>
                            <CardDescription className="text-zinc-500 dark:text-zinc-400 text-base">
                                {currentStep === 1
                                    ? 'Preencha as informações oficiais da sua organização matriz.'
                                    : 'Aonde podemos entrar em contato e onde fica sua sede.'}
                            </CardDescription>
                        </div>
                    </CardHeader>

                    <CardContent className="p-10">
                        {currentStep === 1 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-2.5">
                                        <Label htmlFor="name" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">Nome Fantasia</Label>
                                        <div className="relative">
                                            <BuildingOfficeIcon className="absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
                                            <Input
                                                id="name"
                                                placeholder="Ex: Clínica Saúde Total"
                                                {...register('name')}
                                                className={cn(
                                                    "h-12 pl-12 bg-zinc-50/50 border-zinc-200 focus:ring-zinc-950 focus:border-zinc-950 dark:bg-zinc-800 dark:border-zinc-700 rounded-lg transition-all",
                                                    errors.name && "border-red-500"
                                                )}
                                            />
                                        </div>
                                        {errors.name && <p className="text-[10px] text-red-500 font-bold uppercase tracking-tight">{errors.name.message}</p>}
                                    </div>

                                    <div className="space-y-2.5">
                                        <Label htmlFor="cnpj" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">CNPJ</Label>
                                        <div className="relative">
                                            <IdentificationIcon className="absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
                                            <Controller
                                                name="cnpj"
                                                control={control}
                                                render={({ field: { onChange, value, ref } }) => (
                                                    <IMaskInput
                                                        mask="00.000.000/0000-00"
                                                        value={value || ''}
                                                        unmask={false}
                                                        onAccept={(value) => onChange(value)}
                                                        inputRef={ref}
                                                        className={cn(
                                                            "flex h-12 w-full pl-12 pr-4 rounded-lg border border-zinc-200 bg-zinc-50/50 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-800 dark:ring-offset-zinc-950 dark:placeholder:text-zinc-400 dark:focus-visible:ring-zinc-300 transition-all",
                                                            errors.cnpj && "border-red-500"
                                                        )}
                                                        placeholder="00.000.000/0000-00"
                                                    />
                                                )}
                                            />
                                        </div>
                                        {errors.cnpj && <p className="text-[10px] text-red-500 font-bold uppercase tracking-tight">{errors.cnpj.message}</p>}
                                    </div>
                                </div>

                                <div className="space-y-2.5">
                                    <Label htmlFor="legal_name" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">Razão Social</Label>
                                    <Input
                                        id="legal_name"
                                        placeholder="Ex: João Silva Serviços Médicos LTDA"
                                        {...register('legal_name')}
                                        className={cn(
                                            "h-12 bg-zinc-50/50 border-zinc-200 focus:ring-zinc-950 focus:border-zinc-950 dark:bg-zinc-800 dark:border-zinc-700 rounded-lg transition-all",
                                            errors.legal_name && "border-red-500"
                                        )}
                                    />
                                    {errors.legal_name && <p className="text-[10px] text-red-500 font-bold uppercase tracking-tight">{errors.legal_name.message}</p>}
                                </div>

                                <div className="space-y-2.5">
                                    <Label htmlFor="vertical" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">Vertical</Label>
                                    <Controller
                                        name="vertical"
                                        control={control}
                                        render={({ field: { onChange, value } }) => {
                                            const SELECT_NONE = '__none__';
                                            const selectValue = value && value.trim() !== '' ? value : SELECT_NONE;
                                            return (
                                                <Select
                                                    value={selectValue}
                                                    onValueChange={(v) => onChange(v === SELECT_NONE ? '' : v)}
                                                >
                                                    <SelectTrigger
                                                        className={cn(
                                                            "h-12 bg-zinc-50/50 border-zinc-200 focus:ring-zinc-950 focus:border-zinc-950 dark:bg-zinc-800 dark:border-zinc-700 rounded-lg transition-all",
                                                            errors.vertical && "border-red-500"
                                                        )}
                                                    >
                                                        <SelectValue placeholder="Selecione o nicho da organização" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value={SELECT_NONE}>Nenhum</SelectItem>
                                                        {verticals.map((v) => (
                                                            <SelectItem key={v.id} value={v.id}>
                                                                {v.label}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            );
                                        }}
                                    />
                                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400">Setor de atuação da organização (ex.: Saúde, Contabilidade).</p>
                                </div>
                            </div>
                        )}

                        {currentStep === 2 && (
                            <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-400">
                                {/* Seção de Endereço */}
                                <div className="space-y-6">
                                    <div className="flex items-center gap-3">
                                        <div className="h-6 w-1 bg-zinc-950 dark:bg-zinc-100 rounded-full" />
                                        <h3 className="text-xs font-black text-zinc-400 uppercase tracking-[0.2em]">Endereço Matriz</h3>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
                                        <div className="md:col-span-2 space-y-2.5">
                                            <Label htmlFor="cep" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">CEP</Label>
                                            <div className="relative">
                                                <Controller
                                                    name="cep"
                                                    control={control}
                                                    render={({ field: { onChange, value, ref, onBlur } }) => (
                                                        <IMaskInput
                                                            mask="00000-000"
                                                            value={value || ''}
                                                            unmask={false}
                                                            onAccept={(value) => onChange(value)}
                                                            onBlur={(e: any) => {
                                                                onBlur();
                                                                handleCepBlur(e);
                                                            }}
                                                            inputRef={ref}
                                                            className={cn(
                                                                "flex h-12 w-full rounded-lg border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-800 dark:ring-offset-zinc-950 dark:placeholder:text-zinc-400 dark:focus-visible:ring-zinc-300 transition-all",
                                                                errors.cep && "border-red-500"
                                                            )}
                                                            placeholder="00000-000"
                                                        />
                                                    )}
                                                />
                                                {fetchingCep && (
                                                    <div className="absolute right-3 top-3.5">
                                                        <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />
                                                    </div>
                                                )}
                                            </div>
                                            {errors.cep && <p className="text-[10px] text-red-500 font-bold uppercase tracking-tight">{errors.cep.message}</p>}
                                        </div>

                                        <div className="md:col-span-4 space-y-2.5">
                                            <Label htmlFor="address" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">Rua / Logradouro</Label>
                                            <Input
                                                id="address"
                                                placeholder="Av. Brasil"
                                                {...register('address')}
                                                className={cn(
                                                    "h-12 bg-zinc-50/50 border-zinc-200 focus:ring-zinc-950 focus:border-zinc-950 dark:bg-zinc-800 dark:border-zinc-700 rounded-lg transition-all",
                                                    errors.address && "border-red-500"
                                                )}
                                            />
                                            {errors.address && <p className="text-[10px] text-red-500 font-bold uppercase tracking-tight">{errors.address.message}</p>}
                                        </div>

                                        <div className="md:col-span-2 space-y-2.5">
                                            <Label htmlFor="number" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">Número</Label>
                                            <Input
                                                id="number"
                                                placeholder="123"
                                                {...register('number')}
                                                className={cn(
                                                    "h-12 bg-zinc-50/50 border-zinc-200 focus:ring-zinc-950 focus:border-zinc-950 dark:bg-zinc-800 dark:border-zinc-700 rounded-lg transition-all",
                                                    errors.number && "border-red-500"
                                                )}
                                            />
                                            {errors.number && <p className="text-[10px] text-red-500 font-bold uppercase tracking-tight">{errors.number.message}</p>}
                                        </div>

                                        <div className="md:col-span-4 space-y-2.5">
                                            <Label htmlFor="neighborhood" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">Bairro</Label>
                                            <Input
                                                id="neighborhood"
                                                placeholder="Centro"
                                                {...register('neighborhood')}
                                                className={cn(
                                                    "h-12 bg-zinc-50/50 border-zinc-200 focus:ring-zinc-950 focus:border-zinc-950 dark:bg-zinc-800 dark:border-zinc-700 rounded-lg transition-all",
                                                    errors.neighborhood && "border-red-500"
                                                )}
                                            />
                                            {errors.neighborhood && <p className="text-[10px] text-red-500 font-bold uppercase tracking-tight">{errors.neighborhood.message}</p>}
                                        </div>

                                        <div className="md:col-span-4 space-y-2.5">
                                            <Label htmlFor="city" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">Cidade</Label>
                                            <Input
                                                id="city"
                                                placeholder="Goiânia"
                                                {...register('city')}
                                                className={cn(
                                                    "h-12 bg-zinc-50/50 border-zinc-200 focus:ring-zinc-950 focus:border-zinc-950 dark:bg-zinc-800 dark:border-zinc-700 rounded-lg transition-all",
                                                    errors.city && "border-red-500"
                                                )}
                                            />
                                            {errors.city && <p className="text-[10px] text-red-500 font-bold uppercase tracking-tight">{errors.city.message}</p>}
                                        </div>

                                        <div className="md:col-span-2 space-y-2.5">
                                            <Label htmlFor="state" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">UF</Label>
                                            <Input
                                                id="state"
                                                placeholder="GO"
                                                maxLength={2}
                                                {...register('state')}
                                                className={cn(
                                                    "h-12 bg-zinc-50/50 border-zinc-200 focus:ring-zinc-950 focus:border-zinc-950 dark:bg-zinc-800 dark:border-zinc-700 rounded-lg uppercase transition-all",
                                                    errors.state && "border-red-500"
                                                )}
                                            />
                                            {errors.state && <p className="text-[10px] text-red-500 font-bold uppercase tracking-tight">{errors.state.message}</p>}
                                        </div>
                                    </div>
                                </div>

                                {/* Seção de Contato */}
                                <div className="space-y-6 pt-6 border-t border-zinc-100 dark:border-zinc-800">
                                    <div className="flex items-center gap-3">
                                        <div className="h-6 w-1 bg-zinc-950 dark:bg-zinc-100 rounded-full" />
                                        <h3 className="text-xs font-black text-zinc-400 uppercase tracking-[0.2em]">Canais de Contato</h3>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-2.5">
                                            <Label htmlFor="phone" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm text-zinc-700 dark:text-zinc-300">Telefone</Label>
                                            <div className="relative">
                                                <PhoneIcon className="absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
                                                <Controller
                                                    name="phone"
                                                    control={control}
                                                    render={({ field: { onChange, value, ref } }) => (
                                                        <IMaskInput
                                                            mask="(00) 00000-0000"
                                                            value={value || ''}
                                                            unmask={false}
                                                            onAccept={(value) => onChange(value)}
                                                            inputRef={ref}
                                                            className="flex h-12 w-full pl-12 pr-4 rounded-lg border border-zinc-200 bg-zinc-50/50 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-800 dark:ring-offset-zinc-950 dark:placeholder:text-zinc-400 dark:focus-visible:ring-zinc-300 transition-all"
                                                            placeholder="(00) 00000-0000"
                                                        />
                                                    )}
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2.5">
                                            <Label htmlFor="whatsapp" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm text-zinc-700 dark:text-zinc-300">WhatsApp</Label>
                                            <div className="relative">
                                                <ChatBubbleLeftRightIcon className="absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
                                                <Controller
                                                    name="whatsapp"
                                                    control={control}
                                                    render={({ field: { onChange, value, ref } }) => (
                                                        <IMaskInput
                                                            mask="(00) 00000-0000"
                                                            value={value || ''}
                                                            unmask={false}
                                                            onAccept={(value) => onChange(value)}
                                                            inputRef={ref}
                                                            className="flex h-12 w-full pl-12 pr-4 rounded-lg border border-zinc-200 bg-zinc-50/50 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-800 dark:ring-offset-zinc-950 dark:placeholder:text-zinc-400 dark:focus-visible:ring-zinc-300 transition-all"
                                                            placeholder="(00) 00000-0000"
                                                        />
                                                    )}
                                                />
                                            </div>
                                        </div>

                                        <div className="md:col-span-2 space-y-2.5">
                                            <Label htmlFor="email" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm text-zinc-700 dark:text-zinc-300">E-mail Corporativo</Label>
                                            <div className="relative">
                                                <EnvelopeIcon className="absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
                                                <Input
                                                    id="email"
                                                    type="email"
                                                    placeholder="exemplo@empresa.com.br"
                                                    {...register('email')}
                                                    className={cn(
                                                        "h-12 pl-12 bg-zinc-50/50 border-zinc-200 focus:ring-zinc-950 focus:border-zinc-950 dark:bg-zinc-800 dark:border-zinc-700 rounded-lg transition-all",
                                                        errors.email && "border-red-500"
                                                    )}
                                                />
                                            </div>
                                            {errors.email && <p className="text-[10px] text-red-500 font-bold uppercase tracking-tight">{errors.email.message}</p>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </CardContent>

                    <CardFooter className="bg-zinc-50/50 dark:bg-zinc-950/40 border-t border-zinc-100 dark:border-zinc-800 p-10 flex items-center justify-between">
                        <div>
                            {currentStep === 2 && !isEdit && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={prevStep}
                                    className="h-12 px-8 text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg font-bold"
                                >
                                    Voltar
                                </Button>
                            )}
                            {isEdit && onCancel && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={onCancel}
                                    className="h-12 px-8 text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg font-bold"
                                >
                                    Cancelar
                                </Button>
                            )}
                        </div>

                        <div className="flex gap-4">
                            {currentStep === 1 ? (
                                <Button
                                    type="button"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        nextStep();
                                    }}
                                    className="h-14 px-12 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-white rounded-xl shadow-md shadow-black/5 font-black text-sm uppercase tracking-wider transition-all hover:scale-[1.02] active:scale-[0.98]"
                                >
                                    Prosseguir
                                </Button>
                            ) : (
                                <Button
                                    type="submit"
                                    disabled={loading}
                                    className="h-14 px-12 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-white rounded-xl shadow-md shadow-black/5 font-black text-sm uppercase tracking-wider transition-all hover:scale-[1.02] active:scale-[0.98]"
                                >
                                    {loading ? (
                                        <div className="flex items-center gap-3">
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            <span>{isEdit ? 'Salvando...' : 'Criando Matriz...'}</span>
                                        </div>
                                    ) : (
                                        isEdit ? 'Salvar Alterações' : 'Finalizar Registro'
                                    )}
                                </Button>
                            )}
                        </div>
                    </CardFooter>
                </Card>
            </form>
        </div>
    );
}
