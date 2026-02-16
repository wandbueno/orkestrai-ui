'use client';

import React, { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { IMaskInput } from 'react-imask';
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
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
    apiClient,
    PatientCreateInput,
    PatientUpdateInput,
    PatientAddress,
} from '@/lib/apiClient';
import { toast } from 'sonner';
import {
    UserIcon,
    EnvelopeIcon,
    PhoneIcon,
    MapPinIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    ArrowPathIcon as Loader2,
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';

const patientSchema = z.object({
    name: z.string().min(1, 'Nome é obrigatório').max(255),
    social_name: z.string().max(255).optional().or(z.literal('')),
    cpf: z.string().max(14).optional().or(z.literal('')),
    rg: z.string().max(20).optional().or(z.literal('')),
    rg_issuer: z.string().max(20).optional().or(z.literal('')),
    mother_name: z.string().max(255).optional().or(z.literal('')),
    father_name: z.string().max(255).optional().or(z.literal('')),
    birth_date: z.string().optional().or(z.literal('')),
    birth_city: z.string().max(100).optional().or(z.literal('')),
    birth_state: z.string().max(2).optional().or(z.literal('')),
    nationality: z.string().max(100).optional().or(z.literal('')),
    gender: z.string().max(20).optional().or(z.literal('')),
    marital_status: z.string().max(30).optional().or(z.literal('')),
    profession: z.string().max(100).optional().or(z.literal('')),
    phone: z.string().max(20).optional().or(z.literal('')),
    secondary_phone: z.string().max(20).optional().or(z.literal('')),
    whatsapp: z.string().max(20).optional().or(z.literal('')),
    email: z.string().email('E-mail inválido').max(255).optional().or(z.literal('')),
    street: z.string().optional().or(z.literal('')),
    number: z.string().optional().or(z.literal('')),
    complement: z.string().optional().or(z.literal('')),
    neighborhood: z.string().optional().or(z.literal('')),
    city: z.string().optional().or(z.literal('')),
    state: z.string().optional().or(z.literal('')),
    zip_code: z.string().optional().or(z.literal('')),
    reference: z.string().optional().or(z.literal('')),
    emergency_contact_name: z.string().max(255).optional().or(z.literal('')),
    emergency_contact_phone: z.string().max(20).optional().or(z.literal('')),
    emergency_contact_relationship: z.string().max(50).optional().or(z.literal('')),
    notes: z.string().optional().or(z.literal('')),
});

type PatientFormValues = z.infer<typeof patientSchema>;

interface PatientFormProps {
    initialData?: any | null;
    onSuccess: (data: { id: string; name: string }) => void;
    onCancel: () => void;
}

export default function PatientForm({ initialData, onSuccess, onCancel }: PatientFormProps) {
    const [loading, setLoading] = useState(false);
    const [openSections, setOpenSections] = useState<Record<string, boolean>>({
        identification: true,
        personal: false,
        contact: false,
        address: false,
        emergency: false,
    });

    const defaultValues: Partial<PatientFormValues> = initialData
        ? {
              name: initialData.name || '',
              social_name: initialData.social_name || '',
              cpf: initialData.cpf_masked || initialData.cpf || '',
              rg: initialData.rg || '',
              rg_issuer: initialData.rg_issuer || '',
              mother_name: initialData.mother_name || '',
              father_name: initialData.father_name || '',
              birth_date: initialData.birth_date || '',
              birth_city: initialData.birth_city || '',
              birth_state: initialData.birth_state || '',
              nationality: initialData.nationality || '',
              gender: initialData.gender || '',
              marital_status: initialData.marital_status || '',
              profession: initialData.profession || '',
              phone: initialData.phone || '',
              secondary_phone: initialData.secondary_phone || '',
              whatsapp: initialData.whatsapp || '',
              email: initialData.email || '',
              street: initialData.address?.street || '',
              number: initialData.address?.number || '',
              complement: initialData.address?.complement || '',
              neighborhood: initialData.address?.neighborhood || '',
              city: initialData.address?.city || '',
              state: initialData.address?.state || '',
              zip_code: initialData.address?.zip_code || '',
              reference: initialData.address?.reference || '',
              emergency_contact_name: initialData.emergency_contact_name || '',
              emergency_contact_phone: initialData.emergency_contact_phone || '',
              emergency_contact_relationship: initialData.emergency_contact_relationship || '',
              notes: initialData.notes || '',
          }
        : {};

    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm<PatientFormValues>({
        resolver: zodResolver(patientSchema),
        defaultValues,
    });

    const toggleSection = (key: string) => {
        setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const buildAddress = (values: PatientFormValues): PatientAddress | undefined => {
        const addr: PatientAddress = {};
        if (values.street) addr.street = values.street;
        if (values.number) addr.number = values.number;
        if (values.complement) addr.complement = values.complement;
        if (values.neighborhood) addr.neighborhood = values.neighborhood;
        if (values.city) addr.city = values.city;
        if (values.state) addr.state = values.state;
        if (values.zip_code) addr.zip_code = values.zip_code;
        if (values.reference) addr.reference = values.reference;
        return Object.keys(addr).length > 0 ? addr : undefined;
    };

    const onSubmit = async (values: PatientFormValues) => {
        setLoading(true);
        try {
            const address = buildAddress(values);
            const payload: PatientCreateInput = {
                name: values.name.trim(),
                social_name: values.social_name?.trim() || undefined,
                cpf: values.cpf?.replace(/\D/g, '') || undefined,
                rg: values.rg?.trim() || undefined,
                rg_issuer: values.rg_issuer?.trim() || undefined,
                mother_name: values.mother_name?.trim() || undefined,
                father_name: values.father_name?.trim() || undefined,
                birth_date: values.birth_date || undefined,
                birth_city: values.birth_city?.trim() || undefined,
                birth_state: values.birth_state?.trim() || undefined,
                nationality: values.nationality?.trim() || undefined,
                gender: values.gender?.trim() || undefined,
                marital_status: values.marital_status?.trim() || undefined,
                profession: values.profession?.trim() || undefined,
                phone: values.phone?.trim() || undefined,
                secondary_phone: values.secondary_phone?.trim() || undefined,
                whatsapp: values.whatsapp?.trim() || undefined,
                email: values.email?.trim() || undefined,
                address,
                emergency_contact_name: values.emergency_contact_name?.trim() || undefined,
                emergency_contact_phone: values.emergency_contact_phone?.trim() || undefined,
                emergency_contact_relationship: values.emergency_contact_relationship?.trim() || undefined,
                notes: values.notes?.trim() || undefined,
            };

            if (initialData?.id) {
                const updatePayload: PatientUpdateInput = { ...payload };
                await apiClient.updatePatient(initialData.id, updatePayload);
                toast.success('Paciente atualizado com sucesso');
                onSuccess({ id: initialData.id, name: payload.name });
            } else {
                const result = await apiClient.createPatient(payload);
                toast.success(result.message || 'Paciente cadastrado com sucesso');
                onSuccess({ id: result.id, name: result.name });
            }
        } catch (error: any) {
            toast.error(error instanceof Error ? error.message : 'Erro ao salvar paciente');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open onOpenChange={() => onCancel()}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto modal-scrollbar pr-2">
                <DialogHeader>
                    <DialogTitle>{initialData?.id ? 'Editar Paciente' : 'Novo Paciente'}</DialogTitle>
                    <DialogDescription>
                        {initialData?.id ? 'Atualize os dados do paciente.' : 'Preencha os dados básicos do paciente.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    {/* Identificação */}
                    <Collapsible open={openSections.identification} onOpenChange={() => toggleSection('identification')}>
                        <CollapsibleTrigger asChild>
                            <Button variant="ghost" className="w-full justify-between font-bold text-sm uppercase tracking-wider">
                                <span className="flex items-center gap-2">
                                    <UserIcon className="h-4 w-4" />
                                    Identificação
                                </span>
                                {openSections.identification ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
                            </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="space-y-3 pt-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <Label htmlFor="name">Nome completo *</Label>
                                    <Input id="name" {...register('name')} placeholder="Nome completo" className="mt-1" />
                                    {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                                </div>
                                <div>
                                    <Label htmlFor="social_name">Nome social</Label>
                                    <Input id="social_name" {...register('social_name')} placeholder="Nome social" className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="cpf">CPF</Label>
                                        <Controller
                                            name="cpf"
                                            control={control}
                                            render={({ field }) => (
                                                <IMaskInput
                                                    mask="000.000.000-00"
                                                    value={field.value}
                                                    onAccept={(v) => field.onChange(v)}
                                                    placeholder="000.000.000-00"
                                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                                />
                                            )}
                                        />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <Label htmlFor="rg">RG</Label>
                                        <Input id="rg" {...register('rg')} placeholder="RG" className="mt-1" />
                                    </div>
                                    <div>
                                        <Label htmlFor="rg_issuer">Órgão emissor</Label>
                                        <Input id="rg_issuer" {...register('rg_issuer')} placeholder="SSP" className="mt-1" />
                                    </div>
                                </div>
                            </div>
                        </CollapsibleContent>
                    </Collapsible>

                    {/* Pessoais */}
                    <Collapsible open={openSections.personal} onOpenChange={() => toggleSection('personal')}>
                        <CollapsibleTrigger asChild>
                            <Button variant="ghost" className="w-full justify-between font-bold text-sm uppercase tracking-wider">
                                <span className="flex items-center gap-2">
                                    <UserIcon className="h-4 w-4" />
                                    Dados pessoais e filiação
                                </span>
                                {openSections.personal ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
                            </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="space-y-3 pt-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <Label htmlFor="birth_date">Data de nascimento</Label>
                                    <Input id="birth_date" type="date" {...register('birth_date')} className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="gender">Gênero</Label>
                                    <Controller
                                        name="gender"
                                        control={control}
                                        render={({ field }) => (
                                            <Select onValueChange={field.onChange} value={field.value || undefined}>
                                                <SelectTrigger className="mt-1">
                                                    <SelectValue placeholder="Selecione" />
                                                </SelectTrigger>
                                                <SelectContent className="z-[10002]">
                                                    <SelectItem value="masculino">Masculino</SelectItem>
                                                    <SelectItem value="feminino">Feminino</SelectItem>
                                                    <SelectItem value="outro">Outro</SelectItem>
                                                    <SelectItem value="nao_informado">Não informado</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="marital_status">Estado civil</Label>
                                    <Input id="marital_status" {...register('marital_status')} placeholder="Solteiro, casado, etc." className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="profession">Profissão</Label>
                                    <Input id="profession" {...register('profession')} placeholder="Profissão" className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="birth_city">Naturalidade (cidade)</Label>
                                    <Input id="birth_city" {...register('birth_city')} placeholder="Cidade" className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="birth_state">UF</Label>
                                    <Input id="birth_state" {...register('birth_state')} placeholder="UF" maxLength={2} className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="nationality">Nacionalidade</Label>
                                    <Input id="nationality" {...register('nationality')} placeholder="Brasileira" className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="mother_name">Nome da mãe</Label>
                                    <Input id="mother_name" {...register('mother_name')} placeholder="Nome da mãe" className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="father_name">Nome do pai</Label>
                                    <Input id="father_name" {...register('father_name')} placeholder="Nome do pai" className="mt-1" />
                                </div>
                            </div>
                        </CollapsibleContent>
                    </Collapsible>

                    {/* Contato */}
                    <Collapsible open={openSections.contact} onOpenChange={() => toggleSection('contact')}>
                        <CollapsibleTrigger asChild>
                            <Button variant="ghost" className="w-full justify-between font-bold text-sm uppercase tracking-wider">
                                <span className="flex items-center gap-2">
                                    <PhoneIcon className="h-4 w-4" />
                                    Contato
                                </span>
                                {openSections.contact ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
                            </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="space-y-3 pt-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <Label htmlFor="phone">Telefone</Label>
                                    <Controller
                                        name="phone"
                                        control={control}
                                        render={({ field }) => (
                                            <IMaskInput
                                                mask="(00) 0000-0000"
                                                value={field.value}
                                                onAccept={(v) => field.onChange(v)}
                                                placeholder="(11) 0000-0000"
                                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            />
                                        )}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="secondary_phone">Telefone secundário</Label>
                                    <Controller
                                        name="secondary_phone"
                                        control={control}
                                        render={({ field }) => (
                                            <IMaskInput
                                                mask="(00) 0000-0000"
                                                value={field.value}
                                                onAccept={(v) => field.onChange(v)}
                                                placeholder="(11) 0000-0000"
                                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            />
                                        )}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="whatsapp">WhatsApp</Label>
                                    <Controller
                                        name="whatsapp"
                                        control={control}
                                        render={({ field }) => (
                                            <IMaskInput
                                                mask="(00) 00000-0000"
                                                value={field.value}
                                                onAccept={(v) => field.onChange(v)}
                                                placeholder="(11) 00000-0000"
                                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            />
                                        )}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="email">E-mail</Label>
                                    <Input id="email" type="email" {...register('email')} placeholder="email@exemplo.com" className="mt-1" />
                                    {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
                                </div>
                            </div>
                        </CollapsibleContent>
                    </Collapsible>

                    {/* Endereço */}
                    <Collapsible open={openSections.address} onOpenChange={() => toggleSection('address')}>
                        <CollapsibleTrigger asChild>
                            <Button variant="ghost" className="w-full justify-between font-bold text-sm uppercase tracking-wider">
                                <span className="flex items-center gap-2">
                                    <MapPinIcon className="h-4 w-4" />
                                    Endereço
                                </span>
                                {openSections.address ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
                            </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="space-y-3 pt-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="md:col-span-2">
                                    <Label htmlFor="street">Logradouro</Label>
                                    <Input id="street" {...register('street')} placeholder="Rua, avenida" className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="number">Número</Label>
                                    <Input id="number" {...register('number')} placeholder="Nº" className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="complement">Complemento</Label>
                                    <Input id="complement" {...register('complement')} placeholder="Apto, bloco" className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="neighborhood">Bairro</Label>
                                    <Input id="neighborhood" {...register('neighborhood')} placeholder="Bairro" className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="city">Cidade</Label>
                                    <Input id="city" {...register('city')} placeholder="Cidade" className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="state">UF</Label>
                                    <Input id="state" {...register('state')} placeholder="UF" maxLength={2} className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="zip_code">CEP</Label>
                                    <Controller
                                        name="zip_code"
                                        control={control}
                                        render={({ field }) => (
                                            <IMaskInput
                                                mask="00000-000"
                                                value={field.value}
                                                onAccept={(v) => field.onChange(v)}
                                                placeholder="00000-000"
                                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            />
                                        )}
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <Label htmlFor="reference">Ponto de referência</Label>
                                    <Input id="reference" {...register('reference')} placeholder="Perto de..." className="mt-1" />
                                </div>
                            </div>
                        </CollapsibleContent>
                    </Collapsible>

                    {/* Contato emergência */}
                    <Collapsible open={openSections.emergency} onOpenChange={() => toggleSection('emergency')}>
                        <CollapsibleTrigger asChild>
                            <Button variant="ghost" className="w-full justify-between font-bold text-sm uppercase tracking-wider">
                                <span className="flex items-center gap-2">
                                    <PhoneIcon className="h-4 w-4" />
                                    Contato de emergência
                                </span>
                                {openSections.emergency ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
                            </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="space-y-3 pt-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <Label htmlFor="emergency_contact_name">Nome</Label>
                                    <Input id="emergency_contact_name" {...register('emergency_contact_name')} placeholder="Nome do contato" className="mt-1" />
                                </div>
                                <div>
                                    <Label htmlFor="emergency_contact_phone">Telefone</Label>
                                    <Controller
                                        name="emergency_contact_phone"
                                        control={control}
                                        render={({ field }) => (
                                            <IMaskInput
                                                mask="(00) 00000-0000"
                                                value={field.value}
                                                onAccept={(v) => field.onChange(v)}
                                                placeholder="(11) 00000-0000"
                                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            />
                                        )}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="emergency_contact_relationship">Parentesco</Label>
                                    <Input id="emergency_contact_relationship" {...register('emergency_contact_relationship')} placeholder="Ex: pai, mãe, cônjuge" className="mt-1" />
                                </div>
                                <div className="md:col-span-2">
                                    <Label htmlFor="notes">Observações</Label>
                                    <Textarea id="notes" {...register('notes')} placeholder="Outras observações" className="mt-1" rows={2} />
                                </div>
                            </div>
                        </CollapsibleContent>
                    </Collapsible>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onCancel}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    Salvando...
                                </>
                            ) : (
                                initialData?.id ? 'Atualizar' : 'Cadastrar'
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
