'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    MagnifyingGlassIcon,
    PlusIcon,
    IdentificationIcon,
    ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';

export default function PatientManagement() {
    const [patients, setPatients] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchName, setSearchName] = useState('');
    const [total, setTotal] = useState(0);

    const fetchPatients = async () => {
        try {
            setLoading(true);
            const data = await apiClient.getPatients({ name: searchName });
            if (data.patients) {
                setPatients(data.patients);
                setTotal(data.total);
            }
        } catch (error) {
            toast.error('Erro ao carregar pacientes');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchPatients();
        }, 300);
        return () => clearTimeout(timer);
    }, [searchName]);

    return (
        <div className="space-y-6 animate-in fade-in duration-500 max-w-[1600px] mx-auto pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                    <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Gestão de Pacientes</h1>
                    <p className="text-zinc-500 dark:text-zinc-400 font-medium">
                        Visualize e gerencie o histórico clínico dos pacientes da sua organização.
                    </p>
                </div>
                <Button className="h-12 px-6 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-xl font-bold flex items-center gap-2 hover:opacity-90 transition-all uppercase text-[10px] tracking-widest shadow-xl shadow-zinc-950/20 dark:shadow-white/10">
                    <PlusIcon className="h-4 w-4 stroke-[3]" />
                    Novo Paciente
                </Button>
            </div>

            <Card className="border-none bg-white dark:bg-zinc-900 shadow-sm rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800 overflow-hidden">
                <CardContent className="p-6">
                    <div className="relative">
                        <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                        <Input
                            placeholder="Buscar paciente por nome ou CPF..."
                            className="h-12 pl-12 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-xl font-bold text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400"
                            value={searchName}
                            onChange={(e) => setSearchName(e.target.value)}
                        />
                    </div>
                </CardContent>
            </Card>

            {loading ? (
                <div className="flex justify-center py-12">
                    <div className="h-10 w-10 rounded-full border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 animate-spin" />
                </div>
            ) : (
                <div className="border border-zinc-100 dark:border-zinc-800 rounded-2xl overflow-hidden bg-white dark:bg-zinc-900 shadow-sm">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-zinc-50/50 dark:bg-zinc-800/50 hover:bg-zinc-50/50 border-b border-zinc-100 dark:border-zinc-800">
                                <TableHead className="py-5 font-black text-[10px] uppercase text-zinc-400 tracking-widest pl-8">Paciente</TableHead>
                                <TableHead className="font-black text-[10px] uppercase text-zinc-400 tracking-widest">CPF</TableHead>
                                <TableHead className="font-black text-[10px] uppercase text-zinc-400 tracking-widest">Nascimento</TableHead>
                                <TableHead className="font-black text-[10px] uppercase text-zinc-400 tracking-widest">Contato</TableHead>
                                <TableHead className="font-black text-[10px] uppercase text-zinc-400 tracking-widest">Status</TableHead>
                                <TableHead className="text-right pr-8 font-black text-[10px] uppercase text-zinc-400 tracking-widest">Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {patients.map((patient) => (
                                <TableRow key={patient.id} className="group hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors border-b border-zinc-50 dark:border-zinc-800 last:border-none">
                                    <TableCell className="py-6 pl-8">
                                        <div className="flex items-center gap-4">
                                            <div className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 font-black text-xs group-hover:bg-zinc-950 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-zinc-950 transition-all duration-300">
                                                {patient.name?.charAt(0)?.toUpperCase()}
                                            </div>
                                            <div className="space-y-0.5">
                                                <p className="font-bold text-zinc-900 dark:text-zinc-100">{patient.name}</p>
                                                <p className="text-[10px] text-zinc-400 font-medium lowercase tracking-tight">{patient.email || 'sem e-mail'}</p>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <p className="text-xs font-bold text-zinc-500">{patient.cpf_masked || '---'}</p>
                                    </TableCell>
                                    <TableCell>
                                        <p className="text-xs font-bold text-zinc-500">{patient.birth_date || '---'}</p>
                                    </TableCell>
                                    <TableCell>
                                        <p className="text-xs font-bold text-zinc-500">{patient.phone || '---'}</p>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <div className={`h-1.5 w-1.5 rounded-full ${patient.is_active ? 'bg-emerald-500' : 'bg-red-300'}`} />
                                            <span className={`text-[10px] font-black uppercase tracking-tighter ${patient.is_active ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-400'}`}>
                                                {patient.is_active ? 'Ativo' : 'Inativo'}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right pr-8">
                                        <Link href={`/dashboard/patients/${patient.id}`}>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-9 px-4 rounded-lg hover:bg-zinc-950 hover:text-white dark:hover:bg-white dark:hover:text-zinc-950 transition-all font-bold text-[10px] uppercase tracking-widest gap-2"
                                            >
                                                Ver Prontuário
                                                <ChevronRightIcon className="h-3 w-3" />
                                            </Button>
                                        </Link>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {patients.length === 0 && !loading && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-12 text-zinc-500 dark:text-zinc-400 font-medium italic">
                                        Nenhum paciente encontrado.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            )}
        </div>
    );
}
