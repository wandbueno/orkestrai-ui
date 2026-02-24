'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/apiClient';
import { Button } from '@/components/ui/button';

type OrgStatus = 'loading' | 'no_org' | 'no_branch' | 'ok';

interface Props {
    children: React.ReactNode;
    /** Label descritivo para personalizar a mensagem de bloqueio, ex: "criar agentes" */
    featureLabel?: string;
}

export default function OrgRequiredGuard({ children, featureLabel = 'acessar esta página' }: Props) {
    const router = useRouter();
    const [status, setStatus] = useState<OrgStatus>('loading');

    useEffect(() => {
        let cancelled = false;
        apiClient
            .getMyOrganization()
            .then((org) => {
                if (cancelled) return;
                if (!org) {
                    setStatus('no_org');
                } else if (!org.branches || org.branches.length === 0) {
                    setStatus('no_branch');
                } else {
                    setStatus('ok');
                }
            })
            .catch(() => {
                if (!cancelled) setStatus('no_org');
            });
        return () => {
            cancelled = true;
        };
    }, []);

    if (status === 'loading') {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="h-10 w-10 rounded-full border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 animate-spin" />
            </div>
        );
    }

    if (status === 'no_org') {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-6 px-4 text-center">
                <div className="text-5xl select-none">✦✦</div>
                <div className="space-y-2">
                    <h2 className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight">
                        Organização não encontrada
                    </h2>
                    <p className="text-zinc-500 dark:text-zinc-400 max-w-sm">
                        Você precisa{' '}
                        <button
                            onClick={() => router.push('/dashboard/organization')}
                            className="underline text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors"
                        >
                            ter uma organização cadastrada
                        </button>{' '}
                        para {featureLabel}.
                    </p>
                </div>
                <Button
                    onClick={() => router.push('/dashboard/organization')}
                    className="bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 text-white rounded-xl px-8 h-11 font-bold shadow-md"
                >
                    Voltar ao Dashboard
                </Button>
            </div>
        );
    }

    if (status === 'no_branch') {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-6 px-4 text-center">
                <div className="text-5xl select-none">✦✦</div>
                <div className="space-y-2">
                    <h2 className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight">
                        Nenhuma unidade cadastrada
                    </h2>
                    <p className="text-zinc-500 dark:text-zinc-400 max-w-sm">
                        Sua organização ainda não possui unidades. Cadastre ao menos uma unidade para {featureLabel}.
                    </p>
                </div>
                <Button
                    onClick={() => router.push('/dashboard/organization')}
                    className="bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 text-white rounded-xl px-8 h-11 font-bold shadow-md"
                >
                    Gerenciar Organização
                </Button>
            </div>
        );
    }

    return <>{children}</>;
}
