'use client';
/*eslint-disable*/

import MessageBoxChat from '@/components/MessageBoxChat';
import AudioSummaryPlayer from '@/components/AudioSummaryPlayer';
import { ChatInput } from './ChatInput';
import DashboardLayout from '@/components/layout';
import { dashboardRoutes } from '@/components/routes';
import { shouldShowDashboardSidebar } from '@/lib/roles';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/Logo';
import Image from 'next/image';
import { apiClient, ChatRequest, ConversationHistory } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import { useState, useEffect, useRef, useCallback, useContext } from 'react';
import { useMounted } from '@/hooks/use-mounted';
import { useSearchParams, useRouter } from 'next/navigation';
import { SidebarCollapsedContext } from '@/contexts/layout';
import { useModel } from '@/contexts/ModelContext';
import {
  PaperClipIcon,
  MicrophoneIcon,
  SparklesIcon,
  DocumentTextIcon,
  CubeIcon,
  CodeBracketIcon,
  PencilIcon,
  ChartBarIcon,
  XMarkIcon,
  CheckIcon,
  PlusIcon,
  StarIcon,
  FireIcon,
  ArrowUpIcon,
  XCircleIcon,
  PhotoIcon,
  DocumentIcon,
  SpeakerWaveIcon,
} from '@heroicons/react/24/outline';
import * as HeroIcons from '@heroicons/react/24/outline';
import { toast } from 'sonner';

interface Props {
  user: any | null | undefined;
  userDetails: { [x: string]: any } | null;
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
  thoughts?: string[]; // Chain of thought reasoning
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

interface ModelOption {
  id: string;
  name: string;
  provider: string;
}

// Helper function to format model name for display
function formatModelName(modelId: string): string {
  // Remove provider prefix if present (e.g., "gemini/gemini-2.5-flash" -> "gemini-2.5-flash")
  const modelName = modelId.includes('/') ? modelId.split('/')[1] : modelId;

  // Special handling for Gemini 3 Flash Preview models
  if (modelName === 'gemini-3-flash-preview') {
    return 'Gemini 3 Flash (Preview)';
  }

  // Convert to title case and replace hyphens with spaces
  return modelName
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Helper function to get provider name from model ID
function getProviderName(modelId: string): string {
  if (modelId.includes('/')) {
    const provider = modelId.split('/')[0];
    // Map provider codes to display names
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

// Helper function to get provider key from model ID
function getProviderKey(modelId: string): string {
  if (modelId.includes('/')) {
    return modelId.split('/')[0].toLowerCase();
  }
  return '';
}

// Provider Logo Component using actual SVG files
const ProviderLogo = ({ providerKey, className = "h-4 w-4" }: { providerKey: string; className?: string }) => {
  const normalizedKey = providerKey.toLowerCase();

  // Extract size from className (default to 16)
  const sizeMatch = className.match(/h-(\d+)/);
  const size = sizeMatch ? parseInt(sizeMatch[1]) * 4 : 16; // Tailwind: h-4 = 16px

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

  // Default icon for other providers
  return <SparklesIcon className={className} />;
};

export default function Chat(props: Props) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const mounted = useMounted();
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

    // Also listen for custom event from sidebar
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

  // Check if there's an active session (URL has session param)
  const hasActiveSession = !!searchParams?.get('session');

  // Get health module context from query params
  const triageSessionId = searchParams?.get('triage_session_id');
  const intakeSessionId = searchParams?.get('intake_session_id');
  const healthPatientId = searchParams?.get('patient_id');
  const initialMessage = searchParams?.get('initial_message');
  const agentIdFromParams = searchParams?.get('agent_id');

  // Detect if we're on xl screen (1280px+) for sidebar-aware positioning
  // Initialize with false for SSR, update after mount
  const [isXlScreen, setIsXlScreen] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsXlScreen(window.innerWidth >= 1280);
    };

    // Check initial size after mount
    checkScreenSize();

    // Listen for resize
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Use model from context (shared with navbar)
  // CRITICAL: Always get the latest model value from context
  const { model, setModel, currentModel, models } = useModel();

  // CRITICAL: Use a ref to always have the latest model value
  // This avoids stale closure issues in useCallback
  const modelRef = useRef(model);
  const currentModelRef = useRef(currentModel);
  const modelsRef = useRef(models);

  // Keep refs updated with latest values
  useEffect(() => {
    modelRef.current = model;
    currentModelRef.current = currentModel;
    modelsRef.current = models;


  }, [model, currentModel, models]);

  // Input States
  // Messages history
  const [messages, setMessages] = useState<Message[]>([]);
  // Loading state
  const [loading, setLoading] = useState<boolean>(false);
  // Session ID for conversation continuity
  const [sessionId, setSessionId] = useState<string | null>(null);
  // Loading session history state
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  // Enabled MCP providers for this conversation
  const [enabledMcps, setEnabledMcps] = useState<Record<string, boolean>>({});
  // File viewer state
  const [viewingFile, setViewingFile] = useState<MessageFile | null>(null);
  const [generatingSummary, setGeneratingSummary] = useState<Record<string, boolean>>({});
  const [audioPerMessage, setAudioPerMessage] = useState<Record<string, string | null>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastAssistantMessageRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // AbortController for cancelling streaming requests
  const abortControllerRef = useRef<AbortController | null>(null);

  // Function to stop/cancel the current generation
  const handleStopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
  }, []);

