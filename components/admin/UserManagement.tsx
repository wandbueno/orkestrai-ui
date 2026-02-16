'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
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
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { apiClient, AdminUserListItem } from '@/lib/apiClient';
import {
    MagnifyingGlassIcon,
    XMarkIcon,
    PencilSquareIcon,
    TrashIcon,
    PlusIcon,
} from '@heroicons/react/24/outline';
import { toast } from 'sonner';

const ROLES = [
    { id: 'ADMIN', name: 'Administrador' },
    { id: 'PROFISSIONAL_SAUDE', name: 'Profissional de Saúde' },
    { id: 'ATENDENTE', name: 'Atendente' },
    { id: 'PACIENTE', name: 'Paciente' },
];

function DeleteUserModal({
    isOpen,
    onClose,
    onConfirm,
    userName,
    loading,
}: {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    userName: string;
    loading: boolean;
}) {
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-md p-0 overflow-hidden border-none rounded-3xl shadow-2xl ring-1 ring-zinc-200 dark:ring-zinc-800">
                <div className="p-10 space-y-8">
                    <div className="flex flex-col items-center text-center space-y-4">
                        <div className="h-20 w-20 bg-red-50 dark:bg-red-950/30 rounded-full flex items-center justify-center text-red-500">
                            <TrashIcon className="h-10 w-10 stroke-[1.5]" />
                        </div>
                        <div className="space-y-1">
                            <DialogTitle className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight">Excluir Usuário?</DialogTitle>
                            <DialogDescription className="text-zinc-500 font-medium lowercase">
                                Tem certeza que deseja remover <span className="font-bold text-zinc-900 dark:text-zinc-100">{userName}</span>? Esta ação não pode ser desfeita.
                            </DialogDescription>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <Button
                            variant="outline"
                            onClick={onClose}
                            disabled={loading}
                            className="flex-1 h-12 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all uppercase text-[10px] tracking-widest"
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={onConfirm}
                            disabled={loading}
                            className="flex-1 h-12 bg-red-500 hover:bg-red-600 text-white border-none font-bold rounded-xl shadow-lg shadow-red-500/20 transition-all uppercase text-[10px] tracking-widest"
                        >
                            {loading ? 'Excluindo...' : 'Sim, Excluir'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}

export default function UserManagement() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [users, setUsers] = useState<AdminUserListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchName, setSearchName] = useState('');
    const [filterUnit, setFilterUnit] = useState<string>('all');
    const [filterRole, setFilterRole] = useState<string>('all');
    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [userToDelete, setUserToDelete] = useState<{ id: string; name: string } | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const data = await apiClient.getUsers();
            setUsers(data.users);
        } catch (error) {
            toast.error('Erro ao carregar usuários');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    // Show success toast when redirected from edit page
    useEffect(() => {
        if (searchParams?.get('updated') === '1') {
            toast.success('Usuário atualizado com sucesso');
            const t = setTimeout(() => router.replace('/dashboard/users'), 100);
            return () => clearTimeout(t);
        }
    }, [searchParams, router]);

    useEffect(() => {
        apiClient.getMyOrganization().then((org) => {
            if (org?.branches?.length) {
                setBranches(org.branches.map((b) => ({ id: b.id, name: b.name })));
            }
        }).catch(() => {});
    }, []);

    const filteredUsers = useMemo(() => {
        return users.filter((user) => {
            const matchesName =
                !searchName.trim() ||
                user.name.toLowerCase().includes(searchName.toLowerCase()) ||
                (user.email || '').toLowerCase().includes(searchName.toLowerCase());
            const matchesUnit = filterUnit === 'all' || user.branch_id === filterUnit;
            const matchesRole = filterRole === 'all' || user.role === filterRole;
            const matchesStatus =
                filterStatus === 'all' ||
                (filterStatus === 'active' && user.is_active) ||
                (filterStatus === 'inactive' && !user.is_active);
            return matchesName && matchesUnit && matchesRole && matchesStatus;
        });
    }, [users, searchName, filterUnit, filterRole, filterStatus]);

    const handleClearFilters = () => {
        setSearchName('');
        setFilterUnit('all');
        setFilterRole('all');
        setFilterStatus('all');
    };

    const openDeleteModal = (user: AdminUserListItem) => {
        setUserToDelete({ id: user.id, name: user.name });
        setDeleteModalOpen(true);
    };

    const closeDeleteModal = () => {
        if (!deleteLoading) {
            setDeleteModalOpen(false);
            setUserToDelete(null);
        }
    };

    const handleConfirmDelete = async () => {
        if (!userToDelete) return;
        setDeleteLoading(true);
        try {
            await apiClient.deleteUserAdmin(userToDelete.id);
            toast.success('Usuário excluído com sucesso');
            closeDeleteModal();
            fetchUsers();
        } catch (error) {
            toast.error('Erro ao excluir usuário');
        } finally {
            setDeleteLoading(false);
        }
    };

    const firstBranchId = branches[0]?.id;
    const handleAddUser = () => {
        if (firstBranchId) {
            router.push(`/dashboard/organization/${firstBranchId}/team?create=true`);
        } else {
            toast.error('Nenhuma unidade encontrada. Cadastre uma unidade primeiro.');
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500 max-w-[1600px] mx-auto pb-20">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="space-y-2">
                    <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Usuários da Organização</h1>
                    <p className="text-zinc-500 dark:text-zinc-400 font-medium">
                        Gerencie permissões e acesso dos usuários da sua organização.
                    </p>
                </div>
                <Button
                    onClick={handleAddUser}
                    className="h-12 px-6 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 text-white rounded-xl shadow-md font-black text-xs uppercase tracking-wider transition-all shrink-0"
                >
                    <PlusIcon className="h-4 w-4 mr-2 stroke-[3]" />
                    Adicionar novo usuário
                </Button>
            </div>

            {/* Filters Section - same design as team page (DESIGN_SYSTEM.md) */}
            <Card className="border-none bg-white dark:bg-zinc-900 shadow-sm rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800 overflow-hidden">
                    <CardContent className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 items-end">
                            <div className="lg:col-span-2 space-y-2">
                                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Buscar por Nome ou E-mail</label>
                                <div className="relative">
                                    <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                                    <Input
                                        placeholder="Ex: Elias, email@..."
                                        className="h-12 pl-12 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-xl font-bold text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400"
                                        value={searchName}
                                        onChange={(e) => setSearchName(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Unidade</label>
                                <Select value={filterUnit} onValueChange={setFilterUnit}>
                                    <SelectTrigger className="h-12 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-xl font-bold">
                                        <SelectValue placeholder="Todas as unidades" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl border-none shadow-xl dropdown-scrollbar">
                                        <SelectItem value="all">Todas as unidades</SelectItem>
                                        {branches.map((b) => (
                                            <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Nível de Acesso</label>
                                <Select value={filterRole} onValueChange={setFilterRole}>
                                    <SelectTrigger className="h-12 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-xl font-bold">
                                        <SelectValue placeholder="Todos os acessos" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl border-none shadow-xl">
                                        <SelectItem value="all">Todos os acessos</SelectItem>
                                        {ROLES.map((r) => (
                                            <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Status</label>
                                <Select value={filterStatus} onValueChange={setFilterStatus}>
                                    <SelectTrigger className="h-12 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-xl font-bold">
                                        <SelectValue placeholder="Todos" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl border-none shadow-xl">
                                        <SelectItem value="all">Todos</SelectItem>
                                        <SelectItem value="active">Ativo</SelectItem>
                                        <SelectItem value="inactive">Inativo</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2 flex justify-end lg:justify-end">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleClearFilters}
                                    className="h-12 px-6 rounded-xl border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-bold text-xs uppercase tracking-wider"
                                >
                                    <XMarkIcon className="h-4 w-4 mr-2" />
                                    Limpar
                                </Button>
                            </div>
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
                                <TableHead className="py-5 font-black text-[10px] uppercase text-zinc-400 tracking-widest pl-8">Profissional</TableHead>
                                <TableHead className="font-black text-[10px] uppercase text-zinc-400 tracking-widest">Cargo / Especialidade</TableHead>
                                <TableHead className="font-black text-[10px] uppercase text-zinc-400 tracking-widest">Unidade</TableHead>
                                <TableHead className="font-black text-[10px] uppercase text-zinc-400 tracking-widest">Nível de Acesso</TableHead>
                                <TableHead className="font-black text-[10px] uppercase text-zinc-400 tracking-widest">Status</TableHead>
                                <TableHead className="text-right pr-8 font-black text-[10px] uppercase text-zinc-400 tracking-widest">Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                                <TableBody>
                                    {filteredUsers.map((user) => (
                                        <TableRow key={user.id} className="group hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors border-b border-zinc-50 dark:border-zinc-800 last:border-none">
                                            <TableCell className="py-6 pl-8">
                                                <div className="flex items-center gap-4">
                                                    <div className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 font-black text-xs group-hover:bg-zinc-950 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-zinc-950 transition-all duration-300">
                                                        {user.name?.charAt(0)?.toUpperCase() || '?'}
                                                    </div>
                                                    <div className="space-y-0.5">
                                                        <p className="font-bold text-zinc-900 dark:text-zinc-100">{user.name}</p>
                                                        <p className="text-[10px] text-zinc-400 font-medium lowercase tracking-tight">{user.email}</p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <p className="text-xs font-bold text-zinc-500">{user.cargo_name ?? '---'}</p>
                                            </TableCell>
                                            <TableCell>
                                                <p className="text-xs font-bold text-zinc-500">{user.branch_name ?? '---'}</p>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className="bg-zinc-50 dark:bg-zinc-800 text-zinc-400 border-none font-bold text-[9px] px-2 py-0 lowercase tracking-tight">
                                                    {user.role?.toLowerCase() ?? '---'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <div className={`h-1.5 w-1.5 rounded-full ${user.is_active ? 'bg-emerald-500' : 'bg-red-300'}`} />
                                                    <span className={`text-[10px] font-black uppercase tracking-tighter ${user.is_active ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-400'}`}>
                                                        {user.is_active ? 'Ativo' : 'Inativo'}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right pr-8">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Link href={`/dashboard/users/${user.id}/edit`}>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-9 w-9 rounded-lg hover:bg-zinc-950 hover:text-white dark:hover:bg-white dark:hover:text-zinc-950 transition-all opacity-0 group-hover:opacity-100"
                                                        >
                                                            <PencilSquareIcon className="h-4 w-4" />
                                                        </Button>
                                                    </Link>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => openDeleteModal(user)}
                                                        className="h-9 w-9 rounded-lg hover:bg-red-500 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                                                    >
                                                        <TrashIcon className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {filteredUsers.length === 0 && !loading && (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-12 text-zinc-500 dark:text-zinc-400 font-medium">
                                                {users.length === 0
                                                    ? 'Nenhum usuário encontrado.'
                                                    : 'Nenhum usuário corresponde aos filtros.'}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                </div>
            )}

            <DeleteUserModal
                isOpen={deleteModalOpen}
                onClose={closeDeleteModal}
                onConfirm={handleConfirmDelete}
                userName={userToDelete?.name ?? ''}
                loading={deleteLoading}
            />
        </div>
    );
}
