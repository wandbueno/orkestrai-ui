'use client';

import { useState, useEffect, useRef, useCallback, Suspense, useContext } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import DashboardLayout from '@/components/layout';
import MessageBoxChat from '@/components/MessageBoxChat';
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
  HiArrowLeft,
  HiSparkles,
  HiSparkles as HiSparklesSolid,
  HiPaperClip,
  HiMicrophone,
  HiArrowUp,
  HiXMark,
  HiCheck,
  HiInformationCircle,
  HiCog6Tooth,
  HiXCircle,
  HiPhoto,
  HiDocumentText,
  HiDocument,
  HiChevronDown,
  HiChevronUp,
  HiArrowRight,
} from 'react-icons/hi2';
import { toast } from 'sonner';
import * as LucideIcons from 'lucide-react';
import FileSearchSelector from '@/components/dashboard/ai-chat/FileSearchSelector';
import { ChatInput } from '../../ai-chat/ChatInput';
import { cn } from '@/lib/utils';

interface Props {
  user: any | null | undefined;
  userDetails: { [x: string]: any } | null;
  agent: Agent;
}

interface Agent {
  id: string;  // UUID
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
  user_id?: number;
  is_public?: boolean;
}

interface SubAgent {
  id: string;
  name: string;
  icon?: string | null;
}

interface WorkflowStep {
  stepIndex: number;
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
  stepIndex?: number; // For assistant messages from workflow steps
  agentName?: string; // For assistant messages from workflow steps
  stepStatus?: 'pending' | 'running' | 'done' | 'error'; // Status da etapa
  stepDescription?: string; // Descrição opcional da etapa
  realTimeActions?: string[]; // Ações em tempo real (ex: "Criando arquivo...")
  thoughts?: string[]; // Reasoning steps/thoughts
}

