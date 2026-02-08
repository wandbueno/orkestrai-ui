'use client';

import React, { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { IMaskInput } from 'react-imask';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { apiClient, BranchCreateInput, BranchUpdateInput, OrganizationResponse, BranchResponse } from '@/lib/apiClient';
import { toast } from 'sonner';
import { BuildingStorefrontIcon, MapPinIcon, PhoneIcon, UserIcon, IdentificationIcon, ArrowPathIcon as Loader2, ArrowUturnLeftIcon, ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';

const branchSchema = z.object({
    name: z.string().min(3, 'Nome da unidade deve ter pelo menos 3 caracteres'),
    cnpj: z.string().optional().refine((val) => !val || val.replace(/\D/g, '').length === 14, 'CNPJ inválido'),
    phone: z.string().optional().or(z.literal('')),
    whatsapp: z.string().optional().or(z.literal('')),
    technical_responsible: z.string().optional().or(z.literal('')),
    professional_register: z.string().optional().or(z.literal('')),
    cep: z.string().refine((val) => val.replace(/\D/g, '').length === 8, 'CEP inválido'),
    address: z.string().min(3, 'Endereço obrigatório'),
    number: z.string().min(1, 'Número obrigatório'),
    complement: z.string().optional(),
    neighborhood: z.string().min(2, 'Bairro obrigatório'),
    city: z.string().min(2, 'Cidade obrigatória'),
    state: z.string().length(2, 'UF deve ter 2 caracteres'),
});

type BranchFormValues = z.infer<typeof branchSchema>;

interface BranchFormProps {
    organization: OrganizationResponse;
    initialData?: BranchResponse;
    onSuccess: () => void;
    onCancel: () => void;
}

export default function BranchForm({ organization, initialData, onSuccess, onCancel }: BranchFormProps) {
    const [loading, setLoading] = useState(false);
    const [fetchingCep, setFetchingCep] = useState(false);
    const [inheritAddress, setInheritAddress] = useState(false);
    const [currentStep, setCurrentStep] = useState(1);

    const {
        register,
        handleSubmit,
        setValue,
        trigger,
        control,
        formState: { errors },
    } = useForm<BranchFormValues>({
        resolver: zodResolver(branchSchema),
        mode: 'onChange',
        defaultValues: initialData ? {
            name: initialData.name,
            cnpj: initialData.cnpj || '',
            phone: initialData.phone || '',
            whatsapp: initialData.whatsapp || '',
            technical_responsible: initialData.technical_responsible || '',
            professional_register: initialData.professional_register || '',
            cep: initialData.cep,
            address: initialData.address,
            number: initialData.number,
            complement: initialData.complement || '',
            neighborhood: initialData.neighborhood,
            city: initialData.city,
            state: initialData.state
        } : undefined
    });

    const handleInheritToggle = (checked: boolean) => {
        setInheritAddress(checked);
        if (checked) {
            setValue('cep', organization.cep || '');
            setValue('address', organization.address || '');
            setValue('number', organization.number || '');
            setValue('complement', organization.complement || '');
            setValue('neighborhood', organization.neighborhood || '');
            setValue('city', organization.city || '');
            setValue('state', organization.state || '');
        }
    };

    const handleCepBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
        if (inheritAddress) return;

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

    const nextStep = async (e?: React.MouseEvent) => {
        if (e) e.preventDefault();
        if (currentStep === 1) {
            const result = await trigger(['name', 'technical_responsible']);
            if (result) setCurrentStep(2);
        }
    };

    const prevStep = () => {
        setCurrentStep(1);
    };

    const onSubmit = async (data: BranchFormValues) => {
        setLoading(true);
        try {
            if (initialData) {
                await apiClient.updateBranch(initialData.id, data as BranchUpdateInput);
                toast.success('Unidade atualizada com sucesso!');
            } else {
                await apiClient.createBranch(organization.id, data as BranchCreateInput);
                toast.success('Unidade cadastrada com sucesso!');
            }
            onSuccess();
        } catch (error: any) {
            toast.error(error.message || `Erro ao ${initialData ? 'atualizar' : 'cadastrar'} unidade`);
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
                            Localização
                        </span>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)}>
                <Card className="border-none bg-white dark:bg-zinc-900 shadow-xl shadow-black/5 overflow-hidden rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800">
                    <CardHeader className="bg-zinc-50/50 dark:bg-zinc-950/40 p-10 border-b border-zinc-100 dark:border-zinc-800">
                        <div className="flex items-center justify-between gap-4">
                            <div className="space-y-1">
                                <CardTitle className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight">
                                    {currentStep === 1 ? 'Dados da Unidade' : 'Localização da Clínica'}
                                </CardTitle>
                                <CardDescription className="text-zinc-500 dark:text-zinc-400 text-base">
                                    {currentStep === 1
                                        ? (initialData ? `Edite os dados da filial ${initialData.name}.` : `Cadastre uma nova filial vinculada à ${organization.name}.`)
                                        : 'Aonde ficará localizada esta nova unidade?'}
                                </CardDescription>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={onCancel}
                                className="h-10 text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors rounded-xl font-bold text-xs"
                            >
                                <ArrowUturnLeftIcon className="h-4 w-4 mr-2" /> Cancelar
                            </Button>
                        </div>
                    </CardHeader>

                    <CardContent className="p-10">
                        {currentStep === 1 && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <div className="space-y-2.5">
                                            <Label htmlFor="name" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">Nome da Unidade</Label>
                                            <div className="relative">
                                                <BuildingStorefrontIcon className="absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
                                                <Input
                                                    id="name"
                                                    placeholder="Ex: Unidade Centro ou Unidade Sul"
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
                                            <div className="flex justify-between items-center">
                                                <Label htmlFor="cnpj" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">CNPJ (Opcional)</Label>
                                                <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-tighter">Matriz como padrão</span>
                                            </div>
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
                                                                "h-12 w-full pl-12 pr-4 rounded-lg border border-zinc-200 bg-zinc-50/50 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-800 dark:ring-offset-zinc-950 dark:placeholder:text-zinc-400 dark:focus-visible:ring-zinc-300 transition-all",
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
                                </div>

                                <div className="space-y-4 pt-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <div className="space-y-2.5">
                                            <Label htmlFor="phone" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">Telefone</Label>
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
                                            <Label htmlFor="whatsapp" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">WhatsApp</Label>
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
                                    </div>
                                </div>

                                {/* Seção Técnica */}
                                <div className="space-y-4 pt-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <div className="space-y-2.5">
                                            <Label htmlFor="technical_responsible" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">Nome do RT</Label>
                                            <div className="relative">
                                                <UserIcon className="absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
                                                <Input
                                                    id="technical_responsible"
                                                    placeholder="Ex: Dra. Ana Silva"
                                                    {...register('technical_responsible')}
                                                    className="h-12 pl-12 bg-zinc-50/50 border-zinc-200 focus:ring-zinc-950 focus:border-zinc-950 dark:bg-zinc-800 dark:border-zinc-700 rounded-lg"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2.5">
                                            <Label htmlFor="professional_register" className="text-zinc-900 dark:text-zinc-100 font-bold text-sm">Registro (CRM/CRP/...)</Label>
                                            <Input
                                                id="professional_register"
                                                placeholder="Ex: CRM-GO 12345"
                                                {...register('professional_register')}
                                                className="h-12 bg-zinc-50/50 border-zinc-200 focus:ring-zinc-950 focus:border-zinc-950 dark:bg-zinc-800 dark:border-zinc-700 rounded-lg"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {currentStep === 2 && (
                            <div className="space-y-10 animate-in fade-in slide-in-from-left-4 duration-400">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-zinc-50/50 dark:bg-zinc-950/40 p-8 rounded-3xl border border-zinc-100 dark:border-zinc-800">
                                    <div className="space-y-1">
                                        <h3 className="text-lg font-black text-zinc-950 dark:text-white flex items-center gap-2">
                                            <MapPinIcon className="h-5 w-5" /> Localização Física
                                        </h3>
                                        <p className="text-sm text-zinc-500">Usar o mesmo endereço da matriz?</p>
                                    </div>
                                    <div className="flex items-center gap-4 bg-white dark:bg-zinc-900 pr-3 pl-6 py-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
                                        <span className="text-xs font-black uppercase tracking-tighter text-zinc-700 dark:text-zinc-300">Herdar endereço</span>
                                        <Switch
                                            checked={inheritAddress}
                                            onCheckedChange={handleInheritToggle}
                                        />
                                    </div>
                                </div>

                                <div className={cn(
                                    "grid grid-cols-1 md:grid-cols-6 gap-6 transition-all duration-500",
                                    inheritAddress ? "opacity-30 grayscale pointer-events-none scale-[0.98]" : "opacity-100"
                                )}>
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
                                                        disabled={inheritAddress}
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
                                            disabled={inheritAddress}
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
                                            disabled={inheritAddress}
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
                                            disabled={inheritAddress}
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
                                            disabled={inheritAddress}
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
                                            disabled={inheritAddress}
                                            className={cn(
                                                "h-12 bg-zinc-50/50 border-zinc-200 focus:ring-zinc-950 focus:border-zinc-950 dark:bg-zinc-800 dark:border-zinc-700 rounded-lg uppercase transition-all",
                                                errors.state && "border-red-500"
                                            )}
                                        />
                                        {errors.state && <p className="text-[10px] text-red-500 font-bold uppercase tracking-tight">{errors.state.message}</p>}
                                    </div>
                                </div>
                            </div>
                        )}
                    </CardContent>

                    <CardFooter className="bg-zinc-50/50 dark:bg-zinc-950/40 border-t border-zinc-100 dark:border-zinc-800 p-10 flex items-center justify-between">
                        <div>
                            {currentStep === 2 && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={prevStep}
                                    className="h-12 px-8 text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg font-bold"
                                >
                                    Voltar
                                </Button>
                            )}
                        </div>

                        <div className="flex gap-4">
                            {currentStep === 1 ? (
                                <Button
                                    type="button"
                                    onClick={nextStep}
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
                                            <span>Cadastrando...</span>
                                        </div>
                                    ) : (
                                        initialData ? 'Salvar Alterações' : 'Concluir Registro'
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
