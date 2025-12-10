'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import DashboardLayout from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { apiClient } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import { HiMagnifyingGlass, HiSparkles, HiGlobeAlt, HiSparkles as HiSparklesSolid, HiChevronLeft, HiChevronRight, HiStar } from 'react-icons/hi2';
import { HiStar as HiStarOutline } from 'react-icons/hi';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import * as LucideIcons from 'lucide-react';

interface Props {
  user: any | null | undefined;
  userDetails: { [x: string]: any } | null;
}

interface Agent {
  id: string;  // UUID
  name: string;
  description?: string;
  is_public: boolean;
  user_id: number;
  instruction?: string;
  model: string;
  agent_type: string;
  icon?: string | null;
  is_favorite: boolean;
  use_file_search?: boolean;
  tools?: string[];
  created_at: string;
}

const AGENTS_PER_PAGE = 20;

// Helper function to get agent icon component
function getAgentIcon(iconName: string | null | undefined) {
  if (!iconName || typeof iconName !== 'string') {
    return HiSparkles;
  }
  try {
    const IconComponent = (LucideIcons as any)[iconName];
    if (IconComponent) {
      if (typeof IconComponent === 'function') {
        return IconComponent;
      }
      if (typeof IconComponent === 'object' && IconComponent !== null) {
        if (IconComponent.$$typeof || IconComponent.render || IconComponent.displayName) {
          return IconComponent;
        }
      }
    }
  } catch (error) {
    // Silently fail and return default
  }
  return HiSparkles;
}