function fileKey(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`;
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
  }
  return HiSparkles;
}

const AnimatedGradientIcon = ({ Icon, className }: { Icon: any; className?: string; uniqueId: string }) => {
  return (
    <div className="relative inline-flex items-center justify-center">
      <Icon
        className={`${className || ''} text-zinc-900 dark:text-zinc-100`}
        stroke="currentColor"
        color="currentColor"
      />
    </div>
  );
};

// Utility function to get content summary
function getContentSummary(content: string, maxLength: number = 100): string {
  if (!content || content.length <= maxLength) {
    return content;
  }
  // Try to break at word boundary
  const truncated = content.substring(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');
  if (lastSpace > maxLength * 0.7) {
    return truncated.substring(0, lastSpace) + '...';
  }
  return truncated + '...';
}

// Utility function to check if message is final (first message without stepIndex after all steps are done)
function isFinalMessage(msg: Message, messages: Message[], workflowSteps: WorkflowStep[]): boolean {
  // Must not have stepIndex (is regular message, not a workflow step)
  if (msg.stepIndex !== undefined) {
    return false;
  }

  // Must have workflow steps configured
  if (workflowSteps.length === 0) {
    return false;
  }

  // All workflow steps must be done or error
  const allStepsDone = workflowSteps.every(s => s.status === 'done' || s.status === 'error');
  if (!allStepsDone) {
    return false;
  }

  // Find the index of this message
  const msgIndex = messages.findIndex(m => m.id === msg.id);
  if (msgIndex === -1) {
    return false;
  }

  // Check if this is the first message without stepIndex after all steps
  // Look backwards to find the last step message before this one
  let foundStepMessageBefore = false;
  for (let i = msgIndex - 1; i >= 0; i--) {
    if (messages[i].stepIndex !== undefined) {
      foundStepMessageBefore = true;
      break;
    }
  }

  // If we found step messages before this, and all steps are done, this is the final message
  return foundStepMessageBefore;
}

// Step Collapsible Block Component
function StepCollapsibleBlock({
  message,
  workflowSteps,
  loading,
  isLastMessage,
  stepRealTimeActions
}: {
  message: Message;
  workflowSteps: WorkflowStep[];
  loading: boolean;
  isLastMessage: boolean;
  stepRealTimeActions: Map<number, string[]>;
}) {
  // Auto-expand if this is the last step and it's done, OR if it's currently running
  const isLastStep = message.stepIndex !== undefined && workflowSteps.length > 0 && message.stepIndex === workflowSteps.length - 1;
  const isRunning = message.stepStatus === 'running';
  const isDone = message.stepStatus === 'done';
  const shouldAutoExpand = (isLastStep && isDone) || isRunning;

  const [isOpen, setIsOpen] = useState(shouldAutoExpand); // Auto-expand last step when done or when running
  const [showFullContent, setShowFullContent] = useState(shouldAutoExpand); // Auto-show full content for last step or when running
  const [lastChunkTime, setLastChunkTime] = useState<number | null>(null);
  const [showThinking, setShowThinking] = useState(false);

  // Update auto-expand when step status changes
  useEffect(() => {
    if (shouldAutoExpand) {
      setIsOpen(true);
      setShowFullContent(true);
    }
  }, [shouldAutoExpand, isRunning, isDone]);

  // Calculate summary - update in real-time during streaming
  const summary = getContentSummary(message.content || '', 100);
  const isTruncated = message.content && message.content.length > 100;

  // Dynamic "Pensando" logic - show if no content or if chunks are delayed
  useEffect(() => {
    if (message.stepStatus === 'running' && loading && isLastMessage) {
      if (!message.content || message.content.length === 0) {
        // No content yet - show thinking
        setShowThinking(true);
      } else {
        // Has content - check if chunks are delayed (more than 2 seconds since last update)
        const now = Date.now();
        if (lastChunkTime === null) {
          setLastChunkTime(now);
          setShowThinking(false);
        } else {
          const timeSinceLastChunk = now - lastChunkTime;
          if (timeSinceLastChunk > 2000) {
            // Chunks delayed - show thinking again
            setShowThinking(true);
          } else {
            setShowThinking(false);
          }
        }
      }
    } else {
      setShowThinking(false);
    }
  }, [message.content, message.stepStatus, loading, isLastMessage, lastChunkTime]);

  // Update last chunk time when content changes
  useEffect(() => {
    if (message.content && message.stepStatus === 'running' && loading && isLastMessage) {
      setLastChunkTime(Date.now());
    }
  }, [message.content, message.stepStatus, loading, isLastMessage]);

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={setIsOpen}
      className="w-full"
    >
      <div className={cn(
        "rounded-lg border transition-all duration-300",
        message.stepStatus === 'running' && "border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30",
        message.stepStatus === 'done' && "border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-950/30",
        message.stepStatus === 'error' && "border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-950/30",
        (message.stepStatus === 'pending' || !message.stepStatus) && "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50"
      )}>
        <CollapsibleTrigger className="w-full">
          <div className="flex items-start justify-between px-4 py-3 hover:bg-zinc-100/50 dark:hover:bg-zinc-800/50 transition-colors rounded-t-lg">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              {/* Status Icon */}
              <div className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full shrink-0 mt-0.5",
                message.stepStatus === 'running' && "bg-blue-600 dark:bg-blue-500 text-white",
                message.stepStatus === 'done' && "bg-green-600 dark:bg-green-500 text-white",
                message.stepStatus === 'error' && "bg-red-600 dark:bg-red-500 text-white",
                (message.stepStatus === 'pending' || !message.stepStatus) && "bg-zinc-300 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400"
              )}>
                {message.stepStatus === 'done' ? (
                  <HiCheck className="h-4 w-4" />
                ) : message.stepStatus === 'error' ? (
                  <HiXMark className="h-4 w-4" />
                ) : (
                  <span className="text-xs font-bold">{message.stepIndex! + 1}</span>
                )}
              </div>

              {/* Agent Name, Info and Summary */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 justify-start">
                  <span className={cn(
                    "text-sm font-semibold truncate text-left",
                    message.stepStatus === 'running' && "text-blue-900 dark:text-blue-100",
                    message.stepStatus === 'done' && "text-green-900 dark:text-green-100",
                    message.stepStatus === 'error' && "text-red-900 dark:text-red-100",
                    (message.stepStatus === 'pending' || !message.stepStatus) && "text-zinc-700 dark:text-zinc-300"
                  )}>
                    {message.agentName}
                  </span>
                  {message.stepStatus === 'running' && showThinking && (
                    <span className="text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-600 animate-pulse"></div>
                      Pensando
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5 justify-start">
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    Etapa {message.stepIndex! + 1} de {workflowSteps.length}
                  </span>
                  {message.timestamp && (
                    <span className="text-xs text-zinc-400 dark:text-zinc-500">
                      • {message.timestamp.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
                {/* Summary - always visible in header */}
                {message.content && (
                  <div className="mt-2 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                    {summary}
                    {message.stepStatus === 'running' && loading && isLastMessage && (
                      <span className="inline-block w-2 h-3 ml-1 bg-zinc-400 dark:bg-zinc-500 animate-pulse"></span>
                    )}
                  </div>
                )}
              </div>

              {/* Chevron */}
              <HiChevronDown className={cn(
                "h-4 w-4 text-zinc-400 dark:text-zinc-500 transition-transform shrink-0 mt-0.5",
                isOpen && "rotate-180"
              )} />
            </div>
          </div>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="px-4 pb-4 pt-2 space-y-3">
            {/* Real-time Actions */}
            {(() => {
              const actions = stepRealTimeActions.get(message.stepIndex!) || message.realTimeActions || [];
              return actions.length > 0 ? (
                <div className="space-y-1.5">
                  {actions.map((action, actionIdx) => (
                    <div key={actionIdx} className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                      <span>{action}</span>
                    </div>
                  ))}
                </div>
              ) : message.stepStatus === 'running' && showThinking ? (
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <div className="flex gap-1">
                    <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.3s]"></div>
                    <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.15s]"></div>
                    <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400"></div>
                  </div>
                  <span>Pensando...</span>
                </div>
              ) : null;
            })()}

            {/* Step Description */}
            {message.stepDescription && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400 italic">
                {message.stepDescription}
              </p>
            )}

            {/* Message Content */}
            {message.content && (
              <div className="space-y-2">
                {/* Summary (always visible) */}
                <div className="text-xs leading-relaxed break-words text-zinc-700 dark:text-zinc-300">
                  {showFullContent ? (
                    <MessageBoxChat
                      key={`${message.id}-${message.content.length}`}
                      output={message.content}
                      isStreaming={loading && isLastMessage && message.stepStatus === 'running'}
                      thoughts={message.thoughts}
                    />
                  ) : (
                    <div className="whitespace-pre-wrap break-words">
                      {summary}
                      {message.stepStatus === 'running' && loading && isLastMessage && (
                        <span className="inline-block w-2 h-4 ml-1 bg-zinc-400 dark:bg-zinc-500 animate-pulse"></span>
                      )}
                    </div>
                  )}
                </div>

                {/* Show Details Button */}
                {isTruncated && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent Collapsible from toggling
                      setShowFullContent(!showFullContent);
                    }}
                    className="h-8 text-xs text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 -ml-2 transition-all"
                  >
                    {showFullContent ? (
                      <>
                        <HiChevronUp className="h-3 w-3 mr-1" />
                        Ocultar detalhes
                      </>
                    ) : (
                      <>
                        <HiChevronDown className="h-3 w-3 mr-1" />
                        Ver detalhes
                      </>
                    )}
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

function SequentialAgentContent({ user, userDetails, agent }: Props) {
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

  // Workflow steps state
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([]);
  const [subAgents, setSubAgents] = useState<SubAgent[]>([]);
  const [loadingSubAgents, setLoadingSubAgents] = useState<boolean>(false);
  const [workflowProgressOpen, setWorkflowProgressOpen] = useState<boolean>(false); // Compacto por padrão

  // Current step tracking
  const currentStepIndexRef = useRef<number>(-1);
  const currentStepMessageIdRef = useRef<string | null>(null);

  // Real-time actions tracking
  const [stepRealTimeActions, setStepRealTimeActions] = useState<Map<number, string[]>>(new Map());

  // Step timers for duration tracking
  const [stepStartTimes, setStepStartTimes] = useState<Map<number, number>>(new Map());
  const [currentStepDuration, setCurrentStepDuration] = useState(0);

  // Update duration for active step
  useEffect(() => {
    const activeStep = workflowSteps.find(s => s.status === 'running');
    if (!activeStep || !loading) {
      setCurrentStepDuration(0);
      return;
    }

    const stepStartTime = stepStartTimes.get(activeStep.stepIndex) || Date.now();
    const interval = setInterval(() => {
      setCurrentStepDuration(Math.floor((Date.now() - stepStartTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [workflowSteps, loading, stepStartTimes]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [selectedStoreIds, setSelectedStoreIds] = useState<number[]>([]);
  const [selectedFileIds, setSelectedFileIds] = useState<number[]>([]);

  const sidebarContext = useContext(SidebarCollapsedContext);
  const [localIsCollapsed, setLocalIsCollapsed] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('sidebar_collapsed');
    setLocalIsCollapsed(saved === 'true');

    const handleStorageChange = () => {
      const saved = localStorage.getItem('sidebar_collapsed');
      setLocalIsCollapsed(saved === 'true');
    };

    const handleSidebarToggle = () => {
      const saved = localStorage.getItem('sidebar_collapsed');
      setLocalIsCollapsed(saved === 'true');
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('sidebarToggle', handleSidebarToggle);

    const interval = setInterval(() => {
      const saved = localStorage.getItem('sidebar_collapsed');
      const newValue = saved === 'true';
      setLocalIsCollapsed(prev => prev !== newValue ? newValue : prev);
    }, 100);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('sidebarToggle', handleSidebarToggle);
      clearInterval(interval);
    };
  }, []);

  const isCollapsed = sidebarContext?.isCollapsed ?? localIsCollapsed;
  const [isXlScreen, setIsXlScreen] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsXlScreen(window.innerWidth >= 1280);
    };
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Load sub-agents from workflow_config
  useEffect(() => {
    const loadSubAgents = async () => {
      if (!agent.workflow_config?.agents || !Array.isArray(agent.workflow_config.agents)) {
        return;
      }

      try {
        setLoadingSubAgents(true);
        const subAgentIds = agent.workflow_config.agents;
        const loadedSubAgents: SubAgent[] = [];
        const steps: WorkflowStep[] = [];

        for (let i = 0; i < subAgentIds.length; i++) {
          try {
            const subAgentData = await apiClient.get<Agent>(`/api/agents/${subAgentIds[i]}`);
            loadedSubAgents.push({
              id: subAgentData.id,
              name: subAgentData.name,
              icon: subAgentData.icon || null,
            });
            steps.push({
              stepIndex: i,
              agentId: subAgentData.id,
              agentName: subAgentData.name,
              status: 'pending',
            });
          } catch (error) {
            console.error(`Failed to load sub-agent ${subAgentIds[i]}:`, error);
            steps.push({
              stepIndex: i,
              agentId: subAgentIds[i],
              agentName: `Agente ${i + 1}`,
              status: 'error',
            });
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


  // Load session history
  useEffect(() => {
    const sessionParam = searchParams?.get('session');
    if (sessionParam) {
      if (sessionId === sessionParam && messages.length > 0) {
        return;
      }
      loadSessionHistory(sessionParam);
    } else {
      setMessages([]);
      setSessionId(null);
      setLoadingHistory(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const loadSessionHistory = async (sessionIdParam: string) => {
    try {
      setLoadingHistory(true);
      setSessionId(sessionIdParam);

      const history: { session_id: string; messages: Array<{ role: string; content: string; timestamp?: string }> } = await apiClient.get(
        `/api/conversations/sessions/${sessionIdParam}`
      );

      const loadedMessages: Message[] = [];
      const loadedWorkflowSteps: WorkflowStep[] = [];

      history.messages.forEach((msg, idx) => {
        let files: MessageFile[] | undefined;
        const metadata = (msg as any).metadata || (msg as any).message_metadata;

        // Extract workflow metadata
        const workflowMetadata = metadata && metadata.workflow_type === 'sequential' ? metadata : null;
        const stepIndex = workflowMetadata?.step_index;
        const agentName = workflowMetadata?.agent_name;
        const stepStatus = workflowMetadata?.step_status || (workflowMetadata?.is_final ? undefined : 'done');
        const isFinal = workflowMetadata?.is_final === true;

        if (metadata && metadata.files && Array.isArray(metadata.files)) {
          const fileMap = new Map<string, any>();
          for (const file of metadata.files) {
            const fileName = file.name || 'arquivo';
            const fileType = file.mime_type || file.type || 'application/octet-stream';
            const isPdf = fileType === 'application/pdf' || file.type === 'pdf' ||
              (fileName && fileName.toLowerCase().endsWith('.pdf')) ||
              (file.original_type === 'pdf' || file.original_mime_type === 'application/pdf');

            if (fileMap.has(fileName)) {
              const existing = fileMap.get(fileName);
              const existingIsPdf = existing.mime_type === 'application/pdf' || existing.type === 'pdf' ||
                (existing.original_type === 'pdf' || existing.original_mime_type === 'application/pdf');
              if (isPdf && !existingIsPdf) {
                fileMap.set(fileName, file);
              }
            } else {
              fileMap.set(fileName, file);
            }
          }

          files = Array.from(fileMap.values()).map((file: any) => {
            const fileType = file.mime_type || file.type || 'application/octet-stream';
            const isImage = fileType.startsWith('image/');
            const isPdf = fileType === 'application/pdf' || file.type === 'pdf' ||
              (file.name && file.name.toLowerCase().endsWith('.pdf')) ||
              (file.original_type === 'pdf' || file.original_mime_type === 'application/pdf');

            let fileUrl: string | undefined;
            if ((isImage || isPdf) && file.base64) {
              fileUrl = file.base64;
            } else if ((isImage || isPdf) && file.data) {
              const mimeType = isPdf ? 'application/pdf' : fileType;
              fileUrl = typeof file.data === 'string' && file.data.startsWith('data:')
                ? file.data
                : `data:${mimeType};base64,${file.data}`;
            }

            const finalType = file.original_mime_type || fileType;
            const finalMimeType = file.original_mime_type || file.mime_type || fileType;

            return {
              name: file.name || 'arquivo',
              type: finalType,
              size: file.size || 0,
              url: fileUrl,
              base64: file.base64 || ((isImage || isPdf) && file.data ? (typeof file.data === 'string' && file.data.startsWith('data:') ? file.data : `data:${finalMimeType};base64,${file.data}`) : undefined),
            };
          });
        }

        // Filter out internal context messages that shouldn't be displayed to the user
        // These are messages that contain "Contexto das etapas anteriores" which are
        // internal messages passed between workflow steps, not actual user messages
        if (msg.role === 'user' && msg.content && (
          msg.content.includes('Contexto das etapas anteriores') ||
          msg.content.includes('Mensagem original do usuário:') ||
          msg.content.includes('Continue o trabalho com base no contexto acima')
        )) {
          // Skip this message - it's an internal context message, not a real user message
          return;
        }

        // Build message with workflow metadata
        const message: Message = {
          id: `msg-${msg.timestamp || Date.now()}-${idx}-${Math.random().toString(36).substr(2, 9)}`,
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
          timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
          files: files,
        };

        // Add workflow step information if present
        if (msg.role === 'assistant' && workflowMetadata) {
          if (stepIndex !== undefined && agentName) {
            // This is a workflow step message
            message.stepIndex = stepIndex;
            message.agentName = agentName;
            message.stepStatus = stepStatus as 'done' | 'error' | undefined;

            // Add to workflow steps if not already present
            if (!loadedWorkflowSteps.find(s => s.stepIndex === stepIndex)) {
              loadedWorkflowSteps.push({
                stepIndex: stepIndex,
                agentId: workflowMetadata.agent_id || '',
                agentName: agentName,
                status: (stepStatus as 'done' | 'error') || 'done'
              });
            }
          } else if (isFinal) {
            // This is the final message - no stepIndex
            message.stepIndex = undefined;
          }
        }

        loadedMessages.push(message);
      });

      // Sort workflow steps by stepIndex
      loadedWorkflowSteps.sort((a, b) => a.stepIndex - b.stepIndex);

      // Merge loaded workflow steps with existing ones (from workflow_config)
      // This ensures we have all steps even if some weren't executed yet
      if (loadedWorkflowSteps.length > 0) {
        setWorkflowSteps(prev => {
          const merged = new Map<number, WorkflowStep>();

          // Add existing steps from workflow_config
          prev.forEach(step => {
            merged.set(step.stepIndex, step);
          });

          // Override with loaded steps (they have actual status)
          loadedWorkflowSteps.forEach(step => {
            merged.set(step.stepIndex, step);
          });

          return Array.from(merged.values()).sort((a, b) => a.stepIndex - b.stepIndex);
        });
      } else {
        // If no workflow steps loaded, keep existing ones
        // (they will be initialized from workflow_config)
      }

      setMessages(loadedMessages);
    } catch (error) {
      setSessionId(null);
      setMessages([]);
    } finally {
      setLoadingHistory(false);
    }
  };


  useEffect(() => {
    if (!loading && messages.length > 0) {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }

      scrollTimeoutRef.current = setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 100);
    }

    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, [messages, loading]);


  const handleStartAgent = useCallback(async () => {
    const defaultMessage = 'Assuma seu papel como especialista e me ajude com clareza e objetividade.';

    const userMessage: Message = {
      id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role: 'user',
      content: defaultMessage,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setLoading(true);

    // Reset workflow steps to pending
    setWorkflowSteps(prev => prev.map(step => ({ ...step, status: 'pending' as const })));
    currentStepIndexRef.current = -1;
    currentStepMessageIdRef.current = null;

    // Reset real-time actions and timers
    setStepRealTimeActions(new Map());
    setStepStartTimes(new Map());


    setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);

    try {
      const localStorageModel = typeof window !== 'undefined' ? localStorage.getItem('selectedModel') : null;

      let selectedModel: string;

      if (localStorageModel && localStorageModel.trim() !== '') {
        selectedModel = localStorageModel;
      } else if (model && model.trim() !== '') {
        selectedModel = model;
      } else if (agent.model) {
        selectedModel = agent.model;
      } else if (models && models.length > 0) {
        selectedModel = models[0].id;
      } else {
        selectedModel = 'openai/gpt-4o';
      }

      const tempSessionId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const requestBody = {
        message: defaultMessage,
        agent_id: agent.id,
        session_id: tempSessionId,
        model: selectedModel,
        file_search_store_ids: agent.use_file_search && selectedStoreIds.length > 0 ? selectedStoreIds : undefined,
        file_search_file_ids: agent.use_file_search && selectedFileIds.length > 0 ? selectedFileIds : undefined,
      };

      // Accumulated response content from API
      let fullResponseFromAPI = '';
      let displayedContent = '';
      let updateScheduled = false;
      let shouldStopProcessing = false;

      const updateMessageContent = (content: string) => {
        setMessages(prev => {
          const newMessages = [...prev];
          for (let i = newMessages.length - 1; i >= 0; i--) {
            if (newMessages[i].role === 'assistant' && newMessages[i].id === currentStepMessageIdRef.current) {
              newMessages[i] = {
                ...newMessages[i],
                content: content,
              };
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
          requestAnimationFrame(() => {
            updateMessageContent(displayedContent);
            updateScheduled = false;
          });
        }
      };

      let chunkCount = 0;
      let sessionMetadataProcessed = false;

      const sessionJsonPattern = /\{"type"\s*:\s*"session"[^}]*"session_id"\s*:\s*"[^"]*"[^}]*"is_new"\s*:\s*(true|false)\s*\}\s*/g;
      const errorJsonPattern = /\{"type"\s*:\s*"error"[^}]*\}/g;
      const workflowStepPattern = /\{"type"\s*:\s*"workflow_step"[^}]*\}/g;
      const workflowCompletePattern = /\{"type"\s*:\s*"workflow_complete"[^}]*\}/g;
      const thoughtJsonPattern = /\{"type"\s*:\s*"thought"[^}]*\}/g;

      await apiClient.postStream(
        '/api/agents/chat/stream',
        requestBody,
        (chunk: string) => {
          if (shouldStopProcessing) return;
          chunkCount++;

          // Helper function to process actual content
          const processContentChunk = (content: string) => {
            if (!content) return;

            // 1. Check for workflow_complete
            if (content.includes('"type":"workflow_complete"')) {
              const match = content.match(workflowCompletePattern);
              if (match) {
                console.log(`🏁 Workflow completo - todas as etapas finalizadas`);
                setWorkflowSteps(prev => prev.map(step => ({ ...step, status: 'done' as const })));
                setMessages(prev => prev.map(msg => {
                  if (msg.stepIndex !== undefined && msg.stepIndex === workflowSteps.length - 1) {
                    return { ...msg, stepStatus: 'done' as const };
                  }
                  return msg;
                }));
                currentStepMessageIdRef.current = null;
                setTimeout(() => {
                  if (messagesEndRef.current) {
                    messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
                  }
                }, 300);

                const remaining = content.replace(match[0], '');
                if (remaining) processContentChunk(remaining);
                return;
              }
            }

            // 2. Check for workflow_step
            if (content.includes('"type":"workflow_step"')) {
              const match = content.match(workflowStepPattern);
              if (match) {
                try {
                  const parsed = JSON.parse(match[0]);
                  if (parsed.status === 'start') {
                    const stepIndex = parsed.step_index;
                    currentStepIndexRef.current = stepIndex;
                    console.log(`🔄 Workflow step ${stepIndex + 1}/${parsed.total_steps} started: ${parsed.agent_name}`);

                    setStepStartTimes(prev => {
                      const newMap = new Map(prev);
                      newMap.set(stepIndex, Date.now());
                      return newMap;
                    });

                    setStepRealTimeActions(prev => {
                      const newMap = new Map(prev);
                      newMap.set(stepIndex, []);
                      return newMap;
                    });

                    setWorkflowSteps(prev => prev.map(step =>
                      step.stepIndex === stepIndex
                        ? { ...step, status: 'running' as const }
                        : step.stepIndex < stepIndex
                          ? { ...step, status: 'done' as const }
                          : step
                    ));

                    const stepMessage: Message = {
                      id: `step-${stepIndex}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                      role: 'assistant',
                      content: '',
                      timestamp: new Date(),
                      stepIndex: stepIndex,
                      agentName: parsed.agent_name,
                      stepStatus: 'running',
                      realTimeActions: [],
                    };

                    currentStepMessageIdRef.current = stepMessage.id;
                    fullResponseFromAPI = '';
                    setMessages(prev => [...prev, stepMessage]);
                  } else if (parsed.status === 'end') {
                    const stepIndex = parsed.step_index;
                    console.log(`✅ Workflow step ${stepIndex + 1}/${parsed.total_steps} ended: ${parsed.agent_name}`);

                    setWorkflowSteps(prev => prev.map(step =>
                      step.stepIndex === stepIndex
                        ? { ...step, status: 'done' as const }
                        : step
                    ));

                    setMessages(prev => prev.map(msg =>
                      msg.id === currentStepMessageIdRef.current
                        ? { ...msg, stepStatus: 'done' as const }
                        : msg
                    ));

                    currentStepMessageIdRef.current = null;
                  }

                  const remaining = content.replace(match[0], '');
                  if (remaining) processContentChunk(remaining);
                  return;
                } catch (e) { }
              }
            }

            // 3. Check for thought JSON
            if (content.includes('"type":"thought"')) {
              const match = content.match(thoughtJsonPattern);
              if (match) {
                try {
                  const thoughtData = JSON.parse(match[0]);
                  const thoughtContent = thoughtData.content;

                  setMessages(prev => {
                    const newMessages = [...prev];
                    const lastMsg = newMessages[newMessages.length - 1];
                    if (lastMsg && lastMsg.role === 'assistant') {
                      lastMsg.thoughts = [...(lastMsg.thoughts || []), thoughtContent];
                    }
                    return newMessages;
                  });

                  const remaining = content.replace(match[0], '');
                  if (remaining) processContentChunk(remaining);
                  return;
                } catch (e) { }
              }
            }

            // 4. Check for error JSON
            if (content.includes('"type":"error"')) {
              const match = content.match(errorJsonPattern);
              if (match) {
                try {
                  const errorData = JSON.parse(match[0]);
                  shouldStopProcessing = true;
                  displayedContent = '';

                  if (errorData.code === 'token_limit') {
                    toast.error('Limite de tokens atingido', {
                      description: errorData.message || 'Você atingiu o limite mensal do seu plano.',
                      action: {
                        label: 'Fazer Upgrade',
                        onClick: () => router.push('/settings?tab=payment'),
                      },
                      duration: 10000,
                    });
                  } else {
                    toast.error('Erro', {
                      description: errorData.message || errorData.error || 'Algo deu errado.',
                      duration: 5000,
                    });
                  }

                  if (currentStepIndexRef.current >= 0) {
                    setWorkflowSteps(prev => prev.map(step =>
                      step.stepIndex === currentStepIndexRef.current
                        ? { ...step, status: 'error' as const }
                        : step
                    ));

                    setMessages(prev => prev.map(msg =>
                      msg.id === currentStepMessageIdRef.current
                        ? { ...msg, stepStatus: 'error' as const }
                        : msg
                    ));
                  }

                  setMessages(prev => {
                    if (currentStepMessageIdRef.current) {
                      return prev.filter(msg => msg.id !== currentStepMessageIdRef.current);
                    }
                    return prev.slice(0, -1);
                  });
                  setLoading(false);
                  return;
                } catch (e) { }
              }
            }

            // 5. Handle text content
            if (content.trim() && !content.startsWith('{')) {
              // If no step message exists yet, create one (fallback)
              if (!currentStepMessageIdRef.current && workflowSteps.length > 0) {
                const defaultStepIndex = currentStepIndexRef.current >= 0 ? currentStepIndexRef.current : 0;
                const stepMessage: Message = {
                  id: `step-default-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                  role: 'assistant',
                  content: '',
                  timestamp: new Date(),
                  stepIndex: defaultStepIndex,
                  agentName: workflowSteps[defaultStepIndex]?.agentName || 'Agente',
                  stepStatus: 'running',
                  realTimeActions: [],
                };

                currentStepMessageIdRef.current = stepMessage.id;
                currentStepIndexRef.current = defaultStepIndex;
                fullResponseFromAPI = '';

                setStepStartTimes(prev => {
                  const newMap = new Map(prev);
                  newMap.set(defaultStepIndex, Date.now());
                  return newMap;
                });

                setWorkflowSteps(prev => prev.map(step =>
                  step.stepIndex === defaultStepIndex
                    ? { ...step, status: 'running' as const }
                    : step
                ));

                setMessages(prev => [...prev, stepMessage]);
              }

              // Append content to current step message
              if (currentStepMessageIdRef.current) {
                fullResponseFromAPI += content;
                displayedContent = fullResponseFromAPI;
                scheduleUpdate(displayedContent);
              }
            }
          };

          // Process session metadata if not already done
          if (!sessionMetadataProcessed && chunk.includes('"type":"session"')) {
            const match = chunk.match(sessionJsonPattern);
            if (match) {
              try {
                const metadata = JSON.parse(match[0]);
                if (metadata.type === 'session' && metadata.session_id) {
                  // Don't set session ID for default message in handleStartAgent
                  sessionMetadataProcessed = true;

                  const remaining = chunk.replace(match[0], '');
                  if (remaining) processContentChunk(remaining);
                  return;
                }
              } catch (e) { }
            }
          }

          // Process the chunk
          processContentChunk(chunk);
        },
        true,
        undefined
      );

      requestAnimationFrame(() => {
        updateMessageContent(fullResponseFromAPI);
      });

    } catch (error: any) {
      const isTokenError = error.message?.includes('Token limit exceeded') ||
        error.message?.includes('limite de tokens') ||
        (error.detail && typeof error.detail === 'object' && error.detail.error === 'Token limit exceeded');

      if (isTokenError) {
        toast.error('Limite de tokens atingido', {
          description: 'Você atingiu o limite mensal do seu plano. Faça upgrade para continuar.',
          action: {
            label: 'Fazer Upgrade',
            onClick: () => router.push('/settings?tab=payment'),
          },
          duration: 10000,
        });
      } else {
        toast.error('Erro ao iniciar agente', {
          description: error.message || 'Algo deu errado. Tente novamente.',
          duration: 5000,
        });
      }

      setMessages(prev => prev.slice(0, -2));
    } finally {
      setLoading(false);
    }
  }, [sessionId, model, agent.id, agent.use_file_search, selectedStoreIds, selectedFileIds, router, models]);

  const handleSendMessage = useCallback(async (messageText: string, filesToSend: File[] = []) => {
    if ((!messageText || !messageText.trim()) && filesToSend.length === 0) {
      return;
    }

    const messageFilesPromises = filesToSend.map(async (file) => {
      const kind = getFileKind(file);
      const isImage = kind === 'image';
      const isPdf = kind === 'pdf';
      let base64Data: string | undefined;

      if (isImage || isPdf) {
        try {
          base64Data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const result = reader.result as string;
              resolve(result);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
        } catch (error) {
          console.error('Error converting file to base64:', error);
        }
      }

      return {
        name: file.name,
        type: file.type,
        size: file.size,
        url: isImage || isPdf ? base64Data : undefined,
        base64: base64Data,
      } as MessageFile;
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

    // Reset workflow steps to pending
    setWorkflowSteps(prev => prev.map(step => ({ ...step, status: 'pending' as const })));
    currentStepIndexRef.current = -1;
    currentStepMessageIdRef.current = null;

    // Reset real-time actions and timers
    setStepRealTimeActions(new Map());
    setStepStartTimes(new Map());


    setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);

    try {
      const localStorageModel = typeof window !== 'undefined' ? localStorage.getItem('selectedModel') : null;

      let selectedModel: string;

      if (localStorageModel && localStorageModel.trim() !== '') {
        selectedModel = localStorageModel;
      } else if (model && model.trim() !== '') {
        selectedModel = model;
      } else if (agent.model) {
        selectedModel = agent.model;
      } else if (models && models.length > 0) {
        selectedModel = models[0].id;
      } else {
        selectedModel = 'openai/gpt-4o';
      }

      const isFirstRealMessage = messages.length > 0 && !sessionId;

      const requestBody = {
        message: messageText,
        agent_id: agent.id,
        session_id: isFirstRealMessage ? undefined : (sessionId || undefined),
        model: selectedModel,
        file_search_store_ids: agent.use_file_search && selectedStoreIds.length > 0 ? selectedStoreIds : undefined,
        file_search_file_ids: agent.use_file_search && selectedFileIds.length > 0 ? selectedFileIds : undefined,
      };

      // Accumulated response content from API
      let fullResponseFromAPI = '';
      let displayedContent = '';
      let updateScheduled = false;
      let shouldStopProcessing = false;

      const updateMessageContent = (content: string) => {
        setMessages(prev => {
          const newMessages = [...prev];
          for (let i = newMessages.length - 1; i >= 0; i--) {
            if (newMessages[i].role === 'assistant' && newMessages[i].id === currentStepMessageIdRef.current) {
              newMessages[i] = {
                ...newMessages[i],
                content: content,
              };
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
          requestAnimationFrame(() => {
            updateMessageContent(displayedContent);
            updateScheduled = false;
          });
        }
      };

      const sessionJsonPattern = /\{"type"\s*:\s*"session"[^}]*"session_id"\s*:\s*"[^"]*"[^}]*"is_new"\s*:\s*(true|false)\s*\}\s*/g;
      const errorJsonPattern = /\{"type"\s*:\s*"error"[^}]*\}/g;
      const workflowStepPattern = /\{"type"\s*:\s*"workflow_step"[^}]*\}/g;
      const workflowCompletePattern = /\{"type"\s*:\s*"workflow_complete"[^}]*\}/g;
      const thoughtJsonPattern = /\{"type"\s*:\s*"thought"[^}]*\}/g;
      let chunkCount = 0;
      let sessionMetadataProcessed = false;

      await apiClient.postStream(
        '/api/agents/chat/stream',
        requestBody,
        (chunk: string) => {
          if (shouldStopProcessing) return;
          chunkCount++;

          // Helper function to process actual content
          const processContentChunk = (content: string) => {
            if (!content) return;

            // 1. Check for workflow_complete
            if (content.includes('"type":"workflow_complete"')) {
              const match = content.match(workflowCompletePattern);
              if (match) {
                console.log(`🏁 Workflow completo - todas as etapas finalizadas`);
                setWorkflowSteps(prev => prev.map(step => ({ ...step, status: 'done' as const })));
                setMessages(prev => prev.map(msg => {
                  if (msg.stepIndex !== undefined && msg.stepIndex === workflowSteps.length - 1) {
                    return { ...msg, stepStatus: 'done' as const };
                  }
                  return msg;
                }));
                currentStepMessageIdRef.current = null;
                setTimeout(() => {
                  if (messagesEndRef.current) {
                    messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
                  }
                }, 300);

                const remaining = content.replace(match[0], '');
                if (remaining) processContentChunk(remaining);
                return;
              }
            }

            // 2. Check for workflow_step
            if (content.includes('"type":"workflow_step"')) {
              const match = content.match(workflowStepPattern);
              if (match) {
                try {
                  const parsed = JSON.parse(match[0]);
                  if (parsed.status === 'start') {
                    const stepIndex = parsed.step_index;
                    currentStepIndexRef.current = stepIndex;
                    console.log(`🔄 Workflow step ${stepIndex + 1}/${parsed.total_steps} started: ${parsed.agent_name}`);

                    setStepStartTimes(prev => {
                      const newMap = new Map(prev);
                      newMap.set(stepIndex, Date.now());
                      return newMap;
                    });

                    setStepRealTimeActions(prev => {
                      const newMap = new Map(prev);
                      newMap.set(stepIndex, []);
                      return newMap;
                    });

                    setWorkflowSteps(prev => prev.map(step =>
                      step.stepIndex === stepIndex
                        ? { ...step, status: 'running' as const }
                        : step.stepIndex < stepIndex
                          ? { ...step, status: 'done' as const }
                          : step
                    ));

                    const stepMessage: Message = {
                      id: `step-${stepIndex}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                      role: 'assistant',
                      content: '',
                      timestamp: new Date(),
                      stepIndex: stepIndex,
                      agentName: parsed.agent_name,
                      stepStatus: 'running',
                      realTimeActions: [],
                    };

                    currentStepMessageIdRef.current = stepMessage.id;
                    fullResponseFromAPI = '';
                    setMessages(prev => [...prev, stepMessage]);
                  } else if (parsed.status === 'end') {
                    const stepIndex = parsed.step_index;
                    console.log(`✅ Workflow step ${stepIndex + 1}/${parsed.total_steps} ended: ${parsed.agent_name}`);

                    setWorkflowSteps(prev => prev.map(step =>
                      step.stepIndex === stepIndex
                        ? { ...step, status: 'done' as const }
                        : step
                    ));

                    setMessages(prev => prev.map(msg =>
                      msg.id === currentStepMessageIdRef.current
                        ? { ...msg, stepStatus: 'done' as const }
                        : msg
                    ));

                    currentStepMessageIdRef.current = null;
                  }

                  const remaining = content.replace(match[0], '');
                  if (remaining) processContentChunk(remaining);
                  return;
                } catch (e) { }
              }
            }

            // 3. Check for thought JSON
            if (content.includes('"type":"thought"')) {
              const match = content.match(thoughtJsonPattern);
              if (match) {
                try {
                  const thoughtData = JSON.parse(match[0]);
                  const thoughtContent = thoughtData.content;

                  setMessages(prev => {
                    const newMessages = [...prev];
                    const lastMsg = newMessages[newMessages.length - 1];
                    if (lastMsg && lastMsg.role === 'assistant') {
                      lastMsg.thoughts = [...(lastMsg.thoughts || []), thoughtContent];
                    }
                    return newMessages;
                  });

                  const remaining = content.replace(match[0], '');
                  if (remaining) processContentChunk(remaining);
                  return;
                } catch (e) { }
              }
            }

            // 4. Check for error JSON
            if (content.includes('"type":"error"')) {
              const match = content.match(errorJsonPattern);
              if (match) {
                try {
                  const errorData = JSON.parse(match[0]);
                  shouldStopProcessing = true;
                  displayedContent = '';

                  if (errorData.code === 'token_limit') {
                    toast.error('Limite de tokens atingido', {
                      description: errorData.message || 'Você atingiu o limite mensal do seu plano.',
                      action: {
                        label: 'Fazer Upgrade',
                        onClick: () => router.push('/settings?tab=payment'),
                      },
                      duration: 10000,
                    });
                  } else {
                    toast.error('Erro', {
                      description: errorData.message || errorData.error || 'Algo deu errado.',
                      duration: 5000,
                    });
                  }

                  if (currentStepIndexRef.current >= 0) {
                    setWorkflowSteps(prev => prev.map(step =>
                      step.stepIndex === currentStepIndexRef.current
                        ? { ...step, status: 'error' as const }
                        : step
                    ));

                    setMessages(prev => prev.map(msg =>
                      msg.id === currentStepMessageIdRef.current
                        ? { ...msg, stepStatus: 'error' as const }
                        : msg
                    ));
                  }

                  setMessages(prev => {
                    if (currentStepMessageIdRef.current) {
                      return prev.filter(msg => msg.id !== currentStepMessageIdRef.current);
                    }
                    return prev.slice(0, -1);
                  });
                  setLoading(false);
                  return;
                } catch (e) { }
              }
            }

            // 5. Handle text content
            if (content.trim() && !content.startsWith('{')) {
              // If no step message exists yet, create one (fallback)
              if (!currentStepMessageIdRef.current && workflowSteps.length > 0) {
                const defaultStepIndex = currentStepIndexRef.current >= 0 ? currentStepIndexRef.current : 0;
                const stepMessage: Message = {
                  id: `step-default-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                  role: 'assistant',
                  content: '',
                  timestamp: new Date(),
                  stepIndex: defaultStepIndex,
                  agentName: workflowSteps[defaultStepIndex]?.agentName || 'Agente',
                  stepStatus: 'running',
                  realTimeActions: [],
                };

                currentStepMessageIdRef.current = stepMessage.id;
                currentStepIndexRef.current = defaultStepIndex;
                fullResponseFromAPI = '';

                setStepStartTimes(prev => {
                  const newMap = new Map(prev);
                  newMap.set(defaultStepIndex, Date.now());
                  return newMap;
                });

                setWorkflowSteps(prev => prev.map(step =>
                  step.stepIndex === defaultStepIndex
                    ? { ...step, status: 'running' as const }
                    : step
                ));

                setMessages(prev => [...prev, stepMessage]);
              }

              // Append content to current step message
              if (currentStepMessageIdRef.current) {
                fullResponseFromAPI += content;
                displayedContent = fullResponseFromAPI;
                scheduleUpdate(displayedContent);
              }
            }
          };

          // Process session metadata if not already done
          if (!sessionMetadataProcessed && chunk.includes('"type":"session"')) {
            const match = chunk.match(sessionJsonPattern);
            if (match) {
              try {
                const metadata = JSON.parse(match[0]);
                if (metadata.type === 'session' && metadata.session_id) {
                  setSessionId(metadata.session_id);
                  sessionMetadataProcessed = true;

                  window.dispatchEvent(new CustomEvent('newSessionCreated', {
                    detail: { sessionId: metadata.session_id }
                  }));

                  if (metadata.is_new && !sessionId) {
                    router.replace(`/agents/${agent.id}?session=${metadata.session_id}`);
                    checkTokenLimit().catch(err => console.error('Error checking token limit:', err));
                  }

                  const remaining = chunk.replace(match[0], '');
                  if (remaining) processContentChunk(remaining);
                  return;
                }
              } catch (e) { }
            }
          }

          // Process the chunk
          processContentChunk(chunk);
        },
        true,
        filesToSend.length > 0 ? filesToSend : undefined
      );

      requestAnimationFrame(() => {
        updateMessageContent(fullResponseFromAPI);
      });

    } catch (error: any) {
      const isTokenError = error.message?.includes('Token limit exceeded') ||
        error.message?.includes('limite de tokens') ||
        (error.detail && typeof error.detail === 'object' && error.detail.error === 'Token limit exceeded');

      if (isTokenError) {
        toast.error('Limite de tokens atingido', {
          description: 'Você atingiu o limite mensal do seu plano. Faça upgrade para continuar.',
          action: {
            label: 'Fazer Upgrade',
            onClick: () => router.push('/settings?tab=payment'),
          },
          duration: 10000,
        });
      } else {
        toast.error('Erro ao enviar mensagem', {
          description: error.message || 'Algo deu errado. Tente novamente.',
          duration: 5000,
        });
      }

      setMessages(prev => prev.slice(0, -2));
    } finally {
      setLoading(false);
    }
  }, [sessionId, model, agent.id, agent.use_file_search, selectedStoreIds, selectedFileIds, router, models, messages]);

  const checkTokenLimit = async (): Promise<boolean> => {
    try {
      const tokenResponse = await fetch('/api/auth/token');
      if (tokenResponse.ok) {
        const { token } = await tokenResponse.json();
        if (token) {
          apiClient.setToken(token);
        }
      }

      const stats = await apiClient.get<any>('/api/tokens/usage');

      const remaining = stats?.tokens?.remaining ?? 0;
      const limit = stats?.tokens?.limit ?? 0;

      return remaining > 0 || limit === 0;
    } catch (error) {
      console.error('Error checking token limit:', error);
      return true;
    }
  };


  const handleDeleteAgent = async () => {
    try {
      setDeleting(true);
      await apiClient.delete(`/api/agents/${agent.id}`);
      toast.success('Agente deletado com sucesso!');
      router.push('/agents');
    } catch (error: any) {
      toast.error(error.message || 'Falha ao deletar agente. Tente novamente.');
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
      description={agent.description || 'Agente Sequencial'}
    >
      <div className="flex h-full w-full flex-col">
        {/* Compact Progress Indicator */}
        {workflowSteps.length > 0 && (
          <div className="sticky top-0 z-40 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800">
            <Collapsible open={workflowProgressOpen} onOpenChange={setWorkflowProgressOpen}>
              <div className="px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {/* Status Indicator */}
                  {(() => {
                    const activeStep = workflowSteps.find(s => s.status === 'running');
                    const doneCount = workflowSteps.filter(s => s.status === 'done').length;
                    const isExecuting = activeStep !== undefined;

                    return (
                      <>
                        {isExecuting ? (
                          <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse shrink-0"></div>
                        ) : doneCount === workflowSteps.length ? (
                          <div className="h-2 w-2 rounded-full bg-green-500 shrink-0"></div>
                        ) : (
                          <div className="h-2 w-2 rounded-full bg-zinc-400 shrink-0"></div>
                        )}

                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          {isExecuting && activeStep ? (
                            <>
                              <span className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                                {activeStep.agentName}
                              </span>
                              <span className="text-xs text-zinc-500 dark:text-zinc-400 shrink-0">
                                • Pensando
                              </span>
                            </>
                          ) : doneCount === workflowSteps.length ? (
                            <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                              Concluído
                            </span>
                          ) : (
                            <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                              Aguardando
                            </span>
                          )}
                        </div>

                        {/* Progress Counter */}
                        <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shrink-0">
                          <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                            {doneCount}/{workflowSteps.length}
                          </span>
                        </div>
                      </>
                    );
                  })()}
                </div>

                {/* Expand Button */}
                <button
                  onClick={() => setWorkflowProgressOpen(!workflowProgressOpen)}
                  className="ml-2 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
                  title={workflowProgressOpen ? "Ocultar detalhes" : "Mostrar detalhes"}
                >
                  {workflowProgressOpen ? (
                    <HiChevronUp className="h-4 w-4 text-zinc-500" />
                  ) : (
                    <HiChevronDown className="h-4 w-4 text-zinc-500" />
                  )}
                </button>
              </div>

              {/* Expanded List (Collapsible) */}
              <CollapsibleContent>
                <div className="px-4 pb-3 pt-1 border-t border-zinc-200 dark:border-zinc-800">
                  <div className="space-y-2 pt-2">
                    {workflowSteps.map((step) => {
                      const SubAgentIcon = step.agentId && subAgents.find(sa => sa.id === step.agentId)
                        ? getAgentIcon(subAgents.find(sa => sa.id === step.agentId)?.icon)
                        : HiSparkles;

                      const isActive = step.status === 'running';
                      const isDone = step.status === 'done';
                      const isError = step.status === 'error';

                      return (
                        <div
                          key={step.stepIndex}
                          className={cn(
                            "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-colors",
                            isActive && "bg-blue-50 dark:bg-blue-950/30",
                            isDone && "bg-green-50 dark:bg-green-950/30",
                            isError && "bg-red-50 dark:bg-red-950/30",
                            step.status === 'pending' && "bg-zinc-50 dark:bg-zinc-900/50"
                          )}
                        >
                          <div className={cn(
                            "flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold shrink-0",
                            isActive && "bg-blue-600 dark:bg-blue-500 text-white",
                            isDone && "bg-green-600 dark:bg-green-500 text-white",
                            isError && "bg-red-600 dark:bg-red-500 text-white",
                            step.status === 'pending' && "bg-zinc-300 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400"
                          )}>
                            {isDone ? (
                              <HiCheck className="h-3 w-3" />
                            ) : isError ? (
                              <HiXMark className="h-3 w-3" />
                            ) : (
                              step.stepIndex + 1
                            )}
                          </div>
                          <SubAgentIcon className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            isActive && "text-blue-600 dark:text-blue-400",
                            isDone && "text-green-600 dark:text-green-400",
                            isError && "text-red-600 dark:text-red-400",
                            step.status === 'pending' && "text-zinc-400 dark:text-zinc-500"
                          )} />
                          <span className={cn(
                            "text-xs font-medium truncate flex-1",
                            isActive && "text-blue-900 dark:text-blue-100",
                            isDone && "text-green-900 dark:text-green-100",
                            isError && "text-red-900 dark:text-red-100",
                            step.status === 'pending' && "text-zinc-600 dark:text-zinc-400"
                          )}>
                            {step.agentName}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        )}

        {/* Header */}
        <div className={`sticky top-0 z-50 bg-white/80 backdrop-blur-sm dark:bg-zinc-950/80 transition-all duration-300 ${messages.length === 0 ? '' : 'hidden md:block'}`}>
          <div className="mx-auto max-w-4xl px-4 py-3 md:py-4">
            {messages.length === 0 && (
              <div className="flex flex-col md:hidden gap-3">
                <div className="flex items-center gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => router.back()}
                    className="h-9 w-9 flex-shrink-0"
                  >
                    <HiArrowLeft className="h-5 w-5" />
                  </Button>
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-transparent dark:border-zinc-800 flex-shrink-0">
                      <AnimatedGradientIcon
                        Icon={AgentIcon}
                        className="h-4 w-4"
                        uniqueId={`header-${agent.id}`}
                        key={agent.icon || 'default'}
                      />
                    </div>
                    <h1 className="text-base font-bold text-zinc-950 dark:text-white truncate">
                      {agent.name}
                    </h1>
                  </div>
                </div>
              </div>
            )}

            <div className="hidden md:flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => router.back()}
                  className="h-9 w-9"
                >
                  <HiArrowLeft className="h-5 w-5" />
                </Button>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-transparent dark:border-zinc-800">
                    <AgentIcon className="h-5 w-5 text-zinc-900 dark:text-zinc-100" />
                  </div>
                  <div>
                    <h1 className="text-lg font-bold text-zinc-950 dark:text-white">
                      {agent.name}
                    </h1>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-zinc-600 dark:text-zinc-400">
                        Workflow Sequencial
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {agent.user_id && user && agent.user_id === user.id && mounted && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9"
                      >
                        <HiCog6Tooth className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                      <DropdownMenuItem
                        onClick={() => setConfigOpen(!configOpen)}
                        className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800"
                      >
                        <span className="text-sm">Ver Configurações</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => router.push(`/agents/${agent.id}/edit`)}
                        className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800"
                      >
                        <span className="text-sm">Editar Agente</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setDeleteDialogOpen(true)}
                        className="text-red-600 dark:text-red-400 focus:bg-red-50 dark:focus:bg-red-950/20"
                      >
                        <span className="text-sm">Deletar Agente</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Agent Configuration Panel */}
        {mounted ? (
          <Collapsible open={configOpen} onOpenChange={setConfigOpen}>
            <CollapsibleContent>
              <div className="mx-auto max-w-4xl px-4 py-4 border-t border-zinc-200 dark:border-zinc-800">
                <div className="space-y-4">
                  {agent.description && (
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Descrição
                      </h3>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {agent.description}
                      </p>
                    </div>
                  )}

                  {agent.workflow_config?.agents && (
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                        Subagentes ({subAgents.length})
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {loadingSubAgents ? (
                          <span className="text-sm text-zinc-500">Carregando...</span>
                        ) : (
                          subAgents.map((subAgent) => {
                            const SubAgentIcon = getAgentIcon(subAgent.icon);
                            return (
                              <Badge key={subAgent.id} variant="secondary" className="text-xs flex items-center gap-1.5">
                                <SubAgentIcon className="h-3 w-3" />
                                {subAgent.name}
                              </Badge>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        ) : null}

        {/* Messages Area */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {loadingHistory ? (
            <div className="flex h-full items-center justify-center px-4">
              <div className="mx-auto flex max-w-4xl flex-col items-center justify-center">
                <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-zinc-950 dark:border-zinc-700 dark:border-t-white"></div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Carregando conversa...
                </p>
              </div>
            </div>
          ) : messages.length === 0 ? (
            /* Empty State - Subtle and clean */
            <div className="flex h-full items-center justify-center px-4 py-8 pb-32">
              <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center text-center">
                {/* Call to Action */}
                <div className="flex flex-col items-center gap-6">
                  {/* Start Agent Button - Primary CTA */}
                  <Button
                    onClick={handleStartAgent}
                    disabled={loading}
                    className="bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 px-10 py-7 text-lg font-semibold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed group"
                    size="lg"
                  >
                    {loading ? (
                      <div className="flex items-center gap-3">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent dark:border-zinc-950 dark:border-t-transparent"></div>
                        <span>Iniciando...</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span>Iniciar agente</span>
                        <HiArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                      </div>
                    )}
                  </Button>

                  <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400 bg-zinc-100/50 dark:bg-zinc-900/50 px-5 py-2.5 rounded-full border border-zinc-200/50 dark:border-zinc-800/50 backdrop-blur-sm">
                    <HiInformationCircle className="h-4 w-4 opacity-70" />
                    <span>Ou envie uma mensagem para começar</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="px-4 py-8">
              <div className="mx-auto max-w-4xl space-y-6">
                {messages.map((msg, idx) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'
                      }`}
                  >
                    {msg.role === 'user' ? (
                      <>
                        {msg.files && msg.files.length > 0 && (
                          <div className="mb-2 flex flex-wrap gap-2 max-w-[70%] justify-end">
                            {msg.files.map((file, fileIdx) => {
                              const kind = getFileKind({ name: file.name, type: file.type });
                              const imageUrl = kind === 'image' ? (file.url || (file as any).base64) : null;

                              const fileWithBase64 = kind === 'pdf' && !(file as any).base64 && file.url
                                ? { ...file, base64: file.url }
                                : file;

                              return (
                                <button
                                  key={fileIdx}
                                  onClick={() => setViewingFile(fileWithBase64)}
                                  className={kind === 'image' && imageUrl
                                    ? "cursor-pointer hover:opacity-90 transition-opacity"
                                    : "flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                                  }
                                >
                                  {kind === 'image' && imageUrl ? (
                                    <>
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={imageUrl}
                                        alt={file.name}
                                        className="h-24 w-24 object-cover rounded"
                                      />
                                    </>
                                  ) : (
                                    <>
                                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-700 flex-shrink-0">
                                        {kind === 'pdf' ? (
                                          <HiDocumentText className="h-6 w-6 text-red-600 dark:text-red-400" />
                                        ) : kind === 'doc' ? (
                                          <HiDocumentText className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                                        ) : kind === 'text' ? (
                                          <HiDocumentText className="h-6 w-6 text-zinc-600 dark:text-zinc-300" />
                                        ) : (
                                          <HiDocument className="h-6 w-6 text-zinc-500 dark:text-zinc-400" />
                                        )}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 truncate" title={file.name}>
                                          {file.name}
                                        </p>
                                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                          {(file.size / 1024).toFixed(1)} KB
                                        </p>
                                      </div>
                                    </>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <div className="max-w-[70%] rounded-2xl px-4 mr-5 py-3 bg-zinc-100 text-zinc-950 shadow-sm dark:from-white dark:to-zinc-100 dark:text-zinc-950">
                          {msg.content && (
                            <div className="text-sm leading-relaxed md:text-base">
                              <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="w-full max-w-full">
                        {/* Collapsible Step Block for Workflow Messages */}
                        {msg.stepIndex !== undefined && msg.agentName ? (
                          <StepCollapsibleBlock
                            message={msg}
                            workflowSteps={workflowSteps}
                            loading={loading}
                            isLastMessage={idx === messages.length - 1}
                            stepRealTimeActions={stepRealTimeActions}
                          />
                        ) : (msg.role === 'assistant' && msg.stepIndex === undefined && workflowSteps.length > 0 && workflowSteps.every(s => s.status === 'done' || s.status === 'error') && messages.slice(0, idx).some(m => m.stepIndex !== undefined)) || isFinalMessage(msg, messages, workflowSteps) ? (
                          /* Final message - show full content without summary */
                          <div className="w-full max-w-full rounded-2xl px-4 py-3 bg-transparent text-zinc-950 dark:text-zinc-100">
                            <div className="text-sm leading-relaxed md:text-base break-words">
                              <MessageBoxChat
                                key={`${msg.id}-${msg.content.length}`}
                                output={msg.content}
                                isStreaming={loading && idx === messages.length - 1 && msg.role === 'assistant'}
                                thoughts={msg.thoughts}
                              />
                            </div>
                          </div>
                        ) : (
                          /* Regular assistant message (non-workflow, non-final) */
                          <div className="w-full max-w-full rounded-2xl px-4 py-3 bg-transparent text-zinc-950 dark:text-zinc-100">
                            <div className="text-sm leading-relaxed md:text-base break-words">
                              <MessageBoxChat
                                key={`${msg.id}-${msg.content.length}`}
                                output={msg.content}
                                isStreaming={loading && idx === messages.length - 1 && msg.role === 'assistant'}
                                thoughts={msg.thoughts}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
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

        {/* Persistent Footer - Shows current step progress */}
        {(() => {
          const activeStep = workflowSteps.find(s => s.status === 'running');
          const doneCount = workflowSteps.filter(s => s.status === 'done').length;
          const isExecuting = activeStep !== undefined && loading;

          if (!isExecuting || !activeStep) return null;

          const minutes = Math.floor(currentStepDuration / 60);
          const seconds = currentStepDuration % 60;
          const durationStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

          return (
            <div className="sticky bottom-0 z-45 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm border-t border-zinc-200 dark:border-zinc-800 px-4 py-2">
              <div className="mx-auto max-w-4xl flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse shrink-0"></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                      {activeStep.agentName}
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 shrink-0">
                      • {durationStr}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 shrink-0">
                  <span className="font-medium">Pensando</span>
                  <div className="flex gap-1">
                    <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:-0.3s]"></div>
                    <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:-0.15s]"></div>
                    <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500"></div>
                  </div>
                </div>
                <div className="px-2 py-1 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shrink-0">
                  <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {doneCount + 1}/{workflowSteps.length}
                  </span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Input Bar */}
        <div
          className={`fixed bottom-0 z-50 bg-white/80 backdrop-blur-sm dark:bg-zinc-950/80 overflow-hidden transition-all duration-300 ${!mounted ? 'opacity-0' : 'opacity-100'}`}
          style={{
            left: isXlScreen ? (isCollapsed ? '98px' : '338px') : '0',
            right: isXlScreen ? '18px' : '0',
            paddingBottom: (() => {
              const activeStep = workflowSteps.find(s => s.status === 'running');
              return activeStep && loading ? '56px' : '0';
            })()
          }}
        >
          <div className="mx-auto max-w-4xl px-4 py-4 pb-safe md:pb-4 w-full">
            <ChatInput
              onSendMessage={(message, files) => {
                handleSendMessage(message, files).catch(console.error);
              }}
              isLoading={loading}
              placeholder="Digite sua mensagem..."
              disabled={loading || loadingHistory}
            />
          </div>
        </div>
      </div>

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
                  Tem certeza que deseja deletar o agente <strong className="text-zinc-950 dark:text-white">{agent.name}</strong>?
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
              onClick={handleDeleteAgent}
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

      {/* File Viewer Modal */}
      {viewingFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm"
          onClick={() => setViewingFile(null)}
        >
          <div
            className="relative w-[75vw] h-[75vh] max-w-[900px] max-h-[80vh] bg-white dark:bg-zinc-900 rounded-lg shadow-lg flex flex-col border border-zinc-200 dark:border-zinc-800"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setViewingFile(null)}
              className="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-zinc-100/80 dark:bg-zinc-800/80 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400 transition-colors"
              aria-label="Fechar visualizador"
            >
              <HiXMark className="h-4 w-4" />
            </button>

            <div className="p-3 flex-1 flex flex-col min-h-0">
              {(() => {
                const kind = getFileKind({ name: viewingFile.name, type: viewingFile.type });
                const fileBase64 = (viewingFile as any).base64;
                const fileUrl = viewingFile.url;

                let pdfUrl: string | null = null;
                if (kind === 'pdf') {
                  if (fileUrl) {
                    pdfUrl = fileUrl;
                  } else if (fileBase64) {
                    pdfUrl = fileBase64.startsWith('data:')
                      ? fileBase64
                      : `data:application/pdf;base64,${fileBase64}`;
                  }
                }

                const imageUrl = kind === 'image'
                  ? (fileUrl || fileBase64)
                  : null;

                if (kind === 'image' && imageUrl) {
                  return (
                    <div className="flex flex-col items-center flex-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imageUrl}
                        alt={viewingFile.name}
                        className="max-w-full max-h-[calc(75vh-60px)] object-contain rounded"
                      />
                      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                        {viewingFile.name} ({(viewingFile.size / 1024).toFixed(1)} KB)
                      </p>
                    </div>
                  );
                } else if (kind === 'pdf') {
                  if (pdfUrl) {
                    return (
                      <div className="flex flex-col items-center w-full h-full flex-1 min-h-0">
                        <iframe
                          src={pdfUrl}
                          className="w-full h-full min-h-0 border-0 rounded"
                          title={viewingFile.name}
                        />
                        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                          {viewingFile.name} ({(viewingFile.size / 1024).toFixed(1)} KB)
                        </p>
                      </div>
                    );
                  } else {
                    return (
                      <div className="flex flex-col items-center justify-center p-6 min-w-[250px]">
                        <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
                          <HiDocumentText className="h-8 w-8 text-red-600 dark:text-red-400" />
                        </div>
                        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                          {viewingFile.name}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                          PDF não disponível para visualização
                        </p>
                      </div>
                    );
                  }
                } else {
                  return (
                    <div className="flex flex-col items-center justify-center p-6 min-w-[250px]">
                      <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
                        {kind === 'doc' ? (
                          <HiDocumentText className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                        ) : kind === 'text' ? (
                          <HiDocumentText className="h-8 w-8 text-zinc-600 dark:text-zinc-300" />
                        ) : (
                          <HiDocument className="h-8 w-8 text-zinc-500 dark:text-zinc-400" />
                        )}
                      </div>
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                        {viewingFile.name}
                      </p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        {(viewingFile.size / 1024).toFixed(1)} KB
                      </p>
                      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                        Visualização não disponível para este tipo de arquivo
                      </p>
                    </div>
                  );
                }
              })()}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default function SequentialAgent(props: Props) {
  return (
    <Suspense fallback={
      <DashboardLayout user={props.user} userDetails={props.userDetails} title={props.agent.name} description={props.agent.description || ''}>
        <div className="flex h-full items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-zinc-950 dark:border-zinc-700 dark:border-t-white"></div>
        </div>
      </DashboardLayout>
    }>
      <SequentialAgentContent {...props} />
    </Suspense>
  );
}
