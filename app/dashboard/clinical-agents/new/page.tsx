'use client';

import { useState, useEffect, useCallback, useMemo, useContext, type ComponentType } from 'react';
import { useRouter } from 'next/navigation';
import { ClinicalAgentNavContext } from '@/contexts/layout';
import { useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import Image from 'next/image';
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
  CheckIcon,
  SparklesIcon,
  CpuChipIcon,
  RocketLaunchIcon,
  ShieldCheckIcon,
  MagnifyingGlassIcon,
  Squares2X2Icon,
  QueueListIcon,
  ArrowPathIcon,
  ArrowsPointingOutIcon,
  WrenchScrewdriverIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import CategorySelector from '@/components/dashboard/agents/CategorySelector';
import IconPicker from '@/components/dashboard/agents/IconPicker';
import AgentWorkflowCanvas, { type WorkflowPanelId, type WorkflowType, type WorkflowAgentItem } from '@/components/dashboard/clinical-agents/AgentWorkflowCanvas';

const PANEL_TITLES: Record<WorkflowPanelId, string> = {
  details: 'Detalhes',
  model: 'Modelo de IA',
  tools: 'Ferramentas',
  rag: 'RAG',
  workflow: 'Agentes do fluxo',
  permissions: 'Papéis autorizados',
  review: 'Revisão',
};

const PANEL_SUBTITLES: Record<WorkflowPanelId, string> = {
  details: 'Nome, descrição e instrução do agente',
  model: 'Escolha o modelo de linguagem',
  tools: 'Ações que o agente pode executar (opcional)',
  rag: 'Base de conhecimento e busca em arquivos',
  workflow: 'Selecione os agentes que compõem o fluxo',
  permissions: 'Quem pode usar este agente',
  review: 'Confira e crie o agente',
};

const LLM_PANEL_ORDER: WorkflowPanelId[] = ['details', 'model', 'rag', 'tools', 'permissions', 'review'];

/** Para sequential/loop/parallel: só detalhes (sem prompt), agentes do fluxo, permissões e revisão. Sem model/tools/rag. */
function getWorkflowPanelOrder(agentType: string | null): WorkflowPanelId[] {
  if (agentType === 'sequential' || agentType === 'loop' || agentType === 'parallel') {
    return ['details', 'workflow', 'permissions', 'review'];
  }
  return LLM_PANEL_ORDER;
}

const MIN_INSTRUCTION_LENGTH = 120;

function toTitleCase(str: string): string {
  return str
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function getNextPanel(current: WorkflowPanelId, agentType: string | null): WorkflowPanelId | null {
  const order = getWorkflowPanelOrder(agentType);
  const i = order.indexOf(current);
  if (i < 0 || i >= order.length - 1) return null;
  return order[i + 1];
}

// Agent type (from API /api/agents/types)
interface AgentTypeOption {
  id: string;
  name: string;
  description: string;
  icon: string;
  features: string[];
  requires?: string[];
}

interface AgentTypesResponse {
  types: AgentTypeOption[];
}

// When to use each type – clinical/healthcare context
const CLINICAL_WHEN_TO_USE: Record<string, string> = {
  llm: 'Triagem inicial, anamnese assistida, suporte a laudos, respostas em linguagem natural e tarefas que exigem raciocínio e flexibilidade.',
  sequential: 'Protocolos em etapas (ex.: triagem → anamnese → sugestão de conduta), fluxos clínicos previsíveis e encadeados.',
  loop: 'Refinamento iterativo (ex.: aprofundar anamnese até critério), coleta de informações até condição de parada.',
  parallel: 'Análise de múltiplos prontuários ou exames ao mesmo tempo, comparação de condutas ou pareceres em paralelo.',
  custom: 'Integrações específicas, regras de negócio únicas ou fluxos de controle que exigem código personalizado.',
};

function getAgentTypeIcon(iconName: string, typeId?: string): ComponentType<{ className?: string }> {
  const id = (typeId || iconName || '').toLowerCase();
  const map: Record<string, ComponentType<{ className?: string }>> = {
    sparkles: SparklesIcon,
    llm: SparklesIcon,
    sequential: QueueListIcon,
    'arrow-right': QueueListIcon,
    loop: ArrowPathIcon,
    'arrow-path': ArrowPathIcon,
    parallel: ArrowsPointingOutIcon,
    squares: ArrowsPointingOutIcon,
    custom: WrenchScrewdriverIcon,
    code: WrenchScrewdriverIcon,
  };
  return map[id] || map[iconName?.toLowerCase()] || SparklesIcon;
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

interface Organization {
  id: string;
  name: string;
  vertical?: string | null;
}

interface Branch {
  id: string;
  name: string;
  organization_id: string;
}

// Available roles for healthcare
const AVAILABLE_ROLES = [
  { id: 'ADMIN', name: 'Administrador', description: 'Acesso total ao sistema' },
  { id: 'PROFISSIONAL_SAUDE', name: 'Profissional de Saúde', description: 'Médicos, enfermeiros e outros profissionais' },
  { id: 'ATENDENTE', name: 'Atendente', description: 'Recepção e atendimento inicial' },
  { id: 'PACIENTE', name: 'Paciente', description: 'Pacientes da clínica' },
];

// Display labels for known actions (by vertical). API returns only action ids; we map to name/description for UI.
const ACTION_LABELS: Record<string, { name: string; description: string }> = {
  'saude.paciente.buscar': { name: 'Buscar Paciente', description: 'Buscar dados de pacientes' },
  'saude.paciente.cadastrar_dados_basicos': { name: 'Cadastrar Paciente', description: 'Cadastrar dados básicos do paciente' },
  'saude.prontuario.buscar': { name: 'Buscar Prontuário', description: 'Buscar prontuário médico' },
  'saude.prontuario.adicionar_registro': { name: 'Adicionar Registro', description: 'Adicionar registro ao prontuário (anamnese, prescrição, etc)' },
  'saude.triagem.gravar': { name: 'Gravar Triagem', description: 'Gravar dados de triagem no prontuário do paciente' },
  'saude.exames.buscar': { name: 'Buscar Exames', description: 'Buscar resultados de exames' },
};

function actionIdToLabel(id: string): { name: string; description: string } {
  const known = ACTION_LABELS[id];
  if (known) return known;
  const parts = id.split('.').slice(1);
  const name = parts.map((p) => p.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())).join(' / ');
  return { name, description: `Ação: ${id}` };
}

const VERTICAL_LABELS: Record<string, string> = {
  saude: 'Saúde',
  contabilidade: 'Contabilidade',
  juridico: 'Jurídico',
};

// Provider Logo Component
const ProviderLogo = ({ providerKey, className = "h-6 w-6" }: { providerKey: string; className?: string }) => {
  const normalizedKey = providerKey.toLowerCase();
  const sizeMatch = className.match(/h-(\d+)/);
  const size = sizeMatch ? parseInt(sizeMatch[1]) * 4 : 24;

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
        alt="Llama"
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
    if (modelName === 'gemini-3-flash-preview') {
      return 'Gemini 3 Flash (Preview)';
    }
    return modelName.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }
  return modelId;
}

interface ClinicalAgentFormProps {
  mode?: 'create' | 'edit';
  agentId?: string;
  initialAgent?: {
    id: string;
    name: string;
    description?: string;
    instruction?: string;
    model: string;
    tools?: string[];
    use_file_search?: boolean;
    icon?: string | null;
    categories?: { id: number }[];
    allowed_roles?: string[];
    organization_id?: string;
    branch_id?: string;
    vertical?: string;
  };
}

export function ClinicalAgentForm({ mode = 'create', agentId, initialAgent }: ClinicalAgentFormProps) {
  const router = useRouter();
  const { theme, systemTheme } = useTheme();
  const clinicalNav = useContext(ClinicalAgentNavContext);
  const [mounted, setMounted] = useState(false);
  const [activePanel, setActivePanel] = useState<WorkflowPanelId | null>('details');
  const [loading, setLoading] = useState(false);
  const [loadingModels, setLoadingModels] = useState(true);
  const [loadingOrg, setLoadingOrg] = useState(true);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);

  // Form state
  const [name, setName] = useState(initialAgent?.name ?? '');
  const [description, setDescription] = useState(initialAgent?.description ?? '');
  const [instruction, setInstruction] = useState(initialAgent?.instruction ?? '');
  const [model, setModel] = useState(initialAgent?.model ?? '');
  const [selectedTools, setSelectedTools] = useState<string[]>(initialAgent?.tools ?? []);
  const [useFileSearch, setUseFileSearch] = useState(initialAgent?.use_file_search ?? false);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>(
    initialAgent?.categories?.map((c) => c.id) ?? []
  );
  const [selectedIcon, setSelectedIcon] = useState<string | null>(initialAgent?.icon ?? null);
  const [selectedRoles, setSelectedRoles] = useState<string[]>(initialAgent?.allowed_roles ?? []);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(initialAgent?.branch_id ?? null);
  const [verticalTools, setVerticalTools] = useState<Array<{ id: string; name: string; description: string }>>([]);
  const [loadingVerticalTools, setLoadingVerticalTools] = useState(false);
  const [toolsSearchQuery, setToolsSearchQuery] = useState('');
  const [modelsSearchQuery, setModelsSearchQuery] = useState('');

  // Agent type selection (create only): null = show type step, set = show canvas
  const [selectedAgentType, setSelectedAgentType] = useState<string | null>(mode === 'edit' ? (initialAgent as { agent_type?: string } | undefined)?.agent_type ?? 'llm' : null);
  const [agentTypes, setAgentTypes] = useState<AgentTypeOption[]>([]);
  const [loadingAgentTypes, setLoadingAgentTypes] = useState(false);

  // Workflow agents (sequential / loop / parallel)
  const [selectedWorkflowAgents, setSelectedWorkflowAgents] = useState<string[]>([]);
  const [selectedLoopAgents, setSelectedLoopAgents] = useState<string[]>([]);
  const [userAgents, setUserAgents] = useState<Array<{ id: string; name: string; description?: string; agent_type?: string }>>([]);
  const [loadingUserAgents, setLoadingUserAgents] = useState(false);
  const [workflowAgentsSearchQuery, setWorkflowAgentsSearchQuery] = useState('');
  const [loopCondition, setLoopCondition] = useState('');
  const [maxIterations, setMaxIterations] = useState('5');

  useEffect(() => {
    setMounted(true);
  }, []);

  // Load agent types (create flow)
  useEffect(() => {
    if (mode !== 'create' || !getToken()) return;
    const load = async () => {
      try {
        setLoadingAgentTypes(true);
        const res = await apiClient.get<AgentTypesResponse>('/api/agents/types', false);
        if (res?.types?.length) setAgentTypes(res.types);
      } catch {
        toast.error('Falha ao carregar tipos de agente.');
      } finally {
        setLoadingAgentTypes(false);
      }
    };
    load();
  }, [mode]);

  const isWorkflowType = selectedAgentType === 'sequential' || selectedAgentType === 'loop' || selectedAgentType === 'parallel';

  // Load user LLM agents when type is sequential/loop/parallel (for workflow selection)
  useEffect(() => {
    if (!isWorkflowType || !getToken()) {
      setUserAgents([]);
      return;
    }
    const load = async () => {
      try {
        setLoadingUserAgents(true);
        const res = await apiClient.get<{ items?: Array<{ id: string; name: string; description?: string; agent_type?: string }> }>('/api/agents?limit=100', true);
        const list = res?.items ?? [];
        setUserAgents(list.filter((a) => a.agent_type === 'llm'));
      } catch {
        toast.error('Falha ao carregar agentes.');
        setUserAgents([]);
      } finally {
        setLoadingUserAgents(false);
      }
    };
    load();
  }, [isWorkflowType]);

  // Quando o tipo é workflow, garantir que o painel ativo esteja na ordem correta (details, workflow, permissions, review)
  useEffect(() => {
    if (!isWorkflowType || !activePanel) return;
    const order = getWorkflowPanelOrder(selectedAgentType);
    if (!order.includes(activePanel)) setActivePanel('details');
  }, [isWorkflowType, selectedAgentType, activePanel]);

  // Load organization data
  useEffect(() => {
    const loadOrganization = async () => {
      if (!getToken()) return;

      try {
        setLoadingOrg(true);
        const orgData = await apiClient.getMyOrganization();
        if (orgData) {
          setOrganization({
            id: orgData.id,
            name: orgData.name,
            vertical: (orgData as { vertical?: string | null }).vertical ?? undefined,
          });
          setBranches(orgData.branches || []);
        }
      } catch (error) {
        toast.error('Erro ao carregar dados da organização.');
      } finally {
        setLoadingOrg(false);
      }
    };

    loadOrganization();
  }, []);

  // Load available tools only when organization has a vertical defined (no default)
  useEffect(() => {
    if (!organization?.vertical || !getToken()) {
      setVerticalTools([]);
      return;
    }
    const loadTools = async () => {
      try {
        setLoadingVerticalTools(true);
        const res = await apiClient.getAvailableActions(organization.vertical!);
        const actions = res?.actions ?? [];
        setVerticalTools(
          actions.map((id) => {
            const { name, description } = actionIdToLabel(id);
            return { id, name, description };
          })
        );
      } catch (e) {
        console.error('Error loading tools for vertical:', e);
        setVerticalTools([]);
      } finally {
        setLoadingVerticalTools(false);
      }
    };
    loadTools();
  }, [organization?.id, organization?.vertical]);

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
      } catch (error) {
        toast.error('Falha ao carregar modelos.');
      } finally {
        setLoadingModels(false);
      }
    };

    loadModels();
  }, []);

  const isGeminiModel = model.startsWith('gemini/');
  const canUseFileSearch = isGeminiModel;

  useEffect(() => {
    if (useFileSearch && !canUseFileSearch) {
      setUseFileSearch(false);
    }
  }, [model, canUseFileSearch, useFileSearch]);

  useEffect(() => {
    if (!clinicalNav) return;
    clinicalNav.setTitle(name.trim() || null);
    return () => clinicalNav.setTitle(null);
  }, [name, clinicalNav]);

  const isRevisarEnabled = isWorkflowType
    ? !!name.trim() &&
      selectedCategoryIds.length > 0 &&
      selectedRoles.length > 0 &&
      (selectedAgentType === 'sequential' || selectedAgentType === 'parallel' ? selectedWorkflowAgents.length >= 2 : selectedLoopAgents.length >= 1)
    : !!name.trim() &&
      instruction.trim().length >= MIN_INSTRUCTION_LENGTH &&
      selectedCategoryIds.length > 0 &&
      !!model &&
      selectedRoles.length > 0;

  const isStepComplete = useCallback((panelId: WorkflowPanelId): boolean => {
    switch (panelId) {
      case 'details':
        if (isWorkflowType) return !!name.trim() && selectedCategoryIds.length > 0;
        return !!name.trim() && instruction.trim().length >= MIN_INSTRUCTION_LENGTH && selectedCategoryIds.length > 0;
      case 'model':
        return !!model;
      case 'tools':
        return selectedTools.length > 0;
      case 'rag':
        return true;
      case 'workflow':
        if (selectedAgentType === 'sequential' || selectedAgentType === 'parallel') return selectedWorkflowAgents.length >= 2;
        if (selectedAgentType === 'loop') return selectedLoopAgents.length >= 1;
        return true;
      case 'permissions':
        return selectedRoles.length > 0;
      case 'review':
        return isRevisarEnabled;
      default:
        return false;
    }
  }, [name, instruction, selectedCategoryIds, model, selectedTools, selectedRoles, isRevisarEnabled, selectedAgentType, selectedWorkflowAgents.length, selectedLoopAgents.length, isWorkflowType]);

  const completedSteps = useMemo(() => {
    const set = new Set<WorkflowPanelId>();
    getWorkflowPanelOrder(selectedAgentType).forEach((id) => {
      if (isStepComplete(id)) set.add(id);
    });
    return set;
  }, [isStepComplete, selectedAgentType]);

  /** Ferramentas e RAG são opcionais: sempre pode avançar; o check no nó só aparece quando preenchido. */
  const canAdvanceFrom = useCallback((panelId: WorkflowPanelId): boolean => {
    if (panelId === 'tools' || panelId === 'rag') return true;
    return isStepComplete(panelId);
  }, [isStepComplete]);

  const handleWorkflowAgentToggle = (agentId: string) => {
    if (selectedAgentType === 'loop') {
      setSelectedLoopAgents((prev) =>
        prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]
      );
    } else {
      setSelectedWorkflowAgents((prev) =>
        prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]
      );
    }
  };

  useEffect(() => {
    if (!clinicalNav?.setNavActions) return;
    clinicalNav.setNavActions({
      onBack: () => router.back(),
      onRevisar: () => setActivePanel('review'),
      isRevisarDisabled: !isRevisarEnabled,
    });
    return () => clinicalNav.setNavActions(null);
  }, [clinicalNav, router, isRevisarEnabled]);

  const handleToolToggle = (toolId: string) => {
    setSelectedTools((prev) =>
      prev.includes(toolId)
        ? prev.filter((t) => t !== toolId)
        : [...prev, toolId]
    );
  };

  const filteredTools = useMemo(() => {
    if (!toolsSearchQuery.trim()) return verticalTools;
    const q = toolsSearchQuery.trim().toLowerCase();
    return verticalTools.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
    );
  }, [verticalTools, toolsSearchQuery]);

  const filteredModels = useMemo(() => {
    if (!modelsSearchQuery.trim()) return models;
    const q = modelsSearchQuery.trim().toLowerCase();
    return models.filter(
      (m) =>
        formatModelName(m.id).toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q)
    );
  }, [models, modelsSearchQuery]);

  const filteredWorkflowAgents = useMemo(() => {
    if (!workflowAgentsSearchQuery.trim()) return userAgents;
    const q = workflowAgentsSearchQuery.trim().toLowerCase();
    return userAgents.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        (a.description ?? '').toLowerCase().includes(q) ||
        (a.agent_type ?? '').toLowerCase().includes(q)
    );
  }, [userAgents, workflowAgentsSearchQuery]);

  const handleSelectAllTools = () => {
    const allFilteredSelected = filteredTools.every((t) => selectedTools.includes(t.id));
    if (allFilteredSelected) {
      setSelectedTools((prev) => prev.filter((id) => !filteredTools.some((t) => t.id === id)));
    } else {
      setSelectedTools((prev) => {
        const next = new Set(prev);
        filteredTools.forEach((t) => next.add(t.id));
        return Array.from(next);
      });
    }
  };

  const handleRoleToggle = (roleId: string) => {
    setSelectedRoles((prev) =>
      prev.includes(roleId)
        ? prev.filter((r) => r !== roleId)
        : [...prev, roleId]
    );
  };

  const validateStep0 = () => {
    if (!name.trim()) {
      toast.error('Nome é obrigatório');
      return false;
    }
    if (selectedCategoryIds.length === 0) {
      toast.error('Selecione pelo menos uma categoria');
      return false;
    }
    if (!isWorkflowType && instruction.trim().length < MIN_INSTRUCTION_LENGTH) {
      toast.error(`A instrução do sistema deve ter no mínimo ${MIN_INSTRUCTION_LENGTH} caracteres.`);
      return false;
    }
    return true;
  };

  const validateStep1 = () => {
    if (isWorkflowType) return true;
    if (!model) {
      toast.error('Modelo é obrigatório');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (selectedRoles.length === 0) {
      toast.error('Selecione pelo menos um papel autorizado');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!organization) {
      toast.error('Organização não encontrada');
      return;
    }
    if (!organization.vertical) {
      toast.error('Defina o vertical da organização em Editar Organização para criar agentes.');
      return;
    }

    if (!validateStep0() || !validateStep1() || !validateStep2()) {
      return;
    }
    if (selectedAgentType === 'sequential' || selectedAgentType === 'parallel') {
      if (selectedWorkflowAgents.length < 2) {
        toast.error('Selecione pelo menos 2 agentes para o fluxo');
        return;
      }
    }
    if (selectedAgentType === 'loop') {
      if (selectedLoopAgents.length < 1) {
        toast.error('Selecione pelo menos 1 agente para o loop');
        return;
      }
    }

    try {
      setLoading(true);
      const agentData: any = {
        name: toTitleCase(name.trim()),
        description: description.trim() || undefined,
        icon: selectedIcon || undefined,
        category_ids: selectedCategoryIds,
        vertical: organization.vertical,
        organization_id: organization.id,
        branch_id: selectedBranchId || undefined,
        allowed_roles: selectedRoles,
      };

      if (isWorkflowType) {
        agentData.agent_type = selectedAgentType;
        agentData.workflow_config =
          selectedAgentType === 'loop'
            ? {
                sub_agents: selectedLoopAgents,
                ...(loopCondition.trim() && { condition: loopCondition.trim() }),
                max_iterations: Math.max(1, Math.min(100, parseInt(maxIterations, 10) || 5)),
              }
            : { agents: selectedWorkflowAgents };
      } else {
        agentData.instruction = instruction.trim();
        agentData.model = model;
        agentData.tools = selectedTools.length > 0 ? selectedTools : undefined;
        agentData.use_file_search = useFileSearch;
      }

      if (mode === 'edit' && agentId) {
        await apiClient.put(`/api/agents/${agentId}`, agentData);
        toast.success('Agente atualizado com sucesso!');
      } else {
        agentData.agent_type = agentData.agent_type ?? selectedAgentType ?? 'llm';
        agentData.is_favorite = false;
        agentData.is_public = false;
        await apiClient.post('/api/agents', agentData);
        toast.success('Agente criado com sucesso!');
      }
      router.push('/dashboard/clinical-agents');
    } catch (error: any) {
      toast.error(error.message || 'Falha ao criar agente.');
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) {
    return null;
  }

  if (loadingOrg) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-zinc-500 dark:border-zinc-400"></div>
      </div>
    );
  }

  if (!organization) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <SparklesIcon className="h-16 w-16 text-zinc-500 dark:text-zinc-400 mb-4" />
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white mb-2">Organização não encontrada</h1>
        <p className="text-zinc-600 dark:text-zinc-400 text-center mb-6">
          Você precisa ter uma organização cadastrada para criar agentes.
        </p>
        <Button onClick={() => router.push('/dashboard')}>
          Voltar ao Dashboard
        </Button>
      </div>
    );
  }

  if (branches.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <SparklesIcon className="h-16 w-16 text-zinc-500 dark:text-zinc-400 mb-4" />
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white mb-2">Nenhuma unidade cadastrada</h1>
        <p className="text-zinc-600 dark:text-zinc-400 text-center mb-6">
          Cadastre ao menos uma unidade da organização para poder criar agentes.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button variant="outline" onClick={() => router.push('/dashboard')}>
            Voltar ao Dashboard
          </Button>
          <Button onClick={() => router.push('/dashboard/organization/edit')}>
            Ir para Organização
          </Button>
        </div>
      </div>
    );
  }

  // Step 0: Choose agent type (create only)
  if (mode === 'create' && selectedAgentType === null) {
    const typesToShow = agentTypes.length > 0 ? agentTypes : [
      { id: 'llm', name: 'LLM Agent', description: 'Utiliza modelos de linguagem para entender linguagem natural, raciocinar e gerar respostas. Ideal para triagem, anamnese e suporte clínico.', icon: 'sparkles', features: ['reasoning', 'generation', 'tool_use'] },
      { id: 'sequential', name: 'Sequential Workflow', description: 'Execução de agentes em sequência predefinida. Perfeito para protocolos em etapas (triagem → anamnese → conduta).', icon: 'arrow-right', features: ['deterministic', 'structured', 'orchestration'] },
      { id: 'loop', name: 'Loop Workflow', description: 'Executa um agente repetidamente até uma condição. Útil para refinamento iterativo de anamnese ou coleta de dados.', icon: 'arrow-path', features: ['iterative', 'conditional', 'refinement'] },
      { id: 'parallel', name: 'Parallel Workflow', description: 'Executa múltiplos agentes em paralelo e combina resultados. Ideal para análises multi-perspectiva ou múltiplos prontuários.', icon: 'squares', features: ['concurrent', 'fast', 'multi_perspective'] },
      { id: 'custom', name: 'Custom Agent', description: 'Lógica única com código personalizado. Flexibilidade total para integrações e fluxos de controle específicos.', icon: 'code', features: ['flexible', 'custom_logic', 'specialized'] },
    ] as AgentTypeOption[];
    return (
      <div className="w-full h-full flex flex-col bg-zinc-50 dark:bg-zinc-950 min-h-0 min-w-0 overflow-y-auto overflow-x-auto">
        <div className="flex-1 w-full min-w-0 max-w-full px-6 sm:px-8 md:px-10 lg:px-12 pr-8 sm:pr-10 md:pr-12 lg:pr-16 py-8 sm:py-12 box-border">
          <div className="space-y-2 mb-8">
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans">Tipo de Agente</h1>
            <p className="text-zinc-500 dark:text-zinc-400 font-medium text-sm sm:text-base">
              Escolha o tipo que melhor se encaixa no objetivo do agente. Você configurará os detalhes na próxima etapa.
            </p>
          </div>
          {loadingAgentTypes ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 min-w-0">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-32 rounded-2xl bg-zinc-200/80 dark:bg-zinc-800/80 animate-pulse min-w-0" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 min-w-0">
              {typesToShow.map((type) => {
                const Icon = getAgentTypeIcon(type.icon, type.id);
                const whenToUse = CLINICAL_WHEN_TO_USE[type.id];
                return (
                  <motion.button
                    key={type.id}
                    type="button"
                    onClick={() => setSelectedAgentType(type.id)}
                    className={cn(
                      'relative p-5 sm:p-6 rounded-2xl border-2 text-left transition-all duration-200 w-full min-w-0',
                      'border-zinc-200 dark:border-zinc-800 hover:border-violet-400 dark:hover:border-violet-500 hover:bg-violet-50/50 dark:hover:bg-violet-950/20 bg-white dark:bg-zinc-900'
                    )}
                    whileHover={{ scale: 1.005 }}
                    whileTap={{ scale: 0.995 }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-xl shrink-0 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <h3 className="font-bold text-base sm:text-lg text-zinc-900 dark:text-zinc-100">
                            {type.name}
                          </h3>
                          <span className="shrink-0 text-zinc-400 dark:text-zinc-500">
                            <ChevronRightIcon className="h-5 w-5" aria-hidden />
                          </span>
                        </div>
                        <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mb-2">
                          {type.description}
                        </p>
                        {whenToUse && (
                          <p className="text-xs text-zinc-500 dark:text-zinc-500 mb-3 flex items-start gap-1.5">
                            <span className="font-semibold text-zinc-700 dark:text-zinc-300 shrink-0">Quando usar:</span>
                            <span>{whenToUse}</span>
                          </p>
                        )}
                        <div className="flex flex-wrap gap-1.5">
                          {(type.features || []).map((f) => (
                            <Badge
                              key={f}
                              variant="secondary"
                              className="text-[10px] px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                            >
                              {f}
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
          {!loadingAgentTypes && typesToShow.length > 0 && (
            <div className="mt-8 flex justify-start">
              <Button
                variant="outline"
                onClick={() => router.push('/dashboard/clinical-agents')}
                className="rounded-xl border-zinc-200 dark:border-zinc-700"
              >
                Cancelar
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-zinc-50 dark:bg-zinc-950 min-h-0">
      {/* Canvas: full height and width */}
      <div className="flex-1 min-h-0 w-full relative">
        <div
          className="absolute inset-0 min-w-0 cursor-default z-0"
          onClick={() => setActivePanel(null)}
          role="presentation"
        >
          <AgentWorkflowCanvas
            activePanel={activePanel}
            onSelectNode={setActivePanel}
            agentName={name}
            modelLabel={model ? formatModelName(model) : undefined}
            toolsCount={selectedTools.length}
            useFileSearch={useFileSearch}
            completedSteps={completedSteps}
            panelOrder={getWorkflowPanelOrder(selectedAgentType)}
            workflowType={isWorkflowType ? (selectedAgentType as WorkflowType) : null}
            mainWorkflowAgentName={isWorkflowType ? name.trim() || undefined : undefined}
            workflowAgents={
              selectedAgentType === 'loop'
                ? selectedLoopAgents
                    .map((id) => userAgents.find((a) => a.id === id))
                    .filter(Boolean) as WorkflowAgentItem[]
                : (selectedAgentType === 'sequential' || selectedAgentType === 'parallel'
                    ? selectedWorkflowAgents
                        .map((id) => userAgents.find((a) => a.id === id))
                        .filter(Boolean) as WorkflowAgentItem[]
                    : [])
            }
          />
        </div>

        {activePanel !== null && (
        <div
          className="fixed top-[80px] md:top-[88px] right-0 bottom-0 w-full lg:w-[420px] lg:min-w-[420px] border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl flex flex-col overflow-hidden z-10"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-label="Configuração do agente"
        >
          <Card className="border-0 shadow-none rounded-none flex flex-col flex-1 min-h-0">
              <CardContent className="p-0 flex flex-col flex-1 min-h-0">
                <header className="shrink-0 px-4 sm:px-6 py-5 border-b border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/80 flex flex-col justify-center items-start min-h-[4.5rem]">
                  <h2 className="text-base font-semibold text-zinc-900 dark:text-white truncate w-full text-left">
                    {activePanel !== null ? PANEL_TITLES[activePanel] : ''}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2 w-full text-left">
                    {activePanel === 'tools' && organization?.vertical
                      ? `Selecione as ferramentas da vertical ${VERTICAL_LABELS[organization.vertical] ?? organization.vertical}`
                      : activePanel === 'tools'
                        ? 'Defina o vertical da organização (Editar Organização) para listar ferramentas.'
                        : activePanel === 'details' && isWorkflowType
                          ? 'Nome, descrição e categorias do agente orquestrador'
                          : activePanel !== null
                            ? PANEL_SUBTITLES[activePanel]
                            : ''}
                  </p>
                </header>
                <div className="p-4 sm:p-6 md:p-6 flex-1 min-h-0 overflow-y-auto">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activePanel}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                      className="min-h-[200px]"
                    >
                      {/* Panel: Details (ex-Step 0) */}
                      {activePanel === 'details' && (
                    <div className="space-y-4 sm:space-y-6 md:space-y-8">
                      <div className="space-y-4 sm:space-y-6">
                        <div className="space-y-2 sm:space-y-3">
                          <Label htmlFor="name" className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
                            Nome do Agente <span className="text-zinc-500 dark:text-zinc-400">*</span>
                          </Label>
                          <Input
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            onBlur={(e) => {
                              const v = e.target.value.trim();
                              if (v) setName(toTitleCase(v));
                            }}
                            placeholder="Ex: Assistente de Triagem"
                            className="h-11 sm:h-12 text-sm sm:text-base bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800"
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
                            className="h-11 sm:h-12 text-sm sm:text-base bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800"
                          />
                        </div>

                        {/* Ícone e Categorias: um abaixo do outro */}
                        <div className="flex flex-col gap-4 sm:gap-6">
                          <IconPicker
                            selectedIcon={selectedIcon}
                            onIconSelect={setSelectedIcon}
                          />
                          <CategorySelector
                            selectedCategoryIds={selectedCategoryIds}
                            onCategoryChange={setSelectedCategoryIds}
                            vertical={organization?.vertical ?? undefined}
                          />
                        </div>

                        {isWorkflowType ? (
                          <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/50 p-4">
                            <p className="text-sm text-zinc-600 dark:text-zinc-400">
                              Este agente é um <strong>fluxo {selectedAgentType === 'sequential' ? 'sequencial' : selectedAgentType === 'parallel' ? 'paralelo' : 'em loop'}</strong>. Na próxima etapa você seleciona os agentes LLM que serão executados neste fluxo. Não é necessário definir prompt nem modelo aqui.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-2 sm:space-y-3">
                            <Label htmlFor="instruction" className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
                              Instrução do Sistema (Prompt) <span className="text-zinc-500 dark:text-zinc-400">*</span>
                            </Label>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                              Mínimo de {MIN_INSTRUCTION_LENGTH} caracteres.
                            </p>
                            <div className="relative">
                              <Textarea
                                id="instruction"
                                value={instruction}
                                onChange={(e) => setInstruction(e.target.value)}
                                placeholder="Defina a personalidade, objetivos e regras do seu agente..."
                                className="min-h-[180px] sm:min-h-[220px] p-3 sm:p-4 text-sm sm:text-base bg-zinc-100 dark:bg-zinc-900/90 border-0 rounded-lg font-mono resize-y focus-visible:ring-2 focus-visible:ring-zinc-300 dark:focus-visible:ring-zinc-600"
                              />
                              <div className={cn(
                                'absolute bottom-2 right-2 sm:bottom-3 sm:right-3 text-[10px] sm:text-xs bg-white/80 dark:bg-zinc-900/80 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md',
                                instruction.trim().length >= MIN_INSTRUCTION_LENGTH ? 'text-zinc-500' : 'text-amber-600 dark:text-amber-400'
                              )}>
                                {instruction.length} / {MIN_INSTRUCTION_LENGTH} caracteres
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    )}

                    {/* Panel: Model */}
                    {activePanel === 'model' && (
                    <div className="space-y-4 sm:space-y-6 md:space-y-8">
                      <div className="space-y-3 sm:space-y-4">
                        <div className="relative">
                          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 dark:text-zinc-500" />
                          <Input
                            type="search"
                            placeholder="Buscar por nome ou provedor..."
                            value={modelsSearchQuery}
                            onChange={(e) => setModelsSearchQuery(e.target.value)}
                            className="pl-9 bg-zinc-100 dark:bg-zinc-800/70 border-0 rounded-lg text-sm placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-300 dark:focus-visible:ring-zinc-600"
                          />
                        </div>

                        {loadingModels ? (
                          <div className="flex flex-col gap-1.5">
                            {[1, 2, 3, 4].map((i) => (
                              <div key={i} className="h-12 rounded-lg bg-zinc-100/80 dark:bg-zinc-800/80 animate-pulse" />
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col gap-1.5">
                            {filteredModels.length === 0 ? (
                              <p className="text-sm text-zinc-500 dark:text-zinc-400 py-4 text-center">
                                {modelsSearchQuery.trim() ? 'Nenhum modelo encontrado.' : 'Nenhum modelo disponível.'}
                              </p>
                            ) : (
                              filteredModels.map((m) => {
                                const providerKey = m.provider.toLowerCase();
                                const isSelected = model === m.id;
                                return (
                                  <motion.button
                                    key={m.id}
                                    type="button"
                                    onClick={() => setModel(m.id)}
                                    className={cn(
                                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all w-full border-0",
                                      isSelected
                                        ? 'bg-zinc-200/80 dark:bg-zinc-700/60'
                                        : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                                    )}
                                    whileTap={{ scale: 0.99 }}
                                  >
                                    <div className={cn(
                                      "p-1.5 rounded-md shrink-0",
                                      isSelected ? "bg-white dark:bg-zinc-800" : "bg-zinc-100 dark:bg-zinc-700/80"
                                    )}>
                                      <ProviderLogo providerKey={providerKey} className="h-4 w-4" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className={cn(
                                        "font-medium text-sm truncate",
                                        isSelected ? "text-zinc-900 dark:text-white" : "text-zinc-800 dark:text-zinc-200"
                                      )}>
                                        {formatModelName(m.id)}
                                      </p>
                                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate capitalize">
                                        {m.provider}
                                      </p>
                                    </div>
                                    {isSelected && <CheckIcon className="w-4 h-4 shrink-0 text-zinc-700 dark:text-zinc-300" />}
                                  </motion.button>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    )}

                    {/* Panel: Tools */}
                    {activePanel === 'tools' && (
                    <div className="space-y-4 sm:space-y-6 md:space-y-8">
                      <div className="space-y-4">
                        {loadingVerticalTools ? (
                          <div className="flex flex-col gap-3">
                            {[1, 2, 3, 4].map((i) => (
                              <div key={i} className="h-20 rounded-none bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                            ))}
                          </div>
                        ) : !organization?.vertical ? (
                          <div className="rounded-lg border-2 border-dashed border-zinc-200 dark:border-zinc-700 p-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
                            Nenhum vertical definido para a organização. Edite a organização e escolha um vertical para ver as ferramentas disponíveis.
                          </div>
                        ) : verticalTools.length === 0 ? (
                          <div className="rounded-lg border-2 border-dashed border-zinc-200 dark:border-zinc-700 p-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
                            Nenhuma ferramenta disponível para a vertical &quot;{VERTICAL_LABELS[organization.vertical] ?? organization.vertical}&quot;.
                          </div>
                        ) : (
                        <>
                          <div className="flex flex-col gap-3 items-start">
                            <div className="relative w-full">
                              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 dark:text-zinc-500" />
                              <Input
                                type="search"
                                placeholder="Buscar por nome ou descrição..."
                                value={toolsSearchQuery}
                                onChange={(e) => setToolsSearchQuery(e.target.value)}
                                className="pl-9 bg-zinc-100 dark:bg-zinc-800/70 border-0 rounded-lg text-sm placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-300 dark:focus-visible:ring-zinc-600 w-full"
                              />
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={handleSelectAllTools}
                              className="shrink-0 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 self-start"
                            >
                              <Squares2X2Icon className="h-4 w-4 mr-2" />
                              {filteredTools.every((t) => selectedTools.includes(t.id))
                                ? 'Desmarcar todas'
                                : 'Selecionar tudo'}
                            </Button>
                          </div>
                          {filteredTools.length === 0 ? (
                            <p className="text-sm text-zinc-500 dark:text-zinc-400 py-4 text-center">
                              Nenhuma ferramenta encontrada para &quot;{toolsSearchQuery}&quot;.
                            </p>
                          ) : (
                        <div className="flex flex-col gap-1.5">
                          {filteredTools.map((tool) => {
                            const isSelected = selectedTools.includes(tool.id);
                            return (
                              <motion.button
                                key={tool.id}
                                type="button"
                                onClick={() => handleToolToggle(tool.id)}
                                className={cn(
                                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all w-full border-0",
                                  isSelected
                                    ? 'bg-zinc-200/80 dark:bg-zinc-700/60'
                                    : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                                )}
                                whileTap={{ scale: 0.99 }}
                              >
                                <div className={cn(
                                  "p-1.5 rounded-md shrink-0",
                                  isSelected ? "bg-zinc-800 dark:bg-zinc-200" : "bg-zinc-100 dark:bg-zinc-700/80"
                                )}>
                                  <SparklesIcon className={cn(
                                    "h-4 w-4",
                                    isSelected ? "text-white dark:text-zinc-900" : "text-zinc-600 dark:text-zinc-400"
                                  )} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm text-zinc-900 dark:text-white truncate">{tool.name}</p>
                                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">{tool.description}</p>
                                </div>
                                {isSelected && <CheckIcon className="w-4 h-4 shrink-0 text-zinc-700 dark:text-zinc-300" />}
                              </motion.button>
                            );
                          })}
                        </div>
                          )}
                        </>
                        )}
                      </div>
                    </div>
                    )}

                    {/* Panel: Workflow agents (sequential / loop / parallel) */}
                    {activePanel === 'workflow' && !isWorkflowType && (
                    <div className="space-y-4 p-4">
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Selecione o tipo <strong>Sequential</strong>, <strong>Loop</strong> ou <strong>Parallel</strong> na primeira etapa para configurar os agentes do fluxo.
                      </p>
                    </div>
                    )}
                    {activePanel === 'workflow' && isWorkflowType && (
                    <div className="space-y-4 sm:space-y-6 md:space-y-8">
                      <div className="space-y-3">
                        {selectedAgentType === 'loop' && (
                          <div className="space-y-4 pb-4 border-b border-zinc-200 dark:border-zinc-700">
                            <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/50 p-3">
                              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                <strong>Quando o fluxo para:</strong> o ciclo se repete até atingir o <strong>máximo de iterações</strong> definido abaixo ou até que um dos agentes da sequência <strong>sinalize que está pronto</strong> (usando a ferramenta de parada). Por exemplo: um agente “Avaliador” pode ser instruído a encerrar o fluxo quando aprovar o resultado. Use o critério abaixo para anotar em qual situação o fluxo deve parar.
                              </p>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="loop-condition" className="text-sm font-semibold text-zinc-900 dark:text-white">
                                Critério de parada (dica para subagentes)
                              </Label>
                              <Input
                                id="loop-condition"
                                value={loopCondition}
                                onChange={(e) => setLoopCondition(e.target.value)}
                                placeholder="Ex.: Parar quando o avaliador aprovar o documento"
                                className="h-10 text-sm bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800"
                              />
                              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                Descreva em que situação o fluxo deve parar. Na instrução do agente que fará a avaliação, oriente-o a usar a ferramenta de parada quando esse critério for atendido.
                              </p>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="max-iterations" className="text-sm font-semibold text-zinc-900 dark:text-white">
                                Máximo de iterações
                              </Label>
                              <Input
                                id="max-iterations"
                                type="number"
                                min={1}
                                max={100}
                                value={maxIterations}
                                onChange={(e) => setMaxIterations(e.target.value)}
                                className="h-10 text-sm bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 w-24"
                              />
                              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                Número máximo de ciclos. O fluxo pode terminar antes se um agente sinalizar que o objetivo foi atingido.
                              </p>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between">
                          <Label className="text-base font-semibold text-zinc-900 dark:text-white">
                            Selecione os Agentes <span className="text-red-500">*</span>
                          </Label>
                          <Badge variant="outline" className="font-normal text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700">
                            {selectedAgentType === 'loop' ? selectedLoopAgents.length : selectedWorkflowAgents.length} selecionados
                          </Badge>
                        </div>
                        <p className="text-sm text-zinc-600 dark:text-zinc-400">
                          {selectedAgentType === 'sequential'
                            ? 'Os agentes serão executados em sequência. Selecione pelo menos 2 agentes.'
                            : selectedAgentType === 'parallel'
                              ? 'Os agentes serão executados em paralelo. Selecione pelo menos 2 agentes.'
                              : 'Os agentes serão executados em sequência a cada iteração. Selecione pelo menos 1 agente (a parada é configurada acima).'}
                        </p>
                        {loadingUserAgents ? (
                          <div className="flex flex-col gap-2">
                            {[1, 2, 3, 4, 5].map((i) => (
                              <div key={i} className="h-16 rounded-lg bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                            ))}
                          </div>
                        ) : userAgents.length === 0 ? (
                          <div className="p-8 text-center border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg">
                            <p className="text-zinc-600 dark:text-zinc-400 mb-2">Nenhum agente disponível</p>
                            <p className="text-sm text-zinc-500 dark:text-zinc-500">Crie agentes do tipo LLM para usar no fluxo.</p>
                          </div>
                        ) : (
                          <>
                            <div className="relative">
                              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 dark:text-zinc-500" />
                              <Input
                                type="search"
                                placeholder="Buscar por nome ou descrição..."
                                value={workflowAgentsSearchQuery}
                                onChange={(e) => setWorkflowAgentsSearchQuery(e.target.value)}
                                className="pl-9 bg-zinc-100 dark:bg-zinc-800/70 border-0 rounded-lg text-sm placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-300 dark:focus-visible:ring-zinc-600"
                              />
                            </div>
                            <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                              {filteredWorkflowAgents.length === 0 ? (
                                <p className="text-sm text-zinc-500 dark:text-zinc-400 py-4 text-center">
                                  {workflowAgentsSearchQuery.trim() ? `Nenhum agente encontrado para "${workflowAgentsSearchQuery}"` : 'Nenhum agente disponível.'}
                                </p>
                              ) : (
                                <>
                                  {filteredWorkflowAgents.map((agent) => {
                                    const isSelected =
                                      selectedAgentType === 'loop'
                                        ? selectedLoopAgents.includes(agent.id)
                                        : selectedWorkflowAgents.includes(agent.id);
                                    const AgentIcon = getAgentTypeIcon(agentTypes.find((t) => t.id === agent.agent_type)?.icon ?? 'sparkles', agent.agent_type);
                                    return (
                                      <motion.button
                                        key={agent.id}
                                        type="button"
                                        onClick={() => handleWorkflowAgentToggle(agent.id)}
                                        className={cn(
                                          'relative px-2.5 py-2 rounded-lg border text-left transition-colors duration-150',
                                          isSelected
                                            ? 'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/30'
                                            : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                                        )}
                                      >
                                        <div className="flex items-start gap-2">
                                          <div
                                            className={cn(
                                              'p-1.5 rounded-md shrink-0',
                                              isSelected ? 'bg-blue-600 dark:bg-blue-500' : 'bg-zinc-100 dark:bg-zinc-800'
                                            )}
                                          >
                                            <AgentIcon
                                              className={cn(
                                                'h-3.5 w-3.5 block',
                                                isSelected ? 'text-white' : 'text-zinc-600 dark:text-zinc-400'
                                              )}
                                            />
                                          </div>
                                          <div className="flex-1 min-w-0 pr-0">
                                            <div className="flex items-center justify-between gap-2">
                                              <h4
                                                className={cn(
                                                  'font-medium text-sm truncate',
                                                  isSelected ? 'text-blue-700 dark:text-blue-300' : 'text-zinc-900 dark:text-zinc-100'
                                                )}
                                              >
                                                {agent.name}
                                              </h4>
                                              <div className="flex items-center gap-1.5 shrink-0">
                                                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 rounded">
                                                  {agentTypes.find((t) => t.id === agent.agent_type)?.name ?? agent.agent_type}
                                                </Badge>
                                                {isSelected && (
                                                  <span className="w-4 h-4 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center text-white" aria-hidden>
                                                    <CheckIcon className="w-2.5 h-2.5" />
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                            {agent.description && (
                                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-0.5">{agent.description}</p>
                                            )}
                                          </div>
                                        </div>
                                      </motion.button>
                                    );
                                  })}
                                </>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    )}

                    {/* Panel: RAG */}
                    {activePanel === 'rag' && (
                    <div className="space-y-4 sm:space-y-6 md:space-y-8">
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
                                <Badge className="bg-green-600 text-white">Ativado</Badge>
                              )}
                            </div>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400">
                              Permite que o agente acesse documentos enviados.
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
                                toast.error('RAG só está disponível para modelos Gemini');
                                return;
                              }
                              setUseFileSearch(checked);
                            }}
                            disabled={!canUseFileSearch}
                          />
                        </div>
                      </motion.div>
                    </div>
                    )}

                    {/* Panel: Permissions */}
                    {activePanel === 'permissions' && (
                    <div className="space-y-4 sm:space-y-6 md:space-y-8">
                      <div className="space-y-2 mb-4">
                        <h3 className="text-base font-semibold text-zinc-900 dark:text-white">Escolha quem pode acessar</h3>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">
                          Selecione os perfis de usuário que poderão utilizar este agente. Você pode marcar mais de um e alterar depois.
                        </p>
                      </div>
                      <div className="space-y-4">
                        <div className="flex flex-col gap-1.5">
                          {AVAILABLE_ROLES.map((role) => {
                            const isSelected = selectedRoles.includes(role.id);
                            return (
                              <motion.div
                                key={role.id}
                                role="button"
                                tabIndex={0}
                                onClick={() => handleRoleToggle(role.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handleRoleToggle(role.id);
                                  }
                                }}
                                className={cn(
                                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all cursor-pointer w-full border-0",
                                  isSelected
                                    ? 'bg-zinc-200/80 dark:bg-zinc-700/60'
                                    : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                                )}
                                whileTap={{ scale: 0.99 }}
                              >
                                <div
                                  className={cn(
                                    "h-4 w-4 shrink-0 rounded-sm border flex items-center justify-center transition-colors",
                                    isSelected
                                      ? "bg-zinc-700 dark:bg-zinc-300 border-zinc-700 dark:border-zinc-300"
                                      : "border-zinc-300 dark:border-zinc-600 bg-transparent"
                                  )}
                                  aria-hidden
                                >
                                  {isSelected && <CheckIcon className="h-2.5 w-2.5 text-white dark:text-zinc-900" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm text-zinc-900 dark:text-white">{role.name}</p>
                                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{role.description}</p>
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      </div>

                      {branches.length > 0 && (
                        <>
                          <Separator className="bg-zinc-200 dark:bg-zinc-800" />

                          <div className="space-y-4">
                            <div>
                              <Label className="text-lg font-semibold text-zinc-900 dark:text-white">
                                Restringir por Unidade (Opcional)
                              </Label>
                              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                                Deixe em branco para disponibilizar para toda a organização
                              </p>
                            </div>

                            <div className="flex flex-col gap-1.5">
                              <motion.button
                                type="button"
                                onClick={() => setSelectedBranchId(null)}
                                className={cn(
                                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all w-full border-0",
                                  !selectedBranchId
                                    ? 'bg-zinc-200/80 dark:bg-zinc-700/60'
                                    : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                                )}
                                whileTap={{ scale: 0.99 }}
                              >
                                <div className={cn(
                                  "h-4 w-4 shrink-0 rounded-sm border flex items-center justify-center transition-colors",
                                  !selectedBranchId
                                    ? "bg-zinc-700 dark:bg-zinc-300 border-zinc-700 dark:border-zinc-300"
                                    : "border-zinc-300 dark:border-zinc-600 bg-transparent"
                                )}>
                                  {!selectedBranchId && <CheckIcon className="h-2.5 w-2.5 text-white dark:text-zinc-900" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm text-zinc-900 dark:text-white">Toda Organização</p>
                                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">Disponível para todas as unidades</p>
                                </div>
                              </motion.button>

                              {branches.map((branch) => {
                                const isSelected = selectedBranchId === branch.id;
                                return (
                                  <motion.button
                                    key={branch.id}
                                    type="button"
                                    onClick={() => setSelectedBranchId(branch.id)}
                                    className={cn(
                                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all w-full border-0",
                                      isSelected
                                        ? 'bg-zinc-200/80 dark:bg-zinc-700/60'
                                        : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                                    )}
                                    whileTap={{ scale: 0.99 }}
                                  >
                                    <div className={cn(
                                      "h-4 w-4 shrink-0 rounded-sm border flex items-center justify-center transition-colors",
                                      isSelected
                                        ? "bg-zinc-700 dark:bg-zinc-300 border-zinc-700 dark:border-zinc-300"
                                        : "border-zinc-300 dark:border-zinc-600 bg-transparent"
                                    )}>
                                      {isSelected && <CheckIcon className="h-2.5 w-2.5 text-white dark:text-zinc-900" />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="font-medium text-sm text-zinc-900 dark:text-white">{branch.name}</p>
                                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">Apenas esta unidade</p>
                                    </div>
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                    )}

                    {/* Panel: Review - mesmo design das outras etapas (sem margens/bordas de destaque) */}
                    {activePanel === 'review' && (
                    <div className="space-y-6 md:space-y-8">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Nome</Label>
                        <p className="text-zinc-900 dark:text-white font-medium text-sm">{name}</p>
                        {description && (
                          <>
                            <Label className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mt-4 block">Descrição</Label>
                            <p className="text-zinc-600 dark:text-zinc-400 text-sm">{description}</p>
                          </>
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Badge className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-md px-2.5 py-1 text-xs">
                            {organization.vertical ? (VERTICAL_LABELS[organization.vertical] ?? organization.vertical) : 'Vertical não definido'}
                          </Badge>
                          <Badge variant="outline" className="rounded-md px-2.5 py-1 text-xs border-zinc-300 dark:border-zinc-600">{organization.name}</Badge>
                        </div>
                      </div>

                      {isWorkflowType && (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Tipo de fluxo</Label>
                          <p className="font-medium text-sm text-zinc-900 dark:text-white capitalize">
                            {selectedAgentType === 'sequential' ? 'Sequencial' : selectedAgentType === 'parallel' ? 'Paralelo' : 'Loop'}
                          </p>
                          <Label className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mt-3 block">Subagentes</Label>
                          <div className="flex flex-wrap gap-2 py-1">
                            {(selectedAgentType === 'loop' ? selectedLoopAgents : selectedWorkflowAgents).map((id) => {
                              const a = userAgents.find((u) => u.id === id);
                              return (
                                <Badge key={id} variant="secondary" className="rounded-md px-2.5 py-1 text-xs bg-violet-100 dark:bg-violet-900/40 text-violet-800 dark:text-violet-200 border-0">
                                  {a?.name ?? id}
                                </Badge>
                              );
                            })}
                          </div>
                          {selectedAgentType === 'loop' && (
                            <>
                              {loopCondition.trim() && (
                                <>
                                  <Label className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mt-3 block">Critério de parada</Label>
                                  <p className="text-sm text-zinc-700 dark:text-zinc-300 py-0.5">{loopCondition.trim()}</p>
                                </>
                              )}
                              <Label className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mt-3 block">Máx. iterações</Label>
                              <p className="text-sm text-zinc-700 dark:text-zinc-300 py-0.5">
                                {Math.max(1, Math.min(100, parseInt(maxIterations, 10) || 5))}
                              </p>
                            </>
                          )}
                        </div>
                      )}

                      {!isWorkflowType && (
                        <>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Modelo</Label>
                            <div className="flex items-center gap-3 py-1.5">
                              <ProviderLogo providerKey={model.split('/')[0]} className="w-5 h-5 shrink-0" />
                              <span className="font-medium text-sm text-zinc-900 dark:text-white">{formatModelName(model)}</span>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Ferramentas</Label>
                            <div className="flex flex-wrap gap-2 py-1">
                              {selectedTools.length > 0 ? (
                                selectedTools.map(toolId => {
                                  const tool = verticalTools.find(t => t.id === toolId);
                                  return (
                                    <Badge key={toolId} variant="secondary" className="rounded-md px-2.5 py-1 text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-0">
                                      {tool?.name ?? actionIdToLabel(toolId).name}
                                    </Badge>
                                  );
                                })
                              ) : (
                                <span className="text-sm text-zinc-500 dark:text-zinc-400">Nenhuma ferramenta selecionada</span>
                              )}
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">RAG</Label>
                            <div className="py-1">
                              <Badge variant={useFileSearch ? "default" : "secondary"} className={cn(
                                "rounded px-1.5 py-0.5 text-[10px] border-0 inline-block mt-0.5",
                                useFileSearch && "bg-green-600 text-white"
                              )}>
                                {useFileSearch ? 'Habilitado' : 'Desabilitado'}
                              </Badge>
                            </div>
                          </div>
                        </>
                      )}

                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Papéis Autorizados</Label>
                        <div className="flex flex-wrap gap-2 py-1">
                          {selectedRoles.map(roleId => {
                            const role = AVAILABLE_ROLES.find(r => r.id === roleId);
                            return (
                              <Badge key={roleId} variant="secondary" className="rounded-md px-2.5 py-1 text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-0">
                                {role?.name || roleId}
                              </Badge>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Escopo</Label>
                        <p className="text-zinc-700 dark:text-zinc-300 text-sm py-1">
                          {selectedBranchId
                            ? branches.find(b => b.id === selectedBranchId)?.name || 'Unidade específica'
                            : 'Toda a organização'}
                        </p>
                      </div>

                      {!isWorkflowType && (
                        <div className="space-y-2 sm:space-y-3">
                          <Label className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">Instrução do Sistema (Prompt)</Label>
                          <Textarea
                            readOnly
                            value={instruction || ''}
                            placeholder="Nenhuma instrução"
                            className="min-h-[180px] sm:min-h-[220px] p-3 sm:p-4 text-sm sm:text-base bg-zinc-100 dark:bg-zinc-900/90 border-0 rounded-lg font-mono resize-y cursor-default text-zinc-700 dark:text-zinc-300 leading-relaxed focus-visible:ring-0 focus-visible:ring-offset-0"
                            rows={10}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

                {/* Footer: Avançar for all steps except review; Review shows Criar/Salvar */}
                <div className="shrink-0 bg-zinc-50 dark:bg-zinc-900/50 px-4 sm:px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 flex justify-end">
                  {activePanel === 'review' ? (
                    <Button
                      type="button"
                      onClick={handleSubmit}
                      disabled={loading || !isRevisarEnabled}
                      className="min-w-[160px] bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 shadow-lg disabled:opacity-50 disabled:pointer-events-none"
                    >
                      {loading ? (
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>{mode === 'edit' ? 'Salvando...' : 'Criando...'}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <RocketLaunchIcon className="w-4 h-4" />
                          <span>{mode === 'edit' ? 'Salvar Alterações' : 'Criar Agente'}</span>
                        </div>
                      )}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={() => {
                        const next = getNextPanel(activePanel, selectedAgentType);
                        if (next) setActivePanel(next);
                      }}
                      disabled={!canAdvanceFrom(activePanel)}
                      className="min-w-[120px] bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 rounded-xl disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
                    >
                      <span>Avançar</span>
                      <ChevronRightIcon className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
        </div>
        )}
      </div>
    </div>
  );
}

export default function CreateClinicalAgentPage() {
  return <ClinicalAgentForm mode="create" />;
}
