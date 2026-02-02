'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import {
  SparklesIcon,
  ChatBubbleLeftRightIcon,
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Cog6ToothIcon,
  BuildingOffice2Icon,
} from '@heroicons/react/24/outline';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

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
  vertical?: string;
  organization_id?: string;
  branch_id?: string;
  tools?: string[];
  categories?: Category[];
  allowed_roles?: string[];
  created_at: string;
}

const AGENTS_PER_PAGE = 12;

export default function ClinicalAgentsUserPage() {
  const router = useRouter();
  const [agents, setAgents] = useState<ClinicalAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalAgents, setTotalAgents] = useState(0);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<ClinicalAgent | null>(null);
  const [user, setUser] = useState<any>(null);
  const [userDetails, setUserDetails] = useState<any>(null);
  const [hasOrganization, setHasOrganization] = useState<boolean | null>(null);

  const totalPages = Math.ceil(totalAgents / AGENTS_PER_PAGE);

  // Load user data
  useEffect(() => {
    const loadUserData = async () => {
      if (!getToken()) {
        router.push('/signin');
        return;
      }

      try {
        const userData = await apiClient.get<any>('/api/auth/me');
        setUser(userData);
        setUserDetails(userData);
        
        // Check if user has organization
        const hasOrg = !!(userData.branch_id || userData.role === 'ADMIN');
        setHasOrganization(hasOrg);

        if (!hasOrg) {
          // User doesn't belong to an organization, show empty state
          setLoading(false);
        }
      } catch (error) {
        console.error('Error loading user data:', error);
        router.push('/signin');
      }
    };

    loadUserData();
  }, [router]);

  const loadClinicalAgents = useCallback(async (page: number = 1) => {
    if (!getToken() || hasOrganization === false) return;

    const offset = (page - 1) * AGENTS_PER_PAGE;

    try {
      setLoading(true);
      const response = await apiClient.get<{ items: ClinicalAgent[]; total: number }>(
        `/api/agents/organization?limit=${AGENTS_PER_PAGE}&offset=${offset}`
      );
      setAgents(response?.items || []);
      setTotalAgents(response?.total || 0);
    } catch (error: any) {
      console.error('Error loading organization agents:', error);
      if (error.message?.includes('403') || error.message?.includes('Usuário sem organização')) {
        setHasOrganization(false);
      } else {
        toast.error('Erro ao carregar agentes da organização.');
      }
    } finally {
      setLoading(false);
    }
  }, [hasOrganization]);

  useEffect(() => {
    if (hasOrganization === true) {
      loadClinicalAgents(currentPage);
    }
  }, [currentPage, loadClinicalAgents, hasOrganization]);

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

  const handleStartChat = (agentId: string) => {
    router.push(`/agents/${agentId}`);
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

  // Show loading state while checking organization
  if (hasOrganization === null) {
    return (
      <DashboardLayout
        user={user}
        userDetails={userDetails}
        title="Agentes da Organização"
        description="Agentes de IA especializados para sua organização"
      >
        <div className="flex items-center justify-center h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-zinc-500 dark:border-zinc-400"></div>
        </div>
      </DashboardLayout>
    );
  }

  // Show message for users without organization
  if (hasOrganization === false) {
    return (
      <DashboardLayout
        user={user}
        userDetails={userDetails}
        title="Agentes da Organização"
        description="Agentes de IA especializados para sua organização"
      >
        <div className="mx-auto max-w-2xl text-center py-16">
          <div className="w-20 h-20 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mx-auto mb-6">
            <BuildingOffice2Icon className="h-10 w-10 text-zinc-400" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-white mb-4">
            Sem Organização Vinculada
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-8">
            Você ainda não está vinculado a uma organização de saúde. 
            Os agentes da organização estão disponíveis apenas para usuários de organizações cadastradas.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              onClick={() => router.push('/ai-chat')}
              variant="outline"
            >
              Usar Chat Livre
            </Button>
            <Button
              onClick={() => router.push('/agents')}
            >
              Ver Meus Agentes
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      user={user}
      userDetails={userDetails}
      title="Agentes da Organização"
      description="Agentes de IA especializados para sua organização"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              className="h-10 w-10"
            >
              <ArrowLeftIcon className="h-5 w-5 text-zinc-700 dark:text-zinc-300" />
            </Button>
            <div>
              <h1 className="text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans flex items-center gap-2">
                <SparklesIcon className="h-8 w-8 text-zinc-700 dark:text-zinc-300" />
                Agentes da Organização
              </h1>
              <p className="text-base text-zinc-600 dark:text-zinc-400 mt-1">
                Agentes de IA configurados para sua organização
              </p>
            </div>
          </div>
        </div>

        {/* Agents Grid */}
        {loading && agents.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="animate-pulse overflow-hidden border-zinc-200 dark:border-zinc-800">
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
        ) : agents.length === 0 ? (
          <Card className="border-2 border-dashed border-zinc-200 dark:border-zinc-800">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="w-20 h-20 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-4">
                <SparklesIcon className="h-10 w-10 text-zinc-500 dark:text-zinc-400" />
              </div>
              <h3 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans mb-2">
                Nenhum agente disponível
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6 text-center max-w-md">
                Ainda não há agentes configurados para você. 
                Entre em contato com o administrador da sua organização.
              </p>
              <Button onClick={() => router.push('/ai-chat')} variant="outline">
                Usar Chat Livre
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {agents.map((agent) => {
                const displayText = agent.description || agent.instruction || '';
                const truncatedText = displayText.length > 120
                  ? displayText.substring(0, 120) + '...'
                  : displayText;

                return (
                  <Card
                    key={agent.id}
                    className="overflow-hidden border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-300 hover:shadow-lg cursor-pointer group"
                    onClick={() => handleStartChat(agent.id)}
                  >
                    {/* Header */}
                    <div className="h-24 bg-zinc-900 dark:bg-zinc-800 relative">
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
                          <DropdownMenuContent align="end" className="w-48 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewConfig(agent);
                              }}
                              className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                            >
                              <span className="text-sm">Ver Detalhes</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="absolute top-3 left-3 right-16">
                        <h3 className="text-white font-bold text-base line-clamp-1">
                          {agent.name}
                        </h3>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-lg bg-white/20 backdrop-blur-sm">
                            <SparklesIcon className="h-5 w-5 text-white" />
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
                      {/* Tools */}
                      {agent.tools && agent.tools.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                            Ferramentas ({agent.tools.length})
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {agent.tools.slice(0, 3).map((tool, idx) => (
                              <Badge key={idx} variant="secondary" className="text-[10px] px-1.5 py-0 bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                                {tool.split('.').pop()?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                              </Badge>
                            ))}
                            {agent.tools.length > 3 && (
                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-zinc-300 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400">
                                +{agent.tools.length - 3} mais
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
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1}
                  className="border-zinc-300 dark:border-zinc-700"
                >
                  <ChevronLeftIcon className="h-4 w-4 mr-1" />
                  Anterior
                </Button>

                <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                  <span>Página</span>
                  <span className="font-medium text-zinc-950 dark:text-white">{currentPage}</span>
                  <span>de</span>
                  <span className="font-medium text-zinc-950 dark:text-white">{totalPages}</span>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextPage}
                  disabled={currentPage >= totalPages}
                  className="border-zinc-300 dark:border-zinc-700"
                >
                  Próxima
                  <ChevronRightIcon className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}

            {/* Results count */}
            <div className="text-center text-sm text-zinc-600 dark:text-zinc-400 mt-4">
              Mostrando {agents.length} de {totalAgents} agentes
            </div>
          </>
        )}

        {/* Agent Configuration Dialog */}
        <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-zinc-950 dark:text-white flex items-center gap-2">
                <SparklesIcon className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                Detalhes do Agente
              </DialogTitle>
              <DialogDescription className="text-zinc-600 dark:text-zinc-400">
                Informações sobre este agente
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

                <div>
                  <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Vertical
                  </h3>
                  <Badge className="bg-green-500/20 text-green-600 dark:text-green-400 rounded-full px-2 py-0.5">
                    {selectedAgent.vertical || 'saude'}
                  </Badge>
                </div>

                {selectedAgent.tools && selectedAgent.tools.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                      Ferramentas Disponíveis
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedAgent.tools.map((tool, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {tool.split('.').pop()?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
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
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
