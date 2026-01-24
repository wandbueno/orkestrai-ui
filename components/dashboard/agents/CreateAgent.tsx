'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import Image from 'next/image';
import DashboardLayout from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { apiClient } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import {
  ArrowLeftIcon,
  CheckIcon,
  SparklesIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  DocumentMagnifyingGlassIcon,
  CpuChipIcon,
  RocketLaunchIcon,
  ArrowPathIcon,
  ArrowRightIcon,
  Squares2X2Icon,
  CodeBracketIcon,
  ChatBubbleLeftRightIcon,
  QueueListIcon,
  ArrowsPointingOutIcon,
  WrenchScrewdriverIcon
} from '@heroicons/react/24/outline';
import { CalendarIcon } from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import IconPicker from './IconPicker';
import CategorySelector from './CategorySelector';

interface Props {
  user: any | null | undefined;
  userDetails: { [x: string]: any } | null;
}

interface ModelOption {
  id: string;
  name: string;
  provider: string;
}

interface ModelsResponse {
  providers: {
    openai: string[];
    gemini: string[];
  };
}

interface AgentType {
  id: string;
  name: string;
  description: string;
  icon: string;
  features: string[];
  requires: string[];
}

interface AgentTypesResponse {
  types: AgentType[];
}

interface UserAgent {
  id: string;  // UUID
  name: string;
  description: string | null;
  agent_type: string;
  model: string | null;
  created_at: string;
}

const AVAILABLE_TOOLS = [
  { id: 'get_current_time', name: 'Hora Atual', icon: ClockIcon, description: 'Obter data e hora atual' },
  { id: 'tavily_tavily-search', name: 'Busca Web', icon: MagnifyingGlassIcon, description: 'Buscar informações na web' },
  { id: 'tavily_tavily-extract', name: 'Extrair Dados', icon: DocumentMagnifyingGlassIcon, description: 'Extrair dados de páginas web' },
];

// Provider Logo Component using actual SVG files
const ProviderLogo = ({ providerKey, className = "h-6 w-6" }: { providerKey: string; className?: string }) => {
  const normalizedKey = providerKey.toLowerCase();

  // Extract size from className (default to 24)
  const sizeMatch = className.match(/h-(\d+)/);
  const size = sizeMatch ? parseInt(sizeMatch[1]) * 4 : 24; // Tailwind: h-6 = 24px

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

  return <SparklesIcon className={className} />;
};

function formatModelName(modelId: string): string {
  if (modelId.includes('/')) {
    const modelName = modelId.split('/')[1];

    // Special handling for Gemini 3 Pro models
    if (modelName === 'gemini-3-pro-preview') {
      return 'Gemini 3 Pro (Preview)';
    }

    return modelName.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }
  return modelId;
}

function getAgentTypeIcon(iconName: string, agentTypeId?: string) {
  // Support both old format (without Icon suffix) and new format (with Icon suffix)
  const normalizedName = iconName?.endsWith('Icon') ? iconName : iconName + 'Icon';
  
  // Use agentTypeId as fallback if iconName is not provided or doesn't match
  const typeId = agentTypeId || '';
  
  const iconMap: { [key: string]: any } = {
    // LLM Agent - Sparkles for AI/magic/intelligence
    'sparkles': SparklesIcon,
    'SparklesIcon': SparklesIcon,
    'llm': SparklesIcon,
    // Sequential Workflow - QueueList for sequential/ordered flow
    'arrow-right': QueueListIcon,
    'ArrowRightIcon': QueueListIcon,
    'sequential': QueueListIcon,
    // Loop Workflow - ArrowPath for looping/iteration
    'arrow-path': ArrowPathIcon,
    'ArrowPathIcon': ArrowPathIcon,
    'loop': ArrowPathIcon,
    // Parallel Workflow - ArrowsPointingOut for parallel/concurrent execution
    'squares': ArrowsPointingOutIcon,
    'Squares2X2Icon': ArrowsPointingOutIcon,
    'parallel': ArrowsPointingOutIcon,
    // Custom Agent - WrenchScrewdriver for custom/tool configuration
    'code': WrenchScrewdriverIcon,
    'CodeBracketIcon': WrenchScrewdriverIcon,
    'custom': WrenchScrewdriverIcon,
  };
  
  // Try normalized name first, then original name, then type ID, finally default
  return iconMap[normalizedName] || iconMap[iconName] || iconMap[typeId] || SparklesIcon;
}

const steps = [
  { id: 0, title: 'Tipo', description: 'Escolha o tipo', icon: SparklesIcon },
  { id: 1, title: 'Detalhes', description: 'Informações básicas', icon: CpuChipIcon },
  { id: 2, title: 'Configuração', description: 'Modelo e ferramentas', icon: CpuChipIcon },
  { id: 3, title: 'Revisão', description: 'Confirmação final', icon: RocketLaunchIcon },
];

