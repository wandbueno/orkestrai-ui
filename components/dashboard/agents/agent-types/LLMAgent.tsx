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
} from 'react-icons/hi2';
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
import * as LucideIcons from 'lucide-react';
import FileSearchSelector from '@/components/dashboard/ai-chat/FileSearchSelector';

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
  user_id?: number;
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
  
  // Special handling for Gemini 3 Pro models
  if (modelName === 'gemini-3-pro-preview') {
    return 'Gemini 3 Pro (Preview)';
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
  
  return <HiSparklesSolid className={className} />;
};

// Helper function to get agent icon component
function getAgentIcon(iconName: string | null | undefined) {
  if (!iconName || typeof iconName !== 'string') {
    return HiSparkles;
  }
  try {
    const IconComponent = (LucideIcons as any)[iconName];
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
  return HiSparkles;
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
  const [inputMessage, setInputMessage] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  // File viewer state
  const [viewingFile, setViewingFile] = useState<MessageFile | null>(null);
  const [configOpen, setConfigOpen] = useState<boolean>(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Container ref for files and textarea
  const inputContainerRef = useRef<HTMLDivElement>(null);
  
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
  
  // File Search RAG state
  const [selectedStoreIds, setSelectedStoreIds] = useState<number[]>([]);
  const [selectedFileIds, setSelectedFileIds] = useState<number[]>([]);
  
  // Speech recognition refs
  const recognitionRef = useRef<any>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const recordingDurationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const recordingStartTimeRef = useRef<number | null>(null);
  const transcriptRef = useRef<string>('');
  const isCanceledRef = useRef<boolean>(false);
  
  // Recording states
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingDuration, setRecordingDuration] = useState<number>(0);
  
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
  const isCollapsed = sidebarContext?.isCollapsed ?? localIsCollapsed;
  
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
  const sendMessageRef = useRef<(() => Promise<void>) | null>(null);

  // Auto-resize textarea
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputMessage(e.target.value);
    
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 200)}px`;
    }
  };

  // Update model from agent ONLY when agent ID changes (switching to a different agent)
  // This ensures the dropdown shows the agent's default model when opening a NEW agent
  // But allows user to override by selecting a different model in the dropdown for the current agent
  const previousAgentIdRef = useRef<string | undefined>(undefined);
  
  useEffect(() => {
    // Only update model when switching to a DIFFERENT agent
    // This preserves user's model selection when they change models in the dropdown
    if (agent?.model && agent?.id && agent.id !== previousAgentIdRef.current) {
      console.log('🔄 Agent changed - setting model from agent:', agent.model, '(previous agent:', previousAgentIdRef.current, ')');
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

  // Load session history function
  const loadSessionHistory = async (sessionIdParam: string) => {
    try {
      setLoadingHistory(true);
      setSessionId(sessionIdParam);

      // Load conversation history
      const history: { session_id: string; messages: Array<{ role: string; content: string; timestamp?: string }> } = await apiClient.get(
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
    } catch (error) {
      // If session doesn't exist or error, start fresh
      setSessionId(null);
      setMessages([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'pt-BR';
        
        recognition.onstart = () => {
          transcriptRef.current = '';
          isCanceledRef.current = false;
          recordingStartTimeRef.current = Date.now();
          setRecordingDuration(0);
          
          recordingDurationIntervalRef.current = setInterval(() => {
            if (recordingStartTimeRef.current) {
              const elapsed = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000);
              setRecordingDuration(elapsed);
              
              if (elapsed === 110) {
              }
            }
          }, 1000);
          
          recordingTimerRef.current = setTimeout(() => {
            if (recognitionRef.current) {
              recognitionRef.current.stop();
            }
          }, 120000);
        };
        
        recognition.onresult = (event: any) => {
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
          
          if (finalTranscript) {
            transcriptRef.current += finalTranscript;
          }
          
          const currentTranscript = transcriptRef.current + interimTranscript;
          setInputMessage(currentTranscript.trim());
          
        };
        
        recognition.onerror = (event: any) => {
          setIsRecording(false);
          
          if (event.error === 'no-speech') {
            alert('Nenhuma fala detectada. Tente novamente.');
          } else if (event.error === 'not-allowed') {
            alert('Permissão de microfone negada. Por favor, permita o acesso ao microfone nas configurações do navegador.');
          } else if (event.error === 'aborted') {
          } else {
            alert(`Erro ao reconhecer voz: ${event.error}. Tente novamente.`);
          }
        };
        
        recognition.onend = () => {
          setIsRecording(false);
          
          if (recordingTimerRef.current) {
            clearTimeout(recordingTimerRef.current);
            recordingTimerRef.current = null;
          }
          
          if (recordingDurationIntervalRef.current) {
            clearInterval(recordingDurationIntervalRef.current);
            recordingDurationIntervalRef.current = null;
          }
          
          setRecordingDuration(0);
          recordingStartTimeRef.current = null;
          
          if (isCanceledRef.current) {
            transcriptRef.current = '';
            setInputMessage('');
            isCanceledRef.current = false;
            return;
          }
          
          const finalTranscript = transcriptRef.current.trim();
          
          if (finalTranscript) {
            setInputMessage(finalTranscript);
          } else {
            setInputMessage('');
          }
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
  }, []);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Auto-scroll to bottom when new messages arrive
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
    
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }

    // Scroll to bottom immediately when message is sent
    setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);

    const placeholderAssistantMessage: Message = {
      id: `assistant-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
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
        selectedModel = 'openai/gpt-4o';
      }
      
      // IMPORTANT: Don't pass session_id for default message to prevent it from being used as title
      // The session will be created when user sends their first real message
      // Use a temporary session ID that won't be persisted
      const tempSessionId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      const requestBody = {
        message: defaultMessage,
        agent_id: agent.id,
        session_id: tempSessionId, // Use temporary session ID
        model: selectedModel,
        file_search_store_ids: agent.use_file_search && selectedStoreIds.length > 0 ? selectedStoreIds : undefined,
        file_search_file_ids: agent.use_file_search && selectedFileIds.length > 0 ? selectedFileIds : undefined,
      };
      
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
      
      await apiClient.postStream(
        '/api/agents/chat/stream',
        requestBody,
        (chunk: string) => {
          chunkCount++;
          
          if (!sessionMetadataProcessed) {
            try {
              const parsed = JSON.parse(chunk.trim());
              if (parsed.type === 'session') {
                // Don't set session ID for default message - session will be created with first real user message
                // This prevents the default message from being used as session title
                sessionMetadataProcessed = true;
                
                // Don't dispatch newSessionCreated event or redirect for default message
                // Session will be properly created when user sends their first real message
                
                return;
              }
            } catch (e) {
              // Not JSON metadata, continue processing as content
            }
          }
          
          try {
            const parsed = JSON.parse(chunk.trim());
            if (parsed.type === 'error') {
              if (parsed.code === 'token_limit') {
                toast.error('Limite de tokens atingido', {
                  description: parsed.message || 'Você atingiu o limite mensal do seu plano. Faça upgrade para continuar.',
                  action: {
                    label: 'Fazer Upgrade',
                    onClick: () => router.push('/settings?tab=payment'),
                  },
                  duration: 10000,
                });
              } else {
                toast.error('Erro', {
                  description: parsed.message || parsed.error || 'Algo deu errado.',
                  duration: 5000,
                });
              }
              
              setMessages(prev => prev.slice(0, -1));
              setLoading(false);
              return;
            }
          } catch (e) {
            // Not error JSON, continue processing as content
          }
          
          if (!chunk || !chunk.trim()) {
            return;
          }
          
          fullResponseFromAPI += chunk;
          displayedContent = fullResponseFromAPI;
          scheduleUpdate(displayedContent);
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
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    }
  }, [sessionId, model, agent.id, agent.use_file_search, selectedStoreIds, selectedFileIds, router, models]);

  // Handle send message
  const handleSendMessage = useCallback(async () => {
    const messageText = inputMessage;
    
    // Allow sending if there's text OR files selected
    if ((!messageText || !messageText.trim()) && selectedFiles.length === 0) {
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

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);
    
    // Clear selected files after sending (but keep URLs for display)
    setSelectedFiles([]);
    
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }

    // Scroll to bottom immediately when message is sent
    setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);

    const placeholderAssistantMessage: Message = {
      id: `assistant-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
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
        console.log('📦 LLMAgent: Using model from localStorage:', selectedModel);
      } else if (model && model.trim() !== '') {
        selectedModel = model;
        console.log('📦 LLMAgent: Using model from context:', selectedModel);
      } else if (agent.model) {
        selectedModel = agent.model;
        console.log('📦 LLMAgent: Using agent default model:', selectedModel);
      } else if (models && models.length > 0) {
        selectedModel = models[0].id;
        console.log('📦 LLMAgent: Using first available model:', selectedModel);
      } else {
        selectedModel = 'openai/gpt-4o';
        console.log('📦 LLMAgent: Using hardcoded default:', selectedModel);
      }
      
      // IMPORTANT: If this is the first real user message (after default message),
      // don't pass session_id to ensure this message becomes the session title
      // Check if we have messages but no sessionId (default message was sent)
      const isFirstRealMessage = messages.length > 0 && !sessionId;
      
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
      };
      
      // Debug: Log the model being sent
      console.log('📤 Sending message with model:', {
        selectedModel: selectedModel,
        modelFromContext: model,
        agentDefaultModel: agent.model,
        willSendModel: selectedModel
      });

      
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
      
      await apiClient.postStream(
        '/api/agents/chat/stream',
        requestBody,
        (chunk: string) => {
          chunkCount++;
          
          // Process SSE format: chunk comes without "data: " prefix (already processed by apiClient)
          // Check if chunk is session metadata JSON
          if (!sessionMetadataProcessed) {
            try {
              // Try to parse as JSON (could be session metadata)
              const parsed = JSON.parse(chunk.trim());
              if (parsed.type === 'session') {
                setSessionId(parsed.session_id);
                sessionMetadataProcessed = true;
                
                // Dispatch event to notify sidebar
                window.dispatchEvent(new CustomEvent('newSessionCreated', {
                  detail: { sessionId: parsed.session_id }
                }));
                
                // If new session, redirect in background (non-blocking)
                if (parsed.is_new && !sessionId) {
                  router.push(`/agents/${agent.id}?session=${parsed.session_id}`);
                  
                  // Check token limit in background (non-blocking)
                  checkTokenLimit().catch(err => {
                    console.error('Error checking token limit:', err);
                  });
                }
                
                // Skip this metadata chunk, continue processing content chunks
                return;
              }
            } catch (e) {
              // Not JSON metadata, continue processing as content
            }
          }
          
          // Check for error JSON
          try {
            const parsed = JSON.parse(chunk.trim());
            if (parsed.type === 'error') {
              if (parsed.code === 'token_limit') {
                toast.error('Limite de tokens atingido', {
                  description: parsed.message || 'Você atingiu o limite mensal do seu plano. Faça upgrade para continuar.',
                  action: {
                    label: 'Fazer Upgrade',
                    onClick: () => router.push('/settings?tab=payment'),
                  },
                  duration: 10000,
                });
              } else {
                toast.error('Erro', {
                  description: parsed.message || parsed.error || 'Algo deu errado.',
                  duration: 5000,
                });
              }
              
              // Remove placeholder message and stop
              setMessages(prev => prev.slice(0, -1));
              setLoading(false);
              return;
            }
          } catch (e) {
            // Not error JSON, continue processing as content
          }
          
          // Process as content chunk
          if (!chunk || !chunk.trim()) {
            return;
          }
          
          // Add content to response and display immediately
          fullResponseFromAPI += chunk;
          displayedContent = fullResponseFromAPI;
          
          // Schedule immediate update (throttled by requestAnimationFrame)
          scheduleUpdate(displayedContent);
          
        },
        true,
        selectedFiles.length > 0 ? selectedFiles : undefined
      );
      
      // Clear selected files after sending
      setSelectedFiles([]);
      
      
      isDisplaying = false;
      
      
      // Final update with complete response (ensure all content is displayed)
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
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    }
  }, [inputMessage, sessionId, model, agent.id, agent.use_file_search, selectedFiles, selectedStoreIds, selectedFileIds, router]);
  
  // Update ref when function changes
  useEffect(() => {
    sendMessageRef.current = handleSendMessage;
  }, [handleSendMessage]);

  // Handle Enter key press
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !loading) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Voice recording handler
  const handleVoiceRecord = () => {
    
    if (!recognitionRef.current) {
      alert('Reconhecimento de voz não está disponível no seu navegador. Use Chrome ou Edge para esta funcionalidade.');
      return;
    }

    if (!isRecording) {
      try {
        transcriptRef.current = '';
        isCanceledRef.current = false;
        setInputMessage('');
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

  // Stop recording and clean up
  const stopRecording = () => {
    try {
      if (recordingTimerRef.current) {
        clearTimeout(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      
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
    isCanceledRef.current = true;
    stopRecording();
    transcriptRef.current = '';
    setInputMessage('');
    
    setTimeout(() => {
      isCanceledRef.current = false;
    }, 100);
  };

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
  const handleConfirmRecording = () => {
    const finalTranscript = (transcriptRef.current.trim() || inputMessage.trim());
    
    if (finalTranscript) {
      stopRecording();
      setInputMessage(finalTranscript);
      
      setTimeout(() => {
        if (sendMessageRef.current) {
          sendMessageRef.current().catch((error: any) => {
          });
        }
      }, 300);
    } else {
      stopRecording();
      setInputMessage('');
    }
  };
  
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

  return (
    <DashboardLayout
      user={user}
      userDetails={userDetails}
      title={agent.name}
      description={agent.description || 'Agente LLM'}
    >
      <div className="flex h-full w-full flex-col">
        {/* Header with Back Button and Agent Info */}
        {/* Mobile: Hidden when messages exist | Desktop: Always visible */}
        <div className={`sticky top-0 z-50 bg-white/80 backdrop-blur-sm dark:bg-zinc-950/80 border-b border-zinc-200 dark:border-zinc-800 transition-all duration-300 ${messages.length === 0 ? '' : 'hidden md:block'}`}>
          <div className="mx-auto max-w-4xl px-4 py-3 md:py-4">
            {/* Mobile Layout - Stacked - Only visible when no messages */}
            {messages.length === 0 && (
            <div className="flex flex-col md:hidden gap-3">
              {/* Top Row: Back Button and Agent Name */}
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
                    {(() => {
                      const AgentIcon = getAgentIcon(agent.icon);
                      return (
                        <AnimatedGradientIcon 
                          Icon={AgentIcon} 
                          className="h-4 w-4" 
                          uniqueId={`header-${agent.id}`}
                          key={agent.icon || 'default'} 
                        />
                      );
                    })()}
                  </div>
                  <h1 className="text-base font-bold text-zinc-950 dark:text-white truncate">
                    {agent.name}
                  </h1>
                </div>
              </div>
              
              {/* Bottom Row: Model Info and Actions */}
              <div className="flex items-center justify-between gap-2 pl-12">
                <div className="flex items-center gap-1.5 min-w-0">
                  <ProviderLogo providerKey={providerKey} className="h-3 w-3 flex-shrink-0" />
                  <span className="text-xs text-zinc-600 dark:text-zinc-400 truncate">
                    {formatModelName(agent.model)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {/* File Search RAG Selector - Show when agent has RAG enabled */}
                  {agent.use_file_search && (
                    <FileSearchSelector
                      selectedStoreIds={selectedStoreIds}
                      selectedFileIds={selectedFileIds}
                      onStoreSelectionChange={setSelectedStoreIds}
                      onFileSelectionChange={setSelectedFileIds}
                      enabled={agent.use_file_search || false}
                    />
                  )}
                  {/* Config Menu - Only show if agent is owned by user */}
                  {agent.user_id && user && agent.user_id === user.id && mounted && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                        >
                          <HiCog6Tooth className="h-4 w-4" />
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
            )}

            {/* Desktop Layout - Horizontal - Always visible */}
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
                    {(() => {
                      const AgentIcon = getAgentIcon(agent.icon);
                      return (
                        <AgentIcon className="h-5 w-5 text-zinc-900 dark:text-zinc-100" />
                      );
                    })()}
                  </div>
                  <div>
                    <h1 className="text-lg font-bold text-zinc-950 dark:text-white">
                      {agent.name}
                    </h1>
                    <div className="flex items-center gap-2 mt-0.5">
                      <ProviderLogo providerKey={providerKey} className="h-3 w-3" />
                      <span className="text-xs text-zinc-600 dark:text-zinc-400">
                        {formatModelName(agent.model)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* File Search RAG Selector - Show when agent has RAG enabled */}
                {agent.use_file_search && (
                  <FileSearchSelector
                    selectedStoreIds={selectedStoreIds}
                    selectedFileIds={selectedFileIds}
                    onStoreSelectionChange={setSelectedStoreIds}
                    onFileSelectionChange={setSelectedFileIds}
                    enabled={agent.use_file_search || false}
                  />
                )}
                {/* Config Menu - Only show if agent is owned by user */}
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

        {/* Messages Area - Scrollable content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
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
            /* Empty State - Centered with improved layout */
            <div className="flex h-full items-center justify-center px-4 py-8">
              <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center text-center pt-8 md:pt-16">
                {/* Agent Icon - Larger and more prominent */}
                <div className="mb-8 flex h-32 w-32 items-center justify-center rounded-2xl bg-transparent">
                  {(() => {
                    const AgentIcon = getAgentIcon(agent.icon);
                    return (
                      <AnimatedGradientIcon 
                        Icon={AgentIcon} 
                        className="h-16 w-16" 
                        uniqueId={`empty-${agent.id}`}
                        key={agent.icon || 'default'} 
                      />
                    );
                  })()}
                </div>
                
                {/* Agent Name */}
                <h2 className="text-4xl font-bold text-zinc-950 dark:text-white mb-4">
                  {agent.name}
                </h2>
                
                {/* Agent Description - Better styled */}
                {agent.description && (
                  <div className="mb-8 max-w-2xl">
                    <p className="text-center text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed px-4">
                      {agent.description}
                    </p>
                  </div>
                )}
                
                {/* Call to Action */}
                <div className="flex flex-col items-center gap-4">
                  {/* Start Agent Button - Primary CTA */}
                  <Button
                    onClick={handleStartAgent}
                    disabled={loading}
                    className="bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 px-8 py-6 text-base font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    size="lg"
                  >
                    {loading ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent dark:border-zinc-950 dark:border-t-transparent"></div>
                        <span>Iniciando...</span>
                      </div>
                    ) : (
                      'Iniciar agente'
                    )}
                  </Button>
                  
                  <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900/50 px-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-800">
                    <HiInformationCircle className="h-4 w-4" />
                    <span>Ou envie uma mensagem para começar</span>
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
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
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
                        <div className="max-w-[70%] rounded-2xl px-4 mr-5 py-3 bg-zinc-100 text-zinc-950 shadow-sm dark:from-white dark:to-zinc-100 dark:text-zinc-950">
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
                        <div className="text-sm leading-relaxed md:text-base break-words" key={`wrapper-${msg.id}-${msg.content.length}`}>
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
        {/* On xl screens: adjusts left position based on sidebar state */}
        {/* Hide until mounted to avoid flash, then apply dynamic positioning */}
        <div 
          className={`fixed bottom-0 z-50 bg-white/80 backdrop-blur-sm dark:bg-zinc-950/80 overflow-hidden transition-all duration-300 ${!mounted ? 'opacity-0' : 'opacity-100'}`}
          style={{
            left: isXlScreen ? (isCollapsed ? '98px' : '338px') : '0',
            right: isXlScreen ? '18px' : '0'
          }}
        >
          <div className="mx-auto max-w-4xl px-4 py-4 pb-safe md:pb-4 w-full">
            <div
              className={`relative flex items-end gap-2 border border-zinc-200 bg-white px-4 py-3 shadow-sm transition-all focus-within:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 focus-within:dark:border-zinc-700 ${
                selectedFiles.length > 0 ? 'rounded-3xl' : 'rounded-full'
              }`}
            >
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
                    placeholder={selectedFiles.length > 0 ? "Adicione uma mensagem..." : "Digite sua mensagem..."}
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
                    disabled={loading || (!inputMessage.trim() && selectedFiles.length === 0)}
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

