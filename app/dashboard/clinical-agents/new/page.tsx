'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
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
  ArrowLeftIcon,
  CheckIcon,
  SparklesIcon,
  CpuChipIcon,
  RocketLaunchIcon,
  UserGroupIcon,
  ShieldCheckIcon,
  MagnifyingGlassIcon,
  Squares2X2Icon,
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import CategorySelector from '@/components/dashboard/agents/CategorySelector';
import IconPicker from '@/components/dashboard/agents/IconPicker';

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

const steps = [
  { id: 0, title: 'Detalhes', description: 'Informações básicas', icon: SparklesIcon },
  { id: 1, title: 'Configuração', description: 'Modelo e ferramentas', icon: CpuChipIcon },
  { id: 2, title: 'Permissões', description: 'Controle de acesso', icon: ShieldCheckIcon },
  { id: 3, title: 'Revisão', description: 'Confirmação final', icon: RocketLaunchIcon },
];

function CustomSteps({ activeStep }: { activeStep: number }) {
  return (
    <div className="w-full max-w-3xl mx-auto mb-4 sm:mb-6 md:mb-8 pb-6 sm:pb-8 md:pb-10">
      <div className="relative flex justify-between items-center px-2 sm:px-0">
        <div className="absolute top-1/2 left-0 w-full h-0.5 sm:h-1 bg-zinc-200 dark:bg-zinc-800 -translate-y-1/2 rounded-full z-0" />
        <motion.div
          className="absolute top-1/2 left-0 h-0.5 sm:h-1 bg-zinc-900 dark:bg-white -translate-y-1/2 rounded-full z-0"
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
                    ? 'bg-white dark:bg-zinc-950 border-zinc-900 dark:border-white scale-105 sm:scale-110'
                    : 'bg-white dark:bg-zinc-950 border-zinc-300 dark:border-zinc-700'
                )}
                whileHover={{ scale: 1.1 }}
              >
                {isActive && !isCurrent ? (
                  <CheckIcon className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-zinc-900 dark:text-white" />
                ) : (
                  <Icon className={cn(
                    "w-4 h-4 sm:w-5 sm:h-5",
                    isActive ? "text-zinc-900 dark:text-white" : "text-zinc-400 dark:text-zinc-600"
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
  const [mounted, setMounted] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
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

  useEffect(() => {
    setMounted(true);
  }, []);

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
        if (allModels.length > 0 && mode === 'create') {
          setModel(allModels[0].id);
        }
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
    if (!instruction.trim()) {
      toast.error('Instrução é obrigatória');
      return false;
    }
    return true;
  };

  const validateStep1 = () => {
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

  const handleNext = () => {
    if (activeStep === 0) {
      if (validateStep0()) setActiveStep(activeStep + 1);
    } else if (activeStep === 1) {
      if (validateStep1()) setActiveStep(activeStep + 1);
    } else if (activeStep === 2) {
      if (validateStep2()) setActiveStep(activeStep + 1);
    }
  };

  const handleBack = () => {
    if (activeStep > 0) {
      setActiveStep(activeStep - 1);
    }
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

    try {
      setLoading(true);
      const agentData: any = {
        name: name.trim(),
        description: description.trim() || undefined,
        instruction: instruction.trim(),
        model: model,
        tools: selectedTools.length > 0 ? selectedTools : undefined,
        use_file_search: useFileSearch,
        icon: selectedIcon || undefined,
        category_ids: selectedCategoryIds,
        vertical: organization.vertical,
        organization_id: organization.id,
        branch_id: selectedBranchId || undefined,
        allowed_roles: selectedRoles,
      };

      if (mode === 'edit' && agentId) {
        await apiClient.put(`/api/agents/${agentId}`, agentData);
        toast.success('Agente atualizado com sucesso!');
      } else {
        agentData.agent_type = 'llm';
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

  return (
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
              {mode === 'edit' ? 'Editar Agente Clínico' : 'Criar Agente Clínico'}
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-zinc-600 dark:text-zinc-400 mt-1">
              {mode === 'edit'
                ? 'Atualize as configurações do agente de IA da sua organização'
                : 'Configure um agente de IA especializado para sua organização de saúde'}
            </p>
          </div>
        </div>

        {/* Organization Badge */}
        <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-4 py-2">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Organização: {organization.name}
          </span>
          <Badge className="ml-auto bg-zinc-900 dark:bg-white text-white dark:text-zinc-900">
            {organization.vertical ? (VERTICAL_LABELS[organization.vertical] ?? organization.vertical) : 'Vertical não definido'}
          </Badge>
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
                  {/* Step 0: Basic Information */}
                  {activeStep === 0 && (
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

                        {/* Ícone e Categorias: mesmo padrão de /agents/new */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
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

                        <div className="space-y-2 sm:space-y-3">
                          <Label htmlFor="instruction" className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
                            Instrução do Sistema (Prompt) <span className="text-zinc-500 dark:text-zinc-400">*</span>
                          </Label>
                          <div className="relative">
                            <Textarea
                              id="instruction"
                              value={instruction}
                              onChange={(e) => setInstruction(e.target.value)}
                              placeholder="Defina a personalidade, objetivos e regras do seu agente..."
                              className="min-h-[180px] sm:min-h-[220px] p-3 sm:p-4 text-sm sm:text-base bg-zinc-50 dark:bg-zinc-950/50 border-zinc-200 dark:border-zinc-800 font-mono resize-y"
                            />
                            <div className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 text-[10px] sm:text-xs text-zinc-500 bg-white/80 dark:bg-zinc-900/80 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded">
                              {instruction.length} caracteres
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 1: Model and Tools */}
                  {activeStep === 1 && (
                    <div className="space-y-4 sm:space-y-6 md:space-y-8">
                      {/* Model Selection */}
                      <div className="space-y-3 sm:space-y-4">
                        <Label className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-white">Modelo de IA</Label>

                        {loadingModels ? (
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                            {[1, 2, 3, 4].map((i) => (
                              <div key={i} className="h-14 rounded-lg bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                            ))}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                            {models.map((m) => {
                              const providerKey = m.provider.toLowerCase();
                              const isSelected = model === m.id;
                              return (
                                <motion.button
                                  key={m.id}
                                  type="button"
                                  onClick={() => setModel(m.id)}
                                  className={cn(
                                    "flex items-center gap-2 p-2.5 rounded-lg border text-left transition-all",
                                    isSelected
                                      ? 'border-zinc-500 bg-zinc-50 dark:bg-zinc-900/50'
                                      : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                                  )}
                                  whileTap={{ scale: 0.98 }}
                                >
                                  <div className={cn(
                                    "p-1.5 rounded-md shrink-0",
                                    isSelected ? "bg-white dark:bg-zinc-900" : "bg-zinc-100 dark:bg-zinc-800"
                                  )}>
                                    <ProviderLogo providerKey={providerKey} className="h-4 w-4" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className={cn(
                                      "font-medium text-xs truncate",
                                      isSelected ? "text-zinc-900 dark:text-white" : "text-zinc-900 dark:text-zinc-100"
                                    )}>
                                      {formatModelName(m.id)}
                                    </p>
                                  </div>
                                  {isSelected && <CheckIcon className="w-4 h-4 shrink-0 text-zinc-900 dark:text-white" />}
                                </motion.button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <Separator className="bg-zinc-200 dark:bg-zinc-800" />

                      {/* Tools Selection (by organization vertical from API; no tools if vertical not set) */}
                      <div className="space-y-4">
                        <div>
                          <Label className="text-lg font-semibold text-zinc-900 dark:text-white">
                            Ferramentas {organization?.vertical ? `(${VERTICAL_LABELS[organization.vertical] ?? organization.vertical})` : ''}
                          </Label>
                          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                            {organization?.vertical
                              ? `Selecione as ferramentas da vertical ${VERTICAL_LABELS[organization.vertical] ?? organization.vertical}`
                              : 'Defina o vertical da organização (Editar Organização) para listar ferramentas.'}
                          </p>
                        </div>

                        {loadingVerticalTools ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {[1, 2, 3, 4].map((i) => (
                              <div key={i} className="h-20 rounded-lg bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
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
                          <div className="flex flex-col sm:flex-row gap-3">
                            <div className="relative flex-1">
                              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 dark:text-zinc-500" />
                              <Input
                                type="search"
                                placeholder="Buscar ferramentas por nome ou descrição..."
                                value={toolsSearchQuery}
                                onChange={(e) => setToolsSearchQuery(e.target.value)}
                                className="pl-9 bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800"
                              />
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={handleSelectAllTools}
                              className="shrink-0 border-zinc-200 dark:border-zinc-700"
                            >
                              <Squares2X2Icon className="h-4 w-4 mr-2" />
                              {filteredTools.every((t) => selectedTools.includes(t.id))
                                ? 'Desmarcar todas'
                                : 'Selecionar tudo'}
                            </Button>
                          </div>
                          {filteredTools.length === 0 ? (
                            <div className="rounded-lg border-2 border-dashed border-zinc-200 dark:border-zinc-700 p-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
                              Nenhuma ferramenta encontrada para &quot;{toolsSearchQuery}&quot;.
                            </div>
                          ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {filteredTools.map((tool) => {
                            const isSelected = selectedTools.includes(tool.id);
                            return (
                              <motion.button
                                key={tool.id}
                                type="button"
                                onClick={() => handleToolToggle(tool.id)}
                                className={cn(
                                  "flex items-center gap-3 p-4 rounded-lg border-2 text-left transition-all",
                                  isSelected
                                    ? 'border-zinc-500 bg-zinc-50 dark:bg-zinc-900/50'
                                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                                )}
                                whileTap={{ scale: 0.98 }}
                              >
                                <div className={cn(
                                  "p-2 rounded-lg shrink-0",
                                  isSelected ? "bg-zinc-900 dark:bg-white" : "bg-zinc-100 dark:bg-zinc-800"
                                )}>
                                  <SparklesIcon className={cn(
                                    "h-5 w-5",
                                    isSelected ? "text-white" : "text-zinc-600 dark:text-zinc-400"
                                  )} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm text-zinc-900 dark:text-white">{tool.name}</p>
                                  <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-0.5">{tool.description}</p>
                                </div>
                                {isSelected && <CheckIcon className="w-5 h-5 text-zinc-900 dark:text-white shrink-0" />}
                              </motion.button>
                            );
                          })}
                        </div>
                          )}
                        </>
                        )}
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

                  {/* Step 2: Permissions */}
                  {activeStep === 2 && (
                    <div className="space-y-4 sm:space-y-6 md:space-y-8">
                      <div className="space-y-4">
                        <div>
                          <Label className="text-lg font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                            <UserGroupIcon className="h-5 w-5" />
                            Papéis Autorizados <span className="text-zinc-500 dark:text-zinc-400">*</span>
                          </Label>
                          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                            Selecione quais papéis terão acesso a este agente
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                                  "flex items-center gap-3 p-4 rounded-lg border-2 text-left transition-all cursor-pointer",
                                  isSelected
                                    ? 'border-zinc-500 bg-zinc-50 dark:bg-zinc-900/50'
                                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                                )}
                                whileTap={{ scale: 0.98 }}
                              >
                                <div
                                  className={cn(
                                    "h-5 w-5 shrink-0 rounded border-2 flex items-center justify-center transition-colors",
                                    isSelected
                                      ? "bg-zinc-900 dark:bg-white border-zinc-900 dark:border-white"
                                      : "border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800"
                                  )}
                                  aria-hidden
                                >
                                  {isSelected && <CheckIcon className="h-3 w-3 text-white dark:text-zinc-900" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm text-zinc-900 dark:text-white">{role.name}</p>
                                  <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-0.5">{role.description}</p>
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

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <motion.button
                                type="button"
                                onClick={() => setSelectedBranchId(null)}
                                className={cn(
                                  "flex items-center gap-3 p-4 rounded-lg border-2 text-left transition-all",
                                  !selectedBranchId
                                    ? 'border-zinc-500 bg-zinc-50 dark:bg-zinc-900/50'
                                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                                )}
                                whileTap={{ scale: 0.98 }}
                              >
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm text-zinc-900 dark:text-white">Toda Organização</p>
                                  <p className="text-xs text-zinc-500 mt-0.5">Disponível para todas as unidades</p>
                                </div>
                                {!selectedBranchId && <CheckIcon className="w-5 h-5 text-zinc-900 dark:text-white" />}
                              </motion.button>

                              {branches.map((branch) => {
                                const isSelected = selectedBranchId === branch.id;
                                return (
                                  <motion.button
                                    key={branch.id}
                                    type="button"
                                    onClick={() => setSelectedBranchId(branch.id)}
                                    className={cn(
                                      "flex items-center gap-3 p-4 rounded-lg border-2 text-left transition-all",
                                      isSelected
                                        ? 'border-zinc-500 bg-zinc-50 dark:bg-zinc-900/50'
                                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                                    )}
                                    whileTap={{ scale: 0.98 }}
                                  >
                                    <div className="flex-1 min-w-0">
                                      <p className="font-medium text-sm text-zinc-900 dark:text-white">{branch.name}</p>
                                      <p className="text-xs text-zinc-500 mt-0.5">Apenas esta unidade</p>
                                    </div>
                                    {isSelected && <CheckIcon className="w-5 h-5 text-zinc-900 dark:text-white" />}
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Step 3: Review */}
                  {activeStep === 3 && (
                    <div className="space-y-6">
                      <div className="bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl p-8 border-2 border-zinc-200 dark:border-zinc-800 space-y-6">
                        <div className="flex items-start gap-4">
                          <div className="w-14 h-14 rounded-xl bg-zinc-900 dark:bg-zinc-800 flex items-center justify-center text-white shadow-lg shrink-0">
                            <SparklesIcon className="w-7 h-7" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-2xl font-bold text-zinc-900 dark:text-white">{name}</h3>
                            <p className="text-zinc-600 dark:text-zinc-400 mt-1">{description || 'Sem descrição'}</p>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900">
                                {organization.vertical ? (VERTICAL_LABELS[organization.vertical] ?? organization.vertical) : 'Vertical não definido'}
                              </Badge>
                              <Badge variant="outline">{organization.name}</Badge>
                            </div>
                          </div>
                        </div>

                        <Separator className="bg-zinc-200 dark:bg-zinc-800" />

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
                                  selectedTools.map(toolId => {
                                    const tool = verticalTools.find(t => t.id === toolId);
                                    return (
                                      <Badge key={toolId} variant="secondary" className="px-3 py-1.5">
                                        {tool?.name ?? actionIdToLabel(toolId).name}
                                      </Badge>
                                    );
                                  })
                                ) : (
                                  <span className="text-sm text-zinc-500 italic">Nenhuma ferramenta selecionada</span>
                                )}
                              </div>
                            </div>

                            <div>
                              <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">RAG</Label>
                              <div className="mt-2">
                                <Badge variant={useFileSearch ? "default" : "secondary"} className={cn(
                                  "px-3 py-1.5",
                                  useFileSearch && "bg-green-600 text-white"
                                )}>
                                  {useFileSearch ? 'Habilitado' : 'Desabilitado'}
                                </Badge>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-5">
                            <div>
                              <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">Papéis Autorizados</Label>
                              <div className="mt-2 flex flex-wrap gap-2">
                                {selectedRoles.map(roleId => {
                                  const role = AVAILABLE_ROLES.find(r => r.id === roleId);
                                  return (
                                    <Badge key={roleId} variant="secondary" className="bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-3 py-1.5">
                                      {role?.name || roleId}
                                    </Badge>
                                  );
                                })}
                              </div>
                            </div>

                            <div>
                              <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">Escopo</Label>
                              <div className="mt-2">
                                <Badge variant="outline" className="px-3 py-1.5">
                                  {selectedBranchId 
                                    ? branches.find(b => b.id === selectedBranchId)?.name || 'Unidade específica'
                                    : 'Toda a organização'
                                  }
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div>
                          <Label className="text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-bold">Instrução do Sistema</Label>
                          <div className="mt-2 p-4 bg-zinc-900 dark:bg-zinc-950 text-zinc-300 rounded-lg text-sm font-mono max-h-[150px] overflow-y-auto border border-zinc-700">
                            {instruction}
                          </div>
                        </div>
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
                className="w-full sm:w-auto hover:bg-zinc-200 dark:hover:bg-zinc-800 order-2 sm:order-1"
              >
                Voltar
              </Button>

              <div className="flex gap-2 sm:gap-3 order-1 sm:order-2 w-full sm:w-auto">
                {activeStep < 3 ? (
                  <Button
                    type="button"
                    onClick={handleNext}
                    disabled={loading}
                    className="flex-1 sm:flex-none min-w-[120px] bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90"
                  >
                    Continuar
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="flex-1 sm:flex-none min-w-[140px] bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 shadow-lg"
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
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function CreateClinicalAgentPage() {
  return <ClinicalAgentForm mode="create" />;
}
