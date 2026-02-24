'use client';

import React, { useState, useEffect, useCallback, useContext } from 'react';
import { useRouter } from 'next/navigation';
import { UserDetailsContext } from '@/contexts/layout';
import { isAdmin } from '@/lib/roles';
import OrgRequiredGuard from '@/components/dashboard/OrgRequiredGuard';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import {
  PlusIcon,
  ChatBubbleLeftRightIcon,
  ArrowLeftIcon,
  SparklesIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Cog6ToothIcon,
  UserGroupIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  NoSymbolIcon,
  TrashIcon,
  CheckCircleIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { getAgentIconComponent } from '@/components/dashboard/agents/IconPicker';

interface Category {
  id: number;
  slug: string;
  name: string;
}

interface ClinicalAgent {
  id: string;
  name: string;
  description?: string;
  instruction?: string;
  model: string;
  agent_type: string;
  icon?: string | null;
  vertical?: string;
  organization_id?: string;
  branch_id?: string;
  tools?: string[];
  categories?: Category[];
  allowed_roles?: string[];
  created_at: string;
  is_active?: boolean;
}

const AGENTS_PER_PAGE = 12;

export default function ClinicalAgentsPage() {
  const router = useRouter();
  const userDetails = useContext(UserDetailsContext);
  const canManageAgents = isAdmin(userDetails?.role);
  const [agents, setAgents] = useState<ClinicalAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalAgents, setTotalAgents] = useState(0);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<ClinicalAgent | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [agentToDelete, setAgentToDelete] = useState<ClinicalAgent | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [agentTypeFilter, setAgentTypeFilter] = useState<string>('all');
  const [searchDebounced, setSearchDebounced] = useState('');

  const totalPages = Math.ceil(totalAgents / AGENTS_PER_PAGE);

  useEffect(() => {
    const t = setTimeout(() => setSearchDebounced(searchQuery), 400);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const loadClinicalAgents = useCallback(async (page: number = 1) => {
    if (!getToken()) return;

    const offset = (page - 1) * AGENTS_PER_PAGE;
    const params = new URLSearchParams({
      limit: String(AGENTS_PER_PAGE),
      offset: String(offset),
      include_inactive: 'true',
    });
    if (searchDebounced.trim()) params.set('search', searchDebounced.trim());
    if (statusFilter === 'active') params.set('status_filter', 'active');
    if (statusFilter === 'inactive') params.set('status_filter', 'inactive');
    if (agentTypeFilter !== 'all') params.set('agent_type', agentTypeFilter);

    try {
      setLoading(true);
      setNetworkError(false);
      const response = await apiClient.get<{ items: ClinicalAgent[]; total: number }>(
        `/api/agents/organization?${params.toString()}`
      );
      setAgents(response?.items || []);
      setTotalAgents(response?.total || 0);
    } catch (error: any) {
      console.error('Error loading organization agents:', error);
      const msg = error?.message || '';
      if (msg.includes('Cannot connect') || msg.includes('Network error') || msg.includes('reach the server')) {
        setNetworkError(true);
      } else if (msg.includes('403') || msg.includes('Usuário sem organização')) {
        toast.error('Você precisa estar vinculado a uma organização para acessar os agentes.');
      } else {
        toast.error('Erro ao carregar agentes da organização.');
      }
    } finally {
      setLoading(false);
    }
  }, [searchDebounced, statusFilter, agentTypeFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchDebounced, statusFilter, agentTypeFilter]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setSearchDebounced('');
    setStatusFilter('all');
    setAgentTypeFilter('all');
    setCurrentPage(1);
  };

  useEffect(() => {
    loadClinicalAgents(currentPage);
  }, [currentPage, loadClinicalAgents, searchDebounced, statusFilter, agentTypeFilter]);

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(prev => prev - 1);
    }
  };

  const handleViewConfig = (agent: ClinicalAgent) => {
    setSelectedAgent(agent);
    setConfigDialogOpen(true);
  };

  const handleDisable = async (agent: ClinicalAgent) => {
    try {
      setActionLoading(agent.id);
      await apiClient.put(`/api/agents/${agent.id}`, { is_active: false });
      toast.success(`Agente "${agent.name}" desabilitado.`);
      setConfigDialogOpen(false);
      setSelectedAgent(null);
      loadClinicalAgents(currentPage);
    } catch (error: any) {
      console.error('Error disabling agent:', error);
      toast.error(error?.message || 'Erro ao desabilitar agente.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleEnable = async (agent: ClinicalAgent) => {
    try {
      setActionLoading(agent.id);
      await apiClient.put(`/api/agents/${agent.id}`, { is_active: true });
      toast.success(`Agente "${agent.name}" habilitado.`);
      setConfigDialogOpen(false);
      setSelectedAgent(null);
      loadClinicalAgents(currentPage);
    } catch (error: any) {
      console.error('Error enabling agent:', error);
      toast.error(error?.message || 'Erro ao habilitar agente.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteClick = (agent: ClinicalAgent) => {
    setAgentToDelete(agent);
    setConfigDialogOpen(false);
    setSelectedAgent(null);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!agentToDelete) return;
    try {
      setActionLoading(agentToDelete.id);
      await apiClient.delete(`/api/agents/${agentToDelete.id}`);
      toast.success(`Agente "${agentToDelete.name}" excluído.`);
      setDeleteDialogOpen(false);
      setAgentToDelete(null);
      setConfigDialogOpen(false);
      setSelectedAgent(null);
      loadClinicalAgents(currentPage);
    } catch (error: any) {
      console.error('Error deleting agent:', error);
      toast.error(error?.message || 'Erro ao excluir agente.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleStartChat = (agentId: string) => {
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    const appointmentId = params.get('appointment_id');
    const patientId = params.get('patient_id');
    const qs = (appointmentId || patientId) ? `?appointment_id=${appointmentId || ''}&patient_id=${patientId || ''}` : '';
    router.push(`/agents/${agentId}${qs}`);
  };

  const formatRoleName = (role: string): string => {
    const roleMap: Record<string, string> = {
      'ADMIN': 'Administrador',
      'PROFISSIONAL_SAUDE': 'Profissional de Saúde',
      'ATENDENTE': 'Atendente',
      'PACIENTE': 'Paciente',
    };
    return roleMap[role] || role;
  };

  return (
    <OrgRequiredGuard featureLabel="criar agentes">
      <div className="space-y-6 animate-in fade-in duration-700 w-full min-w-0 pb-20">
        {/* Header - mesmo padrão da página organization */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-4">
          <div className="space-y-1">
            <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">
              Agentes da Organização
            </h1>
            <p className="text-zinc-500 dark:text-zinc-400 font-medium">
              Agentes de IA configurados para sua organização
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {canManageAgents && (
              <Button
                onClick={() => router.push('/dashboard/clinical-agents/new')}
                size="lg"
                className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 rounded-lg"
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Novo Agente
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-12">
          {/* Filtros */}
          <Card className="bg-white dark:bg-zinc-900 shadow-sm shadow-black/[0.04] dark:shadow-black/10 overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 items-end">
                <div className="lg:col-span-2 space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Buscar por nome ou descrição</label>
                  <div className="relative">
                    <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <Input
                      type="search"
                      placeholder="Ex: Triagem clínica..."
                      className="h-12 pl-12 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-xl font-bold"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Status</label>
                  <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}>
                    <SelectTrigger className="h-12 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-xl font-bold">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-none shadow-xl">
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="active">Ativos</SelectItem>
                      <SelectItem value="inactive">Desabilitados</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Tipo de agente</label>
                  <Select value={agentTypeFilter} onValueChange={(v) => { setAgentTypeFilter(v); setCurrentPage(1); }}>
                    <SelectTrigger className="h-12 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-xl font-bold">
                      <SelectValue placeholder="Tipo" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-none shadow-xl">
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="llm">LLM</SelectItem>
                      <SelectItem value="sequential">Sequencial</SelectItem>
                      <SelectItem value="loop">Loop</SelectItem>
                      <SelectItem value="parallel">Paralelo</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 flex justify-end lg:justify-end">
                  <Button type="button" variant="outline" onClick={handleClearFilters} className="h-10 rounded-lg border-zinc-200 dark:border-zinc-700">
                    <XMarkIcon className="h-4 w-4 mr-2" />
                    Limpar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Network error state */}
          {networkError && (
            <Card className="border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl">
              <CardContent className="flex flex-col items-center justify-center py-16">
                <div className="w-20 h-20 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-4">
                  <ExclamationTriangleIcon className="h-10 w-10 text-zinc-500 dark:text-zinc-400" />
                </div>
                <h3 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans mb-2">
                  Serviço indisponível
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6 text-center max-w-md">
                  Não foi possível conectar ao servidor. Verifique se o backend está em execução e tente novamente.
                </p>
                <Button
                  variant="outline"
                  onClick={() => loadClinicalAgents(currentPage)}
                  className="border-zinc-200 dark:border-zinc-700"
                >
                  <ArrowPathIcon className="h-4 w-4 mr-2" />
                  Tentar novamente
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Agents Grid */}
          {!networkError && loading && agents.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <Card key={i} className="animate-pulse overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
                  <div className="h-32 bg-zinc-200 dark:bg-zinc-800" />
                  <CardHeader>
                    <div className="h-5 w-3/4 bg-zinc-200 dark:bg-zinc-800 rounded" />
                    <div className="h-4 w-1/2 bg-zinc-200 dark:bg-zinc-800 rounded mt-2" />
                  </CardHeader>
                  <CardContent>
                    <div className="h-4 w-full bg-zinc-200 dark:bg-zinc-800 rounded" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : !networkError && agents.length === 0 ? (
            <Card className="p-16 border-2 border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-950/20 rounded-2xl">
              <div className="flex flex-col items-center text-center space-y-6">
                <div className="h-20 w-20 bg-white dark:bg-zinc-900 rounded-2xl flex items-center justify-center shadow-md ring-1 ring-zinc-50 dark:ring-zinc-800">
                  <SparklesIcon className="h-10 w-10 text-zinc-200 dark:text-zinc-600" />
                </div>
                <div className="max-w-md space-y-3">
                  <h4 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans">Nenhum agente disponível</h4>
                  <p className="text-xs text-zinc-400 font-medium">
                    Ainda não há agentes configurados para sua organização. Crie um novo agente para começar.
                  </p>
                  {canManageAgents && (
                    <Button onClick={() => router.push('/dashboard/clinical-agents/new')} size="lg" className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 rounded-lg mt-6">
                      <PlusIcon className="h-4 w-4 mr-2" />
                      Criar Agente
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ) : !networkError && agents.length > 0 ? (
            <div className="space-y-8">
              <div className="flex items-center justify-between border-b border-zinc-50 dark:border-zinc-800 pb-6">
                <div className="flex items-center gap-4">
                  <div className="h-8 w-1 bg-zinc-950 dark:bg-zinc-100 rounded-full" />
                  <h3 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans flex items-center gap-3">
                    <ChatBubbleLeftRightIcon className="h-5 w-5 text-zinc-300" />
                    Lista de Agentes
                  </h3>
                </div>
                <span className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">{totalAgents} registros encontrados</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {agents.map((agent) => {
                  const displayText = agent.description || agent.instruction || '';
                  const truncatedText = displayText.length > 120
                    ? displayText.substring(0, 120) + '...'
                    : displayText;

                  return (
                    <Card
                      key={agent.id}
                      className={cn(
                        "bg-white dark:bg-zinc-900 shadow-sm overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 transition-all duration-300 group",
                        agent.is_active === false
                          ? "opacity-90 cursor-default"
                          : "hover:shadow-md cursor-pointer"
                      )}
                      onClick={() => agent.is_active !== false && handleStartChat(agent.id)}
                    >
                      {/* Header */}
                      <div className={cn(
                        "h-24 relative",
                        agent.is_active === false ? "bg-zinc-600/90 dark:bg-zinc-800/90 backdrop-blur-sm" : "bg-zinc-900 dark:bg-zinc-800"
                      )}>
                        {canManageAgents && (
                          <div className="absolute top-3 right-3">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/10 text-white"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Cog6ToothIcon className="h-4 w-4 text-white/80 hover:text-white" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-52 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const isOrgAgent = !!(agent.organization_id || agent.branch_id);
                                    router.push(
                                      isOrgAgent
                                        ? `/dashboard/clinical-agents/${agent.id}/edit`
                                        : `/agents/${agent.id}/edit`
                                    );
                                  }}
                                  className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                                >
                                  <PencilSquareIcon className="h-4 w-4 mr-2 text-zinc-500" />
                                  <span className="text-sm">Editar</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleViewConfig(agent);
                                  }}
                                  className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                                >
                                  <Cog6ToothIcon className="h-4 w-4 mr-2 text-zinc-500" />
                                  <span className="text-sm">Ver Configurações</span>
                                </DropdownMenuItem>
                                {agent.is_active !== false ? (
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDisable(agent);
                                    }}
                                    disabled={!!actionLoading}
                                    className="text-amber-700 dark:text-amber-400 focus:bg-amber-50 dark:focus:bg-amber-950/30 cursor-pointer"
                                  >
                                    <NoSymbolIcon className="h-4 w-4 mr-2" />
                                    <span className="text-sm">Desabilitar</span>
                                  </DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEnable(agent);
                                    }}
                                    disabled={!!actionLoading}
                                    className="text-emerald-700 dark:text-emerald-400 focus:bg-emerald-50 dark:focus:bg-emerald-950/30 cursor-pointer"
                                  >
                                    <CheckCircleIcon className="h-4 w-4 mr-2" />
                                    <span className="text-sm">Habilitar</span>
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteClick(agent);
                                  }}
                                  disabled={!!actionLoading}
                                  className="text-red-600 dark:text-red-400 focus:bg-red-50 dark:focus:bg-red-950/30 cursor-pointer"
                                >
                                  <TrashIcon className="h-4 w-4 mr-2" />
                                  <span className="text-sm">Excluir</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        )}
                        <div className={cn("absolute top-3 left-3", canManageAgents ? "right-16" : "right-3")}>
                          <h3 className="text-white font-bold text-base line-clamp-1">
                            {agent.name}
                          </h3>
                        </div>
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-lg bg-white/20 backdrop-blur-sm">
                              {(() => {
                                const AgentIcon = getAgentIconComponent(agent.icon ?? null);
                                return <AgentIcon className="h-5 w-5 text-white" />;
                              })()}
                            </div>
                            <span className="text-white/90 text-[10px] font-bold uppercase tracking-wider">
                              Saúde
                            </span>
                          </div>
                          <Badge className="bg-white/20 text-white border-white/30 text-[10px]">
                            {agent.agent_type.toUpperCase()}
                          </Badge>
                        </div>
                      </div>

                      <CardHeader className="pb-3">
                        {truncatedText && (
                          <CardDescription className="line-clamp-2 text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed">
                            {truncatedText}
                          </CardDescription>
                        )}
                      </CardHeader>

                      <CardContent className="space-y-4">
                        {/* Allowed Roles */}
                        {agent.allowed_roles && agent.allowed_roles.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                              <UserGroupIcon className="h-3 w-3" />
                              Papéis Autorizados
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {agent.allowed_roles.map((role) => (
                                <Badge
                                  key={role}
                                  variant="secondary"
                                  className="text-[10px] px-1.5 py-0 bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                                >
                                  {formatRoleName(role)}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Tools */}
                        {agent.tools && agent.tools.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                              Ferramentas ({agent.tools.length})
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {agent.tools.slice(0, 4).map((tool, idx) => (
                                <Badge key={idx} variant="secondary" className="text-[10px] px-1.5 py-0 bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                                  {tool.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                </Badge>
                              ))}
                              {agent.tools.length > 4 && (
                                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-zinc-300 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400">
                                  +{agent.tools.length - 4} mais
                                </Badge>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Footer */}
                        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-700">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-zinc-600 dark:text-zinc-400">
                              {new Date(agent.created_at).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </span>
                            {agent.is_active === false ? (
                              <span className="inline-flex items-center justify-center h-8 px-3 rounded-md text-xs font-medium bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400 cursor-default">
                                Desativado
                              </span>
                            ) : (
                              <Button
                                size="sm"
                                className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 text-xs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStartChat(agent.id);
                                }}
                              >
                                <ChatBubbleLeftRightIcon className="h-3 w-3 mr-1" />
                                Iniciar Chat
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Pagination */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">
                  Exibindo {agents.length} de {totalAgents} agentes
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    disabled={currentPage === 1}
                    onClick={handlePreviousPage}
                    className="h-9 w-9 p-0 rounded-lg border-zinc-200 dark:border-zinc-700"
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
                    disabled={currentPage >= totalPages}
                    onClick={handleNextPage}
                    className="h-9 w-9 p-0 rounded-lg border-zinc-200 dark:border-zinc-700"
                  >
                    <ChevronRightIcon className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Agent Configuration Dialog */}
        <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-zinc-950 dark:text-white flex items-center gap-2">
                <SparklesIcon className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                Configurações do Agente
              </DialogTitle>
              <DialogDescription className="text-zinc-600 dark:text-zinc-400">
                Detalhes e configurações do agente
              </DialogDescription>
            </DialogHeader>
            {selectedAgent && (
              <div className="space-y-6 mt-4">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Nome
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {selectedAgent.name}
                  </p>
                </div>

                {selectedAgent.description && (
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Descrição
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {selectedAgent.description}
                    </p>
                  </div>
                )}

                {selectedAgent.instruction && (
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Instruções
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">
                      {selectedAgent.instruction}
                    </p>
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Modelo
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {selectedAgent.model}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Vertical
                  </h3>
                  <Badge className="bg-green-500/20 text-green-600 dark:text-green-400 rounded-full px-2 py-0.5">
                    {selectedAgent.vertical || 'saude'}
                  </Badge>
                </div>

                {selectedAgent.allowed_roles && selectedAgent.allowed_roles.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                      Papéis Autorizados
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedAgent.allowed_roles.map((role) => (
                        <Badge key={role} variant="secondary" className="text-xs bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                          {formatRoleName(role)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {selectedAgent.tools && selectedAgent.tools.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                      Ferramentas ({selectedAgent.tools.length})
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedAgent.tools.map((tool, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {tool.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Data de Criação
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {new Date(selectedAgent.created_at).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  {selectedAgent?.is_active !== false ? (
                    <Button
                      variant="outline"
                      onClick={() => selectedAgent && handleDisable(selectedAgent)}
                      disabled={!!actionLoading}
                      className="border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                    >
                      <NoSymbolIcon className="h-4 w-4 mr-2" />
                      Desabilitar agente
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      onClick={() => selectedAgent && handleEnable(selectedAgent)}
                      disabled={!!actionLoading}
                      className="border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                    >
                      <CheckCircleIcon className="h-4 w-4 mr-2" />
                      Habilitar agente
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => selectedAgent && handleDeleteClick(selectedAgent)}
                    disabled={!!actionLoading}
                    className="border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <TrashIcon className="h-4 w-4 mr-2" />
                    Excluir agente
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Confirmação de exclusão */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="max-w-md bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-zinc-950 dark:text-white flex items-center gap-2">
                <TrashIcon className="h-5 w-5 text-red-500" />
                Excluir agente
              </DialogTitle>
              <DialogDescription className="text-zinc-600 dark:text-zinc-400">
                Tem certeza que deseja excluir o agente &quot;{agentToDelete?.name}&quot;? Esta ação não pode ser desfeita.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => {
                  setDeleteDialogOpen(false);
                  setAgentToDelete(null);
                }}
                className="border-zinc-200 dark:border-zinc-700"
              >
                Cancelar
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteConfirm}
                disabled={!!actionLoading}
              >
                {actionLoading === agentToDelete?.id ? 'Excluindo...' : 'Excluir'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </OrgRequiredGuard>
  );
}
