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
import { HiMagnifyingGlass, HiSparkles, HiGlobeAlt, HiSparkles as HiSparklesSolid, HiChevronLeft, HiChevronRight } from 'react-icons/hi2';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface Props {
  user: any | null | undefined;
  userDetails: { [x: string]: any } | null;
}

interface Agent {
  id: number;
  name: string;
  description?: string;
  is_public: boolean;
  user_id: number;
  instruction?: string;
  model: string;
  agent_type: string;
  use_file_search?: boolean;
  tools?: string[];
  created_at: string;
}

const AGENTS_PER_PAGE = 20;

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
    return modelId.split('/')[1].replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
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
  const [searchLoading, setSearchLoading] = useState(false);

  const totalPages = Math.ceil(totalAgents / AGENTS_PER_PAGE);

  const loadPublicAgents = useCallback(async (page: number = 1, search: string = '') => {
    if (!getToken()) return;

    const offset = (page - 1) * AGENTS_PER_PAGE;

    try {
      setLoading(page === 1 && !search);
      if (search) setSearchLoading(true);

      // Fetch public agents with filter
      const url = search
        ? `/api/agents?is_public=true&limit=${AGENTS_PER_PAGE}&offset=${offset}&search=${encodeURIComponent(search)}`
        : `/api/agents?is_public=true&limit=${AGENTS_PER_PAGE}&offset=${offset}`;
      
      const agentsData = await apiClient.get<Agent[]>(url);

      if (!agentsData) {
        setAgents([]);
        setTotalAgents(0);
        return;
      }

      setAgents(agentsData);
      
      // For simplicity, if we got a full page, there might be more
      // In a real scenario, you'd want the API to return total count
      if (agentsData.length === AGENTS_PER_PAGE) {
        setTotalAgents(page * AGENTS_PER_PAGE + 1); // At least one more page
      } else {
        setTotalAgents((page - 1) * AGENTS_PER_PAGE + agentsData.length);
      }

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
    loadPublicAgents(currentPage, searchTerm);
  }, [loadPublicAgents, currentPage, searchTerm]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1); // Reset to first page on search
  };

  const handleUseAgent = (agentId: number) => {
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
      <div className="w-full flex flex-col gap-6 p-6">
        {/* Header with Search */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/20">
              <HiGlobeAlt className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-zinc-950 dark:text-white">
                Biblioteca de Agentes
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Descubra agentes públicos criados pela comunidade
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative w-full max-w-md">
            <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
            <Input
              type="text"
              placeholder="Pesquisar agentes..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-10 bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700"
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {agents.map((agent) => (
                <Card
                  key={agent.id}
                  className="group relative overflow-hidden border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-200 cursor-pointer"
                  onClick={() => handleUseAgent(agent.id)}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-zinc-50 to-transparent dark:from-zinc-900 dark:to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  
                  <CardHeader className="relative pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base font-semibold text-zinc-950 dark:text-white truncate">
                          {agent.name}
                        </CardTitle>
                      </div>
                      <Badge variant="outline" className="bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800 flex items-center gap-1 flex-shrink-0">
                        <HiGlobeAlt className="h-3 w-3" />
                        Público
                      </Badge>
                    </div>
                    {agent.description && (
                      <CardDescription className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 mt-2">
                        {agent.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                  
                  <CardContent className="relative pt-0">
                    <div className="flex flex-wrap gap-2 mb-3">
                      <Badge variant="outline" className={getAgentTypeColor(agent.agent_type)}>
                        {getAgentTypeName(agent.agent_type)}
                      </Badge>
                      {agent.use_file_search && (
                        <Badge variant="outline" className="bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800">
                          File Search
                        </Badge>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                      <ProviderLogo providerKey={getProviderKey(agent.model)} className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">{formatModelName(agent.model)}</span>
                    </div>

                    <Button
                      className="w-full mt-4 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUseAgent(agent.id);
                      }}
                    >
                      <HiSparkles className="h-4 w-4 mr-2" />
                      Usar Agente
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1}
                  className="border-zinc-300 dark:border-zinc-700"
                >
                  <HiChevronLeft className="h-4 w-4 mr-1" />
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
                  <HiChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}

            {/* Results count */}
            <div className="text-center text-sm text-zinc-600 dark:text-zinc-400">
              Mostrando {agents.length} de {totalAgents} agentes públicos
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

