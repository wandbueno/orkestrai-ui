'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiClient, OrganizationResponse, BranchResponse } from '@/lib/apiClient';
import BranchForm from '@/components/dashboard/organization/BranchForm';
import { Button } from '@/components/ui/button';
import { ArrowLeftIcon, ArrowPathIcon as Loader2 } from '@heroicons/react/24/outline';

export default function EditBranchPage() {
    const params = useParams();
    const router = useRouter();
    const branchId = params.branchId as string;

    const [loading, setLoading] = useState(true);
    const [organization, setOrganization] = useState<OrganizationResponse | null>(null);
    const [branch, setBranch] = useState<BranchResponse | null>(null);

    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const org = await apiClient.getMyOrganization();
                setOrganization(org);

                if (org && org.branches) {
                    const found = org.branches.find(b => b.id.toString() === branchId);
                    if (found) {
                        setBranch(found);
                    }
                }
            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchInitialData();
    }, [branchId]);

    const handleSuccess = () => {
        router.push(`/dashboard/organization/${branchId}`);
    };

    const handleCancel = () => {
        router.back();
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[500px]">
                <Loader2 className="h-10 w-10 animate-spin text-zinc-300" />
            </div>
        );
    }

    if (!organization || !branch) {
        return (
            <div className="text-center py-20">
                <h2 className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans mb-4">Unidade não encontrada</h2>
                <Button onClick={() => router.back()}>Voltar</Button>
            </div>
        );
    }

    return (
        <div className="max-w-[1200px] mx-auto pb-20 space-y-8 animate-in fade-in duration-700">
            {/* Header */}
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
                    <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Gestão Operacional</p>
                    <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Editar Unidade</h1>
                </div>
            </div>

            <BranchForm
                organization={organization}
                initialData={branch}
                onSuccess={handleSuccess}
                onCancel={handleCancel}
            />
        </div>
    );
}
