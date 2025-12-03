'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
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
import {
  HiArrowLeft,
  HiSparkles,
  HiSparkles as HiSparklesSolid,
  HiChevronDown,
  HiPaperClip,
  HiMicrophone,
  HiArrowUp,
  HiXMark,
  HiCheck,
  HiInformationCircle,
  HiCog6Tooth,
  HiXCircle,
  HiExclamationTriangle,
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

interface Props {
  user: any | null | undefined;
  userDetails: { [x: string]: any } | null;
  agent: Agent;
}

interface Agent {
  id: number;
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

// Component wrapper for animated gradient icon
const AnimatedGradientIcon = ({ Icon, className, uniqueId }: { Icon: any; className?: string; uniqueId: string }) => {
  const gradientId = `metallic-gradient-${uniqueId}`;
  
  return (
    <div className="relative inline-flex items-center justify-center">
      {/* SVG gradient definition */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00d9ff">
              <animate
                attributeName="stop-color"
                values="#00d9ff;#0ea5e9;#a855f7;#0ea5e9;#00d9ff"
                dur="3s"
                repeatCount="indefinite"
              />
            </stop>
            <stop offset="50%" stopColor="#0ea5e9">
              <animate
                attributeName="stop-color"
                values="#0ea5e9;#a855f7;#00d9ff;#a855f7;#0ea5e9"
                dur="3s"
                repeatCount="indefinite"
                begin="0.5s"
              />
            </stop>
            <stop offset="100%" stopColor="#a855f7">
              <animate
                attributeName="stop-color"
                values="#a855f7;#00d9ff;#0ea5e9;#00d9ff;#a855f7"
                dur="3s"
                repeatCount="indefinite"
                begin="1s"
              />
            </stop>
          </linearGradient>
        </defs>
      </svg>
      {/* Icon with gradient stroke */}
      <div className="relative">
        <Icon 
          className={className}
          stroke={`url(#${gradientId})`}
          fill="none"
          strokeWidth={2.5}
        />
      </div>
    </div>
  );
};

// Wrapper component to handle Suspense for useSearchParams
function LLMAgentContent({ user, userDetails, agent }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [inputMessage, setInputMessage] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [model, setModel] = useState<string>(agent.model);
  const [loading, setLoading] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [modelDropdownOpenMobile, setModelDropdownOpenMobile] = useState(false);
  const [modelDropdownOpenDesktop, setModelDropdownOpenDesktop] = useState(false);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [loadingModels, setLoadingModels] = useState<boolean>(true);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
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
  
  // Token limit state
  const [tokenLimitReached, setTokenLimitReached] = useState<boolean>(false);
  const [tokenLimitInfo, setTokenLimitInfo] = useState<any>(null);

  const currentModel = models.find(m => m.id === model) || models[0];
  const providerKey = getProviderKey(agent.model);
  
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

  // Load models on mount
  useEffect(() => {
    const loadModels = async () => {
      try {
        setLoadingModels(true);
        const tokenResponse = await fetch('/api/auth/token');
        if (tokenResponse.ok) {
          const { token } = await tokenResponse.json();
          if (token) {
            apiClient.setToken(token);
          }
        }

        const response = await apiClient.get<{ providers: Record<string, string[]> }>('/api/models');
        
        if (response && response.providers) {
          const modelList: ModelOption[] = [];
          
          Object.entries(response.providers).forEach(([providerKey, modelIds]) => {
            modelIds.forEach((modelId) => {
              modelList.push({
                id: modelId,
                name: formatModelName(modelId),
                provider: getProviderName(modelId),
              });
            });
          });
          
          modelList.sort((a, b) => {
            if (a.provider !== b.provider) {
              return a.provider.localeCompare(b.provider);
            }
            return a.name.localeCompare(b.name);
          });
          
          setModels(modelList);
        }
      } catch (error) {
        const defaultModels: ModelOption[] = [
          { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'OpenAI' },
          { id: 'gpt-4o', name: 'GPT-4o', provider: 'OpenAI' },
          { id: 'gemini/gemini-2.5-flash', name: 'Gemini 2.5 Flash', provider: 'Google' },
        ];
        setModels(defaultModels);
      } finally {
        setLoadingModels(false);
      }
    };
    
    loadModels();
  }, []);

  // Load session history if sessionId is provided in query params
  useEffect(() => {
    const sessionParam = searchParams?.get('session');
    if (sessionParam) {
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
      const loadedMessages: Message[] = history.messages.map((msg) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
        timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
      }));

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

  // Handle send message
  const handleSendMessage = useCallback(async () => {
    const messageText = inputMessage;
    
    if (!messageText || !messageText.trim()) {
      return;
    }

    const userMessage: Message = {
      role: 'user',
      content: messageText,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);
    
    // Clear selected files after sending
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
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, placeholderAssistantMessage]);

    try {
      const requestBody = {
        message: messageText,
        agent_id: agent.id,
        session_id: sessionId || undefined,
        model: model || undefined,
      };

      
      let fullResponseFromAPI = '';
      let displayedContent = '';
      let wordBuffer: string[] = [];
      let isDisplaying = true;
      let displayInterval: NodeJS.Timeout | null = null;
      
      const displayNextWord = () => {
        if (wordBuffer.length > 0) {
          const nextWord = wordBuffer.shift();
          if (nextWord !== undefined) {
            displayedContent += nextWord;
            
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
        
        if (wordBuffer.length === 0 && !isDisplaying) {
          if (displayInterval) {
            clearInterval(displayInterval);
            displayInterval = null;
          }
        }
      };
      
      displayInterval = setInterval(displayNextWord, 30);
      
      let chunkCount = 0;
      
      // Log file information before sending
      if (selectedFiles.length > 0) {
        selectedFiles.forEach((file, idx) => {
        });
      } else {
      }
      
      await apiClient.postStream(
        '/api/agents/chat/stream',
        requestBody,
        (chunk: string) => {
          chunkCount++;
          
          // Check if this is an error JSON from the backend
          const trimmedChunk = chunk.trim();
          if (trimmedChunk.startsWith('{') && trimmedChunk.includes('"type":"error"')) {
            try {
              const errorData = JSON.parse(trimmedChunk);
              if (errorData.type === 'error') {
                // Handle token limit error specially
                if (errorData.code === 'token_limit') {
                  setTokenLimitReached(true);
                  setTokenLimitInfo({
                    tokens_used: errorData.tokens_used,
                    tokens_limit: errorData.tokens_limit,
                    plan: errorData.plan,
                  });
                  
                  toast.error('Limite de tokens atingido', {
                    description: 'Você atingiu o limite mensal do seu plano. Faça upgrade para continuar.',
                    action: {
                      label: 'Fazer Upgrade',
                      onClick: () => router.push('/settings?tab=payment'),
                    },
                    duration: 10000,
                  });
                  
                  // Remove the placeholder assistant message
                  setMessages(prev => prev.slice(0, -1));
                } else {
                  // Handle other errors
                  toast.error('Erro', {
                    description: errorData.message || errorData.error || 'Algo deu errado.',
                    duration: 5000,
                  });
                  
                  // Remove the placeholder assistant message
                  setMessages(prev => prev.slice(0, -1));
                }
                
                // Stop streaming
                if (displayInterval) {
                  clearInterval(displayInterval);
                }
                setLoading(false);
                return;
              }
            } catch (e) {
              // Not valid error JSON, continue processing as content
            }
          }
          
          fullResponseFromAPI += chunk;
          const words = chunk.match(/\S+\s*/g) || [];
          wordBuffer.push(...words);
          
        },
        true,
        selectedFiles.length > 0 ? selectedFiles : undefined
      );
      
      // Clear selected files after sending
      setSelectedFiles([]);
      
      
      isDisplaying = false;
      
      
      const waitForDisplay = setInterval(() => {
        
        if (wordBuffer.length === 0) {
          clearInterval(waitForDisplay);
          if (displayInterval) {
            clearInterval(displayInterval);
          }
          
          setMessages(prev => {
            const newMessages = [...prev];
            for (let i = newMessages.length - 1; i >= 0; i--) {
              if (newMessages[i].role === 'assistant') {
                newMessages[i] = {
                  ...newMessages[i],
                  content: fullResponseFromAPI,
                };
                break;
              }
            }
            return newMessages;
          });
          
        }
      }, 100);

      if (!sessionId) {
        const newSessionId = `session_${agent.id}_${Date.now()}`;
        setSessionId(newSessionId);
      }

    } catch (error: any) {
      // Check if it's a token limit error
      const isTokenError = error.message?.includes('Token limit exceeded') || 
                           error.message?.includes('limite de tokens') ||
                           (error.detail && typeof error.detail === 'object' && error.detail.error === 'Token limit exceeded');
      
      if (isTokenError) {
        // Extract token info if available
        let tokenInfo = null;
        try {
          if (error.detail && typeof error.detail === 'object') {
            tokenInfo = error.detail;
          } else if (error.message?.includes('{')) {
            const jsonMatch = error.message.match(/\{[^}]+\}/);
            if (jsonMatch) {
              tokenInfo = JSON.parse(jsonMatch[0]);
            }
          }
        } catch (e) {
          // Ignore parse errors
        }
        
        setTokenLimitReached(true);
        setTokenLimitInfo(tokenInfo);
        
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
  }, [inputMessage, sessionId, model, agent.id]);
  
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

  // Function to get model icon based on model ID
  const getModelIcon = (modelId: string) => {
    if (modelId.includes('gemini')) {
      return '/img/gemini-color.svg';
    } else if (modelId.includes('gpt') || modelId.includes('openai')) {
      return '/img/openai.svg';
    }
    return null;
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
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-zinc-900 to-zinc-700 dark:from-zinc-100 dark:to-zinc-300 flex-shrink-0">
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
                <div className="flex items-center gap-2 flex-shrink-0">
                  {agent.user_id && user && agent.user_id === user.id && (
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
                  <DropdownMenu open={modelDropdownOpenMobile} onOpenChange={setModelDropdownOpenMobile}>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        className="flex items-center gap-1.5 border-zinc-300 bg-white hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800 h-8 px-2 text-xs"
                      >
                        {currentModel && getModelIcon(currentModel.id) ? (
                          <Image 
                            src={getModelIcon(currentModel.id)!} 
                            alt={currentModel.name} 
                            width={14} 
                            height={14}
                            className="h-3.5 w-3.5"
                          />
                        ) : (
                          <HiSparklesSolid className="h-3.5 w-3.5" />
                        )}
                        <span className="font-medium truncate max-w-[80px]">
                          {loadingModels ? 'Carregando...' : currentModel?.name || 'Modelo'}
                        </span>
                        <HiChevronDown className="h-3 w-3 flex-shrink-0" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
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
                                setModelDropdownOpenMobile(false);
                              }}
                              className={`text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 ${
                                model === m.id ? 'bg-zinc-100 dark:bg-zinc-800' : ''
                              }`}
                            >
                              <div className="flex items-center gap-2 w-full">
                                {getModelIcon(m.id) ? (
                                  <Image 
                                    src={getModelIcon(m.id)!} 
                                    alt={m.name} 
                                    width={16} 
                                    height={16}
                                    className="h-4 w-4"
                                  />
                                ) : (
                                  <HiSparklesSolid className="h-4 w-4" />
                                )}
                                <span className="text-sm">{m.name}</span>
                              </div>
                            </DropdownMenuItem>
                          );
                        })
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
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
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-zinc-900 to-zinc-700 dark:from-zinc-100 dark:to-zinc-300">
                    {(() => {
                      const AgentIcon = getAgentIcon(agent.icon);
                      return (
                        <AgentIcon className="h-5 w-5 text-white dark:text-zinc-900" />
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
                {/* Config Menu - Only show if agent is owned by user */}
                {agent.user_id && user && agent.user_id === user.id && (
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

                {/* Model Selector */}
                <DropdownMenu open={modelDropdownOpenDesktop} onOpenChange={setModelDropdownOpenDesktop}>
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
                      <span className="font-medium text-sm">
                        {loadingModels ? 'Carregando...' : currentModel?.name || 'Selecionar modelo'}
                      </span>
                      <HiChevronDown className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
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
                              setModelDropdownOpenDesktop(false);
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

        {/* Token Limit Banner */}
        {tokenLimitReached && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/30 border-b border-amber-200 dark:border-amber-700/50 shadow-sm">
            <div className="mx-auto max-w-4xl px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/50 shrink-0">
                  <HiExclamationTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                    Limite de tokens atingido
                  </p>
                  <p className="text-xs text-amber-700 dark:text-amber-300/80 mt-0.5">
                    {tokenLimitInfo ? (
                      <>
                        Você usou <span className="font-medium">{tokenLimitInfo.tokens_used?.toLocaleString() || 0}</span> de <span className="font-medium">{tokenLimitInfo.tokens_limit?.toLocaleString() || 0}</span> tokens do plano <span className="font-medium capitalize">{tokenLimitInfo.plan || 'free'}</span>.
                      </>
                    ) : (
                      <>Você atingiu o limite mensal de tokens do seu plano.</>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => router.push('/settings?tab=tokens')}
                    variant="ghost"
                    className="h-8 text-xs text-amber-700 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 hover:text-amber-900 dark:hover:text-amber-100"
                  >
                    Ver Detalhes
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => router.push('/settings?tab=payment')}
                    className="h-8 text-xs bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-0 shadow-sm"
                  >
                    Fazer Upgrade
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setTokenLimitReached(false)}
                    className="h-8 w-8 text-amber-600 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 hover:text-amber-800 dark:hover:text-amber-100"
                  >
                    <HiXMark className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Messages Area - Scrollable content */}
        <div className="flex-1 min-h-0 overflow-y-auto">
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
            /* Empty State - Centered */
            <div className="flex h-full items-center justify-center px-4 py-8">
              <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center text-center pt-16 md:pt-24">
                <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-zinc-900 to-zinc-700 dark:from-zinc-100 dark:to-zinc-300">
                  {(() => {
                    const AgentIcon = getAgentIcon(agent.icon);
                    return (
                      <AnimatedGradientIcon 
                        Icon={AgentIcon} 
                        className="h-12 w-12" 
                        uniqueId={`empty-${agent.id}`}
                        key={agent.icon || 'default'} 
                      />
                    );
                  })()}
                </div>
                <h2 className="text-3xl font-bold text-zinc-950 dark:text-white mb-3">
                  {agent.name}
                </h2>
                {agent.description && (
                  <p className="text-center text-base text-zinc-600 dark:text-zinc-400 max-w-lg mb-8 leading-relaxed">
                    {agent.description}
                  </p>
                )}
                <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-500">
                  <HiInformationCircle className="h-4 w-4" />
                  <span>Envie uma mensagem para começar</span>
                </div>
              </div>
            </div>
          ) : (
            /* Messages List */
            <div className="px-4 py-8">
              <div className="mx-auto max-w-4xl space-y-6">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${
                      msg.role === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <div className="max-w-[70%] rounded-2xl px-4 mr-5 py-3 bg-zinc-100 text-zinc-950 shadow-sm dark:from-white dark:to-zinc-100 dark:text-zinc-950">
                        <div className="text-sm leading-relaxed md:text-base">
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                      </div>
                    ) : (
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
            </div>
          )}
        </div>

        {/* Input Bar - Fixed at bottom - Grok Style */}
        <div className="fixed bottom-0 left-0 right-0 md:relative bg-white/80 backdrop-blur-sm dark:bg-zinc-950/80 z-50 md:z-auto flex-shrink-0 w-full max-w-full overflow-hidden">
          <div className="mx-auto max-w-4xl px-4 py-4 md:py-4 pb-safe md:pb-4 w-full">
            <div className="relative flex items-end gap-2 rounded-full border border-zinc-200 bg-white px-4 py-3 shadow-sm transition-all focus-within:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 focus-within:dark:border-zinc-700">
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
                  placeholder={selectedFiles.length > 0 ? "Adicione uma mensagem..." : "Digite sua mensagem..."}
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

