'use client';

import { useState, useEffect, useRef, useCallback, Suspense, useContext } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import DashboardLayout from '@/components/layout';
import { dashboardRoutes } from '@/components/routes';
import { shouldShowDashboardSidebar } from '@/lib/roles';
import MessageBoxChat from '@/components/MessageBoxChat';
import AudioSummaryPlayer from '@/components/AudioSummaryPlayer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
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
import { apiClient } from '@/lib/apiClient';
import { useModel } from '@/contexts/ModelContext';
import { SidebarCollapsedContext } from '@/contexts/layout';
import { useMounted } from '@/hooks/use-mounted';
import {
  SparklesIcon,
  CheckIcon,
  Cog6ToothIcon,
  XMarkIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ArrowRightIcon,
  DocumentIcon,
} from '@heroicons/react/24/outline';
import { toast } from 'sonner';
import * as HeroIcons from '@heroicons/react/24/outline';
import FileSearchSelector from '@/components/dashboard/ai-chat/FileSearchSelector';
import { ChatInput } from '../../ai-chat/ChatInput';
import { cn, isTokenLimitContent, TOKEN_LIMIT_DISPLAY_MESSAGE, cleanStreamContentForDisplay } from '@/lib/utils';
import type { WorkflowExecution } from '@/types/workflow';
import { WorkflowResultCard } from '../workflow/WorkflowResultCard';
import { WorkflowDetailsDrawer } from '../workflow/WorkflowDetailsDrawer';

interface Props {
  user: any | null | undefined;
  userDetails: { [x: string]: any } | null;
  agent: Agent;
}

interface Agent {
  id: string;
  name: string;
  description?: string;
  agent_type: string;
  instruction?: string;
  model: string;
  tools?: string[];
  use_file_search?: boolean;
  workflow_config?: any;
  custom_config?: any;
  is_favorite: boolean;
  icon?: string | null;
  created_at: string;
  user_id?: string;
  is_public?: boolean;
}

interface SubAgent {
  id: string;
  name: string;
  icon?: string | null;
}

interface WorkflowStep {
  stepIndex: number;
  iteration?: number;
  agentId: string;
  agentName: string;
  status: 'pending' | 'running' | 'done' | 'error';
}

interface MessageFile {
  name: string;
  type: string;
  size: number;
  url?: string;
  base64?: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  files?: MessageFile[];
  stepIndex?: number;
  agentName?: string;
  stepStatus?: 'pending' | 'running' | 'done' | 'error';
  stepDescription?: string;
  realTimeActions?: string[];
  thoughts?: string[];
  workflowExecution?: WorkflowExecution;
}

function getFileKind(file: File | { name: string; type: string }): 'image' | 'pdf' | 'doc' | 'text' | 'other' {
  const type = (file.type || '').toLowerCase();
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) return 'image';
  if (type === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (['doc', 'docx'].includes(ext) || type.includes('word')) return 'doc';
  if (['txt', 'md', 'csv', 'log'].includes(ext) || type.startsWith('text/')) return 'text';
  return 'other';
}

function getAgentIcon(iconName: string | null | undefined) {
  if (!iconName || typeof iconName !== 'string') return SparklesIcon;
  try {
    const IconComponent = (HeroIcons as any)[iconName];
    if (IconComponent && typeof IconComponent === 'function') return IconComponent;
  } catch (_) {}
  return SparklesIcon;
}