// Modern Steps Component
function CustomSteps({ activeStep }: { activeStep: number }) {
  return (
    <div className="w-full max-w-3xl mx-auto mb-4 sm:mb-6 md:mb-8 pb-6 sm:pb-8 md:pb-10">
      <div className="relative flex justify-between items-center px-2 sm:px-0">
        {/* Background Line */}
        <div className="absolute top-1/2 left-0 w-full h-0.5 sm:h-1 bg-zinc-200 dark:bg-zinc-800 -translate-y-1/2 rounded-full z-0" />

        {/* Active Progress Line */}
        <motion.div
          className="absolute top-1/2 left-0 h-0.5 sm:h-1 bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-500 dark:to-indigo-500 -translate-y-1/2 rounded-full z-0"
          initial={{ width: '0%' }}
          animate={{ width: `${(activeStep / (steps.length - 1)) * 100}%` }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        />

        {steps.map((step, index) => {
          const Icon = step.icon;
          const isActive = activeStep >= index;
          const isCurrent = activeStep === index;

          return (
            <div key={step.id} className="relative z-10 flex flex-col items-center group">
              <motion.div
                className={cn(
                  "flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full border-2 sm:border-3 md:border-4 transition-all duration-300 shadow-lg",
                  isActive
                    ? 'bg-white dark:bg-zinc-950 border-blue-600 dark:border-blue-500 scale-105 sm:scale-110'
                    : 'bg-white dark:bg-zinc-950 border-zinc-300 dark:border-zinc-700'
                )}
                whileHover={{ scale: 1.1 }}
              >
                {isActive && !isCurrent ? (
                  <CheckIcon className={cn(
                    "w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6",
                    "text-blue-600 dark:text-blue-500"
                  )} />
                ) : (
                  <Icon className={cn(
                    "w-4 h-4 sm:w-5 sm:h-5",
                    isActive ? "text-blue-600 dark:text-blue-500" : "text-zinc-400 dark:text-zinc-600"
                  )} />
                )}
              </motion.div>
              <div className="absolute top-11 sm:top-12 md:top-14 flex flex-col items-center w-20 sm:w-24 md:w-32 text-center">
                <span className={cn(
                  "text-xs sm:text-sm font-bold transition-colors duration-300",
                  isActive ? "text-zinc-900 dark:text-white" : "text-zinc-400 dark:text-zinc-600"
                )}>
                  {step.title}
                </span>
                <span className={cn(
                  "text-[10px] sm:text-xs transition-colors duration-300 hidden sm:block mt-0.5",
                  isActive ? "text-zinc-600 dark:text-zinc-400" : "text-zinc-400 dark:text-zinc-600"
                )}>
                  {step.description}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CreateAgent(props: Props) {
  const router = useRouter();
  const { theme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  const actualTheme = theme === 'system' ? systemTheme : theme;
  const isDark = actualTheme === 'dark';

  const [loading, setLoading] = useState(false);
  const [loadingModels, setLoadingModels] = useState(true);
  const [loadingAgentTypes, setLoadingAgentTypes] = useState(true);
  const [loadingUserAgents, setLoadingUserAgents] = useState(false);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [agentTypes, setAgentTypes] = useState<AgentType[]>([]);
  const [userAgents, setUserAgents] = useState<UserAgent[]>([]);
  const [llmAgentCount, setLlmAgentCount] = useState<number>(0);

  // Form state
  const [agentType, setAgentType] = useState('llm');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [instruction, setInstruction] = useState('');
  const [model, setModel] = useState('');
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [useFileSearch, setUseFileSearch] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [mcpTools, setMcpTools] = useState<any[]>([]);
  const [loadingMcpTools, setLoadingMcpTools] = useState(false);

  // Workflow config
  const [selectedWorkflowAgents, setSelectedWorkflowAgents] = useState<string[]>([]);
  const [selectedLoopAgent, setSelectedLoopAgent] = useState<string | null>(null);
  const [loopCondition, setLoopCondition] = useState('');
  const [maxIterations, setMaxIterations] = useState('5');

  // Custom config
  const [customRuntime, setCustomRuntime] = useState('python');
  const [customEntryPoint, setCustomEntryPoint] = useState('process');
  const [customCode, setCustomCode] = useState('');

  useEffect(() => {
    setMounted(true);
  }, []);

  // Load agent types
  useEffect(() => {
    const loadAgentTypes = async () => {
      if (!getToken()) return;

      try {
        setLoadingAgentTypes(true);
        const response = await apiClient.get<AgentTypesResponse>('/api/agents/types', false);
        if (response && response.types) {
          setAgentTypes(response.types);
        }
      } catch (error) {
        toast.error('Falha ao carregar tipos de agentes. Tente novamente.');
      } finally {
        setLoadingAgentTypes(false);
      }
    };

    loadAgentTypes();
    loadAgentTypes();
  }, []);

  // Load user agents count for validation
  useEffect(() => {
    const loadAgentCount = async () => {
      if (!getToken()) return;

      try {
        // Fetch all agents to count LLM types
        // We use a high limit to ensure we get a good count, though pagination might be needed for very large sets
        // For this validation, we just need to know if there are at least 2
        const response = await apiClient.get<{ items: UserAgent[]; total: number }>('/api/agents?limit=100', true);
        if (response && response.items) {
          const count = response.items.filter(a => a.agent_type === 'llm').length;
          setLlmAgentCount(count);
        }
      } catch (error) {
        console.error('Failed to load agent count:', error);
      }
    };

    loadAgentCount();
  }, []);

  // Load models
  useEffect(() => {
    const loadModels = async () => {
      if (!getToken()) return;

      try {
        setLoadingModels(true);
        const response = await apiClient.get<ModelsResponse>('/api/models', false);

        const allModels: ModelOption[] = [];
        if (response && response.providers) {
          Object.entries(response.providers).forEach(([provider, modelList]) => {
            if (Array.isArray(modelList)) {
              modelList.forEach((modelId) => {
                allModels.push({
                  id: modelId,
                  name: modelId,
                  provider: provider,
                });
              });
            }
          });
        }

        setModels(allModels);
        if (allModels.length > 0) {
          setModel(allModels[0].id);
        }
      } catch (error) {
        toast.error('Falha ao carregar modelos. Tente novamente.');
      } finally {
        setLoadingModels(false);
      }
    };

    loadModels();
  }, []);

  // Load MCP tools when entering configuration step
  useEffect(() => {
    const loadMcpTools = async () => {
      if (!getToken()) return;
      if (activeStep !== 2) return;

      try {
        setLoadingMcpTools(true);
        // Fetch active connections
        const connections = await apiClient.get<any[]>('/api/mcp/connections', true);

        const allMcpTools: any[] = [];
        for (const conn of connections) {
          if (conn.is_active) {
            try {
              const response = await apiClient.get<{ tools: any[] }>(`/api/mcp/tools/${conn.provider}`, true);
              if (response && response.tools) {
                allMcpTools.push(...response.tools.map(t => {
                  // Remove provider prefix from tool name for display
                  const providerPrefix = `${conn.provider}_`;
                  const toolNameWithoutPrefix = t.name.startsWith(providerPrefix) 
                    ? t.name.slice(providerPrefix.length)
                    : t.name;
                  // Format tool name: "create_event" -> "Create Event"
                  const formattedName = toolNameWithoutPrefix
                    .split('_')
                    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(' ');
                  
                  return {
                    id: t.name, // Keep full name with prefix for backend
                    name: formattedName,
                    description: t.description,
                    provider: conn.provider,
                    icon: conn.provider === 'google_calendar' ? CalendarIcon : ChatBubbleLeftRightIcon
                  };
                }));
              }
            } catch (err) {
              console.error(`Error fetching tools for ${conn.provider}:`, err);
            }
          }
        }
        setMcpTools(allMcpTools);
      } catch (error) {
        console.error('Error loading MCP tools:', error);
      } finally {
        setLoadingMcpTools(false);
      }
    };

    loadMcpTools();
  }, [activeStep]);

  // Load user agents when entering workflow configuration
  useEffect(() => {
    const loadUserAgents = async () => {
      if (!getToken()) return;
      if (agentType !== 'sequential' && agentType !== 'parallel' && agentType !== 'loop') return;
      if (activeStep !== 2) return; // Only load when on configuration step

      try {
        setLoadingUserAgents(true);
        const response = await apiClient.get<{ items: UserAgent[]; total: number; limit: number; offset: number }>('/api/agents?limit=100', true);
        if (response && response.items && Array.isArray(response.items)) {
          setUserAgents(response.items);
        }
      } catch (error) {
        toast.error('Falha ao carregar agentes. Tente novamente.');
      } finally {
        setLoadingUserAgents(false);
      }
    };

    loadUserAgents();
  }, [agentType, activeStep]);

  const isGeminiModel = model.startsWith('gemini/');
  const canUseFileSearch = isGeminiModel;

  useEffect(() => {
    if (useFileSearch && !canUseFileSearch) {
      setUseFileSearch(false);
    }
  }, [model, canUseFileSearch, useFileSearch]);

  const handleToolToggle = (tool: string) => {
    setSelectedTools((prev) =>
      prev.includes(tool)
        ? prev.filter((t) => t !== tool)
        : [...prev, tool]
    );
  };

  const handleWorkflowAgentToggle = (agentId: string) => {
    setSelectedWorkflowAgents((prev) =>
      prev.includes(agentId)
        ? prev.filter((id) => id !== agentId)
        : [...prev, agentId]
    );
  };

  const handleLoopAgentSelect = (agentId: string) => {
    setSelectedLoopAgent(agentId);
  };

  const validateStep0 = () => {
    if (!agentType) {
      toast.error('Tipo de agente é obrigatório');
      return false;
    }
    return true;
  };

  const validateStep1 = () => {
    if (!name.trim()) {
      toast.error('Nome é obrigatório');
      return false;
    }
    if (selectedCategoryIds.length === 0) {
      toast.error('Selecione pelo menos uma categoria');
      return false;
    }
    if (agentType === 'llm' && !instruction.trim()) {
      toast.error('Instrução é obrigatória para agentes LLM');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (agentType === 'llm') {
      if (!model) {
        toast.error('Modelo é obrigatório para agentes LLM');
        return false;
      }
      if (useFileSearch && !canUseFileSearch) {
        toast.error('File Search (RAG) só está disponível para modelos Gemini');
        return false;
      }
    } else if (agentType === 'sequential' || agentType === 'parallel') {
      if (selectedWorkflowAgents.length < 2) {
        toast.error('São necessários pelo menos 2 agentes');
        return false;
      }
    } else if (agentType === 'loop') {
      if (!selectedLoopAgent) {
        toast.error('Agente para loop é obrigatório');
        return false;
      }
    } else if (agentType === 'custom') {
      if (!customCode.trim()) {
        toast.error('Código customizado é obrigatório');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (activeStep === 0) {
      if (validateStep0()) {
        setActiveStep(activeStep + 1);
      }
    } else if (activeStep === 1) {
      if (validateStep1()) {
        setActiveStep(activeStep + 1);
      }
    } else if (activeStep === 2) {
      if (validateStep2()) {
        setActiveStep(activeStep + 1);
      }
    }
  };

  const handleBack = () => {
    if (activeStep > 0) {
      setActiveStep(activeStep - 1);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep0() || !validateStep1() || !validateStep2()) {
      return;
    }

    try {
      setLoading(true);
      const agentData: any = {
        name: name.trim(),
        description: description.trim() || undefined,
        agent_type: agentType,
        is_favorite: false,
        is_public: isPublic,
        icon: selectedIcon || undefined,
        category_ids: selectedCategoryIds,
      };

      // LLM Agent fields
      if (agentType === 'llm') {
        agentData.instruction = instruction.trim();
        agentData.model = model;
        agentData.tools = selectedTools.length > 0 ? selectedTools : undefined;
        agentData.use_file_search = useFileSearch;
      }
      // Sequential/Parallel Workflow
      else if (agentType === 'sequential' || agentType === 'parallel') {
        agentData.workflow_config = {
          agents: selectedWorkflowAgents
        };
      }
      // Loop Workflow
      else if (agentType === 'loop') {
        agentData.workflow_config = {
          agent: selectedLoopAgent,
          ...(loopCondition && { condition: loopCondition }),
          max_iterations: parseInt(maxIterations) || 5
        };
      }
      // Custom Agent
      else if (agentType === 'custom') {
        agentData.custom_config = {
          runtime: customRuntime,
          entry_point: customEntryPoint,
          code: customCode
        };
      }

      await apiClient.post('/api/agents', agentData);
      toast.success('Agente criado com sucesso!');
      router.push('/agents');
    } catch (error: any) {
      toast.error(error.message || 'Falha ao criar agente. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <DashboardLayout
      user={props.user}
      userDetails={props.userDetails}
      title="Criar Novo Agente"
      description="Configure seu assistente de IA personalizado"
    >
      <div className="min-h-screen bg-zinc-50/50 dark:bg-zinc-950/50 px-3 py-4 sm:px-4 sm:py-6 md:px-8 md:py-10 pb-20">
        <div className="mx-auto max-w-5xl space-y-4 sm:space-y-6 md:space-y-10">
          {/* Header */}
          <div className="flex items-start gap-2 sm:gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors shrink-0 mt-1"
            >
              <ArrowLeftIcon className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-700 dark:text-zinc-300" />
            </Button>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-zinc-900 dark:text-white leading-tight">
                Criar Novo Agente
              </h1>
              <p className="text-xs sm:text-sm md:text-base text-zinc-600 dark:text-zinc-400 mt-1">
                Configure seu assistente de IA personalizado
              </p>
            </div>
          </div>

          <CustomSteps activeStep={activeStep} />

          <Card className="border-0 shadow-xl bg-white dark:bg-zinc-900 backdrop-blur-sm ring-1 ring-zinc-200 dark:ring-zinc-800 overflow-hidden mt-4 sm:mt-6 md:mt-8 lg:mt-10">
            <CardContent className="p-0">
              <div className="p-4 sm:p-6 md:p-10">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStep}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className="min-h-[300px] sm:min-h-[400px] md:min-h-[450px]"
                  >
                    {/* Step 0: Agent Type Selection */}
                    {activeStep === 0 && (
                      <div className="space-y-4 sm:space-y-6 md:space-y-8">
                        <div className="space-y-3 sm:space-y-4">
                          <Label className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-white">Tipo de Agente</Label>
                          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
                            Selecione o tipo de agente que melhor atende suas necessidades
                          </p>

                          {loadingAgentTypes ? (
                            <div className="grid grid-cols-1 gap-3 sm:gap-4">
                              {[1, 2, 3, 4, 5].map((i) => (
                                <div key={i} className="h-24 sm:h-32 rounded-xl bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                              ))}
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 gap-3 sm:gap-4">
                              {agentTypes.filter(type => type.id !== 'loop').map((type) => {
                                const Icon = getAgentTypeIcon(type.icon, type.id);
                                const isSelected = agentType === type.id;
                                return (
                                  <motion.button
                                    key={type.id}
                                    type="button"
                                    onClick={() => {
                                      if ((type.id === 'sequential' || type.id === 'parallel') && llmAgentCount < 2) {
                                        toast.info('Requisito de Orquestração', {
                                          description: 'Para criar um fluxo sequencial ou paralelo, você precisa ter pelo menos 2 agentes LLM criados para serem orquestrados.',
                                          duration: 5000,
                                        });
                                        return;
                                      }
                                      setAgentType(type.id);
                                    }}
                                    className={cn(
                                      "relative p-4 sm:p-6 rounded-xl border-2 text-left transition-all duration-200",
                                      isSelected
                                        ? 'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/30 shadow-md'
                                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900'
                                    )}
                                    whileHover={{ scale: 1.01 }}
                                    whileTap={{ scale: 0.99 }}
                                  >
                                    <div className="flex items-start gap-3 sm:gap-4">
                                      <div className={cn(
                                        "p-2 sm:p-3 rounded-lg transition-colors shrink-0",
                                        isSelected ? "bg-blue-600 dark:bg-blue-500" : "bg-zinc-100 dark:bg-zinc-800"
                                      )}>
                                        <Icon className={cn(
                                          "h-5 w-5 sm:h-6 sm:w-6",
                                          isSelected ? "text-white" : "text-zinc-700 dark:text-zinc-400"
                                        )} />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-1 sm:mb-2">
                                          <h3 className={cn(
                                            "font-bold text-sm sm:text-base",
                                            isSelected ? "text-blue-700 dark:text-blue-300" : "text-zinc-900 dark:text-zinc-100"
                                          )}>
                                            {type.name}
                                          </h3>
                                          {isSelected && (
                                            <motion.div
                                              initial={{ scale: 0 }}
                                              animate={{ scale: 1 }}
                                              className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center text-white shadow-sm shrink-0 ml-2"
                                            >
                                              <CheckIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                            </motion.div>
                                          )}
                                        </div>
                                        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mb-2 sm:mb-3">
                                          {type.description}
                                        </p>
                                        <div className="flex flex-wrap gap-1.5 sm:gap-2">
                                          {type.features.map((feature) => (
                                            <Badge
                                              key={feature}
                                              variant="secondary"
                                              className={cn(
                                                "text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5",
                                                isSelected
                                                  ? "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300"
                                                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                                              )}
                                            >
                                              {feature}
                                            </Badge>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  </motion.button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Step 1: Basic Information */}
                    {activeStep === 1 && (
                      <div className="space-y-4 sm:space-y-6 md:space-y-8">
                        <div className="space-y-4 sm:space-y-6">
                          <div className="space-y-2 sm:space-y-3">
                            <Label htmlFor="name" className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
                              Nome do Agente <span className="text-red-500">*</span>
                            </Label>
                            <Input
                              id="name"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Ex: Analista de Notícias IA"
                              className="h-11 sm:h-12 text-sm sm:text-base bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:ring-2 focus:ring-blue-500/20 transition-all"
                              autoFocus
                            />
                          </div>

                          <div className="space-y-2 sm:space-y-3">
                            <Label htmlFor="description" className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
                              Descrição Curta
                            </Label>
                            <Input
                              id="description"
                              value={description}
                              onChange={(e) => setDescription(e.target.value)}
                              placeholder="Qual o propósito deste agente?"
                              className="h-11 sm:h-12 text-sm sm:text-base bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                            />
                            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-500">
                              Opcional - Uma breve descrição do que este agente faz
                            </p>
                          </div>

                          {/* Icon Picker and Category Selector */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                            <IconPicker
                              selectedIcon={selectedIcon}
                              onIconSelect={setSelectedIcon}
                            />
                            <CategorySelector
                              selectedCategoryIds={selectedCategoryIds}
                              onCategoryChange={setSelectedCategoryIds}
                            />
                          </div>

                          {/* Instruction field - only for LLM agents */}
                          {agentType === 'llm' && (
                            <div className="space-y-2 sm:space-y-3">
                              <Label htmlFor="instruction" className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
                                Instrução do Sistema (Prompt) <span className="text-red-500">*</span>
                              </Label>
                              <div className="relative">
                                <Textarea
                                  id="instruction"
                                  value={instruction}
                                  onChange={(e) => setInstruction(e.target.value)}
                                  placeholder="Defina a personalidade, objetivos e regras do seu agente..."
                                  className="min-h-[180px] sm:min-h-[220px] p-3 sm:p-4 text-sm sm:text-base leading-relaxed bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 font-mono resize-y focus:ring-2 focus:ring-blue-500/20"
                                />
                                <div className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 text-[10px] sm:text-xs text-zinc-500 dark:text-zinc-500 bg-white/80 dark:bg-zinc-900/80 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded">
                                  {instruction.length} caracteres
                                </div>
                              </div>
                              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-500">
                                Seja específico sobre como o agente deve se comportar e responder.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Step 2: Configuration */}
                    {activeStep === 2 && (
                      <div className="space-y-4 sm:space-y-6 md:space-y-8">
                        {/* LLM Agent Configuration */}
                        {agentType === 'llm' && (
                          <>
                            {/* Model Selection */}
                            <div className="space-y-3 sm:space-y-4">
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <Label className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-white">Modelo de IA</Label>
                                <Badge variant="outline" className="font-normal text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700">
                                  {models.length} disponíveis
                                </Badge>
                              </div>

                              {loadingModels ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                                  {[1, 2, 3, 4].map((i) => (
                                    <div key={i} className="h-20 sm:h-24 rounded-xl bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                                  ))}
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 max-h-[300px] sm:max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
                                  {models.map((m) => {
                                    const providerKey = m.provider.toLowerCase();
                                    const isSelected = model === m.id;
                                    return (
                                      <motion.button
                                        key={m.id}
                                        type="button"
                                        onClick={() => setModel(m.id)}
                                        className={cn(
                                          "relative p-4 rounded-xl border-2 text-left transition-all duration-200",
                                          isSelected
                                            ? 'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/30 shadow-md'
                                            : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900'
                                        )}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                      >
                                        <div className="flex items-center gap-4">
                                          <div className={cn(
                                            "p-2 rounded-lg transition-colors",
                                            isSelected ? "bg-white dark:bg-zinc-950" : "bg-zinc-100 dark:bg-zinc-800"
                                          )}>
                                            <ProviderLogo providerKey={providerKey} className="h-6 w-6" />
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <p className={cn(
                                              "font-semibold text-sm truncate",
                                              isSelected ? "text-blue-700 dark:text-blue-300" : "text-zinc-900 dark:text-zinc-100"
                                            )}>
                                              {formatModelName(m.id)}
                                            </p>
                                            <p className="text-xs text-zinc-500 dark:text-zinc-500 capitalize">
                                              {m.provider}
                                            </p>
                                          </div>
                                          {isSelected && (
                                            <motion.div
                                              initial={{ scale: 0 }}
                                              animate={{ scale: 1 }}
                                              className="w-6 h-6 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center text-white shadow-sm"
                                            >
                                              <CheckIcon className="w-3.5 h-3.5" />
                                            </motion.div>
                                          )}
                                        </div>
                                      </motion.button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            <Separator className="bg-zinc-200 dark:bg-zinc-800" />

                            {/* Tools Selection */}
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <div>
                                  <Label className="text-lg font-semibold text-zinc-900 dark:text-white">Ferramentas</Label>
                                  <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                                    Selecione as ferramentas que o agente pode usar (opcional)
                                  </p>
                                </div>
                                {mcpTools.length > 0 && (
                                  <Badge variant="outline" className="text-xs">
                                    {mcpTools.length} ferramenta{mcpTools.length > 1 ? 's' : ''} de conectores
                                  </Badge>
                                )}
                              </div>
                              
                              {loadingMcpTools && (
                                <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                                  <ArrowPathIcon className="h-4 w-4 animate-spin" />
                                  Carregando ferramentas dos conectores...
                                </div>
                              )}
                              
                              {!loadingMcpTools && mcpTools.length === 0 && AVAILABLE_TOOLS.length === 0 && (
                                <div className="p-4 rounded-lg border-2 border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/50 text-center">
                                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                                    Nenhuma ferramenta disponível. Conecte ferramentas em{' '}
                                    <button
                                      type="button"
                                      onClick={() => router.push('/settings?tab=connectors')}
                                      className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                                    >
                                      Configurações → Conectores
                                    </button>
                                  </p>
                                </div>
                              )}
                              
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {[...AVAILABLE_TOOLS, ...mcpTools].map((tool) => {
                                  const Icon = tool.icon;
                                  const isSelected = selectedTools.includes(tool.id);
                                  const isMcpTool = tool.provider !== undefined;
                                  return (
                                    <motion.button
                                      key={tool.id}
                                      type="button"
                                      onClick={() => handleToolToggle(tool.id)}
                                      className={cn(
                                        "flex flex-col p-5 rounded-xl border-2 text-left transition-all h-full",
                                        isSelected
                                          ? isMcpTool
                                            ? 'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/30 shadow-md'
                                            : 'border-zinc-900 dark:border-zinc-100 bg-zinc-50 dark:bg-zinc-900 shadow-md'
                                          : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-950'
                                      )}
                                      whileHover={{ y: -2 }}
                                      whileTap={{ scale: 0.98 }}
                                    >
                                      <div className="flex justify-between items-start w-full mb-3">
                                        <div className={cn(
                                          "p-2.5 rounded-lg",
                                          isSelected
                                            ? isMcpTool
                                              ? 'bg-blue-600 dark:bg-blue-500'
                                              : 'bg-zinc-900 dark:bg-white'
                                            : 'bg-zinc-100 dark:bg-zinc-800'
                                        )}>
                                          <Icon className={cn(
                                            "h-5 w-5",
                                            isSelected
                                              ? isMcpTool
                                                ? 'text-white'
                                                : 'text-white dark:text-zinc-900'
                                              : 'text-zinc-700 dark:text-zinc-400'
                                          )} />
                                        </div>
                                        {isSelected && (
                                          <Badge variant="secondary" className={cn(
                                            "text-xs",
                                            isMcpTool
                                              ? "bg-blue-600 text-white dark:bg-blue-500"
                                              : "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                                          )}>
                                            Ativo
                                          </Badge>
                                        )}
                                      </div>
                                      <p className="font-semibold text-sm mb-1 text-zinc-900 dark:text-white">{tool.name}</p>
                                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                                        {tool.description}
                                      </p>
                                      {tool.provider && (
                                        <Badge variant="outline" className="mt-2 text-[10px] uppercase tracking-wider opacity-70">
                                          {tool.provider.replace('_', ' ')}
                                        </Badge>
                                      )}
                                    </motion.button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* RAG Section */}
                            <motion.div
                              className={cn(
                                "p-6 rounded-xl border-2 transition-all",
                                useFileSearch
                                  ? "border-green-500/50 bg-green-50 dark:bg-green-950/20"
                                  : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50"
                              )}
                            >
                              <div className="flex items-center justify-between gap-4">
                                <div className="space-y-2 flex-1">
                                  <div className="flex items-center gap-2">
                                    <Label htmlFor="rag-switch" className="text-base font-semibold text-zinc-900 dark:text-white">
                                      Conhecimento (RAG)
                                    </Label>
                                    {useFileSearch && (
                                      <Badge className="bg-green-600 hover:bg-green-600 text-white">Ativado</Badge>
                                    )}
                                  </div>
                                  <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-lg">
                                    Permite que o agente acesse e pesquise em seus documentos enviados.
                                  </p>
                                  {!canUseFileSearch && (
                                    <p className="text-xs text-amber-700 dark:text-amber-400 font-medium flex items-center gap-1.5 mt-2">
                                      <SparklesIcon className="w-3.5 h-3.5" />
                                      Requer um modelo Gemini
                                    </p>
                                  )}
                                </div>
                                <Switch
                                  id="rag-switch"
                                  checked={useFileSearch}
                                  onCheckedChange={(checked) => {
                                    if (checked && !canUseFileSearch) {
                                      toast.error('File Search (RAG) só está disponível para modelos Gemini');
                                      return;
                                    }
                                    setUseFileSearch(checked);
                                  }}
                                  disabled={!canUseFileSearch}
                                />
                              </div>
                            </motion.div>

                            {/* Public Agent Section */}
                            <motion.div
                              className={cn(
                                "p-6 rounded-xl border-2 transition-all",
                                isPublic
                                  ? "border-blue-500/50 bg-blue-50 dark:bg-blue-950/20"
                                  : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50"
                              )}
                            >
                              <div className="flex items-center justify-between gap-4">
                                <div className="space-y-2 flex-1">
                                  <div className="flex items-center gap-2">
                                    <Label htmlFor="public-switch" className="text-base font-semibold text-zinc-900 dark:text-white">
                                      Agente Público
                                    </Label>
                                    {isPublic && (
                                      <Badge className="bg-blue-600 hover:bg-blue-600 text-white">Público</Badge>
                                    )}
                                  </div>
                                  <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-lg">
                                    Tornar este agente visível para todos os usuários. Outros usuários poderão ver e usar este agente.
                                  </p>
                                </div>
                                <Switch
                                  id="public-switch"
                                  checked={isPublic}
                                  onCheckedChange={setIsPublic}
                                />
                              </div>
                            </motion.div>
                          </>
                        )}

                        {/* Sequential/Parallel Workflow Configuration */}
                        {(agentType === 'sequential' || agentType === 'parallel') && (
                          <div className="space-y-6">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <Label className="text-base font-semibold text-zinc-900 dark:text-white">
                                  Selecione os Agentes <span className="text-red-500">*</span>
                                </Label>
                                <Badge variant="outline" className="font-normal text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700">
                                  {selectedWorkflowAgents.length} selecionados
                                </Badge>
                              </div>
                              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                                {agentType === 'sequential'
                                  ? 'Os agentes serão executados em sequência, um após o outro. Selecione pelo menos 2 agentes.'
                                  : 'Os agentes serão executados em paralelo, simultaneamente. Selecione pelo menos 2 agentes.'}
                              </p>

                              {loadingUserAgents ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {[1, 2, 3, 4].map((i) => (
                                    <div key={i} className="h-24 rounded-lg bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                                  ))}
                                </div>
                              ) : userAgents.length === 0 ? (
                                <div className="p-8 text-center border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg">
                                  <p className="text-zinc-600 dark:text-zinc-400 mb-2">Nenhum agente disponível</p>
                                  <p className="text-sm text-zinc-500 dark:text-zinc-500">Crie seus primeiros agentes para usar em workflows</p>
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                  {userAgents.map((agent) => {
                                    const isSelected = selectedWorkflowAgents.includes(agent.id);
                                    const AgentIcon = getAgentTypeIcon(agentTypes.find(t => t.id === agent.agent_type)?.icon || 'sparkles', agent.agent_type);
                                    return (
                                      <motion.button
                                        key={agent.id}
                                        type="button"
                                        onClick={() => handleWorkflowAgentToggle(agent.id)}
                                        className={cn(
                                          "relative p-4 rounded-lg border-2 text-left transition-all duration-200",
                                          isSelected
                                            ? 'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/30 shadow-md'
                                            : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900'
                                        )}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                      >
                                        <div className="flex items-start gap-3">
                                          <div className={cn(
                                            "p-2 rounded-lg shrink-0",
                                            isSelected ? "bg-blue-600 dark:bg-blue-500" : "bg-zinc-100 dark:bg-zinc-800"
                                          )}>
                                            <AgentIcon className={cn(
                                              "h-4 w-4",
                                              isSelected ? "text-white" : "text-zinc-700 dark:text-zinc-400"
                                            )} />
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between mb-1">
                                              <h4 className={cn(
                                                "font-semibold text-sm truncate",
                                                isSelected ? "text-blue-700 dark:text-blue-300" : "text-zinc-900 dark:text-zinc-100"
                                              )}>
                                                {agent.name}
                                              </h4>
                                              {isSelected && (
                                                <motion.div
                                                  initial={{ scale: 0 }}
                                                  animate={{ scale: 1 }}
                                                  className="w-5 h-5 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center text-white shadow-sm shrink-0 ml-2"
                                                >
                                                  <CheckIcon className="w-3 h-3" />
                                                </motion.div>
                                              )}
                                            </div>
                                            {agent.description && (
                                              <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                                                {agent.description}
                                              </p>
                                            )}
                                            <div className="flex items-center gap-2 mt-2">
                                              <Badge variant="secondary" className="text-[10px] px-2 py-0.5">
                                                {agentTypes.find(t => t.id === agent.agent_type)?.name || agent.agent_type}
                                              </Badge>
                                            </div>
                                          </div>
                                        </div>
                                      </motion.button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                          </div>
                        )}

                        {/* Loop Workflow Configuration */}
                        {agentType === 'loop' && (
                          <div className="space-y-6">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <Label className="text-base font-semibold text-zinc-900 dark:text-white">
                                  Selecione o Agente <span className="text-red-500">*</span>
                                </Label>
                                {selectedLoopAgent && (
                                  <Badge variant="outline" className="font-normal text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700">
                                    1 selecionado
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                                O agente será executado repetidamente até que a condição seja satisfeita ou o limite de iterações seja atingido.
                              </p>

                              {loadingUserAgents ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {[1, 2, 3, 4].map((i) => (
                                    <div key={i} className="h-24 rounded-lg bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                                  ))}
                                </div>
                              ) : userAgents.length === 0 ? (
                                <div className="p-8 text-center border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg">
                                  <p className="text-zinc-600 dark:text-zinc-400 mb-2">Nenhum agente disponível</p>
                                  <p className="text-sm text-zinc-500 dark:text-zinc-500">Crie seus primeiros agentes para usar em workflows</p>
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                  {userAgents.map((agent) => {
                                    const isSelected = selectedLoopAgent === agent.id;
                                    const AgentIcon = getAgentTypeIcon(agentTypes.find(t => t.id === agent.agent_type)?.icon || 'sparkles', agent.agent_type);
                                    return (
                                      <motion.button
                                        key={agent.id}
                                        type="button"
                                        onClick={() => handleLoopAgentSelect(agent.id)}
                                        className={cn(
                                          "relative p-4 rounded-lg border-2 text-left transition-all duration-200",
                                          isSelected
                                            ? 'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/30 shadow-md'
                                            : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900'
                                        )}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                      >
                                        <div className="flex items-start gap-3">
                                          <div className={cn(
                                            "p-2 rounded-lg shrink-0",
                                            isSelected ? "bg-blue-600 dark:bg-blue-500" : "bg-zinc-100 dark:bg-zinc-800"
                                          )}>
                                            <AgentIcon className={cn(
                                              "h-4 w-4",
                                              isSelected ? "text-white" : "text-zinc-700 dark:text-zinc-400"
                                            )} />
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between mb-1">
                                              <h4 className={cn(
                                                "font-semibold text-sm truncate",
                                                isSelected ? "text-blue-700 dark:text-blue-300" : "text-zinc-900 dark:text-zinc-100"
                                              )}>
                                                {agent.name}
                                              </h4>
                                              {isSelected && (
                                                <motion.div
                                                  initial={{ scale: 0 }}
                                                  animate={{ scale: 1 }}
                                                  className="w-5 h-5 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center text-white shadow-sm shrink-0 ml-2"
                                                >
                                                  <CheckIcon className="w-3 h-3" />
                                                </motion.div>
                                              )}
                                            </div>
                                            {agent.description && (
                                              <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                                                {agent.description}
                                              </p>
                                            )}
                                            <div className="flex items-center gap-2 mt-2">
                                              <Badge variant="secondary" className="text-[10px] px-2 py-0.5">
                                                {agentTypes.find(t => t.id === agent.agent_type)?.name || agent.agent_type}
                                              </Badge>
                                            </div>
                                          </div>
                                        </div>
                                      </motion.button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            <div className="space-y-3">
                              <Label htmlFor="loop-condition" className="text-base font-semibold text-zinc-900 dark:text-white">
                                Condição de Parada (Opcional)
                              </Label>
                              <Input
                                id="loop-condition"
                                value={loopCondition}
                                onChange={(e) => setLoopCondition(e.target.value)}
                                placeholder="Ex: quality_score >= 0.9"
                                className="h-12 text-base bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                              />
                              <p className="text-sm text-zinc-500 dark:text-zinc-500">
                                Expressão que determina quando o loop deve parar.
                              </p>
                            </div>

                            <div className="space-y-3">
                              <Label htmlFor="max-iterations" className="text-base font-semibold text-zinc-900 dark:text-white">
                                Máximo de Iterações
                              </Label>
                              <Input
                                id="max-iterations"
                                type="number"
                                value={maxIterations}
                                onChange={(e) => setMaxIterations(e.target.value)}
                                min="1"
                                max="100"
                                className="h-12 text-base bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white"
                              />
                            </div>
                          </div>
                        )}

                        {/* Custom Agent Configuration */}
                        {agentType === 'custom' && (
                          <div className="space-y-6">
                            <div className="space-y-3">
                              <Label htmlFor="custom-runtime" className="text-base font-semibold text-zinc-900 dark:text-white">
                                Runtime
                              </Label>
                              <div className="grid grid-cols-3 gap-3">
                                {['python', 'javascript', 'bash'].map((runtime) => (
                                  <motion.button
                                    key={runtime}
                                    type="button"
                                    onClick={() => setCustomRuntime(runtime)}
                                    className={cn(
                                      "p-4 rounded-lg border-2 text-center transition-all",
                                      customRuntime === runtime
                                        ? 'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/30'
                                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900'
                                    )}
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                  >
                                    <span className={cn(
                                      "font-medium text-sm capitalize",
                                      customRuntime === runtime
                                        ? "text-blue-700 dark:text-blue-300"
                                        : "text-zinc-900 dark:text-white"
                                    )}>
                                      {runtime}
                                    </span>
                                  </motion.button>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-3">
                              <Label htmlFor="custom-entry" className="text-base font-semibold text-zinc-900 dark:text-white">
                                Entry Point
                              </Label>
                              <Input
                                id="custom-entry"
                                value={customEntryPoint}
                                onChange={(e) => setCustomEntryPoint(e.target.value)}
                                placeholder="Ex: process, main, run"
                                className="h-12 text-base bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                              />
                            </div>

                            <div className="space-y-3">
                              <Label htmlFor="custom-code" className="text-base font-semibold text-zinc-900 dark:text-white">
                                Código <span className="text-red-500">*</span>
                              </Label>
                              <Textarea
                                id="custom-code"
                                value={customCode}
                                onChange={(e) => setCustomCode(e.target.value)}
                                placeholder="def process(context):\n    data = context.get('input')\n    # Sua lógica aqui\n    return {'output': result}"
                                className="min-h-[250px] p-4 text-base font-mono leading-relaxed bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                              />
                              <p className="text-sm text-zinc-500 dark:text-zinc-500">
                                Código fonte do seu agente customizado.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Step 3: Review */}
                    {activeStep === 3 && (
                      <div className="space-y-6">
                        <div className="bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl p-8 border-2 border-zinc-200 dark:border-zinc-800 space-y-6">
                          <div className="flex items-start gap-4">
                            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shrink-0">
                              <RocketLaunchIcon className="w-7 h-7" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-2xl font-bold text-zinc-900 dark:text-white">{name}</h3>
                              <p className="text-zinc-600 dark:text-zinc-400 mt-1">{description || 'Sem descrição'}</p>
                              <Badge className="mt-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900">
                                {agentTypes.find(t => t.id === agentType)?.name || agentType}
                              </Badge>
                            </div>
                          </div>

                          <Separator className="bg-zinc-200 dark:bg-zinc-800" />

                          {/* LLM Agent Review */}
                          {agentType === 'llm' && (
                            <div className="grid md:grid-cols-2 gap-6">
                              <div className="space-y-5">
                                <div>
                                  <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">Modelo</Label>
                                  <div className="mt-2 flex items-center gap-3 p-4 bg-white dark:bg-zinc-950 rounded-lg border border-zinc-200 dark:border-zinc-800">
                                    <ProviderLogo providerKey={model.split('/')[0]} className="w-6 h-6" />
                                    <span className="font-medium text-zinc-900 dark:text-white">{formatModelName(model)}</span>
                                  </div>
                                </div>
                                <div>
                                  <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">Ferramentas</Label>
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    {selectedTools.length > 0 ? (
                                      [...AVAILABLE_TOOLS, ...mcpTools].map(t => {
                                        const tool = [...AVAILABLE_TOOLS, ...mcpTools].find(at => at.id === t);
                                        if (!tool && !selectedTools.includes(t)) return null;
                                        return (
                                          <Badge key={t} variant="secondary" className="px-3 py-1.5 text-zinc-900 dark:text-white">
                                            {tool?.name || t}
                                          </Badge>
                                        );
                                      })
                                    ) : (
                                      <span className="text-sm text-zinc-500 dark:text-zinc-500 italic">Nenhuma ferramenta selecionada</span>
                                    )}
                                  </div>
                                </div>
                                <div>
                                  <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">RAG (Conhecimento)</Label>
                                  <div className="mt-2">
                                    <Badge variant={useFileSearch ? "default" : "secondary"} className={cn(
                                      "px-3 py-1.5",
                                      useFileSearch && "bg-green-600 hover:bg-green-600 text-white"
                                    )}>
                                      {useFileSearch ? 'Habilitado' : 'Desabilitado'}
                                    </Badge>
                                  </div>
                                </div>
                              </div>

                              <div>
                                <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">Instrução do Sistema</Label>
                                <div className="mt-2 p-4 bg-zinc-900 dark:bg-zinc-950 text-zinc-300 dark:text-zinc-300 rounded-lg text-sm font-mono h-[200px] overflow-y-auto custom-scrollbar border border-zinc-700 dark:border-zinc-800">
                                  {instruction}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Sequential/Parallel Workflow Review */}
                          {(agentType === 'sequential' || agentType === 'parallel') && (
                            <div className="space-y-5">
                              <div>
                                <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold mb-3 block">
                                  Agentes Selecionados ({selectedWorkflowAgents.length})
                                </Label>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {selectedWorkflowAgents.map((agentId, idx) => {
                                    const agent = userAgents.find(a => a.id === agentId);
                                    if (!agent) return null;
                                    const AgentIcon = getAgentTypeIcon(agentTypes.find(t => t.id === agent.agent_type)?.icon || 'sparkles', agent.agent_type);
                                    return (
                                      <div
                                        key={agentId}
                                        className="relative p-4 bg-gradient-to-br from-zinc-50 to-zinc-100 dark:from-zinc-900 dark:to-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700"
                                      >
                                        <div className="flex items-start gap-3">
                                          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center text-white text-xs font-bold">
                                            {idx + 1}
                                          </div>
                                          <div className="p-2 rounded-lg bg-white dark:bg-zinc-950 shrink-0">
                                            <AgentIcon className="h-4 w-4 text-zinc-700 dark:text-zinc-400" />
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <h5 className="font-semibold text-sm text-zinc-900 dark:text-white truncate">
                                              {agent.name}
                                            </h5>
                                            {agent.description && (
                                              <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 mt-1">
                                                {agent.description}
                                              </p>
                                            )}
                                            <Badge variant="secondary" className="text-[10px] px-2 py-0.5 mt-2">
                                              {agentTypes.find(t => t.id === agent.agent_type)?.name || agent.agent_type}
                                            </Badge>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Loop Workflow Review */}
                          {agentType === 'loop' && selectedLoopAgent && (
                            <div className="space-y-5">
                              <div>
                                <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold mb-3 block">
                                  Agente Selecionado
                                </Label>
                                {(() => {
                                  const agent = userAgents.find(a => a.id === selectedLoopAgent);
                                  if (!agent) return null;
                                  const AgentIcon = getAgentTypeIcon(agentTypes.find(t => t.id === agent.agent_type)?.icon || 'sparkles', agent.agent_type);
                                  return (
                                    <div className="p-4 bg-gradient-to-br from-zinc-50 to-zinc-100 dark:from-zinc-900 dark:to-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
                                      <div className="flex items-start gap-3">
                                        <div className="p-2 rounded-lg bg-white dark:bg-zinc-950 shrink-0">
                                          <AgentIcon className="h-5 w-5 text-zinc-700 dark:text-zinc-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <h5 className="font-semibold text-base text-zinc-900 dark:text-white">
                                            {agent.name}
                                          </h5>
                                          {agent.description && (
                                            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                                              {agent.description}
                                            </p>
                                          )}
                                          <Badge variant="secondary" className="text-xs px-2 py-1 mt-2">
                                            {agentTypes.find(t => t.id === agent.agent_type)?.name || agent.agent_type}
                                          </Badge>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
                              {loopCondition && (
                                <div>
                                  <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">Condição</Label>
                                  <div className="mt-2 p-4 bg-white dark:bg-zinc-950 rounded-lg border border-zinc-200 dark:border-zinc-800">
                                    <code className="text-sm text-zinc-900 dark:text-white">{loopCondition}</code>
                                  </div>
                                </div>
                              )}
                              <div>
                                <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">Máximo de Iterações</Label>
                                <div className="mt-2">
                                  <Badge variant="secondary" className="px-3 py-1.5 text-zinc-900 dark:text-white">
                                    {maxIterations}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Custom Agent Review */}
                          {agentType === 'custom' && (
                            <div className="space-y-5">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">Runtime</Label>
                                  <div className="mt-2">
                                    <Badge variant="secondary" className="px-3 py-1.5 text-zinc-900 dark:text-white capitalize">
                                      {customRuntime}
                                    </Badge>
                                  </div>
                                </div>
                                <div>
                                  <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">Entry Point</Label>
                                  <div className="mt-2">
                                    <Badge variant="secondary" className="px-3 py-1.5 text-zinc-900 dark:text-white">
                                      {customEntryPoint}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                              <div>
                                <div className="flex items-center justify-between mb-2">
                                  <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">Código Fonte</Label>
                                  <Badge variant="outline" className="text-xs font-mono capitalize">
                                    {customRuntime}
                                  </Badge>
                                </div>
                                <div className="relative rounded-xl overflow-hidden border-2 border-zinc-700 dark:border-zinc-800 shadow-lg">
                                  {/* Header do bloco de código */}
                                  <div className="flex items-center justify-between px-4 py-2 bg-zinc-800 dark:bg-zinc-900 border-b border-zinc-700 dark:border-zinc-800">
                                    <div className="flex items-center gap-2">
                                      <div className="flex gap-1.5">
                                        <div className="w-3 h-3 rounded-full bg-red-500/80" />
                                        <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                                        <div className="w-3 h-3 rounded-full bg-green-500/80" />
                                      </div>
                                      <span className="text-xs text-zinc-400 dark:text-zinc-500 font-mono ml-2">
                                        {customRuntime === 'python' ? 'main.py' : customRuntime === 'javascript' ? 'index.js' : 'script.sh'}
                                      </span>
                                    </div>
                                    <span className="text-xs text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                                      {customRuntime}
                                    </span>
                                  </div>
                                  {/* Bloco de código */}
                                  <div className="bg-zinc-900 dark:bg-zinc-950">
                                    <pre className="p-4 overflow-x-auto custom-scrollbar max-h-[300px] overflow-y-auto">
                                      <code className="text-sm leading-relaxed text-zinc-100 dark:text-zinc-200 font-mono whitespace-pre">
                                        {customCode}
                                      </code>
                                    </pre>
                                  </div>
                                  {/* Footer com linha de contagem */}
                                  <div className="px-4 py-2 bg-zinc-800 dark:bg-zinc-900 border-t border-zinc-700 dark:border-zinc-800 flex items-center justify-between">
                                    <span className="text-xs text-zinc-400 dark:text-zinc-500">
                                      {customCode.split('\n').length} {customCode.split('\n').length === 1 ? 'linha' : 'linhas'}
                                    </span>
                                    <span className="text-xs text-zinc-400 dark:text-zinc-500">
                                      {customCode.length} caracteres
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Footer Actions */}
              <div className="bg-zinc-50 dark:bg-zinc-900/50 px-4 py-4 sm:px-6 sm:py-5 md:px-10 md:py-6 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 sm:gap-0">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleBack}
                  disabled={activeStep === 0 || loading}
                  className="w-full sm:w-auto hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 order-2 sm:order-1"
                >
                  Voltar
                </Button>

                <div className="flex gap-2 sm:gap-3 order-1 sm:order-2 w-full sm:w-auto">
                  {activeStep < 3 ? (
                    <Button
                      type="button"
                      onClick={handleNext}
                      disabled={loading}
                      className="flex-1 sm:flex-none min-w-[120px] bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors"
                    >
                      Continuar
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={handleSubmit}
                      disabled={loading}
                      className="flex-1 sm:flex-none min-w-[140px] bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white border-0 shadow-lg shadow-blue-500/20"
                    >
                      {loading ? (
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Criando...</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <RocketLaunchIcon className="w-4 h-4" />
                          <span>Criar Agente</span>
                        </div>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
