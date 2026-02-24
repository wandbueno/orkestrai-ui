'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import DashboardLayout from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import { PlusIcon, StarIcon, SparklesIcon, ArrowLeftIcon, Cog6ToothIcon, GlobeAltIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { SparklesIcon as SparklesIconSolid } from '@heroicons/react/24/solid';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { AgentFilters, FilterState } from './AgentFilters';

interface Props {
  user: any | null | undefined;
  userDetails: { [x: string]: any } | null;
}

interface Category {
  id: number;
  slug: string;
  name: string;
}

interface Agent {
  id: string;  // UUID
  name: string;
  description?: string;
  is_public?: boolean;
  user_id?: string;
  instruction?: string;
  is_favorite: boolean;
  model: string;
  agent_type: string;
  use_file_search?: boolean;
  tools?: string[];
  categories?: Category[];
  created_at: string;
}

const AGENTS_PER_PAGE = 12;

// Provider Logo Component using actual SVG files
const ProviderLogo = ({ providerKey, className = "h-5 w-5" }: { providerKey: string; className?: string }) => {
  const normalizedKey = providerKey.toLowerCase();

  // Extract size from className (default to 20)
  const sizeMatch = className.match(/h-(\d+)/);
  const size = sizeMatch ? parseInt(sizeMatch[1]) * 4 : 20; // Tailwind: h-5 = 20px

  if (normalizedKey === 'openai') {
    return (
      <Image
        src="/img/openai.svg"
        alt="OpenAI"
        width={size}
        height={size}
        className={`${className} dark:invert dark:brightness-200`}
      />
    );
  } else if (normalizedKey === 'gemini' || normalizedKey === 'google') {
    return (
      <Image
        src="/img/gemini-color.svg"
        alt="Gemini"
        width={size}
        height={size}
        className={className}
      />
    );
  } else if (normalizedKey === 'meta' || normalizedKey === 'llama' || normalizedKey === 'tensoria' || normalizedKey === 'ollama') {
    return (
      <Image
        src="/img/meta-color.svg"
        alt="Meta/Llama"
        width={size}
        height={size}
        className={className}
      />
    );
  }

  return <SparklesIconSolid className={className} />;
};

function formatModelName(modelId: string): string {
  if (modelId.includes('/')) {
    const modelName = modelId.split('/')[1];

    // Special handling for Gemini 3 Flash Preview models
    if (modelName === 'gemini-3-flash-preview') {
      return 'Gemini 3 Flash (Preview)';
    }
    if (modelName === 'gemini-3-pro') {
      return 'Gemini 3 Flash (Preview)';
    }

    return modelName.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }
  return modelId;
}

function getProviderKey(modelId: string): string {
  if (modelId.includes('/')) {
    return modelId.split('/')[0].toLowerCase();
  }
  return 'unknown';
}

// Helper function to get agent type display name
function getAgentTypeName(type: string): string {
  const typeMap: Record<string, string> = {
    'llm': 'LLM',
    'sequential': 'Sequential',
    'loop': 'Loop',
    'parallel': 'Parallel',
    'custom': 'Custom',
  };
  return typeMap[type] || type;
}

// Helper function to get agent type color (white badges)
function getAgentTypeColor(type: string): string {
  return 'bg-white/90 dark:bg-white/10 text-zinc-900 dark:text-white border-white/50 dark:border-white/20';
}

