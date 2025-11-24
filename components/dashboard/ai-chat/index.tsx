'use client';
/*eslint-disable*/

import MessageBoxChat from '@/components/MessageBoxChat';
import DashboardLayout from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Image from 'next/image';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { apiClient, ChatRequest, ChatResponse, ConversationHistory } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useMounted } from '@/hooks/use-mounted';
import { useSearchParams, useRouter } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  HiPaperClip, 
  HiLightBulb, 
  HiChevronDown,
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
  HiXCircle
} from 'react-icons/hi2';
import { HiOutlineNewspaper } from 'react-icons/hi';
import * as LucideIcons from 'lucide-react';

interface Props {
  user: any | null | undefined;
  userDetails: { [x: string]: any } | null;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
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
  // Input States
  const [inputMessage, setInputMessage] = useState<string>('');
  // Messages history
  const [messages, setMessages] = useState<Message[]>([]);
  // Model selection
  const [model, setModel] = useState<string>('');
  // Loading state
  const [loading, setLoading] = useState<boolean>(false);
  // Session ID for conversation continuity
  const [sessionId, setSessionId] = useState<string | null>(null);
  // Model dropdown open state
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  // Available models loaded from backend
  const [models, setModels] = useState<ModelOption[]>([]);
  // Loading models state
  const [loadingModels, setLoadingModels] = useState<boolean>(true);
  // Loading session history state
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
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
    setSelectedFiles(prev => [...prev, ...filesToAdd]);
    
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
    id: number;
    name: string;
    description?: string;
    is_favorite: boolean;
    model?: string;
    icon?: string | null;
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
      console.warn(`[getAgentIcon] Failed to load icon "${iconName}":`, error);
    }
    return HiSparkles;
  };
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loadingAgents, setLoadingAgents] = useState<boolean>(false);

  const currentModel = models.find(m => m.id === model) || models[0];
  
  // Load user agents (favorites only)
  const loadAgents = useCallback(async () => {
    if (!getToken()) return;
    
    try {
      setLoadingAgents(true);
      // Fetch more agents to ensure we get 3 favorites
      const agentsData = await apiClient.get<Agent[]>('/api/agents?limit=20&offset=0');
      // Filter only favorites and take first 3
      const favoriteAgents = (agentsData || []).filter(agent => agent.is_favorite).slice(0, 3);
      setAgents(favoriteAgents);
    } catch (error) {
      console.error('Failed to load agents:', error);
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
      loadSessionHistory(sessionParam);
    } else {
      // Clear messages and session when no session param (new chat)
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
      const history: ConversationHistory = await apiClient.get(
        `/api/conversations/sessions/${sessionIdParam}`
      );

      // Convert history messages to Message format
      const loadedMessages: Message[] = history.messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
      }));

      setMessages(loadedMessages);
    } catch (error) {
      console.error('Failed to load session history:', error);
      // If session doesn't exist or error, start fresh
      setSessionId(null);
      setMessages([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Sync token and load models on mount
  useEffect(() => {
    const syncTokenAndLoadModels = async () => {
      try {
        // Sync token from server cookie to localStorage
        const tokenResponse = await fetch('/api/auth/token');
        if (tokenResponse.ok) {
          const { token } = await tokenResponse.json();
          if (token) {
            apiClient.setToken(token);
          }
        }

        // Load models from backend
        setLoadingModels(true);
        const response = await apiClient.get<{ providers: Record<string, string[]> }>('/api/models');
        
        if (response && response.providers) {
          const modelList: ModelOption[] = [];
          
          // Flatten providers into a single list
          Object.entries(response.providers).forEach(([providerKey, modelIds]) => {
            modelIds.forEach((modelId) => {
              modelList.push({
                id: modelId,
                name: formatModelName(modelId),
                provider: getProviderName(modelId),
              });
            });
          });
          
          // Sort by provider, then by name
          modelList.sort((a, b) => {
            if (a.provider !== b.provider) {
              return a.provider.localeCompare(b.provider);
            }
            return a.name.localeCompare(b.name);
          });
          
          setModels(modelList);
          
          // Set default model to first one if not set
          if (!model && modelList.length > 0) {
            setModel(modelList[0].id);
          }
        }
      } catch (error: any) {
        console.error('Failed to sync token or load models:', error);
        console.error('Error details:', {
          message: error?.message,
          code: error?.code,
          name: error?.name,
          stack: error?.stack,
        });
        // Fallback to default models if API fails
        const defaultModels: ModelOption[] = [
          { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'OpenAI' },
          { id: 'gpt-4o', name: 'GPT-4o', provider: 'OpenAI' },
          { id: 'gemini/gemini-2.5-flash', name: 'Gemini 2.5 Flash', provider: 'Google' },
        ];
        setModels(defaultModels);
        if (!model) {
          setModel(defaultModels[0].id);
        }
      } finally {
        setLoadingModels(false);
      }
    };
    
    syncTokenAndLoadModels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  // Chat handler with optional text parameter (for voice recognition)
  // Memoized with useCallback to ensure it has access to latest state values
  const handleSendMessageWithText = useCallback(async (textToSend?: string) => {
    const messageText = textToSend || inputMessage;
    
    console.log('[Voice] handleSendMessageWithText called with text:', messageText);
    console.log('[Voice] Current inputMessage:', inputMessage);
    console.log('[Voice] Current sessionId:', sessionId);
    console.log('[Voice] Current model:', model);
    
    if (!messageText || !messageText.trim()) {
      console.warn('[Voice] Empty message text, aborting send');
      return;
    }

    if (!getToken()) {
      console.error('[Voice] No token found');
      alert('Please sign in to use the chat.');
      return;
    }

    const userMessage: Message = {
      role: 'user',
      content: messageText,
      timestamp: new Date(),
    };

    console.log('[Voice] Adding user message to history:', userMessage);
    // Add user message to history
    setMessages(prev => [...prev, userMessage]);
    const currentInput = messageText;
    setInputMessage('');
    setLoading(true);
    
    // Clear selected files after sending
    setSelectedFiles([]);
    
    // Reset textarea height
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }

    // Add a placeholder message for the assistant that will be updated with streaming chunks
    const assistantMessageId = Date.now();
    const placeholderAssistantMessage: Message = {
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, placeholderAssistantMessage]);

    try {
      const requestBody: ChatRequest = {
        message: currentInput,
        // agent_id is optional - backend will use default agent if not provided
        agent_id: undefined,
        session_id: sessionId || undefined,
        model: model || undefined,
      };

      console.log('[Voice] Sending streaming request to API:', requestBody);
      console.log('[Stream] Starting streaming request...');
      
      // Accumulated response content from API
      let fullResponseFromAPI = '';
      
      // Currently displayed content (word by word)
      let displayedContent = '';
      
      // Buffer to store words to be displayed
      let wordBuffer: string[] = [];
      
      // Flag to control word-by-word display
      let isDisplaying = true;
      
      // Interval for word-by-word display
      let displayInterval: NodeJS.Timeout | null = null;
      
      // Function to display words progressively
      const displayNextWord = () => {
        if (wordBuffer.length > 0) {
          const nextWord = wordBuffer.shift();
          if (nextWord !== undefined) {
            displayedContent += nextWord;
            
            console.log(`[Stream] Displaying word, total length: ${displayedContent.length}`);
            
            // Update UI with current displayed content
            setMessages(prev => {
              const newMessages = [...prev];
              for (let i = newMessages.length - 1; i >= 0; i--) {
                if (newMessages[i].role === 'assistant') {
                  newMessages[i] = {
                    ...newMessages[i],
                    content: displayedContent,
                  };
                  break;
                }
              }
              return newMessages;
            });
          }
        }
        
        // If no more words and streaming is complete, clear interval
        if (wordBuffer.length === 0 && !isDisplaying) {
          console.log('[Stream] All words displayed, clearing interval');
          if (displayInterval) {
            clearInterval(displayInterval);
            displayInterval = null;
          }
        }
      };
      
      // Start word-by-word display interval (30ms = ~33 words per second, feels natural)
      displayInterval = setInterval(displayNextWord, 30);
      
      let chunkCount = 0;
      
      // Use streaming API
      // Log file information before sending
      if (selectedFiles.length > 0) {
        console.log('[File Upload] Sending message with files:');
        selectedFiles.forEach((file, idx) => {
          console.log(`  File ${idx + 1}: ${file.name} (${file.type}, ${file.size} bytes)`);
        });
      } else {
        console.log('[File Upload] Sending message without files');
      }
      
      await apiClient.postStream(
        '/api/agents/chat/stream',
        requestBody,
        (chunk: string) => {
          chunkCount++;
          console.log(`[Stream] Received chunk #${chunkCount}:`, chunk.substring(0, 100) + (chunk.length > 100 ? '...' : ''));
          
          // Accumulate the full response from API
          fullResponseFromAPI += chunk;
          
          // Extract words from chunk and add to buffer
          // Split by spaces but keep each word with its trailing space/newline
          const words = chunk.match(/\S+\s*/g) || [];
          wordBuffer.push(...words);
          
          console.log(`[Stream] Buffer size: ${wordBuffer.length} words, Full API response: ${fullResponseFromAPI.length} chars`);
        },
        true,
        selectedFiles.length > 0 ? selectedFiles : undefined
      );
      
      // Clear selected files after sending
      setSelectedFiles([]);
      
      console.log(`[Stream] Streaming completed! Total chunks: ${chunkCount}, Total length: ${fullResponseFromAPI.length} chars`);
      
      // Mark streaming as complete
      isDisplaying = false;
      
      console.log(`[Stream] Waiting for ${wordBuffer.length} remaining words to be displayed...`);
      
      // Wait for all words to be displayed
      const waitForDisplay = setInterval(() => {
        console.log(`[Stream] Check - Buffer: ${wordBuffer.length}, IsDisplaying: ${isDisplaying}`);
        
        if (wordBuffer.length === 0) {
          console.log('[Stream] All words from buffer displayed, setting final content');
          clearInterval(waitForDisplay);
          if (displayInterval) {
            clearInterval(displayInterval);
          }
          
          // Ensure final content matches full response
          setMessages(prev => {
            const newMessages = [...prev];
            for (let i = newMessages.length - 1; i >= 0; i--) {
              if (newMessages[i].role === 'assistant') {
                console.log('[Stream] Setting final message content:', fullResponseFromAPI.substring(0, 100) + '...');
                newMessages[i] = {
                  ...newMessages[i],
                  content: fullResponseFromAPI,
                };
                break;
              }
            }
            return newMessages;
          });
          
          console.log('[Stream] Final content set successfully!');
        }
      }, 100);

      // After streaming completes, check if we need to update session ID
      // Note: Session ID is created on backend during first message
      // We can fetch it from the conversation history if needed
      if (!sessionId) {
        console.log('[Stream] No session ID yet, fetching latest session...');
        // Generate a new session ID for URL tracking
        // The backend has already created and stored this session
        // We just need to sync it to the frontend
        try {
          const sessionsResponse = await apiClient.get<{ sessions: string[] }>('/api/conversations/sessions');
          console.log('[Stream] Fetched sessions:', sessionsResponse);
          if (sessionsResponse.sessions && sessionsResponse.sessions.length > 0) {
            const latestSession = sessionsResponse.sessions[0];
            console.log('[Stream] Setting session ID:', latestSession);
            setSessionId(latestSession);
            
            // Update URL to include session parameter
            router.push(`/ai-chat?session=${latestSession}`, { scroll: false });
            
            // Dispatch custom event to notify sidebar about new session
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('newSessionCreated', {
                detail: { sessionId: latestSession }
              }));
            }
          }
        } catch (err) {
          console.error('[Stream] Failed to fetch session ID:', err);
        }
      }

      console.log('[Voice] Streaming completed successfully');
    } catch (error: any) {
      console.error('[Voice] Chat error:', error);
      console.error('[Voice] Error details:', {
        message: error.message,
        stack: error.stack,
        response: error.response
      });
      alert(error.message || 'Something went wrong. Please try again.');
      // Remove both user and placeholder assistant messages on error
      setMessages(prev => prev.slice(0, -2));
    } finally {
      setLoading(false);
      // Keep focus on input after sending message
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    }
  }, [inputMessage, sessionId, model, router]);

  // Ref to store the send function to avoid closure issues
  const sendMessageRef = useRef<((text?: string) => Promise<void>) | null>(null);
  
  // Update ref when function changes
  useEffect(() => {
    sendMessageRef.current = handleSendMessageWithText;
  }, [handleSendMessageWithText]);

  // Initialize Speech Recognition
  useEffect(() => {
    console.log('[Voice] Initializing Speech Recognition...');
    // Check if browser supports Speech Recognition
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      
      if (SpeechRecognition) {
        console.log('[Voice] Speech Recognition API found');
        const recognition = new SpeechRecognition();
        recognition.continuous = true; // Keep recording continuously
        recognition.interimResults = true; // Show interim results while speaking
        recognition.lang = 'pt-BR'; // Portuguese (Brazil)
        
        recognition.onstart = () => {
          console.log('[Voice] Recognition started');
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
                console.warn('[Voice] 10 seconds remaining before 2 minute limit');
              }
            }
          }, 1000);
          
          // Set 2 minute timeout
          recordingTimerRef.current = setTimeout(() => {
            console.log('[Voice] 2 minute limit reached, stopping recording');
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
            console.log('[Voice] Final transcript added:', finalTranscript);
          }
          
          // Show interim results in input field
          const currentTranscript = transcriptRef.current + interimTranscript;
          setInputMessage(currentTranscript.trim());
          
          console.log('[Voice] Current transcript:', currentTranscript);
        };
        
        recognition.onerror = (event: any) => {
          console.error('[Voice] Speech recognition error:', event.error);
          console.error('[Voice] Error details:', event);
          setIsRecording(false);
          
          // Show user-friendly error messages
          if (event.error === 'no-speech') {
            console.warn('[Voice] No speech detected');
            alert('Nenhuma fala detectada. Tente novamente.');
          } else if (event.error === 'not-allowed') {
            console.error('[Voice] Microphone permission denied');
            alert('Permissão de microfone negada. Por favor, permita o acesso ao microfone nas configurações do navegador.');
          } else if (event.error === 'aborted') {
            console.log('[Voice] Recognition aborted (user stopped)');
            // Don't show alert for user-initiated stops
          } else {
            console.error('[Voice] Unknown error:', event.error);
            alert(`Erro ao reconhecer voz: ${event.error}. Tente novamente.`);
          }
        };
        
        recognition.onend = () => {
          console.log('[Voice] Recognition ended');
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
            console.log('[Voice] Recording was canceled, not setting transcript');
            transcriptRef.current = '';
            setInputMessage('');
            isCanceledRef.current = false;
            return;
          }
          
          // Get final transcript and show in input (don't auto-send)
          const finalTranscript = transcriptRef.current.trim();
          
          if (finalTranscript) {
            console.log('[Voice] Final transcript ready:', finalTranscript);
            // Set the final transcript in the input for user to review
            setInputMessage(finalTranscript);
          } else {
            console.warn('[Voice] No transcript captured');
            setInputMessage('');
          }
          
          // Don't reset transcript here - keep it for user to confirm or cancel
        };
        
        recognitionRef.current = recognition;
        console.log('[Voice] Speech Recognition initialized successfully');
      } else {
        console.warn('[Voice] Speech Recognition API not available in this browser');
      }
    }
    
    return () => {
      console.log('[Voice] Cleaning up Speech Recognition');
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
    console.log('[Voice] Stopping recording...');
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
      console.log('[Voice] Recording stopped');
    } catch (error) {
      console.error('[Voice] Error stopping recognition:', error);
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
    console.log('[Voice] Canceling recording...');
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
    console.log('[Voice] Confirming recording...');
    // Use transcript from ref or input message (whichever has content)
    const finalTranscript = (transcriptRef.current.trim() || inputMessage.trim());
    
    if (finalTranscript) {
      stopRecording();
      // Ensure the transcript is in the input
      setInputMessage(finalTranscript);
      
      // Send the message
      setTimeout(() => {
        console.log('[Voice] Sending confirmed transcript:', finalTranscript);
        if (sendMessageRef.current) {
          sendMessageRef.current(finalTranscript).catch((error: any) => {
            console.error('[Voice] Error sending confirmed transcript:', error);
          });
        } else {
          handleSendMessageWithText(finalTranscript).catch((error: any) => {
            console.error('[Voice] Error in direct handleSendMessageWithText:', error);
          });
        }
      }, 300);
    } else {
      console.warn('[Voice] No transcript to confirm');
      stopRecording();
      setInputMessage('');
    }
  };

  // Voice recording handler
  const handleVoiceRecord = () => {
    console.log('[Voice] handleVoiceRecord called, isRecording:', isRecording);
    
    if (!recognitionRef.current) {
      console.error('[Voice] Recognition not available');
      alert('Reconhecimento de voz não está disponível no seu navegador. Use Chrome ou Edge para esta funcionalidade.');
      return;
    }

    if (!isRecording) {
      // Start recording
      console.log('[Voice] Starting recording...');
      try {
        transcriptRef.current = ''; // Reset transcript
        isCanceledRef.current = false; // Reset canceled flag
        setInputMessage(''); // Clear input when starting new recording
        recognitionRef.current.start();
        setIsRecording(true);
        console.log('[Voice] Recording started successfully');
      } catch (error: any) {
        console.error('[Voice] Error starting speech recognition:', error);
        console.error('[Voice] Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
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
      <div className="flex h-full w-full flex-col">
        {/* Model Selector - Fixed at top */}
        <div className="sticky top-0 z-50 bg-white/80 backdrop-blur-sm dark:bg-zinc-950/80">
          <div className="mx-auto flex max-w-4xl items-center justify-center px-4 py-3">
            <DropdownMenu open={modelDropdownOpen} onOpenChange={setModelDropdownOpen}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="flex items-center gap-2 border-zinc-300 bg-white hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
                >
                  {currentModel && getModelIcon(currentModel.id) ? (
                    <Image 
                      src={getModelIcon(currentModel.id)!} 
                      alt={currentModel.name} 
                      width={16} 
                      height={16}
                      className="h-4 w-4"
                    />
                  ) : (
                    <HiSparklesSolid className="h-4 w-4" />
                  )}
                  <span className="font-medium">
                    {loadingModels ? 'Carregando...' : currentModel?.name || 'Selecionar modelo'}
                  </span>
                  <HiChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="center" className="w-56 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                {loadingModels ? (
                  <DropdownMenuItem disabled className="text-zinc-500 dark:text-zinc-400">
                    <span className="text-sm">Carregando modelos...</span>
                  </DropdownMenuItem>
                ) : models.length === 0 ? (
                  <DropdownMenuItem disabled className="text-zinc-500 dark:text-zinc-400">
                    <span className="text-sm">Nenhum modelo disponível</span>
                  </DropdownMenuItem>
                ) : (
                  models.map((m) => {
                    const providerKey = getProviderKey(m.id);
                    return (
                      <DropdownMenuItem
                        key={m.id}
                        onClick={() => {
                          setModel(m.id);
                          setModelDropdownOpen(false);
                        }}
                        className={`text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 ${
                          model === m.id ? 'bg-zinc-100 dark:bg-zinc-800' : ''
                        }`}
                      >
                        <div className="flex w-full items-center gap-2">
                          <ProviderLogo providerKey={providerKey} className="h-4 w-4 shrink-0" />
                          <div className="flex w-full flex-col">
                            <span className="font-medium text-zinc-950 dark:text-white">{m.name}</span>
                            <span className="text-xs text-zinc-600 dark:text-zinc-400">{m.provider}</span>
                          </div>
                        </div>
                      </DropdownMenuItem>
                    );
                  })
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-4 py-8">
          {loadingHistory && (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-zinc-950 dark:border-zinc-700 dark:border-t-white"></div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Carregando conversa...
              </p>
            </div>
          )}
          {!loadingHistory && messages.length === 0 ? (
            /* Empty State - Grok Style */
            <div className="mx-auto flex max-w-4xl flex-col items-center justify-center pt-20">
              {/* Logo/Brand */}
              <div className="mb-12 flex items-center gap-3">
                <h1 className="text-4xl font-bold text-zinc-950 dark:text-white">orkestrAI</h1>
              </div>

              {/* User Agents - Favorites Only */}
              <div className="mb-8 w-full max-w-4xl px-4" suppressHydrationWarning>
                {!mounted ? (
                  // Initial loading skeleton (before hydration)
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 h-28"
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
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 h-28"
                      >
                        <div className="h-5 w-5 animate-pulse rounded-full bg-zinc-300 dark:bg-zinc-700 mb-2" />
                        <div className="h-3 w-16 animate-pulse rounded bg-zinc-300 dark:bg-zinc-700 mb-1.5" />
                        <div className="h-2.5 w-12 animate-pulse rounded bg-zinc-300 dark:bg-zinc-700" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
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
                          className="group relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-gradient-to-br from-white to-zinc-50 dark:from-zinc-900 dark:to-zinc-950 p-4 text-left transition-all hover:shadow-md hover:scale-[1.02] hover:border-zinc-300 dark:hover:border-zinc-700 h-28"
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
                        className="relative overflow-hidden rounded-xl border-2 border-dashed border-zinc-200 dark:border-zinc-800 bg-transparent p-4 h-28 opacity-40"
                      >
                        <div className="flex h-full items-center justify-center">
                          <span className="text-[10px] text-zinc-400 dark:text-zinc-600">Sem agente</span>
                        </div>
                      </div>
                    ))}

                    {/* Always show "Ver Agentes" button as the 4th card */}
                    <button
                      onClick={() => router.push('/agents')}
                      className="group relative overflow-hidden rounded-xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 bg-transparent p-4 text-left transition-all hover:border-zinc-400 dark:hover:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 h-28"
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
              </div>
            </div>
          ) : (
            /* Messages List */
            <div className="mx-auto max-w-4xl space-y-6">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.role === 'user' ? (
                    /* User Message - Limited width, aligned right */
                    <div className="max-w-[70%] rounded-2xl px-4 mr-5 py-3 bg-zinc-100 text-zinc-950 shadow-sm dark:from-white dark:to-zinc-100 dark:text-zinc-950">
                      <div className="text-sm leading-relaxed md:text-base">
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  ) : (
                    /* Assistant Message - Full width */
                    <div className="w-full rounded-2xl px-4 py-3 bg-transparent text-zinc-950 dark:text-zinc-100">
                      <div className="text-sm leading-relaxed md:text-base">
                        <MessageBoxChat output={msg.content} />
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
          )}
        </div>

        {/* Input Bar - Fixed at bottom - Grok Style */}
        <div className="sticky bottom-0 bg-white/80 backdrop-blur-sm dark:bg-zinc-950/80">
          <div className="mx-auto max-w-4xl px-4 py-4">
            <div className="relative flex items-end gap-2 rounded-2xl border border-zinc-300 bg-white px-4 py-3 shadow-sm transition-all focus-within:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 focus-within:dark:border-zinc-600">
              {/* Attach File Button */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,.pdf,.txt,.doc,.docx"
                onChange={handleFileSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={selectedFiles.length >= 5}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed self-start mt-1"
                title={selectedFiles.length >= 5 ? "Máximo de 5 arquivos" : "Anexar arquivo"}
              >
                <HiPaperClip className="h-5 w-5" />
              </button>
              
              {/* Input Container with Files and Textarea */}
              <div 
                ref={inputContainerRef}
                className="flex-1 flex flex-col gap-2 min-h-[24px]"
              >
                {/* Selected Files Preview - Inside textarea area */}
                {selectedFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {selectedFiles.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs border border-zinc-200 dark:border-zinc-700 group hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                      >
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
                    ))}
                  </div>
                )}

                {/* Textarea Field - Auto-expanding */}
                <textarea
                  ref={inputRef}
                  value={inputMessage}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyPress}
                  placeholder={selectedFiles.length > 0 ? "Adicione uma mensagem..." : "O que você quer saber?"}
                  disabled={loading}
                  rows={1}
                  className="w-full resize-none border-0 bg-transparent px-0 text-base leading-6 focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 dark:placeholder:text-zinc-500 max-h-[200px] overflow-y-auto placeholder:leading-6"
                  style={{ 
                    minHeight: '24px',
                    paddingTop: '0.375rem',
                    paddingBottom: '0.375rem',
                    lineHeight: '1.5rem'
                  }}
                />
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
    </DashboardLayout>
  );
}