function getContentSummary(content: string, maxLength: number = 100): string {
  if (!content || content.length <= maxLength) return content;
  const truncated = content.substring(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');
  return lastSpace > maxLength * 0.7 ? truncated.substring(0, lastSpace) + '...' : truncated + '...';
}

const CONTENT_PREVIEW_LIMIT = 250;

function StepCollapsibleBlock({
  message,
  workflowSteps,
  loading,
  isLastMessage,
}: {
  message: Message;
  workflowSteps: WorkflowStep[];
  loading: boolean;
  isLastMessage: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false); // Recolhido por padrão
  const [showFullContent, setShowFullContent] = useState(false);

  const PREVIEW_LEN = 72;
  const oneLinePreview = message.content
    ? message.content.replace(/\s+/g, ' ').trim().slice(0, PREVIEW_LEN)
    : '';
  const hasPreview = oneLinePreview.length > 0;
  const previewText = hasPreview
    ? (oneLinePreview.length < (message.content?.length || 0) ? oneLinePreview + '…' : oneLinePreview)
    : message.stepStatus === 'running' ? 'Pensando…' : '';

  const summary = getContentSummary(message.content || '', CONTENT_PREVIEW_LIMIT);
  const isTruncated = message.content && message.content.length > CONTENT_PREVIEW_LIMIT;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="w-full">
      <div className={cn(
        "rounded-lg border transition-all duration-200",
        message.stepStatus === 'running' && "border-zinc-200/70 dark:border-zinc-700/40 bg-zinc-50/60 dark:bg-zinc-800/10",
        message.stepStatus === 'done' && "border-zinc-200/60 dark:border-zinc-700/35 bg-zinc-50/40 dark:bg-zinc-900/10",
        message.stepStatus === 'error' && "border-red-200/60 dark:border-red-800/40 bg-red-50/20 dark:bg-red-950/10",
        (message.stepStatus === 'pending' || !message.stepStatus) && "border-zinc-200/50 dark:border-zinc-700/30 bg-zinc-50/30 dark:bg-zinc-900/5"
      )}>
        <CollapsibleTrigger className="w-full text-left">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30 transition-colors rounded-t-lg">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={cn(
                  "text-xs font-medium shrink-0",
                  message.stepStatus === 'done' && "text-zinc-700 dark:text-zinc-300",
                  message.stepStatus === 'running' && "text-zinc-800 dark:text-zinc-200",
                  (message.stepStatus === 'pending' || !message.stepStatus) && "text-zinc-600 dark:text-zinc-400"
                )}>
                  {message.agentName}
                </span>
                {message.timestamp && (
                  <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
                    {message.timestamp.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
              {previewText && (
                <p className="text-[11px] text-zinc-500 dark:text-zinc-450 truncate mt-0.5">
                  {previewText}
                </p>
              )}
            </div>
            <span className="flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-450 shrink-0">
              {isOpen ? 'Recolher' : 'Expandir'}
              <ChevronDownIcon className={cn("h-3.5 w-3.5 transition-transform", isOpen && "rotate-180")} />
            </span>
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="px-4 pb-4 pt-2 space-y-3">
            {message.content && (
              <div className="text-xs leading-relaxed break-words text-zinc-700 dark:text-zinc-300">
                {showFullContent ? (
                  <div className="max-h-[400px] overflow-y-auto custom-scrollbar pr-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900/50 p-3">
                    <MessageBoxChat
                      key={`${message.id}-${message.content.length}`}
                      output={isTokenLimitContent(message.content) ? TOKEN_LIMIT_DISPLAY_MESSAGE : (message.content || '')}
                      isStreaming={loading && isLastMessage && message.stepStatus === 'running'}
                      thoughts={message.thoughts}
                    />
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap break-words">
                    {summary}
                    {isTruncated && '...'}
                    {message.stepStatus === 'running' && loading && isLastMessage && (
                      <span className="inline-block w-2 h-4 ml-1 bg-zinc-400 dark:bg-zinc-500 animate-pulse"></span>
                    )}
                  </div>
                )}
                {isTruncated && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => { e.stopPropagation(); setShowFullContent(!showFullContent); }}
                    className="h-8 text-xs font-medium border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 mt-2"
                  >
                    {showFullContent ? <><ChevronUpIcon className="h-3.5 w-3.5 mr-1.5" />Ocultar conteúdo</> : <><ChevronDownIcon className="h-3.5 w-3.5 mr-1.5" />Ver mais</>}
                  </Button>
                )}
              </div>
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

const AnimatedGradientIcon = ({ Icon, className }: { Icon: any; className?: string; uniqueId: string }) => (
  <Icon className={`${className || ''} text-zinc-900 dark:text-zinc-100`} stroke="currentColor" color="currentColor" />
);

function LoopAgentContent({ user, userDetails, agent }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mounted = useMounted();
  const { model, setModel, models } = useModel();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [viewingFile, setViewingFile] = useState<MessageFile | null>(null);
  const [configOpen, setConfigOpen] = useState<boolean>(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [generatingSummary, setGeneratingSummary] = useState<Record<string, boolean>>({});
  const [audioPerMessage, setAudioPerMessage] = useState<Record<string, string | null>>({});
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([]);
  const [subAgents, setSubAgents] = useState<SubAgent[]>([]);
  const [loadingSubAgents, setLoadingSubAgents] = useState<boolean>(false);
  const [maxIterations, setMaxIterations] = useState<number>(10);
  const currentStepIndexRef = useRef<number>(-1);
  const currentStepMessageIdRef = useRef<string | null>(null);
  const [workflowDrawerOpen, setWorkflowDrawerOpen] = useState(false);
  const [workflowDrawerExecution, setWorkflowDrawerExecution] = useState<WorkflowExecution | null>(null);
  const workflowStepsRef = useRef<WorkflowStep[]>([]);
  useEffect(() => {
    workflowStepsRef.current = workflowSteps;
  }, [workflowSteps]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastAssistantMessageRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [selectedStoreIds, setSelectedStoreIds] = useState<number[]>([]);
  const [selectedFileIds, setSelectedFileIds] = useState<number[]>([]);
  const sidebarContext = useContext(SidebarCollapsedContext);
  const [localIsCollapsed, setLocalIsCollapsed] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('sidebar_collapsed');
    setLocalIsCollapsed(saved === 'true');
    const interval = setInterval(() => {
      const newVal = localStorage.getItem('sidebar_collapsed') === 'true';
      setLocalIsCollapsed(prev => prev !== newVal ? newVal : prev);
    }, 100);
    return () => clearInterval(interval);
  }, []);

  const isCollapsed = sidebarContext?.isCollapsed ?? localIsCollapsed;

  // Load sub-agents from workflow_config (agent or sub_agents/agents)
  useEffect(() => {
    const loadSubAgents = async () => {
      const wc = agent.workflow_config;
      if (!wc) return;

      const agentIds = wc.sub_agents || wc.agents || (wc.agent ? [wc.agent] : []);
      if (!Array.isArray(agentIds) || agentIds.length === 0) return;

      setMaxIterations(Math.max(1, Math.min(100, wc.max_iterations || 10)));

      try {
        setLoadingSubAgents(true);
        const loadedSubAgents: SubAgent[] = [];
        const steps: WorkflowStep[] = [];

        for (let i = 0; i < agentIds.length; i++) {
          try {
            const subAgentData = await apiClient.get<Agent>(`/api/agents/${agentIds[i]}`);
            loadedSubAgents.push({ id: subAgentData.id, name: subAgentData.name, icon: subAgentData.icon || null });
            steps.push({ stepIndex: i, agentId: subAgentData.id, agentName: subAgentData.name, status: 'pending' });
          } catch (error) {
            console.error(`Failed to load sub-agent ${agentIds[i]}:`, error);
            steps.push({ stepIndex: i, agentId: String(agentIds[i]), agentName: `Agente ${i + 1}`, status: 'error' });
          }
        }

        setSubAgents(loadedSubAgents);
        setWorkflowSteps(steps);
      } catch (error) {
        console.error('Error loading sub-agents:', error);
        toast.error('Erro ao carregar subagentes');
      } finally {
        setLoadingSubAgents(false);
      }
    };

    loadSubAgents();
  }, [agent.workflow_config]);

  useEffect(() => {
    const sessionParam = searchParams?.get('session');
    if (sessionParam) {
      if (sessionId === sessionParam && messages.length > 0) return;
      loadSessionHistory(sessionParam);
    } else {
      setMessages([]);
      setSessionId(null);
      setLoadingHistory(false);
    }
  }, [searchParams]);

  const loadSessionHistory = async (sessionIdParam: string) => {
    try {
      setLoadingHistory(true);
      setSessionId(sessionIdParam);
      const history: { session_id: string; messages: Array<{ role: string; content: string; metadata?: any }> } = await apiClient.get(`/api/conversations/sessions/${sessionIdParam}`);
      const loadedMessages: Message[] = [];

      history.messages.forEach((msg) => {
        const metadata = (msg as any).metadata || (msg as any).message_metadata;
        const workflowMetadata = metadata && metadata.workflow_type === 'loop' ? metadata : null;
        const stepIndex = workflowMetadata?.step_index;
        const agentName = workflowMetadata?.agent_name;
        const iteration = workflowMetadata?.iteration;
        const stepStatus = workflowMetadata?.step_status || (workflowMetadata?.is_final ? undefined : 'done');

        loadedMessages.push({
          id: `msg-${loadedMessages.length}-${Date.now()}`,
          role: msg.role as 'user' | 'assistant',
          content: msg.content || '',
          timestamp: new Date(),
          stepIndex,
          agentName: agentName || (iteration ? `Iteração ${iteration}` : undefined),
          stepStatus,
        });
      });

      setMessages(loadedMessages);
    } catch (error) {
      console.error('Error loading history:', error);
      setMessages([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleStartAgent = useCallback(async () => {
    if (loading) return;
    const messageText = 'Iniciar';
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: messageText,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);
    setLoading(true);

    try {
      const selectedModel = localStorage.getItem('selectedModel') || model || agent.model || (models?.[0]?.id ?? 'openai/gpt-4o-mini');
      const requestBody = {
        message: messageText,
        agent_id: agent.id,
        model: selectedModel,
        file_search_store_ids: agent.use_file_search && selectedStoreIds.length > 0 ? selectedStoreIds : undefined,
        file_search_file_ids: agent.use_file_search && selectedFileIds.length > 0 ? selectedFileIds : undefined,
      };

      let fullResponseFromAPI = '';
      let sessionMetadataProcessed = false;
      const sessionJsonPattern = /\{"type"\s*:\s*"session"[^}]*"session_id"\s*:\s*"[^"]*"[^}]*"is_new"\s*:\s*(true|false)\s*\}\s*/g;

      await apiClient.postStream('/api/agents/chat/stream', requestBody, (chunk: string) => {
        if (chunk.includes('"type":"session"')) {
          const match = chunk.match(sessionJsonPattern);
          if (match && !sessionMetadataProcessed) {
            try {
              const metadata = JSON.parse(match[0]);
              if (metadata.session_id) {
                sessionMetadataProcessed = true;
                router.replace(`/agents/${agent.id}?session=${metadata.session_id}`);
              }
            } catch (_) {}
          }
        }
        if (chunk.trim() && !chunk.startsWith('{')) fullResponseFromAPI += chunk;
      }, true, undefined);

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: fullResponseFromAPI,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error: any) {
      toast.error('Erro ao iniciar agente', { description: error.message || 'Algo deu errado.', duration: 5000 });
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  }, [loading, model, agent.id, agent.model, agent.use_file_search, selectedStoreIds, selectedFileIds, router, models]);

  const handleSendMessage = useCallback(async (messageText: string, filesToSend: File[] = []) => {
    if ((!messageText || !messageText.trim()) && filesToSend.length === 0) return;

    const messageFilesPromises = filesToSend.map(async (file) => {
      const kind = getFileKind(file);
      const isImage = kind === 'image';
      const isPdf = kind === 'pdf';
      let base64Data: string | undefined;
      if (isImage || isPdf) {
        try {
          base64Data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
        } catch (_) {}
      }
      return { name: file.name, type: file.type, size: file.size, url: base64Data, base64: base64Data } as MessageFile;
    });

    const messageFiles = await Promise.all(messageFilesPromises);
    const userMessage: Message = {
      id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role: 'user',
      content: messageText || '',
      timestamp: new Date(),
      files: messageFiles.length > 0 ? messageFiles : undefined,
    };

    setMessages(prev => [...prev, userMessage]);
    setLoading(true);
    setWorkflowSteps(prev => prev.map(step => ({ ...step, status: 'pending' as const })));
    currentStepIndexRef.current = -1;
    currentStepMessageIdRef.current = null;

    setTimeout(() => lastAssistantMessageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);

    try {
      const selectedModel = localStorage.getItem('selectedModel') || model || agent.model || (models?.[0]?.id ?? 'openai/gpt-4o-mini');
      const isFirstRealMessage = messages.length > 0 && !sessionId;
      const requestBody = {
        message: messageText,
        agent_id: agent.id,
        session_id: isFirstRealMessage ? undefined : (sessionId || undefined),
        model: selectedModel,
        file_search_store_ids: agent.use_file_search && selectedStoreIds.length > 0 ? selectedStoreIds : undefined,
        file_search_file_ids: agent.use_file_search && selectedFileIds.length > 0 ? selectedFileIds : undefined,
      };

      let fullResponseFromAPI = '';
      let displayedContent = '';
      let updateScheduled = false;
      let shouldStopProcessing = false;

      const updateMessageContent = (content: string) => {
        setMessages(prev => {
          const newMessages = [...prev];
          for (let i = newMessages.length - 1; i >= 0; i--) {
            if (newMessages[i].role === 'assistant' && newMessages[i].id === currentStepMessageIdRef.current) {
              newMessages[i] = { ...newMessages[i], content };
              break;
            }
          }
          return newMessages;
        });
      };

      const scheduleUpdate = (content: string) => {
        displayedContent = content;
        if (!updateScheduled) {
          updateScheduled = true;
          requestAnimationFrame(() => { updateMessageContent(displayedContent); updateScheduled = false; });
        }
      };

      const sessionJsonPattern = /\{"type"\s*:\s*"session"[^}]*"session_id"\s*:\s*"[^"]*"[^}]*"is_new"\s*:\s*(true|false)\s*\}\s*/g;
      const errorJsonPattern = /\{"type"\s*:\s*"error"[^}]*\}/g;
      const workflowStepPattern = /\{"type"\s*:\s*"workflow_step"[^}]*\}/g;
      const workflowCompletePattern = /\{"type"\s*:\s*"workflow_complete"[^}]*\}/g;
      const thoughtJsonPattern = /\{"type"\s*:\s*"thought"[^}]*\}/g;
      let sessionMetadataProcessed = false;

      const processContentChunk = (content: string) => {
        if (!content) return;

        if (content.includes('"type":"workflow_complete"') || content.includes('"type": "workflow_complete"')) {
          let toParse = content.trim();
          if (toParse.startsWith('data:')) toParse = toParse.replace(/^data:\s*/, '').trim();
          try {
            const parsed = JSON.parse(toParse);
            if (parsed && parsed.type === 'workflow_complete' && parsed.content !== undefined) {
              const text = typeof parsed.content === 'string' ? parsed.content : String(parsed.content ?? '');
              if (isTokenLimitContent(text)) {
                shouldStopProcessing = true;
                toast.error('Limite de tokens atingido', { description: 'Verifique seu plano.', duration: 10000 });
                setLoading(false);
                return;
              }
              setWorkflowSteps(prev => prev.map(step => ({ ...step, status: 'done' as const })));
              currentStepMessageIdRef.current = null;
              const durationSec = typeof parsed.duration === 'number' ? parsed.duration : 0;
              setMessages(prev => {
                const withStepStatus = prev.map(msg =>
                  msg.stepIndex !== undefined ? { ...msg, stepStatus: 'done' as const } : msg
                );
                const stepMessages = withStepStatus.filter(
                  (m): m is Message & { stepIndex: number } =>
                    m.role === 'assistant' && m.stepIndex !== undefined
                );
                const sorted = [...stepMessages].sort((a, b) => (a.stepIndex ?? 0) - (b.stepIndex ?? 0));
                const agents = sorted.map(m => ({
                  id: m.id,
                  name: m.agentName ?? 'Agente',
                  status: 'completed' as const,
                  summary: (m.content || '').trim(),
                }));
                const execution: WorkflowExecution = {
                  id: `wf-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
                  objective: agent.name,
                  executionType: 'loop',
                  status: 'completed',
                  startedAt: Date.now() - durationSec * 1000,
                  finishedAt: Date.now(),
                  durationMs: durationSec * 1000,
                  agents,
                  finalSummary: text.slice(0, 1500),
                };
                const finalMessage: Message = {
                  id: `final-${Date.now()}`,
                  role: 'assistant',
                  content: text,
                  timestamp: new Date(),
                  workflowExecution: execution,
                };
                return [...withStepStatus, finalMessage];
              });
              fullResponseFromAPI = text;
              return;
            }
          } catch (_) {}
          const match = content.match(workflowCompletePattern);
          if (match) {
            setWorkflowSteps(prev => prev.map(step => ({ ...step, status: 'done' as const })));
            setMessages(prev => prev.map(msg => msg.stepIndex !== undefined ? { ...msg, stepStatus: 'done' as const } : msg));
            currentStepMessageIdRef.current = null;
            const remaining = content.replace(match[0], '');
            if (remaining) processContentChunk(remaining);
            return;
          }
        }

        if (content.includes('"type":"workflow_step"')) {
          const match = content.match(workflowStepPattern);
          if (match) {
            try {
              const parsed = JSON.parse(match[0]);
              const iteration = parsed.iteration ?? 1;
              const maxIter = parsed.max_iterations ?? maxIterations;
              const stepIndex = parsed.step_index ?? 0;
              const compositeStepIndex = (iteration - 1) * 100 + stepIndex;
              const agentName = parsed.agent_name ? `Iteração ${iteration}/${maxIter} - ${parsed.agent_name}` : `Iteração ${iteration}/${maxIter}`;

              if (parsed.status === 'start') {
                currentStepIndexRef.current = compositeStepIndex;

                setWorkflowSteps(prev => {
                  const existing = prev.find(s => s.stepIndex === compositeStepIndex);
                  if (existing) {
                    return prev.map(s => s.stepIndex === compositeStepIndex ? { ...s, status: 'running' as const } : s.stepIndex < compositeStepIndex ? { ...s, status: 'done' as const } : s);
                  }
                  const newStep: WorkflowStep = { stepIndex: compositeStepIndex, iteration, agentId: parsed.agent_id || '', agentName, status: 'running' };
                  const updated = [...prev.filter(s => s.stepIndex < compositeStepIndex), newStep, ...prev.filter(s => s.stepIndex > compositeStepIndex)].sort((a, b) => a.stepIndex - b.stepIndex);
                  return updated;
                });

                setMessages(prev => {
                  const existing = prev.find(m => m.role === 'assistant' && m.stepIndex === compositeStepIndex);
                  if (existing) {
                    currentStepMessageIdRef.current = existing.id;
                    fullResponseFromAPI = existing.content || '';
                    return prev;
                  }
                  const stepMessage: Message = {
                    id: `step-${compositeStepIndex}-${Date.now()}`,
                    role: 'assistant',
                    content: '',
                    timestamp: new Date(),
                    stepIndex: compositeStepIndex,
                    agentName,
                    stepStatus: 'running',
                  };
                  currentStepMessageIdRef.current = stepMessage.id;
                  fullResponseFromAPI = '';
                  return [...prev, stepMessage];
                });
              } else if (parsed.status === 'end') {
                setWorkflowSteps(prev => prev.map(s => s.stepIndex === compositeStepIndex ? { ...s, status: 'done' as const } : s));
                setMessages(prev => prev.map(msg => msg.id === currentStepMessageIdRef.current ? { ...msg, stepStatus: 'done' as const } : msg));
                currentStepMessageIdRef.current = null;
              }
              const remaining = content.replace(match[0], '');
              if (remaining) processContentChunk(remaining);
              return;
            } catch (_) {}
          }
        }

        if (content.includes('"type":"thought"')) {
          const match = content.match(thoughtJsonPattern);
          if (match) {
            try {
              const thoughtData = JSON.parse(match[0]);
              setMessages(prev => {
                const newMessages = [...prev];
                const lastMsg = newMessages[newMessages.length - 1];
                if (lastMsg?.role === 'assistant') lastMsg.thoughts = [...(lastMsg.thoughts || []), thoughtData.content];
                return newMessages;
              });
              const remaining = content.replace(match[0], '');
              if (remaining) processContentChunk(remaining);
              return;
            } catch (_) {}
          }
        }

        if (content.includes('"type":"error"')) {
          const match = content.match(errorJsonPattern);
          if (match) {
            try {
              const errorData = JSON.parse(match[0]);
              shouldStopProcessing = true;
              toast.error('Erro', { description: errorData.error || errorData.message || 'Algo deu errado.', duration: 5000 });
              if (currentStepIndexRef.current >= 0) {
                setWorkflowSteps(prev => prev.map(s => s.stepIndex === currentStepIndexRef.current ? { ...s, status: 'error' as const } : s));
                setMessages(prev => prev.map(msg => msg.id === currentStepMessageIdRef.current ? { ...msg, stepStatus: 'error' as const } : msg));
              }
              setMessages(prev => currentStepMessageIdRef.current ? prev.filter(m => m.id !== currentStepMessageIdRef.current) : prev.slice(0, -1));
              setLoading(false);
              return;
            } catch (_) {}
          }
        }

        if (content.trim() && !content.startsWith('{') && currentStepMessageIdRef.current) {
          fullResponseFromAPI += content;
          scheduleUpdate(fullResponseFromAPI);
        }
      };

      await apiClient.postStream('/api/agents/chat/stream', requestBody, (chunk: string) => {
        if (shouldStopProcessing) return;
        if (!sessionMetadataProcessed && chunk.includes('"type":"session"')) {
          const match = chunk.match(sessionJsonPattern);
          if (match) {
            try {
              const metadata = JSON.parse(match[0]);
              if (metadata.session_id) {
                sessionMetadataProcessed = true;
                router.replace(`/agents/${agent.id}?session=${metadata.session_id}`);
              }
            } catch (_) {}
          }
        }
        processContentChunk(chunk);
      }, true, filesToSend.length > 0 ? filesToSend : undefined);

      requestAnimationFrame(() => updateMessageContent(fullResponseFromAPI));
    } catch (error: any) {
      toast.error('Erro ao enviar mensagem', { description: error.message || 'Algo deu errado.', duration: 5000 });
      setMessages(prev => prev.slice(0, -2));
    } finally {
      setLoading(false);
    }
  }, [sessionId, model, agent.id, agent.use_file_search, selectedStoreIds, selectedFileIds, router, models, messages, workflowSteps.length, maxIterations]);

  const handleDeleteAgent = async () => {
    try {
      setDeleting(true);
      await apiClient.delete(`/api/agents/${agent.id}`);
      toast.success('Agente deletado com sucesso!');
      router.push('/agents');
    } catch (error: any) {
      toast.error(error.message || 'Falha ao deletar agente.');
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  const AgentIcon = getAgentIcon(agent.icon);

  return (
    <DashboardLayout
      user={user}
      userDetails={userDetails}
      title={agent.name}
      description={agent.description || 'Agente Loop'}
      customRoutes={shouldShowDashboardSidebar(userDetails?.role) ? dashboardRoutes : undefined}
      agentInfo={{
        agent: { id: agent.id, name: agent.name, icon: agent.icon, model: agent.model, use_file_search: agent.use_file_search, user_id: agent.user_id },
        fileSearchProps: { selectedStoreIds, selectedFileIds, onStoreSelectionChange: setSelectedStoreIds, onFileSelectionChange: setSelectedFileIds },
        configActions: agent.user_id && user && agent.user_id === user.id ? { onConfigToggle: () => setConfigOpen(!configOpen), onEdit: () => router.push(`/agents/${agent.id}/edit`), onDelete: () => setDeleteDialogOpen(true) } : null,
      }}
    >
      <div className="flex h-full w-full flex-col">
        {messages.length === 0 && (
          <div className="md:hidden px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-800 flex items-center justify-center flex-shrink-0">
                  <AnimatedGradientIcon Icon={AgentIcon} uniqueId={`mobile-${agent.id}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="text-sm font-semibold text-zinc-950 dark:text-white truncate">{agent.name}</h1>
                  <span className="text-xs text-zinc-600 dark:text-zinc-400">Workflow Loop</span>
                </div>
              </div>
              {agent.use_file_search && (
                <FileSearchSelector selectedStoreIds={selectedStoreIds} selectedFileIds={selectedFileIds} onStoreSelectionChange={setSelectedStoreIds} onFileSelectionChange={setSelectedFileIds} enabled={agent.use_file_search} />
              )}
              {agent.user_id && user && agent.user_id === user.id && mounted && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8"><Cog6ToothIcon className="h-4 w-4" /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                    <DropdownMenuItem onClick={() => setConfigOpen(!configOpen)} className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"><span className="text-sm">Ver Configurações</span></DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push(`/agents/${agent.id}/edit`)} className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"><span className="text-sm">Editar Agente</span></DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setDeleteDialogOpen(true)} className="text-red-600 dark:text-red-400 focus:bg-red-50 dark:focus:bg-red-950/20 cursor-pointer"><span className="text-sm">Deletar Agente</span></DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        )}

        {mounted && (
          <Collapsible open={configOpen} onOpenChange={setConfigOpen}>
            <CollapsibleContent>
              <div className="mx-auto max-w-4xl px-4 py-4 border-t border-zinc-200 dark:border-zinc-800">
                <div className="space-y-4">
                  {agent.description && <div><h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Descrição</h3><p className="text-sm text-zinc-600 dark:text-zinc-400">{agent.description}</p></div>}
                  {(subAgents.length > 0 || agent.workflow_config?.agent) && (
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2">Subagentes ({subAgents.length || 1})</h3>
                      <div className="flex flex-wrap gap-2">
                        {loadingSubAgents ? <span className="text-sm text-zinc-500">Carregando...</span> : subAgents.length > 0 ? subAgents.map((sa) => {
                          const SubIcon = getAgentIcon(sa.icon);
                          return <Badge key={sa.id} variant="secondary" className="text-xs flex items-center gap-1.5"><SubIcon className="h-3 w-3" />{sa.name}</Badge>;
                        }) : agent.workflow_config?.agent && <Badge variant="secondary" className="text-xs">1 agente</Badge>}
                      </div>
                      <p className="text-xs text-zinc-500 mt-1">Máx. {maxIterations} iterações</p>
                    </div>
                  )}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        <div ref={messagesContainerRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain chat-page-scrollbar">
          {loadingHistory ? (
            <div className="flex h-full items-center justify-center px-4">
              <div className="mx-auto flex max-w-4xl flex-col items-center justify-center">
                <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-zinc-950 dark:border-zinc-700 dark:border-t-white"></div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Carregando conversa...</p>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full items-center justify-center px-4 py-8">
              <div className="flex flex-col items-center gap-5">
                <button onClick={handleStartAgent} disabled={loading} className="group relative inline-flex items-center justify-center gap-2.5 px-8 py-3.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100/80 dark:bg-zinc-800/60 hover:bg-zinc-200/80 dark:hover:bg-zinc-700/60 border border-zinc-200/60 dark:border-zinc-700/50 rounded-xl transition-all duration-200 disabled:opacity-50">
                  {loading ? <><div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent"></div><span>Iniciando...</span></> : <><SparklesIcon className="h-4 w-4" /><span>Iniciar agente</span><ArrowRightIcon className="h-4 w-4" /></>}
                </button>
                <span className="text-xs text-zinc-400 dark:text-zinc-500">ou digite sua mensagem abaixo</span>
              </div>
            </div>
          ) : (
            <div className="px-4 py-8">
              <div className="mx-auto max-w-4xl space-y-6">
                {messages.map((msg, idx) => {
                  const isLastAssistant = msg.role === 'assistant' && idx === messages.length - 1;
                  return (
                    <div key={msg.id} ref={isLastAssistant ? lastAssistantMessageRef : undefined} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                      {msg.role === 'user' ? (
                        <>
                          {msg.files && msg.files.length > 0 && (
                            <div className="mb-2 flex flex-wrap gap-2 max-w-[70%] justify-end">
                              {msg.files.map((file, fileIdx) => (
                                <div key={fileIdx} className="flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-1.5">
                                  {file.type?.startsWith('image/') && (file.url || (file as any).base64) ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={file.url || (file as any).base64} alt={file.name} className="h-16 w-16 object-cover rounded" />
                                  ) : (
                                    <DocumentIcon className="h-5 w-5 text-zinc-500 dark:text-zinc-400" />
                                  )}
                                  <span className="text-xs truncate max-w-[120px]" title={file.name}>{file.name}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="max-w-[70%] rounded-2xl px-4 mr-5 py-3 bg-zinc-100 text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-100">
                            {msg.content && <p className="whitespace-pre-wrap break-words text-sm md:text-base">{msg.content}</p>}
                          </div>
                        </>
                      ) : msg.workflowExecution ? (
                        <div className="w-full max-w-full space-y-3">
                          <WorkflowResultCard
                            execution={msg.workflowExecution}
                            onViewDetails={() => {
                              setWorkflowDrawerExecution(msg.workflowExecution ?? null);
                              setWorkflowDrawerOpen(true);
                            }}
                          />
                          {msg.content && (
                            <div className="w-full max-w-full rounded-2xl px-4 py-3 bg-transparent text-zinc-950 dark:text-zinc-100">
                              <MessageBoxChat
                                output={isTokenLimitContent(msg.content) ? TOKEN_LIMIT_DISPLAY_MESSAGE : cleanStreamContentForDisplay(msg.content)}
                              />
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="w-full max-w-full">
                          {msg.stepIndex !== undefined && msg.agentName ? (
                            <StepCollapsibleBlock message={msg} workflowSteps={workflowSteps} loading={loading} isLastMessage={idx === messages.length - 1} />
                          ) : (
                            <div className="w-full max-w-full rounded-2xl px-4 py-3 bg-transparent text-zinc-950 dark:text-zinc-100">
                              <MessageBoxChat key={`${msg.id}-${msg.content.length}`} output={isTokenLimitContent(msg.content) ? TOKEN_LIMIT_DISPLAY_MESSAGE : (msg.content || '')} isStreaming={loading && idx === messages.length - 1 && msg.role === 'assistant'} thoughts={msg.thoughts} />
                              {!(loading && idx === messages.length - 1) && (
                                <div className="flex justify-end pt-3">
                                  <AudioSummaryPlayer audioBase64={audioPerMessage[msg.id] || null} isLoading={generatingSummary[msg.id] || false} onGenerate={() => {}} onClose={() => setAudioPerMessage(prev => ({ ...prev, [msg.id]: null }))} />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {loading && messages[messages.length - 1]?.role !== 'assistant' && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl bg-transparent px-4 py-3">
                      <div className="flex gap-1">
                        <div className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.3s]"></div>
                        <div className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.15s]"></div>
                        <div className="h-2 w-2 animate-bounce rounded-full bg-zinc-400"></div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>
          )}
        </div>

        <div className="flex-shrink-0 bg-white dark:bg-zinc-950 mt-auto px-4">
          <div className="mx-auto max-w-4xl w-full">
            <ChatInput onSendMessage={(message, files) => handleSendMessage(message, files).catch(console.error)} isLoading={loading} placeholder="Digite sua mensagem..." disabled={loading || loadingHistory} />
          </div>
        </div>
      </div>

      <WorkflowDetailsDrawer open={workflowDrawerOpen} onOpenChange={setWorkflowDrawerOpen} execution={workflowDrawerExecution} />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-zinc-950 dark:text-white">Deletar Agente</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 mt-2 text-zinc-600 dark:text-zinc-400">
                <div>Tem certeza que deseja deletar o agente <strong className="text-zinc-950 dark:text-white">{agent.name}</strong>?</div>
                <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-lg p-3 text-sm text-amber-900 dark:text-amber-200">Esta ação é irreversível.</div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAgent} disabled={deleting} className="bg-red-600 hover:bg-red-700 text-white">
              {deleting ? <><div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /><span>Deletando...</span></> : 'Deletar Agente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}

export default function LoopAgent(props: Props) {
  return (
    <Suspense fallback={
      <DashboardLayout user={props.user} userDetails={props.userDetails} title={props.agent.name} description={props.agent.description || ''} customRoutes={shouldShowDashboardSidebar(props.userDetails?.role) ? dashboardRoutes : undefined}>
        <div className="flex h-full items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-zinc-950 dark:border-zinc-700 dark:border-t-white"></div>
        </div>
      </DashboardLayout>
    }>
      <LoopAgentContent {...props} />
    </Suspense>
  );
}
