'use client';
/*eslint-disable*/

import MessageBoxChat from '@/components/MessageBoxChat';
import DashboardLayout from '@/components/layout';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { apiClient, ChatRequest, ConversationHistory } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import { useState, useEffect, useRef, useCallback, useContext } from 'react';
import { useMounted } from '@/hooks/use-mounted';
import { useSearchParams, useRouter } from 'next/navigation';
import { SidebarCollapsedContext } from '@/contexts/layout';
import { useModel } from '@/contexts/ModelContext';
// @ts-ignore - react-icons/hi2 types may not be available in some environments
import {
  HiPaperClip,
  HiMicrophone,
  HiSparkles,
  HiSparkles as HiSparklesSolid,
  HiOutlineDocumentText,
  HiOutlineCube,
  HiCodeBracket,
  HiOutlinePencil,
  HiOutlineChartBar,
  HiXMark,
  HiCheck,
  HiPlus,
  HiStar,
  HiArrowUp,
  HiXCircle,
  HiPhoto,
  HiDocumentText,
  HiDocument,
} from 'react-icons/hi2';
import * as LucideIcons from 'lucide-react';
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

  // Special handling for Gemini 3 Pro models
  if (modelName === 'gemini-3-pro-preview') {
    return 'Gemini 3 Pro (Preview)';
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
        className={className}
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
  }

  // Default icon for other providers
  return <HiSparklesSolid className={className} />;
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
  const isCollapsed = sidebarContext?.isCollapsed ?? localIsCollapsed;

  // Check if there's an active session (URL has session param)
  const hasActiveSession = !!searchParams?.get('session');
  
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
    
    console.log('🔍 AI-Chat Model State Changed:', {
      modelFromContext: model,
      modelEmpty: !model || model.trim() === '',
      currentModelId: currentModel?.id,
      currentModelName: currentModel?.name,
      modelsCount: models?.length || 0,
      allModelIds: models?.map(m => m.id) || [],
    });
  }, [model, currentModel, models]);
  
  // Input States
  const [inputMessage, setInputMessage] = useState<string>('');
  // Messages history
  const [messages, setMessages] = useState<Message[]>([]);
  // Loading state
  const [loading, setLoading] = useState<boolean>(false);
  // Session ID for conversation continuity
  const [sessionId, setSessionId] = useState<string | null>(null);
  // Loading session history state
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  // File viewer state
  const [viewingFile, setViewingFile] = useState<MessageFile | null>(null);
  // Input ref for focus
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Container ref for files and textarea
  const inputContainerRef = useRef<HTMLDivElement>(null);

  // Auto-resize textarea and container
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputMessage(e.target.value);

    // Auto-resize textarea
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 200)}px`; // Max 200px
    }
  };
  // Speech recognition ref
  const recognitionRef = useRef<any>(null);
  // Recording state
  const [isRecording, setIsRecording] = useState<boolean>(false);
  // Recording timer ref (for 2 minute limit)
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  // Recording duration interval ref
  const recordingDurationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  // Recording start time
  const recordingStartTimeRef = useRef<number | null>(null);
  // Accumulated transcript
  const transcriptRef = useRef<string>('');
  // Recording duration state (in seconds)
  const [recordingDuration, setRecordingDuration] = useState<number>(0);
  // Flag to track if recording was canceled
  const isCanceledRef = useRef<boolean>(false);

  // File upload state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imagePreviewUrlsRef = useRef<Map<string, string>>(new Map());
  const [previewUrlsReady, setPreviewUrlsReady] = useState(0); // Force re-render when URLs are ready

  // Manage object URLs for image previews (avoid memory leaks)
  useEffect(() => {
    const map = imagePreviewUrlsRef.current;
    const currentKeys = new Set(selectedFiles.map(fileKey));

    // Revoke URLs for files that were removed
    for (const [key, url] of map.entries()) {
      if (!currentKeys.has(key)) {
        URL.revokeObjectURL(url);
        map.delete(key);
      }
    }

    // Create URLs for newly added image files
    let hasNewUrls = false;
    for (const file of selectedFiles) {
      if (getFileKind(file) === 'image') {
        const key = fileKey(file);
        if (!map.has(key)) {
          map.set(key, URL.createObjectURL(file));
          hasNewUrls = true;
        }
      }
    }

    // Force re-render if new URLs were created
    if (hasNewUrls) {
      setPreviewUrlsReady(prev => prev + 1);
    }
  }, [selectedFiles]);

  // Cleanup all URLs on unmount
  useEffect(() => {
    return () => {
      const map = imagePreviewUrlsRef.current;
      for (const url of map.values()) {
        URL.revokeObjectURL(url);
      }
      map.clear();
    };
  }, []);

  // File handling functions
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Limit to 5 files total
    const remainingSlots = 5 - selectedFiles.length;
    if (remainingSlots <= 0) {
      alert('Você pode anexar no máximo 5 arquivos');
      return;
    }

    const filesToAdd = files.slice(0, remainingSlots);
    
    // Create preview URLs immediately for images BEFORE updating state
    const map = imagePreviewUrlsRef.current;
    for (const file of filesToAdd) {
      if (getFileKind(file) === 'image') {
        const key = fileKey(file);
        if (!map.has(key)) {
          map.set(key, URL.createObjectURL(file));
        }
      }
    }
    
    // Update files state
    setSelectedFiles(prev => [...prev, ...filesToAdd]);
    
    // Force re-render after a microtask to ensure URLs are available
    requestAnimationFrame(() => {
      setPreviewUrlsReady(prev => prev + 1);
    });

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Update container height when files change
  useEffect(() => {
    if (inputRef.current && inputContainerRef.current) {
      // Reset height
      inputRef.current.style.height = 'auto';
      // Set new height
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 200)}px`;
    }
  }, [selectedFiles]);

  // Agents state
  interface Agent {
    id: string;  // UUID
    name: string;
    description?: string;
    is_favorite: boolean;
    model?: string;
    icon?: string | null;
    use_file_search?: boolean;  // RAG capability
  }

  // Helper function to get agent icon component
  const getAgentIcon = (iconName: string | null | undefined) => {
    if (!iconName || typeof iconName !== 'string') {
      return HiSparkles;
    }
    try {
      const IconComponent = (LucideIcons as any)[iconName];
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
    return HiSparkles;
  };
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loadingAgents, setLoadingAgents] = useState<boolean>(false);

  // Load user agents (favorites only)
  const loadAgents = useCallback(async () => {
    if (!getToken()) return;

    try {
      setLoadingAgents(true);
      // Fetch more agents to ensure we get 3 favorites
      const response = await apiClient.get<{ items: Agent[]; total: number; limit: number; offset: number }>('/api/agents?limit=20&offset=0');
      // Filter only favorites and take first 3
      const agentsData = response?.items || [];
      const favoriteAgents = agentsData.filter(agent => agent.is_favorite).slice(0, 3);
      setAgents(favoriteAgents);
    } catch (error) {
      setAgents([]);
    } finally {
      setLoadingAgents(false);
    }
  }, []);

  // Load agents on mount
  useEffect(() => {
    if (mounted && getToken()) {
      loadAgents();
    }
  }, [mounted, loadAgents]);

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
    } catch (error) {
      // If session doesn't exist or error, start fresh
      setSessionId(null);
      setMessages([]);
    } finally {
      setLoadingHistory(false);
    }
  };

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
  const handleSendMessageWithText = useCallback(async (textToSend?: string) => {
    const messageText = textToSend || inputMessage;

    // Allow sending if there's text OR files selected
    if ((!messageText || !messageText.trim()) && selectedFiles.length === 0) {
      return;
    }

    if (!getToken()) {
      alert('Please sign in to use the chat.');
      return;
    }

    // Save files before clearing selectedFiles
    const filesToSend = [...selectedFiles];
    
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
        url: isImage ? (imagePreviewUrlsRef.current.get(fileKey(file)) || base64Data) : (isPdf ? base64Data : undefined),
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
    setInputMessage('');
    setLoading(true);

    // Clear selected files after sending (but keep URLs for display)
    setSelectedFiles([]);

    // Reset textarea height
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }

    // Add a placeholder message for the assistant that will be updated with streaming chunks
    const assistantMessageId = `assistant-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const placeholderAssistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, placeholderAssistantMessage]);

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
        console.log('📦 Using model from localStorage:', selectedModel);
      } else if (latestModel && latestModel.trim() !== '') {
        // Fallback to model ref
        selectedModel = latestModel;
        console.log('📦 Using model from ref:', selectedModel);
      } else if (latestCurrentModel?.id) {
        // Fallback to currentModel from context
        selectedModel = latestCurrentModel.id;
        console.log('📦 Using model from currentModel:', selectedModel);
      } else if (latestModels && latestModels.length > 0) {
        // Fallback to first available model
        selectedModel = latestModels[0].id;
        console.log('📦 Using first available model:', selectedModel);
      } else {
        // Final fallback to default - now using OpenAI as primary
        selectedModel = 'openai/gpt-4o';
        console.log('📦 Using hardcoded default:', selectedModel);
      }
      
      const requestBody: ChatRequest = {
        message: currentInput,
        // agent_id is optional - backend will use default agent if not provided
        agent_id: undefined,
        session_id: sessionId || undefined,
        // CRITICAL: Always send model - guaranteed to be a valid string, never undefined
        // This ensures the selected model from dropdown is sent to the API
        model: selectedModel,
      };
      
      // Debug: Log the model being sent with detailed information
      console.log('📤 Sending message with model:', {
        modelFromRef: latestModel,
        modelFromLocalStorage: localStorageModel,
        modelFromContext: model,
        modelFromContextEmpty: !model || model.trim() === '',
        currentModelId: latestCurrentModel?.id,
        currentModelName: latestCurrentModel?.name,
        modelsCount: latestModels?.length || 0,
        firstModelId: latestModels && latestModels.length > 0 ? latestModels[0].id : 'N/A',
        selectedModel: selectedModel,
        requestBodyModel: requestBody.model,
        willSendModel: !!selectedModel
      });


      // Accumulated response content from API
      let fullResponseFromAPI = '';
      let displayedContent = '';
      let isDisplaying = true;
      let updateScheduled = false;
      
      // Pattern to match session metadata JSON (defined early to avoid hoisting issues)
      const sessionJsonPattern = /\{"type"\s*:\s*"session"[^}]*"session_id"\s*:\s*"[^"]*"[^}]*"is_new"\s*:\s*(true|false)\s*\}\s*/g;
      // Pattern to match error JSON (especially token_limit errors)
      const errorJsonPattern = /\{"type"\s*:\s*"error"[^}]*\}/g;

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
      let pendingContent = ''; // Buffer for content that arrives with metadata
      let shouldStopProcessing = false; // Flag to stop processing when redirecting to new session

      // Use streaming API
      await apiClient.postStream(
        '/api/agents/chat/stream',
        requestBody,
        (chunk: string) => {
          // Stop processing if redirect is in progress
          if (shouldStopProcessing) {
            return;
          }

          chunkCount++;

          let contentToProcess = chunk;
          
          // CRITICAL: Filter out session metadata JSON BEFORE any processing
          // This prevents JSON from being displayed even if detection fails
          const jsonMatch = chunk.match(sessionJsonPattern);
          
          // Check for error JSON first (may come after session JSON in same chunk)
          // Look specifically for token_limit errors
          const tokenLimitErrorPattern = /\{"type"\s*:\s*"error"[^}]*"code"\s*:\s*"token_limit"[^}]*\}/g;
          const errorMatch = chunk.match(tokenLimitErrorPattern);
          let errorData = null;
          if (errorMatch) {
            try {
              errorData = JSON.parse(errorMatch[0].trim());
            } catch (e) {
              // Not valid JSON, ignore
            }
          }
          
          // If JSON metadata is found in chunk, remove it and check if it's a new session
          if (jsonMatch && !sessionMetadataProcessed) {
            try {
              const metadata = JSON.parse(jsonMatch[0].trim());
              if (metadata.type === 'session' && metadata.is_new && !sessionId) {
                // Check if there's a token limit error in the same chunk
                if (errorData && errorData.type === 'error' && errorData.code === 'token_limit') {
                  // Token limit error - show toast and stop processing
                  shouldStopProcessing = true;
                  displayedContent = '';
                  isDisplaying = false;
                  setMessages(prev => prev.filter(msg => msg.role !== 'assistant' || prev.indexOf(msg) < prev.length - 1));
                  setLoading(false);
                  
                  // Show toast with error message
                  toast.error('Limite de tokens atingido', {
                    description: errorData.message || 'Você atingiu o limite mensal do seu plano. Faça upgrade para continuar.',
                    action: {
                      label: 'Fazer Upgrade',
                      onClick: () => router.push('/settings?tab=payment'),
                    },
                    duration: 10000,
                  });
                  
                  return; // Stop processing - don't redirect
                }
                
                // This is a new session without error
                // Update sessionId and redirect, but CONTINUE processing content
                setSessionId(metadata.session_id);
                sessionMetadataProcessed = true;
                
                // Schedule redirect (but don't stop processing)
                checkTokenLimit().then((hasLimit) => {
                  if (hasLimit) {
                    // Use replace instead of push to avoid adding to history
                    router.replace(`/ai-chat?session=${metadata.session_id}`);
                    window.dispatchEvent(new CustomEvent('newSessionCreated', {
                      detail: { sessionId: metadata.session_id }
                    }));
                  }
                });
                
                // Continue processing - extract content after JSON and process it
                // Remove JSON from content but keep the rest
                contentToProcess = contentToProcess.replace(sessionJsonPattern, '').trim();
                // If there's content after the JSON, continue processing it
                if (contentToProcess) {
                  // Fall through to normal content processing below
                } else {
                  // No content yet, just return to wait for next chunk
                  return;
                }
              } else {
                // Existing session or not a new session - just update sessionId if needed
                if (metadata.type === 'session' && metadata.session_id) {
                  setSessionId(metadata.session_id);
                  sessionMetadataProcessed = true;
                  // Remove JSON and continue processing
                  contentToProcess = contentToProcess.replace(sessionJsonPattern, '').trim();
                  if (!contentToProcess) {
                    return; // No content yet, wait for next chunk
                  }
                }
              }
            } catch (e) {
              // Not valid JSON, continue with normal processing
            }
          }
          
          // Remove session JSON from content even if not a new session (cleanup)
          contentToProcess = contentToProcess.replace(sessionJsonPattern, '');

          // Check if this is the first chunk with session metadata
          // The metadata line starts with {"type": "session" (with possible spaces)
          if (!sessionMetadataProcessed) {
            // Try to find and extract session metadata from the chunk
            // It should be on the first line, ending with a newline
            const newlineIndex = chunk.indexOf('\n');

            if (newlineIndex !== -1) {
              const firstLine = chunk.substring(0, newlineIndex).trim();

              // Check if first line looks like session metadata JSON
              if (firstLine.startsWith('{') && firstLine.includes('"type"') && firstLine.includes('session')) {
                try {
                  const metadata = JSON.parse(firstLine);

                  if (metadata.type === 'session' && metadata.session_id) {
                    // Update session ID
                    setSessionId(metadata.session_id);
                    sessionMetadataProcessed = true;

                    // If this is a new session, redirect but continue processing content
                    if (metadata.is_new && !sessionId) {
                      // Schedule redirect (but don't stop processing)
                      checkTokenLimit().then((hasLimit) => {
                        if (hasLimit) {
                          // Use replace instead of push to avoid adding to history
                          router.replace(`/ai-chat?session=${metadata.session_id}`);

                          // Dispatch custom event to notify sidebar about new session
                          window.dispatchEvent(new CustomEvent('newSessionCreated', {
                            detail: { sessionId: metadata.session_id }
                          }));
                        }
                      });
                    }

                    // Get remaining content after metadata line
                    contentToProcess = chunk.substring(newlineIndex + 1);

                    // If no remaining content, skip this chunk entirely
                    if (!contentToProcess.trim()) {
                      return;
                    }
                    // Otherwise, continue processing the content below
                  }
                } catch (e) {
                  // Not valid JSON metadata, treat entire chunk as regular content
                }
              }
            } else {
              // No newline yet - check if entire chunk is session metadata
              const trimmedChunk = chunk.trim();
              if (trimmedChunk.startsWith('{') && trimmedChunk.includes('"type"') && trimmedChunk.includes('session')) {
                try {
                  const metadata = JSON.parse(trimmedChunk);

                  if (metadata.type === 'session' && metadata.session_id) {
                    // Update session ID
                    setSessionId(metadata.session_id);
                    sessionMetadataProcessed = true;

                    // If this is a new session, redirect but continue processing
                    if (metadata.is_new && !sessionId) {
                      // Schedule redirect (but don't stop processing)
                      checkTokenLimit().then((hasLimit) => {
                        if (hasLimit) {
                          // Use replace instead of push to avoid adding to history
                          router.replace(`/ai-chat?session=${metadata.session_id}`);

                          // Dispatch custom event to notify sidebar about new session
                          window.dispatchEvent(new CustomEvent('newSessionCreated', {
                            detail: { sessionId: metadata.session_id }
                          }));
                        }
                      });
                    }
                    
                    // This chunk is only metadata, no content yet
                    return; // Skip this chunk entirely - it's only metadata
                  }
                } catch (e) {
                  // Not valid JSON, treat as regular content
                }
              }
            }
          }

          // Skip if no content to process
          if (!contentToProcess) {
            return;
          }

          // Additional check: Remove any session metadata JSON that might be in the content
          // This handles cases where JSON might be mixed with content or have different formatting
          // Pattern matches: {"type":"session","session_id":"...","is_new":true/false}
          // Note: sessionJsonPattern is already defined in outer scope
          contentToProcess = contentToProcess.replace(sessionJsonPattern, '');

          // Check if this is an error JSON from the backend
          // Look for error JSON that might be on its own line or mixed with other content
          const errorJsonMatch = contentToProcess.match(errorJsonPattern);
          
          if (errorJsonMatch) {
            // Try to parse each potential error JSON
            for (const errorJsonStr of errorJsonMatch) {
              try {
                const errorData = JSON.parse(errorJsonStr.trim());
                if (errorData.type === 'error') {
                  // Handle token limit error specially
                  if (errorData.code === 'token_limit') {
                    // Stop processing immediately
                    shouldStopProcessing = true;
                    displayedContent = '';
                    isDisplaying = false;
                    
                    // Show toast with error message from backend
                    toast.error('Limite de tokens atingido', {
                      description: errorData.message || 'Você atingiu o limite mensal do seu plano. Faça upgrade para continuar.',
                      action: {
                        label: 'Fazer Upgrade',
                        onClick: () => router.push('/settings?tab=payment'),
                      },
                      duration: 10000,
                    });
                    
                    // Remove the placeholder assistant message
                    setMessages(prev => prev.slice(0, -1));
                    
                    // Stop loading state
                    setLoading(false);
                    return;
                  } else {
                    // Handle other errors
                    shouldStopProcessing = true;
                    displayedContent = '';
                    isDisplaying = false;
                    
                    toast.error('Erro', {
                      description: errorData.message || errorData.error || 'Algo deu errado.',
                      duration: 5000,
                    });
                    
                    // Remove the placeholder assistant message
                    setMessages(prev => prev.slice(0, -1));
                    
                    // Stop loading state
                    setLoading(false);
                    return;
                  }
                }
              } catch (e) {
                // Not valid error JSON, continue checking other matches
                continue;
              }
            }
          }
          
          // Also check if trimmed content is a complete error JSON (for single-line errors)
          const trimmedContent = contentToProcess.trim();
          if (trimmedContent.startsWith('{') && trimmedContent.includes('"type":"error"')) {
            try {
              const errorData = JSON.parse(trimmedContent);
              if (errorData.type === 'error') {
                // Handle token limit error specially
                if (errorData.code === 'token_limit') {
                  // Stop processing immediately
                  shouldStopProcessing = true;
                  displayedContent = '';
                  isDisplaying = false;
                  
                  toast.error('Limite de tokens atingido', {
                    description: errorData.message || 'Você atingiu o limite mensal do seu plano. Faça upgrade para continuar.',
                    action: {
                      label: 'Fazer Upgrade',
                      onClick: () => router.push('/settings?tab=payment'),
                    },
                    duration: 10000,
                  });
                  
                  // Remove the placeholder assistant message
                  setMessages(prev => prev.slice(0, -1));
                  
                  // Stop loading state
                  setLoading(false);
                  return;
                } else {
                  // Handle other errors
                  shouldStopProcessing = true;
                  displayedContent = '';
                  isDisplaying = false;
                  
                  toast.error('Erro', {
                    description: errorData.message || errorData.error || 'Algo deu errado.',
                    duration: 5000,
                  });
                  
                  // Remove the placeholder assistant message
                  setMessages(prev => prev.slice(0, -1));
                  
                  // Stop loading state
                  setLoading(false);
                  return;
                }
              }
            } catch (e) {
              // Not valid error JSON, continue processing as content
            }
          }

          // Accumulate the full response from API
          // Add content to response and display immediately
          fullResponseFromAPI += contentToProcess;
          displayedContent = fullResponseFromAPI;
          
          // Schedule immediate update (throttled by requestAnimationFrame)
          scheduleUpdate(displayedContent);

        },
        true,
        selectedFiles.length > 0 ? selectedFiles : undefined
      );

      // Clear selected files after sending
      setSelectedFiles([]);


      // Mark streaming as complete
      isDisplaying = false;

      // Final update with complete response (ensure all content is displayed)
      requestAnimationFrame(() => {
        updateMessageContent(fullResponseFromAPI);
      });

      // Session ID is now received from the first streaming chunk
      // No need to fetch it after streaming completes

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

      // Remove both user and placeholder assistant messages on error
      setMessages(prev => prev.slice(0, -2));
    } finally {
      setLoading(false);
      // Keep focus on input after sending message
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    }
  }, [inputMessage, sessionId, model, currentModel, models, router]);

  // Ref to store the send function to avoid closure issues
  const sendMessageRef = useRef<((text?: string) => Promise<void>) | null>(null);

  // Update ref when function changes
  useEffect(() => {
    sendMessageRef.current = handleSendMessageWithText;
  }, [handleSendMessageWithText]);

  // Initialize Speech Recognition
  useEffect(() => {
    // Check if browser supports Speech Recognition
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true; // Keep recording continuously
        recognition.interimResults = true; // Show interim results while speaking
        recognition.lang = 'pt-BR'; // Portuguese (Brazil)

        recognition.onstart = () => {
          transcriptRef.current = ''; // Reset transcript
          isCanceledRef.current = false; // Reset canceled flag
          recordingStartTimeRef.current = Date.now();
          setRecordingDuration(0);

          // Start timer to update duration display
          recordingDurationIntervalRef.current = setInterval(() => {
            if (recordingStartTimeRef.current) {
              const elapsed = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000);
              setRecordingDuration(elapsed);

              // Warn at 1:50 (110 seconds)
              if (elapsed === 110) {
              }
            }
          }, 1000);

          // Set 2 minute timeout
          recordingTimerRef.current = setTimeout(() => {
            if (recognitionRef.current) {
              recognitionRef.current.stop();
            }
          }, 120000); // 2 minutes = 120000ms
        };

        recognition.onresult = (event: any) => {
          // Accumulate all results
          let interimTranscript = '';
          let finalTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript + ' ';
            } else {
              interimTranscript += transcript;
            }
          }

          // Update accumulated transcript
          if (finalTranscript) {
            transcriptRef.current += finalTranscript;
          }

          // Show interim results in input field
          const currentTranscript = transcriptRef.current + interimTranscript;
          setInputMessage(currentTranscript.trim());

        };

        recognition.onerror = (event: any) => {
          setIsRecording(false);

          // Show user-friendly error messages
          if (event.error === 'no-speech') {
            alert('Nenhuma fala detectada. Tente novamente.');
          } else if (event.error === 'not-allowed') {
            alert('Permissão de microfone negada. Por favor, permita o acesso ao microfone nas configurações do navegador.');
          } else if (event.error === 'aborted') {
            // Don't show alert for user-initiated stops
          } else {
            alert(`Erro ao reconhecer voz: ${event.error}. Tente novamente.`);
          }
        };

        recognition.onend = () => {
          setIsRecording(false);

          // Clear 2 minute timer
          if (recordingTimerRef.current) {
            clearTimeout(recordingTimerRef.current);
            recordingTimerRef.current = null;
          }

          // Clear duration interval
          if (recordingDurationIntervalRef.current) {
            clearInterval(recordingDurationIntervalRef.current);
            recordingDurationIntervalRef.current = null;
          }

          setRecordingDuration(0);
          recordingStartTimeRef.current = null;

          // If recording was canceled, don't set the transcript
          if (isCanceledRef.current) {
            transcriptRef.current = '';
            setInputMessage('');
            isCanceledRef.current = false;
            return;
          }

          // Get final transcript and show in input (don't auto-send)
          const finalTranscript = transcriptRef.current.trim();

          if (finalTranscript) {
            // Set the final transcript in the input for user to review
            setInputMessage(finalTranscript);
          } else {
            setInputMessage('');
          }

          // Don't reset transcript here - keep it for user to confirm or cancel
        };

        recognitionRef.current = recognition;
      } else {
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (recordingTimerRef.current) {
        clearTimeout(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      if (recordingDurationIntervalRef.current) {
        clearInterval(recordingDurationIntervalRef.current);
        recordingDurationIntervalRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Keep focus on input after messages update and loading finishes
  useEffect(() => {
    if (!loading) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [messages, loading]);

  // Auto-scroll to bottom when new messages arrive
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Only auto-scroll when NOT loading (prevents jittering during streaming)
    if (!loading && messages.length > 0) {
      // Clear any pending scroll
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }

      // Smooth scroll after a brief delay to avoid jittering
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

  // Handle Enter key press
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !loading) {
      e.preventDefault();
      handleSendMessage();
    }
    // Allow Shift+Enter for new line
  };

  // Stop recording and clean up
  const stopRecording = () => {
    try {
      // Clear 2 minute timer
      if (recordingTimerRef.current) {
        clearTimeout(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }

      // Clear duration interval
      if (recordingDurationIntervalRef.current) {
        clearInterval(recordingDurationIntervalRef.current);
        recordingDurationIntervalRef.current = null;
      }

      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsRecording(false);
      setRecordingDuration(0);
      recordingStartTimeRef.current = null;
    } catch (error) {
      setIsRecording(false);
      setRecordingDuration(0);
      recordingStartTimeRef.current = null;

      // Clean up timers even on error
      if (recordingTimerRef.current) {
        clearTimeout(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      if (recordingDurationIntervalRef.current) {
        clearInterval(recordingDurationIntervalRef.current);
        recordingDurationIntervalRef.current = null;
      }
    }
  };

  // Cancel recording
  const handleCancelRecording = () => {
    isCanceledRef.current = true; // Mark as canceled
    stopRecording();
    transcriptRef.current = '';
    setInputMessage(''); // Clear input immediately

    // Reset canceled flag after a short delay
    setTimeout(() => {
      isCanceledRef.current = false;
    }, 100);
  };

  // Confirm and send recording
  const handleConfirmRecording = () => {
    // Use transcript from ref or input message (whichever has content)
    const finalTranscript = (transcriptRef.current.trim() || inputMessage.trim());

    if (finalTranscript) {
      stopRecording();
      // Ensure the transcript is in the input
      setInputMessage(finalTranscript);

      // Send the message
      setTimeout(() => {
        if (sendMessageRef.current) {
          sendMessageRef.current(finalTranscript).catch((error: any) => {
          });
        } else {
          handleSendMessageWithText(finalTranscript).catch((error: any) => {
          });
        }
      }, 300);
    } else {
      stopRecording();
      setInputMessage('');
    }
  };

  // Voice recording handler
  const handleVoiceRecord = () => {

    if (!recognitionRef.current) {
      alert('Reconhecimento de voz não está disponível no seu navegador. Use Chrome ou Edge para esta funcionalidade.');
      return;
    }

    if (!isRecording) {
      // Start recording
      try {
        transcriptRef.current = ''; // Reset transcript
        isCanceledRef.current = false; // Reset canceled flag
        setInputMessage(''); // Clear input when starting new recording
        recognitionRef.current.start();
        setIsRecording(true);
      } catch (error: any) {
        setIsRecording(false);
        setRecordingDuration(0);
        recordingStartTimeRef.current = null;

        if (error.name === 'InvalidStateError') {
          alert('O reconhecimento já está em execução. Aguarde um momento e tente novamente.');
        } else {
          alert('Erro ao iniciar gravação. Tente novamente.');
        }
      }
    }
  };

  // Chat handler (wrapper for backward compatibility)
  const handleSendMessage = () => {
    handleSendMessageWithText();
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
      title="orkestrAI"
      description="Chat with AI agents"
    >
      <div className="flex h-screen md:h-full w-full flex-col overflow-hidden max-h-screen md:max-h-full">
        {/* Messages Area - with bottom padding to account for fixed input bar */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden hide-scrollbar-mobile pb-40">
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
            <div className="px-2 py-8">
              <div className="mx-auto flex max-w-4xl flex-col items-center justify-center pt-20 w-full overflow-x-hidden">
                {/* Logo/Brand */}
                <div className="mb-12 flex items-center gap-3">
                  <h1 className="text-4xl font-bold text-zinc-950 dark:text-white">orkestrAI</h1>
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
                          {/* Display first 3 favorite agents */}
                          {agents.slice(0, 3).map((agent) => {
                            const providerKey = agent.model ? getProviderKey(agent.model) : '';
                            const AgentIcon = getAgentIcon(agent.icon);
                            return (
                              <button
                                key={agent.id}
                                onClick={() => {
                                  router.push(`/agents/${agent.id}`);
                                }}
                                className="group relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-gradient-to-br from-white to-zinc-50 dark:from-zinc-900 dark:to-zinc-950 p-3 md:p-4 text-left transition-all hover:shadow-md hover:border-zinc-300 dark:hover:border-zinc-700 h-28 w-full min-w-0"
                              >
                                {/* Favorite Star Badge */}
                                <div className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-yellow-400/20 backdrop-blur-sm">
                                  <HiStar className="h-3 w-3 text-yellow-600 dark:text-yellow-500 fill-yellow-600 dark:fill-yellow-500" />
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

                          {/* Always show "Ver Agentes" button as the 4th card */}
                          <button
                            onClick={() => router.push('/agents')}
                            className="group relative overflow-hidden rounded-xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 bg-transparent p-3 md:p-4 text-left transition-all hover:border-zinc-400 dark:hover:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 h-28 w-full min-w-0"
                          >
                            <div className="flex h-full flex-col items-center justify-center gap-1.5">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800 group-hover:bg-zinc-200 dark:group-hover:bg-zinc-700 transition-colors">
                                <HiPlus className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                              </div>
                              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                Ver agentes
                              </span>
                            </div>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Textarea below agents - Only shown when no messages */}
                  <div className="mt-12 w-full max-w-4xl">
                    <div
                      className={`relative flex items-end gap-2 border border-zinc-200 bg-white px-4 py-3 shadow-sm transition-all focus-within:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 focus-within:dark:border-zinc-700 ${
                        selectedFiles.length > 0 ? 'rounded-3xl' : 'rounded-full'
                      }`}
                    >
                      {/* Attach File Button */}
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*,.pdf,.txt,.doc,.docx"
                        onChange={handleFileSelect}
                        className="hidden"
                      />

                      {/* Input Container with Files and Textarea */}
                      <div
                        ref={inputContainerRef}
                        className="flex-1 flex flex-col gap-2 min-h-[24px]"
                      >
                        {/* Selected Files Preview - Inside textarea area */}
                        {selectedFiles.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {selectedFiles.map((file, index) => {
                              const kind = getFileKind(file);
                              const key = fileKey(file);
                              // Access preview URL directly from ref - it's already created synchronously
                              const previewUrl = kind === 'image' ? imagePreviewUrlsRef.current.get(key) : undefined;
                              
                              return (
                                <div
                                  key={key}
                                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs border border-zinc-200 dark:border-zinc-700 group hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                                >
                                  {(() => {
                                    const Wrapper = ({ children }: { children: React.ReactNode }) => (
                                      <div className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 bg-white/60 dark:border-zinc-700 dark:bg-zinc-900/40 overflow-hidden flex-shrink-0">
                                        {children}
                                      </div>
                                    );

                                    if (kind === 'image' && previewUrl) {
                                      return (
                                        <Wrapper>
                                          {/* eslint-disable-next-line @next/next/no-img-element */}
                                          <img src={previewUrl} alt={file.name} className="h-full w-full object-cover" />
                                        </Wrapper>
                                      );
                                    }

                                    if (kind === 'pdf') {
                                      return (
                                        <Wrapper>
                                          <HiDocumentText className="h-4 w-4 text-red-600 dark:text-red-400" />
                                        </Wrapper>
                                      );
                                    }

                                    if (kind === 'doc') {
                                      return (
                                        <Wrapper>
                                          <HiDocumentText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                        </Wrapper>
                                      );
                                    }

                                    if (kind === 'text') {
                                      return (
                                        <Wrapper>
                                          <HiDocumentText className="h-4 w-4 text-zinc-600 dark:text-zinc-300" />
                                        </Wrapper>
                                      );
                                    }

                                    return (
                                      <Wrapper>
                                        <HiDocument className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                                      </Wrapper>
                                    );
                                  })()}
                                  <span className="truncate max-w-[150px] font-medium text-zinc-700 dark:text-zinc-300" title={file.name}>
                                    {file.name}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveFile(index)}
                                    className="flex-shrink-0 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
                                    title="Remover arquivo"
                                  >
                                    <HiXCircle className="h-4 w-4" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Input Row: Paperclip + Textarea */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={selectedFiles.length >= 5}
                            className="flex h-8 w-8 shrink-0 mb-1 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed self-center"
                            title={selectedFiles.length >= 5 ? 'Máximo de 5 arquivos' : 'Anexar arquivo'}
                          >
                            <HiPaperClip className="h-5 w-5" />
                          </button>

                          {/* Textarea Field - Auto-expanding */}
                          <textarea
                            ref={inputRef}
                            value={inputMessage}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyPress}
                            placeholder={selectedFiles.length > 0 ? "Adicione uma mensagem..." : "Pergunte algo..."}
                            disabled={loading}
                            rows={1}
                            className="flex-1 resize-none border-0 bg-transparent px-0 text-base leading-6 focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 dark:placeholder:text-zinc-500 max-h-[200px] overflow-y-auto placeholder:leading-6"
                            style={{
                              minHeight: '24px',
                              paddingTop: '0.25rem',
                              paddingBottom: '0.25rem',
                              lineHeight: '1.5rem'
                            }}
                          />
                        </div>
                      </div>

                      {/* Show cancel/confirm buttons when recording, otherwise show microphone and send buttons */}
                      {isRecording ? (
                        <>
                          {/* Recording time indicator */}
                          <div className="flex items-center px-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                            <span className="mr-1 h-2 w-2 animate-pulse rounded-full bg-red-500"></span>
                            {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}
                          </div>

                          {/* Cancel Button */}
                          <button
                            type="button"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-400 text-white hover:bg-red-500 transition-colors"
                            onClick={handleCancelRecording}
                            disabled={loading}
                            title="Cancelar gravação"
                          >
                            <HiXMark className="h-5 w-5" />
                          </button>

                          {/* Confirm/Send Button */}
                          <button
                            type="button"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-400 text-white hover:bg-green-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={handleConfirmRecording}
                            disabled={loading || (!transcriptRef.current.trim() && !inputMessage.trim())}
                            title="Confirmar e enviar"
                          >
                            {loading ? (
                              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                            ) : (
                              <HiCheck className="h-5 w-5" />
                            )}
                          </button>
                        </>
                      ) : (
                        <>
                          {/* Voice Button */}
                          <button
                            type="button"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 transition-colors"
                            onClick={handleVoiceRecord}
                            disabled={loading}
                            title="Gravar voz"
                          >
                            <HiMicrophone className="h-5 w-5" />
                          </button>

                          {/* Send Button */}
                          <button
                            type="button"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={handleSendMessage}
                            disabled={loading || !inputMessage.trim()}
                            title="Enviar mensagem"
                          >
                            {loading ? (
                              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent dark:border-zinc-950 dark:border-t-transparent"></div>
                            ) : (
                              <HiArrowUp className="h-5 w-5" />
                            )}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Messages List */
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
                        {/* Message bubble */}
                        <div className="max-w-[70%] rounded-2xl px-4 mr-2 py-3 bg-zinc-100 text-zinc-950 shadow-sm dark:from-white dark:to-zinc-100 dark:text-zinc-950">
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
                            isStreaming={loading && idx === messages.length - 1 && msg.role === 'assistant'}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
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

        {/* Input Bar - Fixed at bottom like Grok/ChatGPT */}
        {/* Only show fixed input bar when there are messages */}
        {/* On xl screens: adjusts left position based on sidebar state */}
        {/* Sidebar collapsed (small): 88px + 10px margin = 98px */}
        {/* Sidebar expanded (large): 328px + 10px margin = 338px */}
        {/* Hide until mounted to avoid flash, then apply dynamic positioning */}
        {messages.length > 0 && (
        <div 
          className={`fixed bottom-0 z-50 bg-white/80 backdrop-blur-sm dark:bg-zinc-950/80 overflow-hidden transition-all duration-300 ${!mounted ? 'opacity-0' : 'opacity-100'}`}
          style={{
            left: isXlScreen ? (isCollapsed ? '98px' : '338px') : '0',
            right: isXlScreen ? '18px' : '0'
          }}
        >
            <div className={hasActiveSession ? "px-4 py-4" : "px-4 py-8"}>
              <div className="mx-auto max-w-4xl py-4 md:py-4 pb-safe md:pb-4 w-full">
                <div
                  className={`relative flex items-end gap-2 border border-zinc-200 bg-white px-4 py-3 shadow-sm transition-all focus-within:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 focus-within:dark:border-zinc-700 ${
                    selectedFiles.length > 0 ? 'rounded-3xl' : 'rounded-full'
                  }`}
                >
                  {/* Attach File Button */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,.pdf,.txt,.doc,.docx"
                    onChange={handleFileSelect}
                    className="hidden"
                  />

                  {/* Input Container with Files and Textarea */}
                  <div
                    ref={inputContainerRef}
                    className="flex-1 flex flex-col gap-2 min-h-[24px]"
                  >
                    {/* Selected Files Preview - Inside textarea area */}
                    {selectedFiles.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {selectedFiles.map((file, index) => {
                          const kind = getFileKind(file);
                          const key = fileKey(file);
                          // Access preview URL directly from ref - it's already created synchronously
                          const previewUrl = kind === 'image' ? imagePreviewUrlsRef.current.get(key) : undefined;
                          
                          return (
                            <div
                              key={key}
                              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs border border-zinc-200 dark:border-zinc-700 group hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                            >
                              {(() => {
                                const Wrapper = ({ children }: { children: React.ReactNode }) => (
                                  <div className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 bg-white/60 dark:border-zinc-700 dark:bg-zinc-900/40 overflow-hidden flex-shrink-0">
                                    {children}
                                  </div>
                                );

                                if (kind === 'image' && previewUrl) {
                                  return (
                                    <Wrapper>
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img src={previewUrl} alt={file.name} className="h-full w-full object-cover" />
                                    </Wrapper>
                                  );
                                }

                                if (kind === 'pdf') {
                                  return (
                                    <Wrapper>
                                      <HiDocumentText className="h-4 w-4 text-red-600 dark:text-red-400" />
                                    </Wrapper>
                                  );
                                }

                                if (kind === 'doc') {
                                  return (
                                    <Wrapper>
                                      <HiDocumentText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                    </Wrapper>
                                  );
                                }

                                if (kind === 'text') {
                                  return (
                                    <Wrapper>
                                      <HiDocumentText className="h-4 w-4 text-zinc-600 dark:text-zinc-300" />
                                    </Wrapper>
                                  );
                                }

                                return (
                                  <Wrapper>
                                    <HiDocument className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                                  </Wrapper>
                                );
                              })()}
                              <span className="truncate max-w-[150px] font-medium text-zinc-700 dark:text-zinc-300" title={file.name}>
                                {file.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveFile(index)}
                                className="flex-shrink-0 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
                                title="Remover arquivo"
                              >
                                <HiXCircle className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Input Row: Paperclip + Textarea */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={selectedFiles.length >= 5}
                        className="flex h-8 w-8 shrink-0 mb-1 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed self-center"
                        title={selectedFiles.length >= 5 ? 'Máximo de 5 arquivos' : 'Anexar arquivo'}
                      >
                        <HiPaperClip className="h-5 w-5" />
                      </button>

                      {/* Textarea Field - Auto-expanding */}
                      <textarea
                        ref={inputRef}
                        value={inputMessage}
                        onChange={handleInputChange}
                        onKeyDown={handleKeyPress}
                        placeholder={selectedFiles.length > 0 ? "Adicione uma mensagem..." : "Pergunte algo..."}
                        disabled={loading}
                        rows={1}
                        className="flex-1 resize-none border-0 bg-transparent px-0 text-base leading-6 focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 dark:placeholder:text-zinc-500 max-h-[200px] overflow-y-auto placeholder:leading-6"
                        style={{
                          minHeight: '24px',
                          paddingTop: '0.25rem',
                          paddingBottom: '0.25rem',
                          lineHeight: '1.5rem'
                        }}
                      />
                    </div>
                  </div>

                  {/* Show cancel/confirm buttons when recording, otherwise show microphone and send buttons */}
                  {isRecording ? (
                    <>
                      {/* Recording time indicator */}
                      <div className="flex items-center px-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                        <span className="mr-1 h-2 w-2 animate-pulse rounded-full bg-red-500"></span>
                        {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}
                      </div>

                      {/* Cancel Button */}
                      <button
                        type="button"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-400 text-white hover:bg-red-500 transition-colors"
                        onClick={handleCancelRecording}
                        disabled={loading}
                        title="Cancelar gravação"
                      >
                        <HiXMark className="h-5 w-5" />
                      </button>

                      {/* Confirm/Send Button */}
                      <button
                        type="button"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-400 text-white hover:bg-green-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={handleConfirmRecording}
                        disabled={loading || (!transcriptRef.current.trim() && !inputMessage.trim())}
                        title="Confirmar e enviar"
                      >
                        {loading ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                        ) : (
                          <HiCheck className="h-5 w-5" />
                        )}
                      </button>
                    </>
                  ) : (
                    <>
                      {/* Voice Button */}
                      <button
                        type="button"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 transition-colors"
                        onClick={handleVoiceRecord}
                        disabled={loading}
                        title="Gravar voz"
                      >
                        <HiMicrophone className="h-5 w-5" />
                      </button>

                      {/* Send Button */}
                      <button
                        type="button"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={handleSendMessage}
                        disabled={loading || !inputMessage.trim()}
                        title="Enviar mensagem"
                      >
                        {loading ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent dark:border-zinc-950 dark:border-t-transparent"></div>
                        ) : (
                          <HiArrowUp className="h-5 w-5" />
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>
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
              <HiXMark className="h-4 w-4" />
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
                  // Other file types (doc, text, other)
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