  // Agents state
  interface Agent {
    id: string;  // UUID
    name: string;
    description?: string;
    is_favorite: boolean;
    model?: string;
    icon?: string | null;
    use_file_search?: boolean;  // RAG capability
    source?: 'favorite' | 'most_used';  // Origin for display badge
  }

  // Helper function to get agent icon component
  const getAgentIcon = (iconName: string | null | undefined) => {
    if (!iconName || typeof iconName !== 'string') {
      return SparklesIcon;
    }
    try {
      const IconComponent = (HeroIcons as any)[iconName];
      // Check if it's a valid React component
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
  };
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loadingAgents, setLoadingAgents] = useState<boolean>(false);

  // Load user agents: favorites first, then fill remaining slots with most-used
  const loadAgents = useCallback(async () => {
    if (!getToken()) return;

    try {
      setLoadingAgents(true);
      // Fetch agents to get favorites
      const response = await apiClient.get<{ items: Agent[]; total: number; limit: number; offset: number }>('/api/agents?limit=20&offset=0');
      const agentsData = response?.items || [];
      const favoriteAgents = agentsData
        .filter(agent => agent.is_favorite)
        .slice(0, 3)
        .map(agent => ({ ...agent, source: 'favorite' as const }));

      // If we have less than 3 favorites, fill remaining slots with most-used agents
      if (favoriteAgents.length < 3) {
        const remaining = 3 - favoriteAgents.length;
        const excludeIds = favoriteAgents.map(a => a.id).join(',');
        const excludeParam = excludeIds ? `&exclude_ids=${excludeIds}` : '';
        try {
          const mostUsed = await apiClient.get<Agent[]>(`/api/agents/most-used?limit=${remaining}${excludeParam}`);
          const mostUsedAgents = (mostUsed || []).map(agent => ({ ...agent, source: 'most_used' as const }));
          setAgents([...favoriteAgents, ...mostUsedAgents]);
        } catch {
          // If most-used endpoint fails, show only favorites
          setAgents(favoriteAgents);
        }
      } else {
        setAgents(favoriteAgents);
      }
    } catch (error) {
      setAgents([]);
    } finally {
      setLoadingAgents(false);
    }
  }, []);

  // Track if we've attempted to load agents
  const agentsLoadAttemptedRef = useRef(false);

  // Load agents on mount and when token becomes available
  useEffect(() => {
    if (!mounted) return;

    // Try to load agents immediately if token is available
    const token = getToken();
    if (token && !agentsLoadAttemptedRef.current) {
      agentsLoadAttemptedRef.current = true;
      loadAgents();
      return;
    }

    // If no token, wait for it to become available (e.g., after login)
    // Poll for token availability for up to 5 seconds after mount
    if (!token && !agentsLoadAttemptedRef.current) {
      let attempts = 0;
      const maxAttempts = 50; // 50 attempts * 100ms = 5 seconds
      const checkTokenInterval = setInterval(() => {
        attempts++;
        const currentToken = getToken();
        if (currentToken && !agentsLoadAttemptedRef.current) {
          clearInterval(checkTokenInterval);
          agentsLoadAttemptedRef.current = true;
          loadAgents();
        } else if (attempts >= maxAttempts) {
          clearInterval(checkTokenInterval);
        }
      }, 100);

      return () => clearInterval(checkTokenInterval);
    }
  }, [mounted, loadAgents]);

