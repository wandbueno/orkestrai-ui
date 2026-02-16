'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    CardDescription
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    ArrowLeftIcon,
    MagnifyingGlassIcon,
    PlusIcon,
    PencilSquareIcon,
    TrashIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    UserGroupIcon,
    XMarkIcon,
} from '@heroicons/react/24/outline';
import {
    apiClient,
    BranchResponse,
    CargoResponse,
    ProfessionalResponse,
    ProfessionalWithPasswordResponse
} from '@/lib/apiClient';
import ProfessionalForm, { SuccessProfessionalModal } from '@/components/dashboard/organization/ProfessionalForm';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

function DeleteConfirmationModal({
    isOpen,
    onClose,
    onConfirm,
    professionalName,
    loading
}: {
    isOpen: boolean,
    onClose: () => void,
    onConfirm: () => void,
    professionalName: string,
    loading: boolean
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
                            <DialogTitle className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight">Excluir Profissional?</DialogTitle>
                            <DialogDescription className="text-zinc-500 font-medium lowercase">
                                Tem certeza que deseja remover <span className="font-bold text-zinc-900 dark:text-zinc-100">{professionalName}</span>? Esta ação não pode ser desfeita.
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

export default function TeamManagementPage() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const branchId = params.branchId as string;

    const [loading, setLoading] = useState(true);
    const [branch, setBranch] = useState<BranchResponse | null>(null);
    const [team, setTeam] = useState<ProfessionalResponse[]>([]);
    const [totalProfessionals, setTotalProfessionals] = useState(0);
    const [cargos, setCargos] = useState<CargoResponse[]>([]);
    const [searchName, setSearchName] = useState('');
    const [filterCargoId, setFilterCargoId] = useState<string>('all');
    const [filterRole, setFilterRole] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [view, setView] = useState<'list' | 'create'>('list');
    const [editingProfessional, setEditingProfessional] = useState<ProfessionalResponse | null>(null);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [newProfessional, setNewProfessional] = useState<ProfessionalWithPasswordResponse | null>(null);

    // Delete modal logic
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [professionalToDelete, setProfessionalToDelete] = useState<ProfessionalResponse | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const itemsPerPage = 50;

    // Fetch branch and cargos
    const fetchBranchAndCargos = async () => {
        try {
            const org = await apiClient.getMyOrganization();
            if (org && org.branches) {
                const found = org.branches.find(b => b.id.toString() === branchId);
                if (found) {
                    setBranch(found);
                    if (found.organization_id) {
                        const cargosList = await apiClient.getCargos(found.organization_id);
                        setCargos(cargosList);
                    }
                }
            }
        } catch (error) {
            console.error('Error fetching branch:', error);
        }
    };

    // Fetch professionals (paginated, with filters)
    const fetchProfessionals = async () => {
        if (!branchId) return;
        setLoading(true);
        try {
            const res = await apiClient.getProfessionals(branchId, {
                page: currentPage,
                page_size: itemsPerPage,
                search: searchName.trim() || undefined,
                role: filterRole !== 'all' ? filterRole : undefined,
                cargo_id: filterCargoId !== 'all' ? filterCargoId : undefined,
            });
            setTeam(Array.isArray(res?.items) ? res.items : []);
            setTotalProfessionals(typeof res?.total === 'number' ? res.total : 0);
        } catch (error) {
            console.error('Error fetching professionals:', error);
            toast.error('Erro ao carregar dados da equipe.');
            setTeam([]);
            setTotalProfessionals(0);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBranchAndCargos();
    }, [branchId]);

    useEffect(() => {
        if (!branchId) return;
        fetchProfessionals();
    }, [branchId, currentPage, searchName, filterRole, filterCargoId]);

    // Abrir formulário de criação quando ?create=true na URL
    useEffect(() => {
        if (searchParams.get('create') === 'true' && branch && view === 'list') {
            setView('create');
            router.replace(`/dashboard/organization/${branchId}/team`, { scroll: false });
        }
    }, [searchParams, branch, branchId, view, router]);

    const totalPages = Math.ceil(totalProfessionals / itemsPerPage) || 1;
    const currentItems = team ?? [];

    const handleClearFilters = () => {
        setSearchName('');
        setFilterCargoId('all');
        setFilterRole('all');
        setCurrentPage(1);
    };

    const handleCreateSuccess = (data: ProfessionalWithPasswordResponse) => {
        setNewProfessional(data);
        setShowSuccessModal(true);
        setView('list');
        fetchProfessionals();
    };

    const confirmDelete = (user: ProfessionalResponse) => {
        setProfessionalToDelete(user);
        setDeleteModalOpen(true);
    };

    const handleDelete = async () => {
        if (!professionalToDelete) return;
        setIsDeleting(true);
        try {
            await apiClient.deleteUserAdmin(professionalToDelete.id);
            toast.success('Profissional excluído com sucesso.');
            fetchProfessionals();
        } catch (error: any) {
            toast.error(error.message || 'Erro ao excluir profissional.');
        } finally {
            setIsDeleting(false);
            setDeleteModalOpen(false);
            setProfessionalToDelete(null);
        }
    };

    const handleEdit = (user: ProfessionalResponse) => {
        setEditingProfessional(user);
        setView('create');
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[500px] space-y-6">
                <div className="h-16 w-16 rounded-full border-4 border-zinc-100 dark:border-zinc-800 border-t-zinc-950 dark:border-t-zinc-100 animate-spin" />
            </div>
        );
    }

    if (view === 'create' && branch) {
        return (
            <div className="max-w-4xl mx-auto py-10 animate-in slide-in-from-bottom-5 duration-500">
                <ProfessionalForm
                    branchId={branchId}
                    organizationId={branch.organization_id}
                    initialData={editingProfessional}
                    onSuccess={handleCreateSuccess}
                    onCancel={() => {
                        setView('list');
                        setEditingProfessional(null);
                    }}
                />
            </div>
        );
    }

    return (
        <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-20">
            <SuccessProfessionalModal
                isOpen={showSuccessModal}
                onClose={() => setShowSuccessModal(false)}
                professional={newProfessional}
            />

            <DeleteConfirmationModal
                isOpen={deleteModalOpen}
                onClose={() => {
                    if (!isDeleting) {
                        setDeleteModalOpen(false);
                        setProfessionalToDelete(null);
                    }
                }}
                onConfirm={handleDelete}
                professionalName={professionalToDelete?.name || ''}
                loading={isDeleting}
            />

            {/* Top Bar Navigation */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-6">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => view === 'create' ? setView('list') : router.back()}
                        className="h-12 w-12 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all shadow-sm"
                    >
                        <ArrowLeftIcon className="h-5 w-5" />
                    </Button>
                    <div>
                        <div className="flex items-center gap-3">
                            <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">{branch?.name}</p>
                            <div className="h-1 w-1 bg-zinc-300 rounded-full" />
                            <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Gestão de Recursos Humanos</p>
                        </div>
                        <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Gestão de Equipe</h1>
                    </div>
                </div>

                <Button
                    onClick={() => setView('create')}
                    className="h-12 px-8 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 text-white rounded-xl shadow-md font-black text-xs uppercase tracking-wider transition-all"
                >
                    <PlusIcon className="h-4 w-4 mr-2 stroke-[3]" />
                    Novo Profissional
                </Button>
            </div>

            {/* Filters Section */}
            {((team ?? []).length > 0 || totalProfessionals > 0 || searchName || filterCargoId !== 'all' || filterRole !== 'all') && (
                <Card className="border-none bg-white dark:bg-zinc-900 shadow-sm rounded-2xl ring-1 ring-zinc-200 dark:ring-zinc-800 overflow-hidden">
                    <CardContent className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-end">
                            <div className="md:col-span-2 space-y-2">
                                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Buscar por Nome ou E-mail</label>
                                <div className="relative">
                                    <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                                    <Input
                                        placeholder="Ex: Dra. Beatriz..."
                                        className="h-12 pl-12 bg-zinc-50 border-none rounded-xl font-bold"
                                        value={searchName}
                                        onChange={(e) => {
                                            setSearchName(e.target.value);
                                            setCurrentPage(1);
                                        }}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Filtrar Cargo</label>
                                <Select value={filterCargoId} onValueChange={(v) => { setFilterCargoId(v); setCurrentPage(1); }}>
                                    <SelectTrigger className="h-12 bg-zinc-50 border-none rounded-xl font-bold">
                                        <SelectValue placeholder="Todos os cargos" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl border-none shadow-xl">
                                        <SelectItem value="all">Todos os cargos</SelectItem>
                                        {cargos.map(c => (
                                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Filtrar Role</label>
                                <Select value={filterRole} onValueChange={(v) => { setFilterRole(v); setCurrentPage(1); }}>
                                    <SelectTrigger className="h-12 bg-zinc-50 border-none rounded-xl font-bold">
                                        <SelectValue placeholder="Todos os acessos" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl border-none shadow-xl">
                                        <SelectItem value="all">Todos os acessos</SelectItem>
                                        <SelectItem value="PROFISSIONAL_SAUDE">Profissionais</SelectItem>
                                        <SelectItem value="ADMIN">Administradores</SelectItem>
                                        <SelectItem value="ATENDENTE">Atendimento</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2 flex justify-end md:justify-end">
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
            )}

            {/* List Section */}
            <div className="space-y-6">
                {currentItems.length > 0 ? (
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
                                {currentItems.map((user) => (
                                    <TableRow key={user.id} className="group hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors border-b border-zinc-50 dark:border-zinc-800 last:border-none">
                                        <TableCell className="py-6 pl-8">
                                            <div className="flex items-center gap-4">
                                                <div className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 font-black text-xs group-hover:bg-zinc-950 group-hover:text-white transition-all duration-300">
                                                    {user.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="space-y-0.5">
                                                    <p className="font-bold text-zinc-900 dark:text-zinc-100">{user.name}</p>
                                                    <p className="text-[10px] text-zinc-400 font-medium lowercase tracking-tight">{user.email}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <p className="text-xs font-bold text-zinc-500">{user.cargo?.name || '---'}</p>
                                        </TableCell>
                                        <TableCell>
                                            <p className="text-xs font-bold text-zinc-500">{branch?.name ?? '---'}</p>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="secondary" className="bg-zinc-50 dark:bg-zinc-800 text-zinc-400 border-none font-bold text-[9px] px-2 py-0 lowercase tracking-tight">
                                                {user.role?.toLowerCase()}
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
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleEdit(user)}
                                                    className="h-9 w-9 rounded-lg hover:bg-zinc-950 hover:text-white dark:hover:bg-white dark:hover:text-zinc-950 transition-all opacity-0 group-hover:opacity-100"
                                                >
                                                    <PencilSquareIcon className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => confirmDelete(user)}
                                                    className="h-9 w-9 rounded-lg hover:bg-red-500 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                                                >
                                                    <TrashIcon className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        {/* Pagination Footer */}
                        {(totalProfessionals > 0 || currentItems.length > 0) && (
                            <div className="px-8 py-5 bg-zinc-50/30 dark:bg-zinc-900 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                                <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">
                                    Exibindo {currentItems.length} de {totalProfessionals} profissionais
                                </p>

                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        disabled={currentPage === 1}
                                        onClick={() => setCurrentPage(prev => prev - 1)}
                                        className="h-9 w-9 p-0 rounded-lg border-zinc-200"
                                    >
                                        <ChevronLeftIcon className="h-4 w-4" />
                                    </Button>
                                    <div className="flex items-center gap-1.5 px-4 font-black text-xs">
                                        <span className="text-zinc-950 dark:text-white">{currentPage}</span>
                                        <span className="text-zinc-300">/</span>
                                        <span className="text-zinc-400">{totalPages}</span>
                                    </div>
                                    <Button
                                        variant="outline"
                                        disabled={currentPage === totalPages}
                                        onClick={() => setCurrentPage(prev => prev + 1)}
                                        className="h-9 w-9 p-0 rounded-lg border-zinc-200"
                                    >
                                        <ChevronRightIcon className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    /* Empty State */
                    <Card className="p-20 border-2 border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20 rounded-2xl">
                        <div className="flex flex-col items-center text-center space-y-8">
                            <div className="h-24 w-24 bg-white dark:bg-zinc-900 rounded-2xl flex items-center justify-center shadow-xl ring-1 ring-zinc-100 dark:ring-zinc-800 animate-in zoom-in duration-500 border border-zinc-50">
                                <UserGroupIcon className="h-12 w-12 text-zinc-200" />
                            </div>
                            <div className="max-w-md space-y-4">
                                <h4 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans">Nenhum profissional cadastrado</h4>
                                <p className="text-zinc-500 font-medium">
                                    Nenhum profissional foi vinculado a esta unidade até o momento. Cadastre sua equipe para começar a gerenciar permissões.
                                </p>
                                <Button
                                    onClick={() => setView('create')}
                                    className="h-14 px-10 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 text-white rounded-xl shadow-md font-black text-sm uppercase tracking-wider mt-8"
                                >
                                    Cadastrar Primeiro Profissional
                                </Button>
                            </div>
                        </div>
                    </Card>
                )}
            </div>
        </div>
    );
}