// Provider Logo Component
const ProviderLogo = ({ providerKey, className = "h-5 w-5" }: { providerKey: string; className?: string }) => {
  const normalizedKey = providerKey.toLowerCase();
  
  const sizeMatch = className.match(/h-(\d+)/);
  const size = sizeMatch ? parseInt(sizeMatch[1]) * 4 : 20;

  if (normalizedKey === 'openai') {
    return (
      <Image
        src="/img/openai.svg"
        alt="OpenAI"
        width={size}
        height={size}
        className={className}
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
  }
  
  return <HiSparklesSolid className={className} />;
};

function formatModelName(modelId: string): string {
  if (modelId.includes('/')) {
    const modelName = modelId.split('/')[1];
    
    // Special handling for Gemini 3 Pro models
    if (modelName === 'gemini-3-pro-preview') {
      return 'Gemini 3 Pro (Preview)';
    }
    if (modelName === 'gemini-3-pro') {
      return 'Gemini 3 Pro';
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

function getAgentTypeColor(type: string): string {
  return 'bg-white/90 dark:bg-white/10 text-zinc-900 dark:text-white border-white/50 dark:border-white/20';
}

export default function ListPublicAgents(props: Props) {
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalAgents, setTotalAgents] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);

  const totalPages = Math.ceil(totalAgents / AGENTS_PER_PAGE);

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const loadPublicAgents = useCallback(async (page: number, search: string) => {
    if (!getToken()) return;

    const offset = (page - 1) * AGENTS_PER_PAGE;

    try {
      setLoading(true);

      // Fetch public agents with filter
      const url = search
        ? `/api/agents?is_public=true&limit=${AGENTS_PER_PAGE}&offset=${offset}&search=${encodeURIComponent(search)}`
        : `/api/agents?is_public=true&limit=${AGENTS_PER_PAGE}&offset=${offset}`;
      
      const response = await apiClient.get<{ items: Agent[]; total: number; limit: number; offset: number }>(url);

      if (!response || !response.items) {
        setAgents([]);
        setTotalAgents(0);
        return;
      }

      // Sort: favorites first, then by creation date
      const sortedAgents = response.items.sort((a, b) => {
        if (a.is_favorite && !b.is_favorite) return -1;
        if (!a.is_favorite && b.is_favorite) return 1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });

      setAgents(sortedAgents);
      setTotalAgents(response.total);

    } catch (error: any) {
      console.error('Erro ao carregar agentes públicos:', error);
      setAgents([]);
      setTotalAgents(0);
    } finally {
      setLoading(false);
      setSearchLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPublicAgents(currentPage, debouncedSearchTerm);
  }, [currentPage, debouncedSearchTerm, loadPublicAgents]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setSearchLoading(true);
    setCurrentPage(1);
  };

  const handleToggleFavorite = async (agentId: string, currentFavorite: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      if (currentFavorite) {
        // Remove from favorites
        await apiClient.delete(`/api/agents/${agentId}/favorite`);
      } else {
        // Add to favorites
        await apiClient.post(`/api/agents/${agentId}/favorite`);
      }
      
      // Update local state
      setAgents((prev) => {
        const updated = prev.map((agent) =>
          agent.id === agentId
            ? { ...agent, is_favorite: !currentFavorite }
            : agent
        );
        // Re-sort: favorites first
        return updated.sort((a, b) => {
          if (a.is_favorite && !b.is_favorite) return -1;
          if (!a.is_favorite && b.is_favorite) return 1;
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });
      });
    } catch (error) {
      console.error('Erro ao favoritar agente:', error);
    }
  };

  const handleUseAgent = (agentId: string) => {
    router.push(`/agents/${agentId}`);
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  return (
    <DashboardLayout
      user={props.user}
      userDetails={props.userDetails}
      title="Biblioteca de Agentes"
      description="Explore e use agentes públicos criados pela comunidade"
    >
      <div className="w-full flex flex-col gap-4 md:gap-6 p-3 md:p-6 pb-6 md:pb-6">
        {/* Header with Search */}
        <div className="flex flex-col gap-3 md:gap-4">
          <div className="flex items-center gap-2 md:gap-3">
            <div className="flex h-10 w-10 md:h-12 md:w-12 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/20 flex-shrink-0">
              <HiGlobeAlt className="h-5 w-5 md:h-6 md:w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl md:text-2xl font-bold text-zinc-950 dark:text-white">
                Biblioteca de Agentes
              </h1>
              <p className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400">
                Descubra agentes públicos criados pela comunidade
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative w-full max-w-md">
            <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 md:h-5 md:w-5 text-zinc-400" />
            <Input
              type="text"
              placeholder="Pesquisar agentes..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9 md:pl-10 h-9 md:h-10 text-sm md:text-base bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700"
            />
          </div>
        </div>

        {/* Agents Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-zinc-950 dark:border-white mx-auto mb-4"></div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Carregando agentes...</p>
            </div>
          </div>
        ) : agents.length === 0 ? (
          <Card className="border-zinc-200 dark:border-zinc-800">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <HiGlobeAlt className="h-12 w-12 text-zinc-400 dark:text-zinc-600 mb-4" />
              <h3 className="text-lg font-semibold text-zinc-950 dark:text-white mb-2">
                Nenhum agente público encontrado
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 text-center max-w-md">
                {searchTerm 
                  ? 'Tente ajustar os termos de busca.'
                  : 'Não há agentes públicos disponíveis no momento.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Agents Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4 w-full">
              {agents.map((agent) => {
                const AgentIcon = getAgentIcon(agent.icon);
                
                return (
                  <Card
                    key={agent.id}
                    className="group relative overflow-hidden border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all duration-300 cursor-pointer bg-white dark:bg-zinc-900 flex flex-col w-full min-w-0"
                    onClick={() => handleUseAgent(agent.id)}
                  >
                    {/* Shine effect on hover */}
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-zinc-100/10 dark:via-white/5 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                    </div>
                    
                    <CardHeader className="relative pb-2 md:pb-3 flex-shrink-0 px-3 md:px-6 pt-3 md:pt-6">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-sm md:text-base font-semibold text-zinc-950 dark:text-white truncate">
                            {agent.name}
                          </CardTitle>
                        </div>
                        {/* Favorite button */}
                        <button
                          onClick={(e) => handleToggleFavorite(agent.id, agent.is_favorite, e)}
                          className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors flex-shrink-0"
                          title={agent.is_favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                        >
                          {agent.is_favorite ? (
                            <HiStar className="h-4 w-4 md:h-5 md:w-5 text-yellow-400 fill-yellow-400" />
                          ) : (
                            <HiStarOutline className="h-4 w-4 md:h-5 md:w-5 text-zinc-400 dark:text-zinc-500" />
                          )}
                        </button>
                      </div>
                      {agent.description && (
                        <CardDescription className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 mt-1 md:mt-2">
                          {agent.description}
                        </CardDescription>
                      )}
                    </CardHeader>
                    
                    <CardContent className="relative pt-0 flex flex-col flex-1 px-3 md:px-6 pb-3 md:pb-6">
                      <div className="flex-1">
                        <div className="flex flex-wrap gap-1.5 md:gap-2 mb-2 md:mb-3">
                          <Badge variant="outline" className="text-xs md:text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700 px-1.5 md:px-2 py-0.5 md:py-1">
                            {getAgentTypeName(agent.agent_type)}
                          </Badge>
                          {agent.use_file_search && (
                            <Badge variant="outline" className="text-xs md:text-sm bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700 px-1.5 md:px-2 py-0.5 md:py-1">
                              File Search
                            </Badge>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-1.5 md:gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                          <ProviderLogo providerKey={getProviderKey(agent.model)} className="h-3.5 w-3.5 md:h-4 md:w-4 flex-shrink-0" />
                          <span className="truncate">{formatModelName(agent.model)}</span>
                        </div>
                      </div>

                      <Button
                        className="w-full mt-3 md:mt-4 bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700 text-white border-0 h-9 md:h-10 text-sm md:text-base"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUseAgent(agent.id);
                        }}
                      >
                        <AgentIcon className="h-3.5 w-3.5 md:h-4 md:w-4 mr-1.5 md:mr-2" />
                        Usar Agente
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 md:gap-4 mt-4 md:mt-6 px-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1}
                  className="border-zinc-300 dark:border-zinc-700 w-full sm:w-auto text-sm"
                >
                  <HiChevronLeft className="h-4 w-4 mr-1" />
                  Anterior
                </Button>
                
                <div className="flex items-center gap-2 text-xs md:text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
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
                  className="border-zinc-300 dark:border-zinc-700 w-full sm:w-auto text-sm"
                >
                  Próxima
                  <HiChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}

            {/* Results count */}
            <div className="text-center text-xs md:text-sm text-zinc-600 dark:text-zinc-400 px-2 pb-2">
              Mostrando {agents.length} de {totalAgents} agentes públicos
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