  // Listen for storage events (when token is synced from cookie after login)
  useEffect(() => {
    if (!mounted) return;

    const handleStorageChange = (e: StorageEvent) => {
      // When auth_token is added to localStorage (after login/token sync)
      if (e.key === 'auth_token' && e.newValue && !agentsLoadAttemptedRef.current && !loadingAgents) {
        agentsLoadAttemptedRef.current = true;
        loadAgents();
      }
    };

    // Also listen for custom event that might be dispatched when token is set
    const handleTokenSet = () => {
      if (getToken() && !agentsLoadAttemptedRef.current && !loadingAgents) {
        agentsLoadAttemptedRef.current = true;
        loadAgents();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('tokenSet', handleTokenSet);

    // Also check periodically for token availability (fallback for same-tab token sync)
    // This handles cases where TokenSync sets token in same tab (no storage event)
    const checkTokenInterval = setInterval(() => {
      if (getToken() && !agentsLoadAttemptedRef.current && !loadingAgents) {
        agentsLoadAttemptedRef.current = true;
        loadAgents();
      }
    }, 500);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('tokenSet', handleTokenSet);
      clearInterval(checkTokenInterval);
    };
  }, [mounted, loadingAgents, loadAgents]);

  // Load session history if sessionId is provided in query params, or clear if not
  useEffect(() => {
    const sessionParam = searchParams?.get('session');
    if (sessionParam && getToken()) {
      // Skip loading if we already have this session loaded with messages
      // This prevents clearing messages when redirecting after sending the first message
      // Also skip if we're currently loading (streaming) to avoid race conditions
      if ((sessionId === sessionParam && messages.length > 0) || loading) {
        return;
      }
      // Load history for new/different session
      loadSessionHistory(sessionParam);
    } else {
      // Clear messages and session when no session param (new chat)
      // But only if not currently loading (streaming)
      if (!loading) {
        setMessages([]);
        setSessionId(null);
        setLoadingHistory(false);
      }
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

  // Auto-send initial message if provided in query params (for health triage)
  useEffect(() => {
    if (!mounted || !getToken() || loading || loadingHistory) {
      return;
    }

    const initialMsg = initialMessage;
    const agentId = agentIdFromParams;

    // Only send if:
    // 1. We have an initial message
    // 2. We have no messages yet (fresh chat)
    // 3. We're not currently loading
    // 4. We have an agent ID (either from params or will use default)
    if (initialMsg && messages.length === 0 && !loading && agentId) {
      // Small delay to ensure component is fully mounted
      const timer = setTimeout(() => {
        handleSendMessageWithText(initialMsg);
      }, 500);

      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, initialMessage, agentIdFromParams, messages.length, loading, loadingHistory]);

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
          role: msg.role,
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
        // Check if provider is connected
        try {
          const status = await apiClient.get<{ connected: boolean }>(`/api/mcp/status/${pendingProvider}`);
          if (status.connected) {
            // Auto-enable the provider for this session
            const updatedMcps = { ...currentMcps, [pendingProvider]: true };
            setEnabledMcps(updatedMcps);

            // Update session metadata via API
            const currentMetadata = { mcp_enabled: updatedMcps };
            await apiClient.put(`/api/conversations/sessions/${sessionIdParam}`, {
              metadata: currentMetadata,
            });

            // Clear pending flag
            localStorage.removeItem(pendingKey);
          }
        } catch (error) {
          console.error('Error checking connection status for pending enable:', error);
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

  // Update session MCP enabled state
  const updateSessionMcpEnabled = useCallback(async (provider: string, enabled: boolean) => {
    if (!sessionId) {
      // If no session, just update local state (will be saved when session is created)
      setEnabledMcps(prev => ({ ...prev, [provider]: enabled }));
      return;
    }

    try {
      // Update local state immediately for responsive UI
      setEnabledMcps(prev => {
        const updated = { ...prev, [provider]: enabled };

        // Update session metadata via API
        const currentMetadata = { mcp_enabled: updated };
        apiClient.put(`/api/conversations/sessions/${sessionId}`, {
          metadata: currentMetadata,
        }).catch(error => {
          console.error('Error updating session MCP enabled state:', error);
          toast.error('Erro ao atualizar configuração de aplicativos');
        });

        return updated;
      });
    } catch (error) {
      console.error('Error updating session MCP enabled state:', error);
      // Revert local state on error
      setEnabledMcps(prev => ({ ...prev, [provider]: !enabled }));
      toast.error('Erro ao atualizar configuração de aplicativos');
    }
  }, [sessionId]);

  // Sync token on mount (models are now loaded via ModelContext)
  useEffect(() => {
    const syncToken = async () => {
      try {
        const tokenResponse = await fetch('/api/auth/token');
        if (tokenResponse.ok) {
          const { token } = await tokenResponse.json();
          if (token) {
            apiClient.setToken(token);
          }
        }
      } catch (error) {
        console.error('Error syncing token:', error);
      }
    };

    syncToken();
  }, []);

  // Chat handler with optional text parameter (for voice recognition)
  // Memoized with useCallback to ensure it has access to latest state values
  // CRITICAL: model and currentModel are in dependencies to ensure we always use the latest selected model
  const handleSendMessageWithText = useCallback(async (textToSend?: string, filesToSend: File[] = []) => {
    const messageText = textToSend || '';

    // Allow sending if there's text OR files selected
    if ((!messageText || !messageText.trim()) && filesToSend.length === 0) {
      return;
    }

    if (!getToken()) {
      alert('Please sign in to use the chat.');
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
        url: isImage && base64Data ? base64Data : (isPdf ? base64Data : undefined),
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

    // Add user message to history
    setMessages(prev => [...prev, userMessage]);
    const currentInput = messageText;
    setLoading(true);

    // Add a placeholder message for the assistant that will be updated with streaming chunks
    const assistantMessageId = `assistant-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const placeholderAssistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, placeholderAssistantMessage]);

    // Scroll to show the new assistant message at the top
    setTimeout(() => {
      if (lastAssistantMessageRef.current) {
        lastAssistantMessageRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 150);

    try {
      // CRITICAL: Read localStorage FIRST as the primary source of truth
      // This is the most reliable way to get the user's selected model
      // because localStorage is updated immediately when user selects a model
      const localStorageModel = typeof window !== 'undefined' ? localStorage.getItem('selectedModel') : null;

      // Also get refs as fallback
      const latestModel = modelRef.current;
      const latestCurrentModel = currentModelRef.current;
      const latestModels = modelsRef.current;

      // CRITICAL: Priority order for model selection:
      // 1. localStorage (most reliable - persisted user selection)
      // 2. model ref (current context value)
      // 3. currentModel.id from context
      // 4. first available model
      // 5. hardcoded default
      let selectedModel: string;

      if (localStorageModel && localStorageModel.trim() !== '') {
        // PRIMARY: Use localStorage (most reliable source of user selection)
        selectedModel = localStorageModel;
      } else if (latestModel && latestModel.trim() !== '') {
        // Fallback to model ref
        selectedModel = latestModel;
      } else if (latestCurrentModel?.id) {
        // Fallback to currentModel from context
        selectedModel = latestCurrentModel.id;
      } else if (latestModels && latestModels.length > 0) {
        // Fallback to first available model
        selectedModel = latestModels[0].id;
      } else {
        // Final fallback to default - now using OpenAI as primary
        selectedModel = 'openai/gpt-4o-mini';
      }

      // Use agent_id from query params if provided (for health module)
      const agentIdToUse = agentIdFromParams || undefined;

      // Build enabled_mcps array from enabledMcps state
      const enabledMcpsArray = Object.entries(enabledMcps)
        .filter(([_, enabled]) => enabled)
        .map(([provider, _]) => provider);

      const requestBody: ChatRequest = {
        message: currentInput,
        // Use agent_id from query params if provided, otherwise undefined (backend will use default)
        agent_id: agentIdToUse,
        session_id: sessionId || undefined,
        // CRITICAL: Always send model - guaranteed to be a valid string, never undefined
        // This ensures the selected model from dropdown is sent to the API
        model: selectedModel,
        enabled_mcps: enabledMcpsArray,  // Always send array, empty [] means no MCPs enabled
      };

      // Debug: Log the model being sent with detailed information



      // Accumulated response content from API
      let fullResponseFromAPI = '';
      let fullThoughts: string[] = [];
      let displayedContent = '';
      let isDisplaying = true;
      let updateScheduled = false;

      // Pattern to match session metadata JSON (defined early to avoid hoisting issues)
      const sessionJsonPattern = /\{"type"\s*:\s*"session"[^}]*"session_id"\s*:\s*"[^"]*"[^}]*"is_new"\s*:\s*(true|false)\s*\}\s*/g;
      // Pattern to match error JSON (especially token_limit errors)
      const errorJsonPattern = /\{"type"\s*:\s*"error"[^}]*\}/g;
      // Pattern to match thought JSON
      const thoughtJsonPattern = /\{"type"\s*:\s*"thought"[^}]*"content"\s*:\s*"[^"]*"\s*\}\s*/g;

      // Function to update messages immediately
      const updateMessageContent = (content: string, thoughts: string[] = []) => {
        setMessages(prev => {
          const newMessages = [...prev];
          for (let i = newMessages.length - 1; i >= 0; i--) {
            if (newMessages[i].role === 'assistant') {
              newMessages[i] = {
                ...newMessages[i],
                content: content,
                thoughts: thoughts.length > 0 ? thoughts : newMessages[i].thoughts,
              };
              break;
            }
          }
          return newMessages;
        });
      };

      // Throttled update using requestAnimationFrame for smooth rendering
      const scheduleUpdate = (content: string, thoughts: string[] = []) => {
        displayedContent = content;
        if (!updateScheduled) {
          updateScheduled = true;
          requestAnimationFrame(() => {
            updateMessageContent(displayedContent, thoughts);
            updateScheduled = false;
          });
        }
      };

      let chunkCount = 0;
      let sessionMetadataProcessed = false;
      let shouldStopProcessing = false; // Flag to stop processing when redirecting to new session

      // Create AbortController for this request
      const controller = new AbortController();
      abortControllerRef.current = controller;

      // Use streaming API
      await apiClient.postStream(
        '/api/agents/chat/stream',
        requestBody,
        (chunk: string) => {
          if (shouldStopProcessing || controller.signal.aborted) return;

          chunkCount++;

          // Helper function to process actual content
          const processContentChunk = (content: string) => {
            if (!content) return;

            // Check for error JSON
            if (content.includes('"type":"error"')) {
              try {
                const errorMatch = content.match(/\{"type"\s*:\s*"error"[^}]*\}/);
                if (errorMatch) {
                  const errorData = JSON.parse(errorMatch[0]);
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
                }
              } catch (e) { }
            }

            // Process thoughts and tool_calls if present
            if (content.includes('"type":"thought"') || content.includes('"type":"tool_call"')) {
              try {
                // Find all thought matches
                const thoughtMatches = content.match(/\{"type"\s*:\s*"thought"[^}]*"content"\s*:\s*"[^"]*"\s*\}/g);
                if (thoughtMatches) {
                  thoughtMatches.forEach(match => {
                    try {
                      const thoughtData = JSON.parse(match);
                      if (thoughtData.content) {
                        fullThoughts.push(thoughtData.content);
                      }
                      // Remove the thought JSON from content to be displayed
                      content = content.replace(match, '');
                    } catch (e) { }
                  });
                }

                // Find all tool_call matches
                const toolCallMatches = content.match(/\{"type"\s*:\s*"tool_call"[^}]*\}/g);
                if (toolCallMatches) {
                  toolCallMatches.forEach(match => {
                    try {
                      const toolData = JSON.parse(match);
                      // Use display_name if available, otherwise content
                      const displayText = toolData.display_name || toolData.content || toolData.tool_name;
                      if (displayText && !fullThoughts.includes(displayText)) {
                        fullThoughts.push(displayText);
                      }
                      // Remove the tool_call JSON from content to be displayed
                      content = content.replace(match, '');
                    } catch (e) { }
                  });
                }
              } catch (e) { }
            }

            // Accumulate and display content
            fullResponseFromAPI += content;
            displayedContent = fullResponseFromAPI;
            scheduleUpdate(displayedContent, fullThoughts);
          };

          // Process session metadata if not already done
          if (!sessionMetadataProcessed && chunk.includes('"type":"session"')) {
            try {
              const sessionMatch = chunk.match(/\{"type"\s*:\s*"session"[^}]*\}/);
              if (sessionMatch) {
                const metadata = JSON.parse(sessionMatch[0]);
                if (metadata.type === 'session' && metadata.session_id) {
                  setSessionId(metadata.session_id);
                  sessionMetadataProcessed = true;

                  if (metadata.is_new && !sessionId) {
                    checkTokenLimit().then((hasLimit) => {
                      if (hasLimit) {
                        router.replace(`/ai-chat?session=${metadata.session_id}`);
                        window.dispatchEvent(new CustomEvent('newSessionCreated', {
                          detail: { sessionId: metadata.session_id }
                        }));
                      }
                    });
                  }

                  // Extract remaining content after JSON
                  const contentAfterJson = chunk.replace(sessionMatch[0], '').replace(/^\n/, '');
                  if (contentAfterJson) {
                    processContentChunk(contentAfterJson);
                  }
                  return;
                }
              }
            } catch (e) { }
          }

          // Normal content processing
          processContentChunk(chunk);
        },
        true,
        filesToSend.length > 0 ? filesToSend : undefined,
        controller.signal
      );

      // Clear abort controller reference
      abortControllerRef.current = null;

      // Mark streaming as complete
      isDisplaying = false;

      // Final update with complete response
      requestAnimationFrame(() => {
        updateMessageContent(fullResponseFromAPI, fullThoughts);
      });

    } catch (error: any) {
      // Clear abort controller reference
      abortControllerRef.current = null;

      // Check if request was cancelled by user
      if (error.message === 'CANCELLED') {
        // User cancelled - just remove the placeholder assistant message, keep user message
        setMessages(prev => prev.slice(0, -1));
        toast.info('Geração cancelada');
        return;
      }

      // Check if it's a token limit error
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

      // Remove both user and placeholder assistant messages on error
      setMessages(prev => prev.slice(0, -2));
    } finally {
      setLoading(false);
    }
  }, [sessionId, model, currentModel, models, router, enabledMcps]);

  // Ref to store the send function to avoid closure issues
  const sendMessageRef = useRef<((text?: string, files?: File[]) => Promise<void>) | null>(null);

  // Update ref when function changes
  useEffect(() => {
    sendMessageRef.current = handleSendMessageWithText;
  }, [handleSendMessageWithText]);


  // Chat handler (wrapper for backward compatibility)
  const handleSendMessage = (message: string, files: File[]) => {
    handleSendMessageWithText(message, files);
  };

  // Function to get model icon based on model ID
  const getModelIcon = (modelId: string) => {
    if (modelId.includes('gemini')) {
      return '/img/gemini-color.svg';
    } else if (modelId.includes('gpt') || modelId.includes('openai')) {
      return '/img/openai.svg';
    }
    return null;
  };

  return (
    <DashboardLayout
      user={props.user}
      userDetails={props.userDetails}
      title="OrkestrAI"
      description="Chat with AI agents"
      customRoutes={shouldShowDashboardSidebar(props.userDetails?.role) ? dashboardRoutes : undefined}
    >
      <div className="relative flex h-full w-full flex-col overflow-hidden">
        {/* Messages Area - uses flex-1 to fill available space above the input */}
        {/* The input bar is part of the flex layout, not fixed, so scrollbar stops before it */}
        <div
          ref={messagesContainerRef}
          className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden chat-page-scrollbar ${messages.length > 0 ? 'pb-4' : 'pb-0 flex items-center justify-center'}`}
        >
          {loadingHistory && (
            <div className="px-4">
              <div className="flex flex-col items-center justify-center py-20">
                <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-zinc-950 dark:border-zinc-700 dark:border-t-white"></div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Carregando conversa...
                </p>
              </div>
            </div>
          )}
          {!loadingHistory && messages.length === 0 ? (
            /* Empty State - Grok Style */
            <div className="px-2 py-8 w-full">
              <div className="mx-auto flex max-w-4xl flex-col items-center justify-center w-full overflow-x-hidden mt-32">
                {/* Logo/Brand */}
                <div className="mb-12 flex items-center gap-3">
                  <Logo size="lg" />
                </div>

                {/* User Agents - Favorites Only */}
                <div className="mb-8 w-full max-w-4xl px-2 md:px-4 overflow-x-hidden overflow-y-hidden" suppressHydrationWarning>
                  {!mounted ? (
                    // Initial loading skeleton (before hydration)
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 w-full overflow-hidden">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className="relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 md:p-4 h-28 w-full min-w-0"
                        >
                          <div className="h-5 w-5 animate-pulse rounded-full bg-zinc-300 dark:bg-zinc-700 mb-2" />
                          <div className="h-3 w-16 animate-pulse rounded bg-zinc-300 dark:bg-zinc-700 mb-1.5" />
                          <div className="h-2.5 w-12 animate-pulse rounded bg-zinc-300 dark:bg-zinc-700" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div>
                      {loadingAgents ? (
                        // Loading skeleton
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 w-full overflow-hidden">
                          {[1, 2, 3, 4].map((i) => (
                            <div
                              key={i}
                              className="relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 md:p-4 h-28 w-full min-w-0"
                            >
                              <div className="h-5 w-5 animate-pulse rounded-full bg-zinc-300 dark:bg-zinc-700 mb-2" />
                              <div className="h-3 w-16 animate-pulse rounded bg-zinc-300 dark:bg-zinc-700 mb-1.5" />
                              <div className="h-2.5 w-12 animate-pulse rounded bg-zinc-300 dark:bg-zinc-700" />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 w-full overflow-hidden">
                          {/* Display agents: favorites + most-used to fill 3 slots */}
                          {agents.slice(0, 3).map((agent) => {
                            const providerKey = agent.model ? getProviderKey(agent.model) : '';
                            const AgentIcon = getAgentIcon(agent.icon);
                            const isMostUsed = agent.source === 'most_used';
                            return (
                              <button
                                key={agent.id}
                                onClick={() => {
                                  router.push(`/agents/${agent.id}`);
                                }}
                                className="group relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-gradient-to-br from-white to-zinc-50 dark:from-zinc-900 dark:to-zinc-950 p-3 md:p-4 text-left transition-all hover:shadow-md hover:border-zinc-300 dark:hover:border-zinc-700 h-28 w-full min-w-0"
                              >
                                {/* Badge: Star for favorites, Fire for most-used */}
                                <div className={`absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full backdrop-blur-sm ${
                                  isMostUsed ? 'bg-orange-400/20' : 'bg-yellow-400/20'
                                }`}>
                                  {isMostUsed ? (
                                    <FireIcon className="h-3 w-3 text-orange-500 dark:text-orange-400" />
                                  ) : (
                                    <StarIcon className="h-3 w-3 text-yellow-600 dark:text-yellow-500 fill-yellow-600 dark:fill-yellow-500" />
                                  )}
                                </div>

                                {/* Agent Icon */}
                                <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-zinc-900 to-zinc-700 dark:from-zinc-100 dark:to-zinc-300">
                                  <AgentIcon className="h-3.5 w-3.5 text-white dark:text-zinc-900" />
                                </div>

                                {/* Agent Name */}
                                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white truncate overflow-hidden text-ellipsis whitespace-nowrap pr-6" title={agent.name}>
                                  {agent.name}
                                </h3>

                                {/* Model Badge */}
                                {agent.model && providerKey && (
                                  <div className="flex items-center gap-1 mt-1">
                                    <ProviderLogo providerKey={providerKey} className="h-3 w-3 shrink-0" />
                                    <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400 truncate">
                                      {getProviderName(agent.model)}
                                    </span>
                                  </div>
                                )}
                              </button>
                            );
                          })}

                          {/* Fill empty slots if less than 3 agents */}
                          {agents.length < 3 && Array.from({ length: 3 - agents.length }).map((_, i) => (
                            <div
                              key={`empty-${i}`}
                              className="relative overflow-hidden rounded-xl border-2 border-dashed border-zinc-200 dark:border-zinc-800 bg-transparent p-3 md:p-4 h-28 opacity-40 w-full min-w-0"
                            >
                              <div className="flex h-full items-center justify-center">
                                <span className="text-[10px] text-zinc-400 dark:text-zinc-600">Sem agente</span>
                              </div>
                            </div>
                          ))}

                          {/* CTA: invite user to create their own agent (blue = same as /agents/new) */}
                          <button
                            onClick={() => router.push('/agents/new')}
                            className="group relative overflow-hidden rounded-xl border-2 border-dashed border-zinc-300 dark:border-zinc-600 bg-gradient-to-br from-zinc-50 to-white dark:from-zinc-900/80 dark:to-zinc-950 p-3 md:p-4 text-left transition-all hover:border-blue-500 dark:hover:border-blue-500 hover:from-blue-50/50 hover:to-white dark:hover:from-blue-950/20 dark:hover:to-zinc-900 h-28 w-full min-w-0"
                          >
                            <div className="flex h-full flex-col items-center justify-center gap-1.5">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/40 group-hover:bg-blue-200 dark:group-hover:bg-blue-800/50 transition-colors">
                                <PlusIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                              </div>
                              <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                                Criar meu agente
                              </span>
                              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 text-center leading-tight max-w-[90%]">
                                Personalize um agente para você
                              </span>
                            </div>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Textarea below agents - Only shown when no messages */}
                  <div className="mt-12 w-full max-w-4xl pb-6 md:pb-8">
                    <ChatInput
                      onSendMessage={handleSendMessage}
                      onStopGeneration={handleStopGeneration}
                      isLoading={loading}
                      placeholder="Vamos começar."
                      sessionId={sessionId}
                      enabledMcps={enabledMcps}
                      onToggleMcp={updateSessionMcpEnabled}
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Messages List */
            <div className="px-4 py-8">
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
                          <div className="max-w-[70%] rounded-2xl px-4 mr-2 py-3 bg-zinc-100 text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-100">
                            {/* Message content */}
                            {msg.content && (
                              <div className="text-sm leading-relaxed md:text-base">
                                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                              </div>
                            )}
                          </div>
                        </>
                      ) : (
                        /* Assistant Message - Full width */
                        <div className="w-full rounded-2xl px-4 py-3 bg-transparent text-zinc-950 dark:text-zinc-100">
                          <div className="text-sm leading-relaxed md:text-base" key={`wrapper-${msg.id}-${msg.content.length}`}>
                            <MessageBoxChat
                              key={`${msg.id}-${msg.content.length}`}
                              output={msg.content}
                              thoughts={msg.thoughts}
                              isStreaming={loading && idx === messages.length - 1 && msg.role === 'assistant'}
                            />

                            {/* Audio Summary Button/Player - Only show on assistant messages when not streaming */}
                            {!(loading && idx === messages.length - 1) && (
                              <div className="flex justify-end pt-3">
                                <AudioSummaryPlayer
                                  audioBase64={audioPerMessage[msg.id] || null}
                                  isLoading={generatingSummary[msg.id] || false}
                                  onGenerate={() => {
                                    // Include the preceding user message for context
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
                {loading && (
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

        {/* Input Bar - Part of flex layout, positioned at the very bottom */}
        {/* Only show when there are messages */}
        {messages.length > 0 && (
          <div className="flex-shrink-0 bg-white dark:bg-zinc-950 mt-auto px-4">
            <div className="mx-auto max-w-4xl w-full">
              <ChatInput
                onSendMessage={handleSendMessage}
                onStopGeneration={handleStopGeneration}
                isLoading={loading}
                placeholder="Vamos começar."
                disabled={loadingHistory}
                sessionId={sessionId}
                enabledMcps={enabledMcps}
                onToggleMcp={updateSessionMcpEnabled}
              />
            </div>
          </div>
        )}
      </div>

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
    </DashboardLayout >
  );
}
