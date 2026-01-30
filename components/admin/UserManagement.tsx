'use client';

import React, { useEffect, useState } from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiClient, UserResponse } from '@/lib/apiClient';
import {
    EllipsisHorizontalIcon,
    UserMinusIcon,
    ShieldCheckIcon,
    UserIcon,
    CheckCircleIcon,
    XCircleIcon
} from '@heroicons/react/24/outline';
import { toast } from 'sonner';

const ROLES = [
    { id: 'ADMIN', name: 'Administrador' },
    { id: 'PROFISSIONAL_SAUDE', name: 'Profissional de Saúde' },
    { id: 'ATENDENTE', name: 'Atendente' },
    { id: 'PACIENTE', name: 'Paciente' },
];

export default function UserManagement() {
    const [users, setUsers] = useState<UserResponse[]>([]);
    const [loading, setLoading] = useState(true);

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

    const handleUpdateRole = async (userId: number, newRole: string) => {
        try {
            await apiClient.updateUserAdmin(userId, { role: newRole });
            toast.success('Papel do usuário atualizado');
            fetchUsers();
        } catch (error) {
            toast.error('Erro ao atualizar papel');
        }
    };

    const handleToggleStatus = async (userId: number, currentStatus: boolean) => {
        try {
            await apiClient.updateUserAdmin(userId, { is_active: !currentStatus });
            toast.success(currentStatus ? 'Usuário desativado' : 'Usuário ativado');
            fetchUsers();
        } catch (error) {
            toast.error('Erro ao alterar status');
        }
    };

    const handleDeleteUser = async (userId: number) => {
        if (!confirm('Tem certeza que deseja excluir este usuário? Esta ação não pode ser desfeita.')) {
            return;
        }

        try {
            await apiClient.deleteUserAdmin(userId);
            toast.success('Usuário excluído com sucesso');
            fetchUsers();
        } catch (error) {
            toast.error('Erro ao excluir usuário');
        }
    };

    const getRoleBadge = (role: string | null | undefined) => {
        switch (role) {
            case 'ADMIN':
                return <Badge variant="default" className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200">Admin</Badge>;
            case 'PROFISSIONAL_SAUDE':
                return <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200">Saúde</Badge>;
            case 'ATENDENTE':
                return <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200">Atendente</Badge>;
            default:
                return <Badge variant="outline">Paciente</Badge>;
        }
    };

    return (
        <div className="space-y-6">
            <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-xl font-bold text-zinc-900 dark:text-white">Usuários do Sistema</CardTitle>
                    <CardDescription className="text-zinc-500 dark:text-zinc-400">
                        Gerencie permissões e acesso dos usuários cadastrados.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900 dark:border-white"></div>
                        </div>
                    ) : (
                        <div className="rounded-md border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                            <Table>
                                <TableHeader className="bg-zinc-50 dark:bg-zinc-800/50">
                                    <TableRow>
                                        <TableHead className="font-semibold text-zinc-900 dark:text-zinc-100">Nome / Email</TableHead>
                                        <TableHead className="font-semibold text-zinc-900 dark:text-zinc-100">Papel</TableHead>
                                        <TableHead className="font-semibold text-zinc-900 dark:text-zinc-100">Status</TableHead>
                                        <TableHead className="text-right font-semibold text-zinc-900 dark:text-zinc-100">Ações</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {users.map((user) => (
                                        <TableRow key={user.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                                            <TableCell className="py-4">
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-zinc-900 dark:text-zinc-100">{user.name}</span>
                                                    <span className="text-xs text-zinc-500 dark:text-zinc-400">{user.email}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>{getRoleBadge(user.role)}</TableCell>
                                            <TableCell>
                                                {user.is_active ? (
                                                    <div className="flex items-center text-green-600 dark:text-green-400 text-sm">
                                                        <CheckCircleIcon className="h-4 w-4 mr-1" /> Ativo
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center text-zinc-400 dark:text-zinc-500 text-sm">
                                                        <XCircleIcon className="h-4 w-4 mr-1" /> Inativo
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                                                            <EllipsisHorizontalIcon className="h-5 w-5 text-zinc-500" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-56 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                                                        <DropdownMenuLabel className="text-xs font-semibold text-zinc-500 uppercase tracking-wider px-2 py-1.5">Alterar Papel</DropdownMenuLabel>
                                                        {ROLES.map((role) => (
                                                            <DropdownMenuItem
                                                                key={role.id}
                                                                onClick={() => handleUpdateRole(user.id, role.id)}
                                                                className={`cursor-pointer focus:bg-zinc-100 dark:focus:bg-zinc-800 ${user.role === role.id ? 'bg-zinc-50 dark:bg-zinc-800/50 font-medium' : ''}`}
                                                            >
                                                                <ShieldCheckIcon className="h-4 w-4 mr-2 text-zinc-400" />
                                                                <span>{role.name}</span>
                                                            </DropdownMenuItem>
                                                        ))}
                                                        <DropdownMenuSeparator className="bg-zinc-200 dark:border-zinc-800" />
                                                        <DropdownMenuItem
                                                            onClick={() => handleToggleStatus(user.id, user.is_active)}
                                                            className="cursor-pointer focus:bg-zinc-100 dark:focus:bg-zinc-800"
                                                        >
                                                            {user.is_active ? (
                                                                <>
                                                                    <XCircleIcon className="h-4 w-4 mr-2 text-zinc-400" />
                                                                    <span>Desativar Usuário</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500" />
                                                                    <span className="text-green-600 dark:text-green-400">Ativar Usuário</span>
                                                                </>
                                                            )}
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator className="bg-zinc-200 dark:border-zinc-800" />
                                                        <DropdownMenuItem
                                                            onClick={() => handleDeleteUser(user.id)}
                                                            className="cursor-pointer text-red-600 dark:text-red-400 focus:bg-red-50 dark:focus:bg-red-900/20"
                                                        >
                                                            <UserMinusIcon className="h-4 w-4 mr-2" />
                                                            <span>Excluir Usuário</span>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {users.length === 0 && !loading && (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center py-12 text-zinc-500 dark:text-zinc-400">
                                                Nenhum usuário encontrado.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
