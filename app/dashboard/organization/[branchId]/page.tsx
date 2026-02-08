'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    CardDescription
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    ArrowLeftIcon,
    UserGroupIcon,
    UsersIcon,
    CalendarIcon,
    CurrencyDollarIcon,
    HeartIcon,
    MapPinIcon,
    PhoneIcon,
    IdentificationIcon,
    BuildingStorefrontIcon,
    ChevronRightIcon,
    ChartBarIcon,
    BeakerIcon,
    ClipboardDocumentCheckIcon
} from '@heroicons/react/24/outline';
import { apiClient, BranchResponse } from '@/lib/apiClient';

export default function BranchManagementPage() {
    const params = useParams();
    const router = useRouter();
    const branchId = params.branchId as string;

    const [loading, setLoading] = useState(true);
    const [branch, setBranch] = useState<BranchResponse | null>(null);

    // Fetch branch data (using organization fetch and filter for now)
    const fetchData = async () => {
        setLoading(true);
        try {
            const org = await apiClient.getMyOrganization();
            if (org && org.branches) {
                const found = org.branches.find(b => b.id.toString() === branchId);
                if (found) {
                    setBranch(found);
                }
            }
        } catch (error) {
            console.error('Error fetching branch:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [branchId]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[500px] space-y-6">
                <div className="h-16 w-16 rounded-full border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 animate-spin" />
            </div>
        );
    }

    if (!branch) {
        return (
            <div className="text-center py-20">
                <h2 className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans">Unidade não encontrada</h2>
                <Button onClick={() => router.back()} className="mt-4">Voltar</Button>
            </div>
        );
    }

    const managementCards = [
        {
            title: 'Gestão de Equipe',
            description: 'Gerencie profissionais, escalas e permissões desta unidade.',
            icon: UsersIcon
        },
        {
            title: 'Pacientes & Prontuários',
            description: 'Histórico clínico, anamneses e documentos dos pacientes.',
            icon: HeartIcon
        },
        {
            title: 'Agenda & Atendimento',
            description: 'Controle de horários, confirmações e salas de espera.',
            icon: CalendarIcon
        },
        {
            title: 'Exames & Laudos',
            description: 'Gerenciamento de solicitações e resultados laboratoriais.',
            icon: BeakerIcon
        }
    ];

    return (
        <div className="space-y-12 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-20">
            {/* Top Bar Navigation */}
            <div className="flex items-center gap-6">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => router.back()}
                    className="h-12 w-12 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all shadow-sm"
                >
                    <ArrowLeftIcon className="h-5 w-5" />
                </Button>
                <div>
                    <div className="flex items-center gap-3">
                        <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Gestão Operacional</p>
                        <Badge variant="secondary" className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 border-none font-bold text-[8px] px-2 py-0">
                            ONLINE
                        </Badge>
                    </div>
                    <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter font-sans">{branch.name}</h1>
                </div>
            </div>

            {/* Main Info Card - Streamlined */}
            <Card className="border-none bg-white dark:bg-zinc-900 shadow-sm shadow-black/[0.04] dark:shadow-black/10 overflow-hidden rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800">
                <CardContent className="p-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                        <div className="flex items-center gap-8">
                            <div className="h-20 w-20 bg-zinc-50 dark:bg-zinc-800 rounded-3xl flex items-center justify-center border border-zinc-100 dark:border-zinc-700 shadow-inner group-hover:bg-zinc-100 transition-colors">
                                <BuildingStorefrontIcon className="h-10 w-10 text-zinc-300" />
                            </div>
                            <div className="space-y-2">
                                <div className="flex items-center gap-3">
                                    <h2 className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight leading-none">{branch.name}</h2>
                                    <Badge variant="outline" className="border-zinc-200 text-zinc-400 font-bold text-[8px] uppercase tracking-widest px-2 py-0">
                                        FILIAL ATIVA
                                    </Badge>
                                </div>
                                <div className="flex items-center gap-6">
                                    <div className="flex items-center gap-2">
                                        <IdentificationIcon className="h-4 w-4 text-zinc-400" />
                                        <p className="text-xs text-zinc-500 font-medium">Responsável Técnico: {branch.technical_responsible || 'Não definido'}</p>
                                    </div>
                                    {branch.professional_register && (
                                        <div className="flex items-center gap-2 border-l border-zinc-100 dark:border-zinc-800 pl-6">
                                            <p className="text-xs text-zinc-400 font-medium">{branch.professional_register}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="text-right hidden md:block">
                                <p className="text-[9px] font-black text-zinc-300 uppercase tracking-[0.2em] mb-1">Status Operacional</p>
                                <div className="flex items-center justify-end gap-2">
                                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    <span className="text-xs font-bold text-zinc-950 dark:text-white">Sistema Sincronizado</span>
                                </div>
                            </div>
                            <Link href={`/dashboard/organization/${branchId}/edit`}>
                                <Button size="sm" variant="outline" className="h-11 px-8 rounded-xl font-black text-[10px] uppercase tracking-widest border-zinc-200 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 dark:hover:bg-white dark:hover:text-zinc-950 transition-all shadow-sm">
                                    Editar Unidade
                                </Button>
                            </Link>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Management Portal */}
            <div className="space-y-10">
                <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-6">
                    <div className="flex items-center gap-4">
                        <div className="h-8 w-1 bg-zinc-950 dark:bg-zinc-100 rounded-full" />
                        <h3 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans flex items-center gap-3">
                            <ChartBarIcon className="h-5 w-5 text-zinc-300" />
                            Portal de Gestão
                        </h3>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {managementCards.map((card, index) => {
                        const cardContent = (
                            <Card
                                key={index}
                                className="border-none bg-white dark:bg-zinc-900 shadow-sm hover:shadow-xl transition-all duration-500 rounded-2xl ring-1 ring-zinc-100 dark:ring-zinc-800 group cursor-pointer overflow-hidden p-8"
                            >
                                <div className="flex justify-between items-start mb-6">
                                    <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 transition-transform group-hover:scale-110 duration-500">
                                        <card.icon className="h-7 w-7 text-zinc-950 dark:text-white" />
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <h4 className="text-lg font-black text-zinc-950 dark:text-white tracking-tight flex items-center gap-2">
                                        {card.title}
                                        <ChevronRightIcon className="h-4 w-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                                    </h4>
                                    <p className="text-sm font-medium text-zinc-500 leading-relaxed">
                                        {card.description}
                                    </p>
                                </div>

                                <div className="mt-8 pt-6 border-t border-zinc-50 dark:border-zinc-800 flex justify-end">
                                    <span className="text-[10px] font-black text-zinc-300 uppercase tracking-widest group-hover:text-zinc-950 dark:group-hover:text-white transition-colors">
                                        Acessar Módulo
                                    </span>
                                </div>
                            </Card>
                        );

                        if (card.title === 'Gestão de Equipe') {
                            return (
                                <Link key={index} href={`/dashboard/organization/${branchId}/team`}>
                                    {cardContent}
                                </Link>
                            );
                        }

                        return cardContent;
                    })}
                </div>
            </div>
        </div>
    );
}
