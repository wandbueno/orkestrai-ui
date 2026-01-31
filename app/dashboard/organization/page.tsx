'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import Link from 'next/link';
import {
    BuildingOfficeIcon,
    PlusIcon,
    PencilSquareIcon,
    MapPinIcon,
    PhoneIcon,
    UserGroupIcon,
    BuildingStorefrontIcon,
    EnvelopeIcon,
    IdentificationIcon,
    CheckCircleIcon,
    ArrowPathIcon as Loader2,
    ChatBubbleLeftRightIcon,
    ShieldCheckIcon
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { apiClient, OrganizationWithBranchesResponse } from '@/lib/apiClient';
import OrganizationForm from '@/components/dashboard/organization/OrganizationForm';
import BranchForm from '@/components/dashboard/organization/BranchForm';
import { Badge } from '@/components/ui/badge';

export default function OrganizationPage() {
    const [loading, setLoading] = useState(true);
    const [organization, setOrganization] = useState<OrganizationWithBranchesResponse | null>(null);
    const [view, setView] = useState<'dashboard' | 'create-org' | 'create-branch'>('dashboard');

    const fetchOrganization = async () => {
        setLoading(true);
        try {
            const data = await apiClient.getMyOrganization();
            if (data) {
                setOrganization(data);
                setView('dashboard');
            } else {
                setOrganization(null);
                setView('create-org');
            }
        } catch (error: any) {
            setOrganization(null);
            setView('create-org');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrganization();
    }, []);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[500px] space-y-6">
                <div className="relative">
                    <div className="h-16 w-16 rounded-full border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 animate-spin" />
                </div>
                <div className="text-center space-y-2">
                    <p className="font-black uppercase tracking-[0.2em] text-zinc-950 dark:text-white text-xs">OrkestrAI</p>
                    <p className="text-zinc-500 text-sm animate-pulse">Sincronizando dados...</p>
                </div>
            </div>
        );
    }

    // View: Create Organization (First step)
    if (view === 'create-org') {
        return (
            <div className="max-w-4xl mx-auto space-y-10 py-10">
                <div className="text-center space-y-3">
                    <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Configuração Inicial</h1>
                    <p className="text-zinc-500 dark:text-zinc-400 text-lg">Cadastre a sua empresa matriz para começar a operar.</p>
                </div>
                <OrganizationForm onSuccess={fetchOrganization} />
            </div>
        );
    }

    // View: Create Branch
    if (view === 'create-branch' && organization) {
        return (
            <div className="max-w-5xl mx-auto space-y-10 py-6">
                <div className="flex items-center justify-between">
                    <div className="space-y-1">
                        <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Nova Unidade</h1>
                        <p className="text-zinc-500 dark:text-zinc-400">Adicione uma nova clínica ou filial à sua rede.</p>
                    </div>
                </div>
                <BranchForm
                    organization={organization}
                    onSuccess={fetchOrganization}
                    onCancel={() => setView('dashboard')}
                />
            </div>
        );
    }

    // View: Dashboard (Organization info + Branches list)
    return (
        <div className="space-y-6 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-4">
                <div className="space-y-1">
                    <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Minha Rede</h1>
                    <p className="text-zinc-500 dark:text-zinc-400 font-medium">Gestão centralizada de matriz e unidades operacionais.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <Link href="/dashboard/organization/edit">
                        <Button
                            variant="outline"
                            className="h-10 px-5 rounded-lg border-2 border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-950 dark:text-white font-bold text-xs uppercase tracking-wider transition-all hover:scale-[1.02] active:scale-[0.98]"
                        >
                            <PencilSquareIcon className="h-4 w-4 mr-2 stroke-[3]" />
                            Editar Organização
                        </Button>
                    </Link>
                    <Button
                        onClick={() => setView('create-branch')}
                        className="h-10 px-6 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-white rounded-lg shadow-md shadow-black/5 font-bold text-xs uppercase tracking-wider transition-all hover:scale-[1.02] active:scale-[0.98]"
                    >
                        <PlusIcon className="h-4 w-4 mr-2 stroke-[3]" />
                        Adicionar Unidade
                    </Button>
                </div>
            </div>

            <div className="space-y-12">
                {/* Detalhes da Matriz - Agora no Topo */}
                <Card className="border-none bg-white dark:bg-zinc-900 shadow-sm shadow-black/[0.04] dark:shadow-black/10 overflow-hidden rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800">
                    <CardContent className="p-8">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                            <div className="md:col-span-1 space-y-4">
                                <div className="flex items-center gap-4 mb-2">
                                    <div className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-xl">
                                        <BuildingOfficeIcon className="h-6 w-6 text-zinc-950 dark:text-white" />
                                    </div>
                                    <Badge variant="outline" className="bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 px-3 py-1 rounded-full font-black text-[9px] border-none shadow-sm">
                                        FILIAL MATRIZ
                                    </Badge>
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight leading-tight">{organization?.name}</h2>
                                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mt-1">{organization?.legal_name}</p>
                                </div>
                            </div>

                            <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-8 items-center border-l border-zinc-50 dark:border-zinc-800 pl-8">
                                <div className="flex items-start gap-3">
                                    <div className="p-2 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                                        <IdentificationIcon className="h-4 w-4 text-zinc-400" />
                                    </div>
                                    <div className="space-y-0.5">
                                        <p className="text-[9px] font-black text-zinc-300 uppercase tracking-tighter">Documento</p>
                                        <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{organization?.cnpj}</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <div className="p-2 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                                        <MapPinIcon className="h-4 w-4 text-zinc-400" />
                                    </div>
                                    <div className="space-y-0.5">
                                        <p className="text-[9px] font-black text-zinc-300 uppercase tracking-tighter">Sede</p>
                                        <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                                            {organization?.city}, {organization?.state}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <div className="p-2 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                                        <PhoneIcon className="h-4 w-4 text-zinc-400" />
                                    </div>
                                    <div className="space-y-0.5">
                                        <p className="text-[9px] font-black text-zinc-300 uppercase tracking-tighter">Contato</p>
                                        <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">{organization?.email || organization?.phone}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Lista de Unidades - Logo Abaixo (só exibe header quando há unidades) */}
                <div className="space-y-8">
                    {organization?.branches && organization.branches.length > 0 && (
                        <div className="flex items-center justify-between border-b border-zinc-50 dark:border-zinc-800 pb-6">
                            <div className="flex items-center gap-4">
                                <div className="h-8 w-1 bg-zinc-950 dark:bg-zinc-100 rounded-full" />
                                <h3 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans flex items-center gap-3">
                                    <BuildingStorefrontIcon className="h-5 w-5 text-zinc-300" />
                                    Lista de Unidades
                                </h3>
                            </div>
                            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">{organization.branches.length} registros encontrados</span>
                        </div>
                    )}

                    {organization?.branches && organization.branches.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-6">
                            {organization.branches.map((branch) => (
                                <Link key={branch.id} href={`/dashboard/organization/${branch.id}`} className="block">
                                    <Card className="border-none bg-white dark:bg-zinc-900 shadow-sm hover:shadow-md transition-all duration-300 rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800 group overflow-hidden cursor-pointer">
                                        <CardContent className="p-6 space-y-5">
                                            <div className="flex justify-between items-start">
                                                <div className="space-y-1.5">
                                                    <h4 className="text-lg font-black text-zinc-900 dark:text-white tracking-tight">
                                                        {branch.name}
                                                    </h4>
                                                    <Badge variant="secondary" className="bg-zinc-50 dark:bg-zinc-800 text-zinc-500 border-none font-bold text-[8px] px-2 py-0">
                                                        ATIVO
                                                    </Badge>
                                                </div>
                                                <div className="h-12 w-12 bg-zinc-50 dark:bg-zinc-800 rounded-xl flex items-center justify-center border border-zinc-100 dark:border-zinc-700 shadow-inner transition-colors group-hover:bg-zinc-100">
                                                    <BuildingStorefrontIcon className="h-5 w-5 text-zinc-300" />
                                                </div>
                                            </div>

                                            <div className="space-y-3 pt-2">
                                                <div className="flex items-center gap-3 text-xs font-bold text-zinc-500">
                                                    <MapPinIcon className="h-3.5 w-3.5 opacity-40" />
                                                    <span>{branch.city}, {branch.state}</span>
                                                </div>

                                                <div className="flex items-center gap-3 text-xs font-bold text-zinc-500">
                                                    <UserGroupIcon className="h-3.5 w-3.5 opacity-40" />
                                                    <span className="truncate">RT: {branch.technical_responsible || '---'}</span>
                                                </div>
                                            </div>

                                            <div className="pt-4 border-t border-zinc-50 dark:border-zinc-800 flex justify-between items-center">
                                                <div className="flex flex-col">
                                                    <span className="text-[8px] font-black text-zinc-300 uppercase tracking-tighter">criado em</span>
                                                    <span className="text-[10px] font-bold text-zinc-400">{new Date(branch.created_at).toLocaleDateString('pt-BR')}</span>
                                                </div>
                                                <span className="inline-flex h-9 items-center justify-center rounded-lg px-4 font-black text-[10px] uppercase tracking-widest bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 border-none">
                                                    Gerenciar
                                                </span>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <Card className="p-16 border-2 border-dashed border-zinc-100 dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-950/20 rounded-2xl">
                            <div className="flex flex-col items-center text-center space-y-6">
                                <div className="h-20 w-20 bg-white dark:bg-zinc-900 rounded-2xl flex items-center justify-center shadow-md ring-1 ring-zinc-50 dark:ring-zinc-800">
                                    <BuildingStorefrontIcon className="h-10 w-10 text-zinc-200" />
                                </div>
                                <div className="max-w-md space-y-3">
                                    <h4 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans">Expanda sua Operação</h4>
                                    <p className="text-xs text-zinc-400 font-medium">
                                        Nenhuma unidade secundária encontrada. Adicione sua primeira filial para começar a gerenciar múltiplos pontos de atendimento.
                                    </p>
                                    <Button
                                        onClick={() => setView('create-branch')}
                                        className="h-12 px-8 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 text-white rounded-xl shadow-md font-black text-xs uppercase tracking-wider mt-6"
                                    >
                                        Criar Primeira Unidade
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}
