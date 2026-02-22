'use client';

import { useState, useEffect, useRef, useCallback, Suspense, useContext } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import DashboardLayout from '@/components/layout';
import { dashboardRoutes } from '@/components/routes';
import { shouldShowDashboardSidebar } from '@/lib/roles';
import MessageBoxChat from '@/components/MessageBoxChat';
import AudioSummaryPlayer from '@/components/AudioSummaryPlayer';
import { ChatInput } from '../../ai-chat/ChatInput';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { apiClient, ConversationHistory } from '@/lib/apiClient';
import { useModel } from '@/contexts/ModelContext';
import { SidebarCollapsedContext } from '@/contexts/layout';
import { useMounted } from '@/hooks/use-mounted';
import {
  ArrowLeftIcon,
  SparklesIcon,
  PaperClipIcon,
  MicrophoneIcon,
  ArrowUpIcon,
  XMarkIcon,
  CheckIcon,
  InformationCircleIcon,
  Cog6ToothIcon,
  XCircleIcon,
  PhotoIcon,
  DocumentTextIcon,
  DocumentIcon,
  ArrowRightIcon,
  SpeakerWaveIcon,
} from '@heroicons/react/24/outline';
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
import { toast } from 'sonner';
import * as HeroIcons from '@heroicons/react/24/outline';
import FileSearchSelector from '@/components/dashboard/ai-chat/FileSearchSelector';
import { isTokenLimitContent, TOKEN_LIMIT_DISPLAY_MESSAGE } from '@/lib/utils';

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
  is_favorite: boolean;
  icon?: string | null;
  created_at: string;
  user_id?: string;
  is_public?: boolean;
}

interface MessageFile {
  name: string;
  type: string;
  size: number;
  url?: string; // For images and PDFs, can be object URL or base64 data URL
  base64?: string; // Base64 data for images and PDFs (for persistence after reload)
}

