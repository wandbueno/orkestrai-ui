'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, OrganizationWithBranchesResponse } from '@/lib/apiClient';
import OrganizationForm from '@/components/dashboard/organization/OrganizationForm';
import { Button } from '@/components/ui/button';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function EditOrganizationPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [organization, setOrganization] = useState<OrganizationWithBranchesResponse | null>(null);

    useEffect(() => {
        const fetchOrganization = async () => {
            try {
                const data = await apiClient.getMyOrganization();
                setOrganization(data);
            } catch (error) {
                console.error('Error fetching organization:', error);
                setOrganization(null);
            } finally {
                setLoading(false);
            }
        };

        fetchOrganization();
    }, []);

    const handleSuccess = () => {
        router.push('/dashboard/organization');
    };

    const handleCancel = () => {
        router.push('/dashboard/organization');
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[500px] space-y-6">
                <div className="relative">
                    <div className="h-16 w-16 rounded-full border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 animate-spin" />
                </div>
                <div className="text-center space-y-2">
                    <p className="font-black uppercase tracking-[0.2em] text-zinc-950 dark:text-white text-xs">OrkestrAI</p>
                    <p className="text-zinc-500 text-sm animate-pulse">Carregando organização...</p>
                </div>
            </div>
        );
    }

    if (!organization) {
        return (
            <div className="max-w-2xl mx-auto py-20 text-center space-y-6">
                <h2 className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans">Organização não encontrada</h2>
                <p className="text-zinc-500 dark:text-zinc-400 text-sm">Nenhuma organização vinculada ao seu usuário. Crie uma organização primeiro.</p>
                <Button
                    onClick={() => router.push('/dashboard/organization')}
                    className="h-12 px-8 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 text-white rounded-xl font-black text-xs uppercase tracking-wider"
                >
                    Voltar para Minha Rede
                </Button>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto pb-20 space-y-10 py-10 animate-in fade-in duration-700">
            <div className="flex items-center gap-6">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleCancel}
                    className="h-12 w-12 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all shadow-sm"
                >
                    <ArrowLeftIcon className="h-5 w-5" />
                </Button>
                <div>
                    <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Minha Rede</p>
                    <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Editar Organização</h1>
                </div>
            </div>

            <OrganizationForm
                initialData={organization}
                onSuccess={handleSuccess}
                onCancel={handleCancel}
            />
        </div>
    );
}