export default function ListAgents(props: Props) {
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalAgents, setTotalAgents] = useState(0);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [agentToDelete, setAgentToDelete] = useState<Agent | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    model: 'all',
    agentType: 'all',
    categoryIds: [],
    tools: [],
    isPublic: null,
  });
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const totalPages = Math.ceil(totalAgents / AGENTS_PER_PAGE);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 500);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const loadAgents = useCallback(async (page: number = 1, currentFilters: FilterState) => {
    if (!getToken()) return;

    const offset = (page - 1) * AGENTS_PER_PAGE;

    let url = `/api/agents?limit=${AGENTS_PER_PAGE}&offset=${offset}`;

    if (currentFilters.search) url += `&search=${encodeURIComponent(currentFilters.search)}`;
    if (currentFilters.model !== 'all') url += `&model=${encodeURIComponent(currentFilters.model)}`;
    if (currentFilters.agentType !== 'all') url += `&agent_type=${encodeURIComponent(currentFilters.agentType)}`;
    if (currentFilters.isPublic !== null) url += `&is_public=${currentFilters.isPublic}`;
    if (currentFilters.categoryIds.length > 0) url += `&category_ids=${currentFilters.categoryIds.join(',')}`;
    if (currentFilters.tools.length > 0) url += `&tools=${encodeURIComponent(currentFilters.tools.join(','))}`;

    try {
      setLoading(true);
      const response = await apiClient.get<{ items: Agent[]; total: number; limit: number; offset: number }>(url);
      setAgents(response?.items || []);
      setTotalAgents(response?.total || 0);
    } catch (error) {
      console.error('Error loading agents:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAgents(currentPage, { ...filters, search: debouncedSearch });
  }, [currentPage, debouncedSearch, filters.model, filters.agentType, filters.categoryIds, filters.tools, filters.isPublic, loadAgents]);

  const handleFilterChange = (newFilters: FilterState) => {
    setFilters(newFilters);
    setCurrentPage(1);
  };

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

  const handleToggleFavorite = async (agentId: string, currentFavorite: boolean) => {
    try {
      await apiClient.put(`/api/agents/${agentId}`, {
        is_favorite: !currentFavorite,
      });

      // Update local state
      setAgents((prev) =>
        prev.map((agent) =>
          agent.id === agentId
            ? { ...agent, is_favorite: !currentFavorite }
            : agent
        )
      );

      // Reload to reorder (favorites first)
      loadAgents(currentPage, filters);
    } catch (error) {
    }
  };

  const handleViewConfig = (agent: Agent) => {
    setSelectedAgent(agent);
    setConfigDialogOpen(true);
  };

  const handleEditAgent = (agentId: string) => {
    router.push(`/agents/${agentId}/edit`);
  };

  const handleDeleteAgent = (agent: Agent) => {
    setAgentToDelete(agent);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteAgent = async () => {
    if (!agentToDelete) return;

    try {
      setDeleting(true);
      await apiClient.delete(`/api/agents/${agentToDelete.id}`);
      toast.success('Agente deletado com sucesso!');
      // Remove from local state
      setAgents((prev) => prev.filter((agent) => agent.id !== agentToDelete.id));
      setDeleteDialogOpen(false);
      setAgentToDelete(null);
    } catch (error: any) {
      toast.error(error.message || 'Falha ao deletar agente. Tente novamente.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      user={props.user}
      userDetails={props.userDetails}
      title="Meus Agentes"
      description="Gerencie seus agentes de IA"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header and Filters */}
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
              <h1 className="text-3xl font-bold text-zinc-950 dark:text-white">
                Meus Agentes
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                Gerencie seus agentes de IA personalizados
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <AgentFilters
              onFilterChange={handleFilterChange}
              initialFilters={filters}
            />
            <Button
              onClick={() => router.push('/agents/new')}
              size="lg"
              className="bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-100 dark:text-zinc-900 h-10 px-3 sm:px-4"
            >
              <PlusIcon className="h-4 w-4 sm:mr-2 flex-shrink-0" />
              <span className="hidden sm:inline">Novo Agente</span>
            </Button>
          </div>
        </div>

        {/* Agents Grid */}
        {loading && agents.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="animate-pulse overflow-hidden">
                <div className="h-32 bg-gradient-to-br from-zinc-200 to-zinc-300 dark:from-zinc-800 dark:to-zinc-900" />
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
          <Card className="border-2 border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-800 dark:to-zinc-900 flex items-center justify-center mb-4">
                <SparklesIcon className="h-10 w-10 text-zinc-400" />
              </div>
              <h3 className="text-xl font-semibold text-zinc-950 dark:text-white mb-2">
                Nenhum agente criado
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6 text-center max-w-md">
                Crie seu primeiro agente de IA personalizado para começar a automatizar tarefas e interagir de forma inteligente
              </p>
              <Button onClick={() => router.push('/agents/new')} size="lg">
                <PlusIcon className="h-4 w-4 mr-2" />
                Criar Primeiro Agente
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {agents.map((agent) => {
                const providerKey = getProviderKey(agent.model);
                const agentTypeName = getAgentTypeName(agent.agent_type);
                const agentTypeColor = getAgentTypeColor(agent.agent_type);

                // Get description (prefer description, fallback to instruction)
                const displayText = agent.description || agent.instruction || '';
                const truncatedText = displayText.length > 120
                  ? displayText.substring(0, 120) + '...'
                  : displayText;

                return (
                  <div key={agent.id} className="relative group p-0.5 rounded-xl transition-all duration-500 h-full flex flex-col">
                    {/* Animated gradient background - only visible on hover */}
                    <div
                      className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                      style={{
                        background: 'linear-gradient(90deg, #a78bfa, #60a5fa, #c084fc, #3b82f6, #a78bfa)',
                        backgroundSize: '200% 100%',
                        animation: 'gradient-shift 3s ease infinite',
                      }}
                    />

                    <Card
                      className="relative overflow-hidden border-2 border-zinc-200 dark:border-zinc-800 group-hover:border-transparent transition-all duration-300 hover:shadow-lg cursor-pointer bg-gradient-to-br from-zinc-50 via-zinc-100 to-zinc-200 dark:from-zinc-900 dark:via-zinc-800 dark:to-zinc-900 flex flex-col h-full"
                      onClick={() => {
                        router.push(`/agents/${agent.id}`);
                      }}
                    >
                      {/* Metallic Header */}
                      <div className="h-24 bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-700 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-800 relative shrink-0">
                        <div className="absolute top-3 right-3 flex items-center gap-1">
                          {/* Config Menu - Only show if agent is owned by user */}
                          {agent.user_id && props.user && agent.user_id === props.user.id && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/10"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                  }}
                                >
                                  <Cog6ToothIcon className="h-4 w-4 text-white/70 hover:text-white" />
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
                                  <span className="text-sm">Ver Configurações</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleEditAgent(agent.id);
                                  }}
                                  className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                                >
                                  <span className="text-sm">Editar Agente</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteAgent(agent);
                                  }}
                                  className="text-red-600 dark:text-red-400 focus:bg-red-50 dark:focus:bg-red-950/20 cursor-pointer"
                                >
                                  <span className="text-sm">Deletar Agente</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}

                          {/* Favorite Button */}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/10"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleFavorite(agent.id, agent.is_favorite);
                            }}
                          >
                            <StarIcon
                              className={`h-4 w-4 transition-all ${agent.is_favorite
                                ? 'text-yellow-400 fill-yellow-400 scale-110'
                                : 'text-white/50 hover:text-yellow-400'
                                }`}
                            />
                          </Button>
                        </div>
                        <div className="absolute top-3 left-3 right-16">
                          <h3 className="text-white font-bold text-base line-clamp-1 drop-shadow-lg">
                            {agent.name}
                          </h3>
                        </div>
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-lg bg-zinc-300/90 dark:bg-zinc-700/90 backdrop-blur-sm border border-zinc-400/20 dark:border-zinc-600/20">
                              <ProviderLogo providerKey={providerKey} className="h-5 w-5" />
                            </div>
                            <div className="text-white">
                              <p className="text-xs font-semibold opacity-90 drop-shadow-lg">
                                {providerKey.charAt(0).toUpperCase() + providerKey.slice(1)}
                              </p>
                            </div>
                          </div>
                          {/* Agent Type Badge */}
                          <span className={`text-[10px] font-bold px-2 py-1 rounded border ${agentTypeColor} uppercase tracking-wide backdrop-blur-sm`}>
                            {agentTypeName}
                          </span>
                        </div>
                      </div>

                      <CardHeader className="pb-3 flex-none shrink-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            {truncatedText && (
                              <CardDescription className="line-clamp-2 text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed">
                                {truncatedText}
                              </CardDescription>
                            )}
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="flex-1 flex flex-col justify-between min-h-0">
                        <div className="space-y-4 flex-1 min-h-0">
                          {/* Model Badge */}
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className="text-xs border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300">
                              <ProviderLogo providerKey={providerKey} className="h-3 w-3 mr-1.5" />
                              {formatModelName(agent.model)}
                            </Badge>
                            {agent.use_file_search && (
                              <Badge variant="default" className="bg-green-600 hover:bg-green-700 text-white text-xs">
                                RAG
                              </Badge>
                            )}
                          </div>

                          {/* Categories */}
                          {agent.categories && agent.categories.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                                Categorias
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {agent.categories.map((category) => (
                                  <Badge
                                    key={category.id}
                                    variant="secondary"
                                    className="text-[10px] px-1.5 py-0 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-800"
                                  >
                                    {category.name}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Tools */}
                          {/* Tools - Limited to 4 items */}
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
                        </div>

                        {/* Footer - Always at bottom */}
                        <div className="pt-4 mt-4 border-t border-zinc-300 dark:border-zinc-700 shrink-0">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-zinc-600 dark:text-zinc-400 font-medium">
                              {new Date(agent.created_at).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </span>
                            {agent.is_public && (
                              <div className="flex items-center gap-1 text-blue-600 dark:text-blue-500">
                                <GlobeAltIcon className="h-3 w-3" />
                                <span className="font-semibold">Público</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>

                      {/* Metallic Shimmer Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-br from-white/0 via-white/0 to-white/0 group-hover:from-white/5 group-hover:via-white/2 group-hover:to-white/0 dark:from-white/0 dark:via-white/0 dark:to-white/0 dark:group-hover:from-white/[0.02] dark:group-hover:via-white/[0.01] dark:group-hover:to-white/0 transition-all duration-500 pointer-events-none" />
                    </Card>
                  </div>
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
              <DialogTitle className="text-zinc-950 dark:text-white">
                Configurações do Agente
              </DialogTitle>
              <DialogDescription className="text-zinc-600 dark:text-zinc-400">
                Detalhes e configurações do agente
              </DialogDescription>
            </DialogHeader>
            {selectedAgent && (
              <div className="space-y-6 mt-4">
                {/* Name */}
                <div>
                  <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Nome
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {selectedAgent.name}
                  </p>
                </div>

                {/* Description */}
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

                {/* Instruction */}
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

                {/* Model */}
                <div>
                  <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Modelo
                  </h3>
                  <div className="flex items-center gap-2">
                    <ProviderLogo providerKey={getProviderKey(selectedAgent.model)} className="h-4 w-4" />
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {formatModelName(selectedAgent.model)}
                    </p>
                  </div>
                </div>

                {/* Agent Type */}
                <div>
                  <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Tipo de Agente
                  </h3>
                  <Badge variant="secondary" className="text-xs">
                    {getAgentTypeName(selectedAgent.agent_type)}
                  </Badge>
                </div>

                {/* Tools */}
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

                {/* File Search */}
                {selectedAgent.use_file_search && (
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                      RAG / File Search
                    </h3>
                    <Badge variant="default" className="bg-green-600 hover:bg-green-700 text-white">
                      Ativo
                    </Badge>
                  </div>
                )}

                {/* Created At */}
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

        {/* Delete Agent Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-zinc-950 dark:text-white">
                Deletar Agente
              </AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-3 mt-2 text-zinc-600 dark:text-zinc-400">
                  <div>
                    Tem certeza que deseja deletar o agente <strong className="text-zinc-950 dark:text-white">{agentToDelete?.name}</strong>?
                  </div>
                  <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-lg p-3 space-y-2">
                    <div className="text-sm font-medium text-amber-900 dark:text-amber-200">
                      ⚠️ Esta ação é irreversível
                    </div>
                    <ul className="text-xs text-amber-800 dark:text-amber-300 space-y-1 list-disc list-inside">
                      <li>O agente será removido permanentemente</li>
                      <li>As sessões de conversa relacionadas a este agente podem ser afetadas</li>
                      <li>As mensagens das sessões não serão deletadas, mas o agente não estará mais disponível</li>
                    </ul>
                  </div>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                disabled={deleting}
                className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-950 dark:text-white hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDeleteAgent}
                disabled={deleting}
                className="bg-red-600 hover:bg-red-700 text-white focus:ring-red-600"
              >
                {deleting ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Deletando...</span>
                  </div>
                ) : (
                  'Deletar Agente'
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