interface Message {
  id: string; // Unique ID for stable React keys
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  files?: MessageFile[]; // Files attached to the message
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

// Helper function to format model name for display
function formatModelName(modelId: string): string {
  const modelName = modelId.includes('/') ? modelId.split('/')[1] : modelId;

  // Special handling for Gemini 3 Flash Preview models
  if (modelName === 'gemini-3-flash-preview') {
    return 'Gemini 3 Flash (Preview)';
  }

  return modelName
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Helper function to get provider key from model ID
function getProviderKey(modelId: string): string {
  if (modelId.includes('/')) {
    return modelId.split('/')[0].toLowerCase();
  }
  return '';
}

// Helper function to get provider name from model ID
function getProviderName(modelId: string): string {
  if (modelId.includes('/')) {
    const provider = modelId.split('/')[0];
    const providerMap: Record<string, string> = {
      'openai': 'OpenAI',
      'gemini': 'Google',
      'anthropic': 'Anthropic',
      'ollama': 'Ollama',
      'litellm': 'LiteLLM',
    };
    return providerMap[provider.toLowerCase()] || provider.charAt(0).toUpperCase() + provider.slice(1);
  }
  return 'Unknown';
}

// Provider Logo Component
const ProviderLogo = ({ providerKey, className = "h-4 w-4" }: { providerKey: string; className?: string }) => {
  const normalizedKey = providerKey.toLowerCase();
  const sizeMatch = className.match(/h-(\d+)/);
  const size = sizeMatch ? parseInt(sizeMatch[1]) * 4 : 16;

  if (normalizedKey === 'openai') {
    return (
      <Image
        src="/img/openai.svg"
        alt="OpenAI"
        width={size}
        height={size}
        className={`${className} dark:invert dark:brightness-200`}
        style={{ flexShrink: 0 }}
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
        style={{ flexShrink: 0 }}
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
        style={{ flexShrink: 0 }}
      />
    );
  }

  return <SparklesIcon className={className} />;
};

// Helper function to get agent icon component
function getAgentIcon(iconName: string | null | undefined) {
  if (!iconName || typeof iconName !== 'string') {
    return SparklesIcon;
  }
  try {
    const IconComponent = (HeroIcons as any)[iconName];
    // Check if it's a valid React component
    // Lucide-react icons are objects (forwardRef components), not just functions
    if (IconComponent) {
      // Check if it's a React component (has $$typeof or is a function)
      if (typeof IconComponent === 'function') {
        return IconComponent;
      }
      // Check if it's a React forwardRef component (object with $$typeof)
      if (typeof IconComponent === 'object' && IconComponent !== null) {
        // Check for React component markers
        if (IconComponent.$$typeof || IconComponent.render || IconComponent.displayName) {
          return IconComponent;
        }
      }
    }
  } catch (error) {
  }
  return SparklesIcon;
}

// Wrapper to ensure the whole icon receives a consistent color.
// IMPORTANT: Do NOT force fill="none" here, otherwise "solid" icons (fill-based) will appear partially colored.
const AnimatedGradientIcon = ({ Icon, className }: { Icon: any; className?: string; uniqueId: string }) => {
  return (
    <div className="relative inline-flex items-center justify-center">
      <Icon
        className={`${className || ''} text-zinc-900 dark:text-zinc-100`}
        // Ensure stroke-based icons also follow currentColor without affecting fill-based icons
        stroke="currentColor"
        color="currentColor"
      />
    </div>
  );
};

// Wrapper component to handle Suspense for useSearchParams
function LLMAgentContent({ user, userDetails, agent }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mounted = useMounted();
  const { model, setModel, models } = useModel(); // Use model from global context
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [enabledMcps, setEnabledMcps] = useState<Record<string, boolean>>({});
  // File viewer state
  const [viewingFile, setViewingFile] = useState<MessageFile | null>(null);
  const [configOpen, setConfigOpen] = useState<boolean>(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [generatingSummary, setGeneratingSummary] = useState<Record<string, boolean>>({});
  const [audioPerMessage, setAudioPerMessage] = useState<Record<string, string | null>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastAssistantMessageRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Track if textarea has multiple lines


  // Manage object URLs for image previews (avoid memory leaks)


  // File Search RAG state
  const [selectedStoreIds, setSelectedStoreIds] = useState<number[]>([]);
  const [selectedFileIds, setSelectedFileIds] = useState<number[]>([]);

  // Speech recognition refs


  const providerKey = getProviderKey(agent.model);

  // Sidebar context for fixed input bar positioning
  const sidebarContext = useContext(SidebarCollapsedContext);

  // Get isCollapsed from context, with localStorage fallback
  // Initialize with false for SSR, update after mount
  const [localIsCollapsed, setLocalIsCollapsed] = useState(false);

  // Listen for localStorage changes (when sidebar is toggled)
  useEffect(() => {
    // Read initial value from localStorage after mount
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

    // Poll localStorage every 100ms as a fallback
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

  // Use context value if available, otherwise use local state
  const isCollapsed = (sidebarContext as any)?.isCollapsed ?? localIsCollapsed;

  // Detect if we're on xl screen (1280px+) for sidebar-aware positioning
  // Initialize with false for SSR, update after mount
  const [isXlScreen, setIsXlScreen] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsXlScreen(window.innerWidth >= 1280);
    };

    // Check initial size after mount
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Ref to store the send function to avoid closure issues


  // Auto-resize textarea


  // Update model from agent ONLY when agent ID changes (switching to a different agent)
  // This ensures the dropdown shows the agent's default model when opening a NEW agent
  // But allows user to override by selecting a different model in the dropdown for the current agent
  const previousAgentIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    // Only update model when switching to a DIFFERENT agent
    // This preserves user's model selection when they change models in the dropdown
    if (agent?.model && agent?.id && agent.id !== previousAgentIdRef.current) {
      setModel(agent.model);
      previousAgentIdRef.current = agent.id;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agent?.id]);

  // Load session history if sessionId is provided in query params
  useEffect(() => {
    const sessionParam = searchParams?.get('session');
    if (sessionParam) {
      // Skip loading if we already have this session loaded with messages
      // This prevents clearing messages when redirecting after sending the first message
      if (sessionId === sessionParam && messages.length > 0) {
        return;
      }
      // Load history for new/different session
      loadSessionHistory(sessionParam);
    } else {
      // Clear messages and session when no session param
      setMessages([]);
      setSessionId(null);
      setLoadingHistory(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Scroll to bottom when history finishes loading
  useEffect(() => {
    if (!loadingHistory && messages.length > 0 && messagesContainerRef.current) {
      // Scroll multiple times to ensure content is fully rendered
      // First scroll immediately
      const scrollToBottom = () => {
        const container = messagesContainerRef.current;
        if (container) {
          container.scrollTop = container.scrollHeight;
        }
      };

      // Scroll after short delays to handle async content rendering (markdown, images, etc.)
      scrollToBottom();
      setTimeout(scrollToBottom, 100);
      setTimeout(scrollToBottom, 300);
      setTimeout(scrollToBottom, 500);
    }
  }, [loadingHistory, messages.length]);

  // Load session history function
  const loadSessionHistory = async (sessionIdParam: string) => {
    try {
      setLoadingHistory(true);
      setSessionId(sessionIdParam);

      // Load conversation history
      const history: ConversationHistory = await apiClient.get(
        `/api/conversations/sessions/${sessionIdParam}`
      );

      // Convert history messages to Message format
      const loadedMessages: Message[] = history.messages.map((msg, idx) => {
        // Extract files from metadata if available
        let files: MessageFile[] | undefined;
        const metadata = (msg as any).metadata || (msg as any).message_metadata;
        if (metadata && metadata.files && Array.isArray(metadata.files)) {
          // Filter out duplicate files - prefer PDFs over text versions
          const fileMap = new Map<string, any>();
          for (const file of metadata.files) {
            const fileName = file.name || 'arquivo';
            const fileType = file.mime_type || file.type || 'application/octet-stream';
            const isPdf = fileType === 'application/pdf' || file.type === 'pdf' ||
              (fileName && fileName.toLowerCase().endsWith('.pdf')) ||
              (file.original_type === 'pdf' || file.original_mime_type === 'application/pdf');

            // If we already have this file, prefer PDF version over text version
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
            // Check if it's a PDF by type, mime_type, or filename
            const isPdf = fileType === 'application/pdf' || file.type === 'pdf' ||
              (file.name && file.name.toLowerCase().endsWith('.pdf')) ||
              (file.original_type === 'pdf' || file.original_mime_type === 'application/pdf');

            // For images and PDFs, use base64 data if available
            let fileUrl: string | undefined;
            if ((isImage || isPdf) && file.base64) {
              // Use saved base64 data
              fileUrl = file.base64;
            } else if ((isImage || isPdf) && file.data) {
              // If backend saved base64 data in 'data' field, use it
              // For PDFs, ensure we use the correct MIME type
              const mimeType = isPdf ? 'application/pdf' : fileType;
              fileUrl = typeof file.data === 'string' && file.data.startsWith('data:')
                ? file.data
                : `data:${mimeType};base64,${file.data}`;
            }

            // Use original type/mime_type if available (for converted PDFs)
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

        return {
          id: `msg-${msg.timestamp || Date.now()}-${idx}-${Math.random().toString(36).substr(2, 9)}`,
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
          timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
          files: files,
        };
      });

      setMessages(loadedMessages);

      // Load session_metadata and initialize enabledMcps
      let currentMcps: Record<string, boolean> = {};
      if (history.session_metadata?.mcp_enabled) {
        const mcpEnabled = history.session_metadata.mcp_enabled;
        if (typeof mcpEnabled === 'object' && mcpEnabled !== null) {
          currentMcps = mcpEnabled as Record<string, boolean>;
          setEnabledMcps(currentMcps);
        }
      } else {
        // Initialize empty if no metadata
        setEnabledMcps({});
      }

      // Check for pending MCP enable after OAuth redirect
      const pendingKey = `pending_mcp_enable_${sessionIdParam}`;
      const pendingProvider = localStorage.getItem(pendingKey);
      if (pendingProvider) {
        // Verify the provider is connected
        try {
          const status = await apiClient.get<{ connected: boolean }>(`/api/mcp/status/${pendingProvider}`);
          if (status.connected) {
            // Auto-enable the provider
            const updatedMcps = { ...currentMcps, [pendingProvider]: true };
            setEnabledMcps(updatedMcps);

            // Persist to session metadata
            await apiClient.put(`/api/conversations/sessions/${sessionIdParam}`, {
              metadata: { mcp_enabled: updatedMcps },
            });

            // Clear the pending flag
            localStorage.removeItem(pendingKey);
          }
        } catch (error) {
          console.error('Error checking connection status:', error);
        }
      }
    } catch (error) {
      // If session doesn't exist or error, start fresh
      setSessionId(null);
      setMessages([]);
      setEnabledMcps({});
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleGenerateAudioSummary = async (messageId: string, messageContent: string, userQuestion?: string) => {
    if (!sessionId) return;

    try {
      setGeneratingSummary(prev => ({ ...prev, [messageId]: true }));
      const response: { summary: string; audio?: string; audio_format?: string } = await apiClient.post(
        `/api/conversations/sessions/${sessionId}/summary`,
        { message_content: messageContent, user_question: userQuestion }
      );

      if (response.audio) {
        setAudioPerMessage(prev => ({ ...prev, [messageId]: response.audio! }));
        toast.success('Resumo em áudio gerado com sucesso!');
      } else {
        toast.error('Não foi possível gerar o áudio');
      }
    } catch (error) {
      console.error('Error generating audio summary:', error);
      toast.error('Erro ao gerar resumo em áudio');
    } finally {
      setGeneratingSummary(prev => ({ ...prev, [messageId]: false }));
    }
  };

  const updateSessionMcpEnabled = useCallback(async (provider: string, enabled: boolean) => {
    // Update local state immediately for responsive UI
    setEnabledMcps(prev => {
      const updated = { ...prev, [provider]: enabled };

      // If we have a session, persist to backend
      if (sessionId) {
        const currentMetadata = { mcp_enabled: updated };
        apiClient.put(`/api/conversations/sessions/${sessionId}`, {
          metadata: currentMetadata,
        }).catch(error => {
          console.error('Error updating session MCP enabled state:', error);
          toast.error('Erro ao atualizar configuração de aplicativos');
          // Revert on error
          setEnabledMcps(prev => ({ ...prev, [provider]: !enabled }));
        });
      }

      return updated;
    });
  }, [sessionId]);





  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (!loading && messages.length > 0) {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }

      scrollTimeoutRef.current = setTimeout(() => {
        // Scroll to show the assistant message at the top of the viewport
        lastAssistantMessageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }

    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, [messages, loading]);

  // Check if user has token limit available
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

      // Check if user has remaining tokens
      const remaining = stats?.tokens?.remaining ?? 0;
      const limit = stats?.tokens?.limit ?? 0;

      // User has limit if remaining > 0 or limit is 0 (unlimited)
      return remaining > 0 || limit === 0;
    } catch (error) {
      // If error checking tokens, assume user has limit (allow redirect)
      console.error('Error checking token limit:', error);
      return true;
    }
  };

  // Handle start agent with default message
  const handleStartAgent = useCallback(async () => {
    const defaultMessage = 'Assuma seu papel como especialista e me ajude com clareza e objetividade.';

    // Use the same flow as handleSendMessage but with default message
    const userMessage: Message = {
      id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role: 'user',
      content: defaultMessage,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setLoading(true);



    // Scroll to show the new assistant message at the top
    setTimeout(() => {
      if (lastAssistantMessageRef.current) {
        lastAssistantMessageRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 150);

    const placeholderAssistantMessage: Message = {
      id: `assistant-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      thoughts: [],  // Start empty, will be populated with tool names
    };
    setMessages(prev => [...prev, placeholderAssistantMessage]);

    try {
      // CRITICAL: Read localStorage FIRST as the primary source of truth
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
        selectedModel = 'openai/gpt-4o-mini';
      }

      // IMPORTANT: Don't pass session_id for default message to prevent it from being used as title
      // The session will be created when user sends their first real message
      // Use a temporary session ID that won't be persisted
      const tempSessionId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      // Build enabled_mcps array from enabledMcps state
      const enabledMcpsArray = Object.entries(enabledMcps)
        .filter(([_, enabled]) => enabled)
        .map(([provider, _]) => provider);

      const appointmentIdDefault = searchParams?.get('appointment_id');
      const patientIdDefault = searchParams?.get('patient_id');
      const sessionMetadataDefault = (appointmentIdDefault || patientIdDefault) ? { appointment_id: appointmentIdDefault || undefined, patient_id: patientIdDefault || undefined } : undefined;

      const requestBody = {
        message: defaultMessage,
        agent_id: agent.id,
        session_id: tempSessionId, // Use temporary session ID
        model: selectedModel,
        file_search_store_ids: agent.use_file_search && selectedStoreIds.length > 0 ? selectedStoreIds : undefined,
        file_search_file_ids: agent.use_file_search && selectedFileIds.length > 0 ? selectedFileIds : undefined,
        enabled_mcps: enabledMcpsArray,  // Always send array, empty [] means no MCPs enabled
        session_metadata: sessionMetadataDefault,  // For triagem: appointment_id, patient_id from URL
      };

      // Accumulated response content from API
      let fullResponseFromAPI = '';
      let displayedContent = '';
      let updateScheduled = false;

      const updateMessageContent = (content: string) => {
        setMessages(prev => {
          const newMessages = [...prev];
          for (let i = newMessages.length - 1; i >= 0; i--) {
            if (newMessages[i].role === 'assistant') {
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
      let shouldStopProcessing = false;

      const sessionJsonPattern = /\{"type"\s*:\s*"session"[^}]*"session_id"\s*:\s*"[^"]*"[^}]*"is_new"\s*:\s*(true|false)\s*\}\s*/g;
      const errorJsonPattern = /\{"type"\s*:\s*"error"[^}]*\}/g;
      const thoughtJsonPattern = /\{"type"\s*:\s*"thought"[^}]*\}/g;
      const toolCallJsonPattern = /\{"type"\s*:\s*"tool_call"[^}]*\}/g;

      await apiClient.postStream(
        '/api/agents/chat/stream',
        requestBody,
        (chunk: string) => {
          if (shouldStopProcessing) return;
          chunkCount++;

          // Helper function to process actual content
          const processContentChunk = (content: string) => {
            if (!content) return;

            // 1. Check for error JSON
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

                  setMessages(prev => prev.slice(0, -1));
                  setLoading(false);
                  return;
                } catch (e) { }
              }
            }

            // 2. Check for thought JSON or tool_call JSON
            if (content.includes('"type":"thought"') || content.includes('"type":"tool_call"')) {
              const match = content.match(thoughtJsonPattern) || content.match(toolCallJsonPattern);
              if (match) {
                try {
                  const eventData = JSON.parse(match[0]);
                  // Use display_name for tool_call, content for thought
                  const displayText = eventData.display_name || eventData.content || eventData.tool_name;

                  setMessages(prev => {
                    const newMessages = [...prev];
                    const lastMsg = newMessages[newMessages.length - 1];
                    if (lastMsg && lastMsg.role === 'assistant') {
                      // Avoid duplicates
                      const currentThoughts = lastMsg.thoughts || [];
                      if (!currentThoughts.includes(displayText)) {
                        lastMsg.thoughts = [...currentThoughts, displayText];
                      }
                    }
                    return newMessages;
                  });

                  const remaining = content.replace(match[0], '');
                  if (remaining) processContentChunk(remaining);
                  return;
                } catch (e) { }
              }
            }

            // 3. Handle text content
            if (content.trim() && !content.startsWith('{')) {
              fullResponseFromAPI += content;
              if (isTokenLimitContent(fullResponseFromAPI)) {
                shouldStopProcessing = true;
                displayedContent = '';
                toast.error('Limite de tokens atingido', {
                  description: 'Você atingiu o limite mensal do seu plano. Verifique em Ajustes.',
                  action: { label: 'Ver plano', onClick: () => router.push('/settings?tab=payment') },
                  duration: 10000,
                });
                setMessages(prev => prev.slice(0, -1));
                setLoading(false);
                return;
              }
              displayedContent = fullResponseFromAPI;
              scheduleUpdate(displayedContent);
            }
          };

          // Process session metadata if not already done
          if (!sessionMetadataProcessed && chunk.includes('"type":"session"')) {
            const match = chunk.match(sessionJsonPattern);
            if (match) {
              try {
                const metadata = JSON.parse(match[0]);
                if (metadata.type === 'session' && metadata.session_id) {
                  // Don't set session ID or redirect for default message in handleStartAgent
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
        undefined // No files for default message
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
  }, [sessionId, model, agent.id, agent.use_file_search, selectedStoreIds, selectedFileIds, router, models, enabledMcps]);

  // Handle send message
  const handleSendMessage = useCallback(async (textToSend?: string, filesToSend: File[] = []) => {
    const messageText = textToSend || '';

    // Allow sending if there's text OR files selected
    if ((!messageText || !messageText.trim()) && filesToSend.length === 0) {
      return;
    }

    // Prepare file information for the message (convert images and PDFs to base64 for persistence)
    const messageFilesPromises = filesToSend.map(async (file) => {
      const kind = getFileKind(file);
      const isImage = kind === 'image';
      const isPdf = kind === 'pdf';
      let base64Data: string | undefined;

      // Convert image or PDF to base64 for persistence
      if (isImage || isPdf) {
        try {
          base64Data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const result = reader.result as string;
              resolve(result); // This is already a data URL (data:image/...;base64,... or data:application/pdf;base64,...)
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
        url: isImage ? base64Data : (isPdf ? base64Data : undefined),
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

    // Scroll to show the new assistant message at the top
    setTimeout(() => {
      if (lastAssistantMessageRef.current) {
        lastAssistantMessageRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 150);

    const placeholderAssistantMessage: Message = {
      id: `assistant-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      thoughts: [],  // Start empty, will be populated with tool names
    };
    setMessages(prev => [...prev, placeholderAssistantMessage]);

    try {
      // CRITICAL: Read localStorage FIRST as the primary source of truth
      // This is the most reliable way to get the user's selected model
      const localStorageModel = typeof window !== 'undefined' ? localStorage.getItem('selectedModel') : null;

      // CRITICAL: Priority order for model selection:
      // 1. localStorage (most reliable - persisted user selection)
      // 2. model from context
      // 3. agent's default model
      // 4. first available model
      // 5. hardcoded default
      let selectedModel: string;

      if (localStorageModel && localStorageModel.trim() !== '') {
        selectedModel = localStorageModel;
        selectedModel = localStorageModel;
      } else if (model && model.trim() !== '') {
        selectedModel = model;
        selectedModel = model;
      } else if (agent.model) {
        selectedModel = agent.model;
        selectedModel = agent.model;
      } else if (models && models.length > 0) {
        selectedModel = models[0].id;
      } else {
        selectedModel = 'openai/gpt-4o-mini';
      }

      // IMPORTANT: If this is the first real user message (after default message),
      // don't pass session_id to ensure this message becomes the session title
      // Check if we have messages but no sessionId (default message was sent)
      const isFirstRealMessage = messages.length > 0 && !sessionId;

      // Build enabled_mcps array from enabledMcps state
      const enabledMcpsArray = Object.entries(enabledMcps)
        .filter(([_, enabled]) => enabled)
        .map(([provider, _]) => provider);

      const appointmentId = searchParams?.get('appointment_id');
      const patientId = searchParams?.get('patient_id');
      const sessionMetadata = (appointmentId || patientId) ? { appointment_id: appointmentId || undefined, patient_id: patientId || undefined } : undefined;

      const requestBody = {
        message: messageText,
        agent_id: agent.id,
        // Don't pass session_id for first real message to ensure it becomes the session title
        session_id: isFirstRealMessage ? undefined : (sessionId || undefined),
        // CRITICAL: Always send the selected model - guaranteed to be a valid string, never undefined
        // This ensures the user's selection is respected
        model: selectedModel,
        // Include file search stores/files if RAG is enabled and stores are selected
        file_search_store_ids: agent.use_file_search && selectedStoreIds.length > 0 ? selectedStoreIds : undefined,
        file_search_file_ids: agent.use_file_search && selectedFileIds.length > 0 ? selectedFileIds : undefined,
        enabled_mcps: enabledMcpsArray,  // Always send array, empty [] means no MCPs enabled
        session_metadata: sessionMetadata,  // For triagem: appointment_id, patient_id from URL
      };

      // Debug: Log the model being sent



      // Accumulated response content from API
      let fullResponseFromAPI = '';
      let displayedContent = '';
      let isDisplaying = true;
      let updateScheduled = false;

      // Function to update messages immediately
      const updateMessageContent = (content: string) => {
        setMessages(prev => {
          const newMessages = [...prev];
          for (let i = newMessages.length - 1; i >= 0; i--) {
            if (newMessages[i].role === 'assistant') {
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

      // Throttled update using requestAnimationFrame for smooth rendering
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
      let shouldStopProcessing = false;

      const sessionJsonPattern = /\{"type"\s*:\s*"session"[^}]*"session_id"\s*:\s*"[^"]*"[^}]*"is_new"\s*:\s*(true|false)\s*\}\s*/g;
      const errorJsonPattern = /\{"type"\s*:\s*"error"[^}]*\}/g;
      const thoughtJsonPattern = /\{"type"\s*:\s*"thought"[^}]*\}/g;
      const toolCallJsonPattern = /\{"type"\s*:\s*"tool_call"[^}]*\}/g;

      await apiClient.postStream(
        '/api/agents/chat/stream',
        requestBody,
        (chunk: string) => {
          if (shouldStopProcessing) return;
          chunkCount++;

          // Helper function to process actual content
          const processContentChunk = (content: string) => {
            if (!content) return;

            // 1. Check for error JSON
            if (content.includes('"type":"error"')) {
              const match = content.match(errorJsonPattern);
              if (match) {
                try {
                  const errorData = JSON.parse(match[0]);
                  shouldStopProcessing = true;
                  displayedContent = '';
                  isDisplaying = false;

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

                  setMessages(prev => prev.slice(0, -1));
                  setLoading(false);
                  return;
                } catch (e) { }
              }
            }

            // 2. Check for thought JSON or tool_call JSON
            if (content.includes('"type":"thought"') || content.includes('"type":"tool_call"')) {
              const match = content.match(thoughtJsonPattern) || content.match(toolCallJsonPattern);
              if (match) {
                try {
                  const eventData = JSON.parse(match[0]);
                  // Use display_name for tool_call, content for thought
                  const displayText = eventData.display_name || eventData.content || eventData.tool_name;

                  setMessages(prev => {
                    const newMessages = [...prev];
                    const lastMsg = newMessages[newMessages.length - 1];
                    if (lastMsg && lastMsg.role === 'assistant') {
                      // Avoid duplicates
                      const currentThoughts = lastMsg.thoughts || [];
                      if (!currentThoughts.includes(displayText)) {
                        lastMsg.thoughts = [...currentThoughts, displayText];
                      }
                    }
                    return newMessages;
                  });

                  const remaining = content.replace(match[0], '');
                  if (remaining) processContentChunk(remaining);
                  return;
                } catch (e) { }
              }
            }

            // 3. Handle text content
            if (content.trim() && !content.startsWith('{')) {
              fullResponseFromAPI += content;
              if (isTokenLimitContent(fullResponseFromAPI)) {
                shouldStopProcessing = true;
                displayedContent = '';
                toast.error('Limite de tokens atingido', {
                  description: 'Você atingiu o limite mensal do seu plano. Verifique em Ajustes.',
                  action: { label: 'Ver plano', onClick: () => router.push('/settings?tab=payment') },
                  duration: 10000,
                });
                setMessages(prev => prev.slice(0, -1));
                setLoading(false);
                return;
              }
              displayedContent = fullResponseFromAPI;
              scheduleUpdate(displayedContent);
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

      isDisplaying = false;

      // Final update with complete response
      requestAnimationFrame(() => {
        updateMessageContent(fullResponseFromAPI);
      });

    } catch (error: any) {
      // Check if it's a token limit error
      const isTokenError = error.message?.includes('Token limit exceeded') ||
        error.message?.includes('limite de tokens') ||
        (error.detail && typeof error.detail === 'object' && error.detail.error === 'Token limit exceeded');

      if (isTokenError) {
        // Show toast with action button
        toast.error('Limite de tokens atingido', {
          description: 'Você atingiu o limite mensal do seu plano. Faça upgrade para continuar.',
          action: {
            label: 'Fazer Upgrade',
            onClick: () => router.push('/settings?tab=payment'),
          },
          duration: 10000,
        });
      } else {
        // Show generic error toast for other errors
        toast.error('Erro ao enviar mensagem', {
          description: error.message || 'Algo deu errado. Tente novamente.',
          duration: 5000,
        });
      }

      // Remove placeholder messages
      setMessages(prev => prev.slice(0, -2));
    } finally {
      setLoading(false);
      // setTimeout(() => { inputRef.current?.focus(); }, 0); // Removed
    }
  }, [sessionId, model, agent.id, agent.use_file_search, selectedStoreIds, selectedFileIds, router, models, enabledMcps]);

  // Update ref when function changes


  // Handle Enter key press


  // Handle delete agent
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

  // Confirm and send recording


  // File handling functions


  return (
    <DashboardLayout
      user={user}
      userDetails={userDetails}
      title={agent.name}
      description={agent.description || 'Agente LLM'}
      customRoutes={shouldShowDashboardSidebar(userDetails?.role) ? dashboardRoutes : undefined}
      agentInfo={{
        agent: {
          id: agent.id,
          name: agent.name,
          icon: agent.icon,
          model: agent.model,
          use_file_search: agent.use_file_search,
          user_id: agent.user_id,
        },
        fileSearchProps: {
          selectedStoreIds,
          selectedFileIds,
          onStoreSelectionChange: setSelectedStoreIds,
          onFileSelectionChange: setSelectedFileIds,
        },
        configActions: agent.user_id && user && agent.user_id === user.id ? {
          onConfigToggle: () => setConfigOpen(!configOpen),
          onEdit: () => router.push(`/agents/${agent.id}/edit`),
          onDelete: () => setDeleteDialogOpen(true),
        } : null,
      }}
    >
      <div className="flex h-full w-full flex-col">
        {/* Mobile-only: Agent info and actions when no messages */}
        {messages.length === 0 && (
          <div className="md:hidden px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-transparent dark:border-zinc-800 flex-shrink-0">
                  {(() => {
                    const AgentIcon = getAgentIcon(agent.icon);
                    return (
                      <AnimatedGradientIcon
                        Icon={AgentIcon}
                        className="h-4 w-4"
                        uniqueId={`mobile-${agent.id}`}
                        key={agent.icon || 'default'}
                      />
                    );
                  })()}
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                    {agent.name}
                  </h1>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <ProviderLogo providerKey={providerKey} className="h-2.5 w-2.5" />
                    <span className="text-xs text-zinc-600 dark:text-zinc-400 truncate">
                      {formatModelName(agent.model)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* File Search RAG Selector - Mobile */}
                {agent.use_file_search && (
                  <FileSearchSelector
                    selectedStoreIds={selectedStoreIds}
                    selectedFileIds={selectedFileIds}
                    onStoreSelectionChange={setSelectedStoreIds}
                    onFileSelectionChange={setSelectedFileIds}
                    enabled={agent.use_file_search || false}
                  />
                )}
                {/* Config Menu - Mobile */}
                {agent.user_id && user && agent.user_id === user.id && mounted && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                      >
                        <Cog6ToothIcon className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                      <DropdownMenuItem
                        onClick={() => setConfigOpen(!configOpen)}
                        className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                      >
                        <span className="text-sm">Ver Configurações</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => router.push(`/agents/${agent.id}/edit`)}
                        className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                      >
                        <span className="text-sm">Editar Agente</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setDeleteDialogOpen(true)}
                        className="text-red-600 dark:text-red-400 focus:bg-red-50 dark:focus:bg-red-950/20 cursor-pointer"
                      >
                        <span className="text-sm">Deletar Agente</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Agent Configuration Panel - Only render on client to avoid hydration mismatch */}
        {mounted && (
          <Collapsible open={configOpen}>
            <CollapsibleContent>
              <div className="mx-auto max-w-4xl px-4 py-4 border-t border-zinc-200 dark:border-zinc-800">
                <div className="space-y-4">
                  {/* Description */}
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

                  {/* Instruction */}
                  {agent.instruction && (
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Instruções
                      </h3>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">
                        {agent.instruction}
                      </p>
                    </div>
                  )}

                  {/* Tools */}
                  {agent.tools && agent.tools.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                        Ferramentas ({agent.tools.length})
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {agent.tools.map((tool, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {tool.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* File Search */}
                  {agent.use_file_search && (
                    <div>
                      <Badge variant="default" className="bg-green-600 hover:bg-green-700 text-white">
                        RAG / File Search Ativo
                      </Badge>
                    </div>
                  )}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}
        {/* Messages Area - Scrollable content */}
        <div ref={messagesContainerRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain chat-page-scrollbar">
          {loadingHistory ? (
            /* Loading State */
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
                <div className="flex flex-col items-center gap-5">
                  {/* Start Agent Button - Subtle, professional style */}
                  <button
                    onClick={handleStartAgent}
                    disabled={loading}
                    className="group relative inline-flex items-center justify-center gap-2.5 px-8 py-3.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100/80 dark:bg-zinc-800/60 hover:bg-zinc-200/80 dark:hover:bg-zinc-700/60 border border-zinc-200/60 dark:border-zinc-700/50 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-sm"
                  >
                    {loading ? (
                      <div className="flex items-center gap-2.5">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent"></div>
                        <span>Iniciando...</span>
                      </div>
                    ) : (
                      <>
                        <SparklesIcon className="h-4 w-4 text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors" />
                        <span>Iniciar agente</span>
                        <ArrowRightIcon className="h-4 w-4 text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-500 dark:group-hover:text-zinc-400 transition-all group-hover:translate-x-0.5" />
                      </>
                    )}
                  </button>

                  <span className="text-xs text-zinc-400 dark:text-zinc-500">
                    ou digite sua mensagem abaixo
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Messages List */
            <div className="px-4 py-8 pb-32">
              <div className="mx-auto max-w-4xl space-y-6">
                {messages.map((msg, idx) => {
                  const isLastAssistantMessage = msg.role === 'assistant' && idx === messages.length - 1;
                  return (
                    <div
                      key={msg.id}
                      ref={isLastAssistantMessage ? lastAssistantMessageRef : undefined}
                      className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'
                        }`}
                    >
                      {msg.role === 'user' ? (
                        <>
                          {/* Display files above message bubble */}
                          {msg.files && msg.files.length > 0 && (
                            <div className="mb-2 flex flex-wrap gap-2 max-w-[70%] justify-end">
                              {msg.files.map((file, fileIdx) => {
                                const kind = getFileKind({ name: file.name, type: file.type });
                                const imageUrl = kind === 'image' ? (file.url || (file as any).base64) : null;

                                // Ensure PDF files have base64 available when clicking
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
                                            <DocumentTextIcon className="h-6 w-6 text-red-600 dark:text-red-400" />
                                          ) : kind === 'doc' ? (
                                            <DocumentTextIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                                          ) : kind === 'text' ? (
                                            <DocumentTextIcon className="h-6 w-6 text-zinc-600 dark:text-zinc-300" />
                                          ) : (
                                            <DocumentIcon className="h-6 w-6 text-zinc-500 dark:text-zinc-400" />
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
                          {/* Message bubble */}
                          <div className="max-w-[70%] rounded-2xl px-4 mr-5 py-3 bg-zinc-100 text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-100">
                            {/* Message content */}
                            {msg.content && (
                              <div className="text-sm leading-relaxed md:text-base">
                                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                              </div>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="w-full max-w-full rounded-2xl px-4 py-3 bg-transparent text-zinc-950 dark:text-zinc-100">
                          <div className="text-sm leading-relaxed md:text-base break-words">
                            <MessageBoxChat
                              key={msg.id}
                              output={isTokenLimitContent(msg.content) ? TOKEN_LIMIT_DISPLAY_MESSAGE : (msg.content || '')}
                              isStreaming={loading && idx === messages.length - 1 && msg.role === 'assistant'}
                              thoughts={msg.thoughts}
                            />

                            {/* Audio Summary Button/Player - Only show on assistant messages when not streaming */}
                            {!(loading && idx === messages.length - 1) && (
                              <div className="flex justify-end pt-3">
                                <AudioSummaryPlayer
                                  audioBase64={audioPerMessage[msg.id] || null}
                                  isLoading={generatingSummary[msg.id] || false}
                                  onGenerate={() => {
                                    const prevMsg = idx > 0 ? messages[idx - 1] : null;
                                    const userQuestion = prevMsg?.role === 'user' ? prevMsg.content : undefined;
                                    handleGenerateAudioSummary(msg.id, msg.content, userQuestion);
                                  }}
                                  onClose={() => setAudioPerMessage(prev => ({ ...prev, [msg.id]: null }))}
                                />
                              </div>
                            )}

                          </div>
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

        {/* Input Bar - Part of flex layout, positioned at the bottom */}
        <div className="flex-shrink-0 bg-white dark:bg-zinc-950 mt-auto px-4">
          <div className="mx-auto max-w-4xl w-full">
            <ChatInput
              onSendMessage={(message, files) => {
                handleSendMessage(message, files).catch(console.error);
              }}
              isLoading={loading}
              placeholder="Vamos começar."
              disabled={loading || loadingHistory}
              sessionId={sessionId}
              enabledMcps={enabledMcps}
              onToggleMcp={updateSessionMcpEnabled}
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
            {/* Close Button */}
            <button
              onClick={() => setViewingFile(null)}
              className="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-zinc-100/80 dark:bg-zinc-800/80 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400 transition-colors"
              aria-label="Fechar visualizador"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>

            {/* File Content */}
            <div className="p-3 flex-1 flex flex-col min-h-0">
              {(() => {
                const kind = getFileKind({ name: viewingFile.name, type: viewingFile.type });
                const fileBase64 = (viewingFile as any).base64;
                const fileUrl = viewingFile.url;

                // For PDFs, try url first, then base64, construct data URL if needed
                let pdfUrl: string | null = null;
                if (kind === 'pdf') {
                  if (fileUrl) {
                    pdfUrl = fileUrl;
                  } else if (fileBase64) {
                    // If base64 doesn't start with data:, construct the data URL
                    pdfUrl = fileBase64.startsWith('data:')
                      ? fileBase64
                      : `data:application/pdf;base64,${fileBase64}`;
                  }
                }

                // For images, try url first, then base64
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
                    // PDF detected but no URL/base64 available
                    return (
                      <div className="flex flex-col items-center justify-center p-6 min-w-[250px]">
                        <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
                          <DocumentTextIcon className="h-8 w-8 text-red-600 dark:text-red-400" />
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
                  // Other file types (doc, text, other)
                  return (
                    <div className="flex flex-col items-center justify-center p-6 min-w-[250px]">
                      <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
                        {kind === 'doc' ? (
                          <DocumentTextIcon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                        ) : kind === 'text' ? (
                          <DocumentTextIcon className="h-8 w-8 text-zinc-600 dark:text-zinc-300" />
                        ) : (
                          <DocumentIcon className="h-8 w-8 text-zinc-500 dark:text-zinc-400" />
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

// Main export with Suspense wrapper
export default function LLMAgent(props: Props) {
  return (
    <Suspense fallback={
      <DashboardLayout user={props.user} userDetails={props.userDetails} title={props.agent.name} description={props.agent.description || ''}>
        <div className="flex h-full items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-zinc-950 dark:border-zinc-700 dark:border-t-white"></div>
        </div>
      </DashboardLayout>
    }>
      <LLMAgentContent {...props} />
    </Suspense>
  );
}

