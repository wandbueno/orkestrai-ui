import React, { useState, useRef, useEffect, useCallback } from 'react';
import { PaperClipIcon, MicrophoneIcon, ArrowUpIcon, XMarkIcon, CheckIcon, DocumentTextIcon, DocumentIcon, XCircleIcon, StopIcon, Squares2X2Icon, CalendarIcon, CloudArrowUpIcon, ChatBubbleLeftRightIcon, CodeBracketIcon } from '@heroicons/react/24/outline';
import { toast } from 'sonner';
import { ConnectAppsModal } from './ConnectAppsModal';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { apiClient } from '@/lib/apiClient';
import Image from 'next/image';

interface ChatInputProps {
    onSendMessage: (message: string, files: File[]) => void;
    onStopGeneration?: () => void;
    isLoading: boolean;
    placeholder?: string;
    disabled?: boolean;
    sessionId?: string | null;
    enabledMcps?: Record<string, boolean>;
    onToggleMcp?: (provider: string, enabled: boolean) => void;
}

interface AppConnector {
    id: string;
    name: string;
    provider: string;
    icon: any;
    color: string;
}

const KNOWN_APPS: AppConnector[] = [
    {
        id: 'google_calendar',
        name: 'Google Calendar',
        provider: 'google_calendar',
        icon: CalendarIcon,
        color: 'text-blue-500',
    },
    {
        id: 'google_drive',
        name: 'Google Drive',
        provider: 'google_drive',
        icon: CloudArrowUpIcon,
        color: 'text-green-600',
    },
    {
        id: 'microsoft_teams',
        name: 'Microsoft Teams',
        provider: 'microsoft_teams',
        icon: ChatBubbleLeftRightIcon,
        color: 'text-indigo-600',
    },
    {
        id: 'github',
        name: 'GitHub',
        provider: 'github',
        icon: CodeBracketIcon,
        color: 'text-gray-900 dark:text-gray-100',
    },
];

// Map providers to their icon SVG paths
// Using absolute paths from public directory
// In Next.js, files in /public are served from the root, so /img/file.svg works
const APP_ICONS: Record<string, string> = {
    'google_calendar': '/img/google_calendar_logo.svg',
    'google_drive': '/img/logo-drive-google.svg',
    'microsoft_teams': '', // No SVG provided yet, will use default icon
    'github': '/img/github.svg',
};

export function ChatInput({
    onSendMessage,
    onStopGeneration,
    isLoading,
    placeholder = "Pergunte algo...",
    disabled = false,
    sessionId,
    enabledMcps = {},
    onToggleMcp,
}: ChatInputProps) {
    // Input States
    const [inputMessage, setInputMessage] = useState<string>('');
    const [isMultiline, setIsMultiline] = useState(false);
    const inputContainerRef = useRef<HTMLDivElement>(null);

    // File upload state
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imagePreviewUrlsRef = useRef<Map<string, string>>(new Map());
    const [previewUrlsReady, setPreviewUrlsReady] = useState(0);

    // Recording state
    const [isRecording, setIsRecording] = useState<boolean>(false);
    const [recordingDuration, setRecordingDuration] = useState<number>(0);
    const recognitionRef = useRef<any>(null);
    const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
    const recordingDurationIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const recordingStartTimeRef = useRef<number | null>(null);
    const transcriptRef = useRef<string>('');
    const isCanceledRef = useRef<boolean>(false);
    const [connectAppsModalOpen, setConnectAppsModalOpen] = useState<boolean>(false);
    const [appConnections, setAppConnections] = useState<Record<string, boolean>>({});
    const [loadingConnections, setLoadingConnections] = useState<boolean>(false);

    // Fetch connection status for apps
    const fetchConnectionStatus = useCallback(async () => {
        if (loadingConnections) return;

        setLoadingConnections(true);
        try {
            const tokenResponse = await fetch('/api/auth/token');
            if (tokenResponse.ok) {
                const { token } = await tokenResponse.json();
                if (token) {
                    apiClient.setToken(token);
                }
            }

            const statuses: Record<string, boolean> = {};
            await Promise.all(
                KNOWN_APPS.map(async (app) => {
                    try {
                        const status = await apiClient.get<{ connected: boolean }>(`/api/mcp/status/${app.provider}`);
                        statuses[app.provider] = status.connected;
                    } catch (error) {
                        statuses[app.provider] = false;
                    }
                })
            );
            setAppConnections(statuses);
        } catch (error) {
            console.error('Error fetching connection status:', error);
        } finally {
            setLoadingConnections(false);
        }
    }, [loadingConnections]);

    // Fetch connection status when dropdown opens
    useEffect(() => {
        // Initial fetch
        fetchConnectionStatus();
    }, []);

    // Handle connect app (OAuth flow)
    const handleConnectApp = async (provider: string) => {
        try {
            let authPath = '';

            if (provider === 'google_calendar') {
                authPath = '/api/mcp/google/calendar/oauth/authorize';
            } else if (provider === 'google_drive') {
                authPath = '/api/mcp/google/drive/oauth/authorize';
            } else if (provider === 'microsoft_teams') {
                authPath = '/api/oauth/microsoft/login';
            } else if (provider === 'github') {
                authPath = '/api/mcp/github/oauth/authorize';
            }

            if (authPath) {
                // Get current session ID from URL if available
                const urlParams = new URLSearchParams(window.location.search);
                const sessionId = urlParams.get('session');

                // Save pending enable in localStorage if we have a session
                if (sessionId) {
                    const pendingKey = `pending_mcp_enable_${sessionId}`;
                    localStorage.setItem(pendingKey, provider);
                }

                // Fetch with Accept: application/json to get JSON response
                const tokenResponse = await fetch('/api/auth/token');
                if (tokenResponse.ok) {
                    const { token } = await tokenResponse.json();
                    if (token) {
                        apiClient.setToken(token);
                    }
                }

                try {
                    // Use apiClient with custom headers to request JSON response
                    const response = await apiClient.get<any>(authPath, true, undefined, {
                        'Accept': 'application/json'
                    });

                    // Handle JSON response with authorization_url
                    if (response && (response.authorization_url || response.authorizationUrl)) {
                        window.location.href = response.authorization_url || response.authorizationUrl;
                    } else {
                        toast.error('Não foi possível obter a URL de autorização.');
                    }
                } catch (error: any) {
                    // If JSON request fails, the endpoint might redirect directly
                    // In that case, construct the URL manually
                    const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8001';
                    window.location.href = `${apiBaseUrl}${authPath}`;
                }
            }
        } catch (error) {
            console.error('Error connecting app:', error);
            toast.error('Erro ao conectar aplicativo');
        }
    };

    // --- File Handling Logic ---

    const getFileKind = (file: File): 'image' | 'pdf' | 'doc' | 'text' | 'other' => {
        if (file.type.startsWith('image/')) return 'image';
        if (file.type === 'application/pdf') return 'pdf';
        if (file.type === 'application/msword' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'doc';
        if (file.type === 'text/plain') return 'text';
        return 'other';
    };

    const fileKey = (file: File) => `${file.name}-${file.size}-${file.lastModified}`;

    // Manage object URLs
    useEffect(() => {
        const map = imagePreviewUrlsRef.current;
        const currentKeys = new Set(selectedFiles.map(fileKey));

        // Revoke removed URLs
        for (const [key, url] of Array.from(map.entries())) {
            if (!currentKeys.has(key)) {
                URL.revokeObjectURL(url);
                map.delete(key);
            }
        }

        // Create new URLs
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

        if (hasNewUrls) {
            setPreviewUrlsReady(prev => prev + 1);
        }
    }, [selectedFiles]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            const map = imagePreviewUrlsRef.current;
            for (const url of Array.from(map.values())) {
                URL.revokeObjectURL(url);
            }
            map.clear();
        };
    }, []);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []) as File[];
        if (files.length === 0) return;

        const remainingSlots = 5 - selectedFiles.length;
        if (remainingSlots <= 0) {
            toast.error('Você pode anexar no máximo 5 arquivos');
            return;
        }

        const currentKeys = new Set(selectedFiles.map(fileKey));
        const filesToAdd: File[] = [];
        const duplicates: string[] = [];

        for (const file of files) {
            if (filesToAdd.length >= remainingSlots) break;

            const key = fileKey(file);
            if (currentKeys.has(key)) {
                duplicates.push(file.name);
            } else {
                filesToAdd.push(file);
                currentKeys.add(key);
            }
        }

        if (duplicates.length > 0) {
            if (duplicates.length === 1) {
                toast.error(`O arquivo "${duplicates[0]}" já foi adicionado.`);
            } else {
                toast.error(`${duplicates.length} arquivos já foram adicionados.`);
            }
        }

        if (filesToAdd.length === 0) {
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
            return;
        }

        // Create preview URLs immediately
        const map = imagePreviewUrlsRef.current;
        for (const file of filesToAdd) {
            if (getFileKind(file) === 'image') {
                const key = fileKey(file);
                if (!map.has(key)) {
                    map.set(key, URL.createObjectURL(file));
                }
            }
        }

        setSelectedFiles(prev => [...prev, ...filesToAdd]);

        requestAnimationFrame(() => {
            setPreviewUrlsReady(prev => prev + 1);
        });

        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleRemoveFile = (index: number) => {
        setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    };

    // --- Textarea Logic ---

    // Use a single textarea ref to avoid layout switching issues
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Adjust textarea height based on content
    const adjustTextareaHeight = useCallback(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        // Reset height to measure content
        textarea.style.height = 'auto';
        const scrollHeight = textarea.scrollHeight;
        const newHeight = Math.min(scrollHeight, 200);
        textarea.style.height = `${newHeight}px`;

        // Determine if should be multiline:
        // - Has line breaks in text
        // - OR scrollHeight exceeds single line threshold (48px)
        const shouldBeMultiline = inputMessage.includes('\n') || scrollHeight > 48;

        // Use hysteresis: once multiline, stay multiline until text is very short
        // This prevents flickering between layouts
        if (!isMultiline && shouldBeMultiline) {
            setIsMultiline(true);
        } else if (isMultiline && inputMessage.length === 0) {
            // Only go back to single line when text is cleared
            setIsMultiline(false);
        }
    }, [inputMessage, isMultiline]);

    // Adjust height when input changes
    useEffect(() => {
        // Use requestAnimationFrame to ensure DOM is ready
        requestAnimationFrame(() => {
            adjustTextareaHeight();
        });
    }, [inputMessage, adjustTextareaHeight]);

    // Auto-focus textarea on mount for better UX
    useEffect(() => {
        // Focus the textarea after a small delay to ensure it's rendered
        const timer = setTimeout(() => {
            if (textareaRef.current && !disabled) {
                textareaRef.current.focus();
            }
        }, 100);

        return () => clearTimeout(timer);
    }, [disabled]);

    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newValue = e.target.value;
        setInputMessage(newValue);
    };

    const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const handleSendMessage = () => {
        if ((!inputMessage.trim() && selectedFiles.length === 0) || isLoading || disabled) return;

        onSendMessage(inputMessage, selectedFiles);

        setInputMessage('');
        setSelectedFiles([]);
        setIsMultiline(false);

        // Reset textarea height
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
        }
    };

    // --- Voice Recording Logic ---

    const handleVoiceRecord = () => {
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            alert('Seu navegador não suporta reconhecimento de voz.');
            return;
        }

        const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
        const recognition = new SpeechRecognition();

        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'pt-BR';

        recognition.onstart = () => {
            setIsRecording(true);
            setRecordingDuration(0);
            recordingStartTimeRef.current = Date.now();
            transcriptRef.current = '';
            isCanceledRef.current = false;

            recordingDurationIntervalRef.current = setInterval(() => {
                if (recordingStartTimeRef.current) {
                    const duration = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000);
                    setRecordingDuration(duration);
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

            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                } else {
                    interimTranscript += event.results[i][0].transcript;
                }
            }

            if (finalTranscript) {
                transcriptRef.current += finalTranscript + ' ';
            }

            setInputMessage(transcriptRef.current + interimTranscript);
        };

        recognition.onerror = (event: any) => {
            console.error('Speech recognition error', event.error);
            stopRecording();
        };

        recognition.onend = () => {
            stopRecording();
            if (!isCanceledRef.current && transcriptRef.current) {
                setInputMessage(transcriptRef.current.trim());
            }
        };

        recognitionRef.current = recognition;
        recognition.start();
    };

    const stopRecording = () => {
        setIsRecording(false);
        if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
        if (recordingDurationIntervalRef.current) clearInterval(recordingDurationIntervalRef.current);
        if (recognitionRef.current) {
            recognitionRef.current.stop();
            recognitionRef.current = null;
        }
    };

    const handleCancelRecording = () => {
        isCanceledRef.current = true;
        stopRecording();
        setInputMessage('');
        transcriptRef.current = '';
    };

    const handleConfirmRecording = () => {
        stopRecording();
    };

    // --- Render ---

    const hasContent = inputMessage.trim() || selectedFiles.length > 0;

    // Common textarea props
    const textareaProps = {
        value: inputMessage,
        onChange: handleInputChange,
        onKeyDown: handleKeyPress,
        placeholder: selectedFiles.length > 0 ? "Adicione uma mensagem..." : placeholder,
        disabled: isLoading || disabled,
        rows: 1,
        className: "w-full resize-none border-0 bg-transparent text-base leading-6 text-zinc-900 dark:text-white focus-visible:outline-none focus-visible:ring-0 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 max-h-[200px] overflow-y-auto chat-input-scrollbar",
        style: { lineHeight: '1.5rem' } as React.CSSProperties,
    };

    // Get enabled apps with their icons
    const enabledAppsList = KNOWN_APPS.filter(app => enabledMcps[app.provider] === true);

    return (
        <>
            <div
                ref={inputContainerRef}
                className={`relative flex flex-col border border-zinc-200 bg-white shadow-sm transition-all duration-200 focus-within:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 focus-within:dark:border-zinc-700 overflow-hidden ${isMultiline || selectedFiles.length > 0 ? 'rounded-2xl' : 'rounded-3xl'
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

                {/* Selected Files Preview - Above input */}
                {selectedFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2 px-4 pt-3 pb-1">
                        {selectedFiles.map((file, index) => {
                            const kind = getFileKind(file);
                            const key = fileKey(file);
                            const previewUrl = kind === 'image' ? imagePreviewUrlsRef.current.get(key) : undefined;

                            return (
                                <div
                                    key={key}
                                    className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs border border-zinc-200 dark:border-zinc-700 group hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                                >
                                    <div className="flex h-6 w-6 items-center justify-center rounded-md border border-zinc-200 bg-white/60 dark:border-zinc-700 dark:bg-zinc-900/40 overflow-hidden flex-shrink-0">
                                        {kind === 'image' && previewUrl ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={previewUrl} alt={file.name} className="h-full w-full object-cover" />
                                        ) : kind === 'pdf' ? (
                                            <DocumentTextIcon className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
                                        ) : kind === 'doc' ? (
                                            <DocumentTextIcon className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                                        ) : kind === 'text' ? (
                                            <DocumentTextIcon className="h-3.5 w-3.5 text-zinc-600 dark:text-zinc-300" />
                                        ) : (
                                            <DocumentIcon className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                                        )}
                                    </div>
                                    <span className="truncate max-w-[120px] font-medium text-zinc-700 dark:text-zinc-300" title={file.name}>
                                        {file.name}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveFile(index)}
                                        className="flex-shrink-0 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
                                        title="Remover arquivo"
                                    >
                                        <XCircleIcon className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Unified Layout - Single textarea, dynamic button positioning */}
                <div className={`flex ${isMultiline ? 'flex-col' : 'items-center gap-1'} px-2 py-2`}>
                    {/* Left side - Attach button and App logos - At start when single line */}
                    {!isMultiline && !isRecording && (
                        <div className="flex items-center gap-0.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={selectedFiles.length >= 5 || isLoading || disabled}
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                title={selectedFiles.length >= 5 ? 'Máximo de 5 arquivos' : 'Anexar arquivo'}
                            >
                                <PaperClipIcon className="h-5 w-5" />
                            </button>
                            {enabledAppsList.length > 0 ? (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button
                                            type="button"
                                            disabled={isLoading || disabled}
                                            className="flex shrink-0 items-center justify-center gap-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors h-10 px-1.5"
                                            title={enabledAppsList.length > 0 ? `Aplicativos habilitados: ${enabledAppsList.map(a => a.name).join(', ')}` : "Aplicativos conectados"}
                                            onClick={fetchConnectionStatus}
                                        >
                                            <div className="flex items-center gap-1">
                                                {enabledAppsList.map((app) => {
                                                    const iconPath = APP_ICONS[app.provider];
                                                    const Icon = app.icon;
                                                    const isEnabled = enabledMcps[app.provider] === true;

                                                    return (
                                                        <div
                                                            key={app.id}
                                                            className={`flex h-6 w-6 items-center justify-center rounded-md shrink-0 transition-colors ${isEnabled
                                                                ? 'bg-green-50 dark:bg-green-950/30 border-2 border-green-500 dark:border-green-400'
                                                                : 'bg-white dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600'
                                                                }`}
                                                            title={app.name}
                                                        >
                                                            {iconPath ? (
                                                                <Image
                                                                    src={iconPath}
                                                                    alt={app.name}
                                                                    width={16}
                                                                    height={16}
                                                                    className="h-4 w-4 object-contain"
                                                                    style={{ flexShrink: 0 }}
                                                                />
                                                            ) : (
                                                                <Icon className={`h-3.5 w-3.5 ${app.color}`} />
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-64 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                                        <DropdownMenuItem
                                            onClick={() => setConnectAppsModalOpen(true)}
                                            className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                                        >
                                            <span className="text-sm">Conectar aplicativos</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator className="dark:bg-zinc-700" />
                                        {KNOWN_APPS.map((app) => {
                                            const isConnected = appConnections[app.provider] || false;
                                            const isEnabled = enabledMcps[app.provider] || false;
                                            const Icon = app.icon;
                                            const iconPath = APP_ICONS[app.provider];

                                            return (
                                                <div
                                                    key={app.id}
                                                    className="flex items-center justify-between px-2 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-sm"
                                                    role="menuitem"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        e.preventDefault();
                                                    }}
                                                    onPointerDown={(e) => {
                                                        // Crucial: Stop pointer events from reaching the dropdown
                                                        e.stopPropagation();
                                                    }}
                                                    onTouchStart={(e) => {
                                                        e.stopPropagation();
                                                    }}
                                                    onMouseDown={(e) => {
                                                        e.stopPropagation();
                                                    }}
                                                >
                                                    <div className="flex items-center gap-2 flex-1 min-w-0">
                                                        {iconPath ? (

                                                            <div className="flex h-4 w-4 shrink-0 items-center justify-center">
                                                                <Image
                                                                    src={iconPath}
                                                                    alt={app.name}
                                                                    width={16}
                                                                    height={16}
                                                                    className="h-4 w-4 object-contain"
                                                                    unoptimized
                                                                />
                                                            </div>
                                                        ) : (
                                                            <Icon className={`h-4 w-4 shrink-0 ${app.color}`} />
                                                        )}
                                                        <div className="flex flex-col min-w-0 flex-1">
                                                            <span className="text-sm text-zinc-950 dark:text-white truncate">
                                                                {app.name}
                                                            </span>
                                                            <span className="text-xs text-zinc-500 dark:text-zinc-400">
                                                                {isConnected ? 'Conectado' : 'Desconectado'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    {isConnected ? (
                                                        <Switch
                                                            checked={isEnabled}
                                                            onCheckedChange={(checked) => {
                                                                if (onToggleMcp) {
                                                                    onToggleMcp(app.provider, checked);
                                                                }
                                                            }}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                e.preventDefault();
                                                            }}
                                                            onPointerDown={(e) => {
                                                                e.stopPropagation();
                                                            }}
                                                            onMouseDown={(e) => {
                                                                e.stopPropagation();
                                                            }}
                                                            className="ml-2 shrink-0"
                                                        />
                                                    ) : (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleConnectApp(app.provider);
                                                            }}
                                                            className="ml-2 shrink-0 h-7 px-2 text-xs dark:hover:text-zinc-900 dark:hover:bg-gray-300"
                                                        >
                                                            Conectar
                                                        </Button>
                                                    )}
                                                </div>
                                            );
                                        })}
                                        <DropdownMenuSeparator className="dark:bg-zinc-700" />
                                        <DropdownMenuItem
                                            onClick={() => setConnectAppsModalOpen(true)}
                                            className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                                        >
                                            <Squares2X2Icon className="h-4 w-4 mr-2" />
                                            <span className="text-sm">Gerenciar Conectores</span>
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            ) : (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button
                                            type="button"
                                            disabled={isLoading || disabled}
                                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                            title="Aplicativos conectados"
                                            onClick={fetchConnectionStatus}
                                        >
                                            <Squares2X2Icon className="h-5 w-5" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-64 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                                        <DropdownMenuItem
                                            onClick={() => setConnectAppsModalOpen(true)}
                                            className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                                        >
                                            <span className="text-sm">Conectar aplicativos</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator className="dark:bg-zinc-700" />
                                        {KNOWN_APPS.map((app) => {
                                            const isConnected = appConnections[app.provider] || false;
                                            const isEnabled = enabledMcps[app.provider] || false;
                                            const Icon = app.icon;
                                            const iconPath = APP_ICONS[app.provider];

                                            return (
                                                <div
                                                    key={app.id}
                                                    className="flex items-center justify-between px-2 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-sm"
                                                    role="menuitem"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        e.preventDefault();
                                                    }}
                                                    onPointerDown={(e) => {
                                                        e.stopPropagation();
                                                    }}
                                                    onTouchStart={(e) => {
                                                        e.stopPropagation();
                                                    }}
                                                    onMouseDown={(e) => {
                                                        e.stopPropagation();
                                                    }}
                                                >
                                                    <div className="flex items-center gap-2 flex-1 min-w-0">
                                                        {iconPath ? (

                                                            <div className="flex h-4 w-4 shrink-0 items-center justify-center">
                                                                <Image
                                                                    src={iconPath}
                                                                    alt={app.name}
                                                                    width={16}
                                                                    height={16}
                                                                    className="h-4 w-4 object-contain"
                                                                    unoptimized
                                                                />
                                                            </div>
                                                        ) : (
                                                            <Icon className={`h-4 w-4 shrink-0 ${app.color}`} />
                                                        )}
                                                        <div className="flex flex-col min-w-0 flex-1">
                                                            <span className="text-sm text-zinc-950 dark:text-white truncate">
                                                                {app.name}
                                                            </span>
                                                            <span className="text-xs text-zinc-500 dark:text-zinc-400">
                                                                {isConnected ? 'Conectado' : 'Desconectado'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    {isConnected ? (
                                                        <Switch
                                                            checked={isEnabled}
                                                            onCheckedChange={(checked) => {
                                                                if (onToggleMcp) {
                                                                    onToggleMcp(app.provider, checked);
                                                                }
                                                            }}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                e.preventDefault();
                                                            }}
                                                            onPointerDown={(e) => {
                                                                e.stopPropagation();
                                                            }}
                                                            onMouseDown={(e) => {
                                                                e.stopPropagation();
                                                            }}
                                                            className="ml-2 shrink-0"
                                                        />
                                                    ) : (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleConnectApp(app.provider);
                                                            }}
                                                            className="ml-2 shrink-0 h-7 px-2 text-xs dark:hover:text-zinc-900 dark:hover:bg-gray-300"
                                                        >
                                                            Conectar
                                                        </Button>
                                                    )}
                                                </div>
                                            );
                                        })}
                                        <DropdownMenuSeparator className="dark:bg-zinc-700" />
                                        <DropdownMenuItem
                                            onClick={() => setConnectAppsModalOpen(true)}
                                            className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                                        >
                                            <Squares2X2Icon className="h-4 w-4 mr-2" />
                                            <span className="text-sm">Gerenciar Conectores</span>
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>
                    )}

                    {/* Textarea - After left buttons when single line */}
                    <div className={`flex-1 flex items-center ${isMultiline ? 'px-2 pt-1' : ''}`}>
                        <textarea
                            ref={textareaRef}
                            {...textareaProps}
                            className={`${textareaProps.className} ${isMultiline ? 'px-0' : 'px-2'} py-2`}
                            style={{ ...textareaProps.style, minHeight: isMultiline ? '24px' : '40px' }}
                        />
                    </div>

                    {/* Right side - Mic + Send */}
                    {!isMultiline && (
                        <div className="flex items-center gap-1">
                            {isRecording ? (
                                <>
                                    <div className="flex items-center px-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                        <span className="mr-1.5 h-2 w-2 animate-pulse rounded-full bg-red-500"></span>
                                        {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}
                                    </div>
                                    <button
                                        type="button"
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                                        onClick={handleCancelRecording}
                                        title="Cancelar gravação"
                                    >
                                        <XMarkIcon className="h-5 w-5" />
                                    </button>
                                    <button
                                        type="button"
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-500 text-white hover:bg-green-600 transition-colors"
                                        onClick={handleConfirmRecording}
                                        title="Confirmar"
                                    >
                                        <CheckIcon className="h-5 w-5" />
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition-colors disabled:opacity-50"
                                        onClick={handleVoiceRecord}
                                        disabled={isLoading || disabled}
                                        title="Gravar voz"
                                    >
                                        <MicrophoneIcon className="h-5 w-5" />
                                    </button>
                                    {isLoading ? (
                                        <button
                                            type="button"
                                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 transition-all duration-200"
                                            onClick={onStopGeneration}
                                            title="Parar geração"
                                        >
                                            <StopIcon className="h-5 w-5" />
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${hasContent
                                                ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 hover:opacity-90'
                                                : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed'
                                                }`}
                                            onClick={handleSendMessage}
                                            disabled={disabled || !hasContent}
                                            title="Enviar mensagem"
                                        >
                                            <ArrowUpIcon className="h-5 w-5" />
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                    )}

                    {/* Multiline: Buttons on bottom row */}
                    {isMultiline && (
                        <div className="flex items-center justify-between px-0 pt-1">
                            {/* Left side - Attach button and App logos */}
                            {!isRecording && (
                                <div className="flex items-center gap-0.5">
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={selectedFiles.length >= 5 || isLoading || disabled}
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        title={selectedFiles.length >= 5 ? 'Máximo de 5 arquivos' : 'Anexar arquivo'}
                                    >
                                        <PaperClipIcon className="h-5 w-5" />
                                    </button>
                                    {enabledAppsList.length > 0 ? (
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <button
                                                    type="button"
                                                    disabled={isLoading || disabled}
                                                    className="flex shrink-0 items-center justify-center gap-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors h-10 px-1.5"
                                                    title={enabledAppsList.length > 0 ? `Aplicativos habilitados: ${enabledAppsList.map(a => a.name).join(', ')}` : "Aplicativos conectados"}
                                                    onClick={fetchConnectionStatus}
                                                >
                                                    <div className="flex items-center gap-1">
                                                        {enabledAppsList.map((app) => {
                                                            const iconPath = APP_ICONS[app.provider];
                                                            const Icon = app.icon;
                                                            const isEnabled = enabledMcps[app.provider] === true;

                                                            return (
                                                                <div
                                                                    key={app.id}
                                                                    className={`flex h-6 w-6 items-center justify-center rounded-md shrink-0 transition-colors ${isEnabled
                                                                        ? 'bg-green-50 dark:bg-green-950/30 border-2 border-green-500 dark:border-green-400'
                                                                        : 'bg-white dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600'
                                                                        }`}
                                                                    title={app.name}
                                                                >
                                                                    {iconPath ? (
                                                                        <Image
                                                                            src={iconPath}
                                                                            alt={app.name}
                                                                            width={16}
                                                                            height={16}
                                                                            className="h-4 w-4 object-contain"
                                                                            style={{ flexShrink: 0 }}
                                                                        />
                                                                    ) : (
                                                                        <Icon className={`h-3.5 w-3.5 ${app.color}`} />
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="w-64 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                                                <DropdownMenuItem
                                                    onClick={() => setConnectAppsModalOpen(true)}
                                                    className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                                                >
                                                    <span className="text-sm">Conectar aplicativos</span>
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator className="dark:bg-zinc-700" />
                                                {KNOWN_APPS.map((app) => {
                                                    const isConnected = appConnections[app.provider] || false;
                                                    const isEnabled = enabledMcps[app.provider] || false;
                                                    const Icon = app.icon;
                                                    const iconPath = APP_ICONS[app.provider];

                                                    return (
                                                        <div
                                                            key={app.id}
                                                            className="flex items-center justify-between px-2 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-sm"
                                                            role="menuitem"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                e.preventDefault();
                                                            }}
                                                            onPointerDown={(e) => {
                                                                e.stopPropagation();
                                                            }}
                                                            onTouchStart={(e) => {
                                                                e.stopPropagation();
                                                            }}
                                                            onMouseDown={(e) => {
                                                                e.stopPropagation();
                                                            }}
                                                        >
                                                            <div className="flex items-center gap-2 flex-1 min-w-0">
                                                                {iconPath ? (

                                                                    <div className="flex h-4 w-4 shrink-0 items-center justify-center">
                                                                        <Image
                                                                            src={iconPath}
                                                                            alt={app.name}
                                                                            width={16}
                                                                            height={16}
                                                                            className="h-4 w-4 object-contain"
                                                                            unoptimized
                                                                        />
                                                                    </div>
                                                                ) : (
                                                                    <Icon className={`h-4 w-4 shrink-0 ${app.color}`} />
                                                                )}
                                                                <div className="flex flex-col min-w-0 flex-1">
                                                                    <span className="text-sm text-zinc-950 dark:text-white truncate">
                                                                        {app.name}
                                                                    </span>
                                                                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                                                                        {isConnected ? 'Conectado' : 'Desconectado'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            {isConnected ? (
                                                                <Switch
                                                                    checked={isEnabled}
                                                                    onCheckedChange={(checked) => {
                                                                        if (onToggleMcp) {
                                                                            onToggleMcp(app.provider, checked);
                                                                        }
                                                                    }}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        e.preventDefault();
                                                                    }}
                                                                    onPointerDown={(e) => {
                                                                        e.stopPropagation();
                                                                    }}
                                                                    onMouseDown={(e) => {
                                                                        e.stopPropagation();
                                                                    }}
                                                                    className="ml-2 shrink-0"
                                                                />
                                                            ) : (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleConnectApp(app.provider);
                                                                    }}
                                                                    className="ml-2 shrink-0 h-7 px-2 text-xs dark:hover:text-zinc-900 dark:hover:bg-gray-300"
                                                                >
                                                                    Conectar
                                                                </Button>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    ) : (
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <button
                                                    type="button"
                                                    disabled={isLoading || disabled}
                                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                                    title="Aplicativos conectados"
                                                    onClick={fetchConnectionStatus}
                                                >
                                                    <Squares2X2Icon className="h-5 w-5" />
                                                </button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="w-64 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                                                <DropdownMenuItem
                                                    onClick={() => setConnectAppsModalOpen(true)}
                                                    className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                                                >
                                                    <span className="text-sm">Conectar aplicativos</span>
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator className="dark:bg-zinc-700" />
                                                {KNOWN_APPS.map((app) => {
                                                    const isConnected = appConnections[app.provider] || false;
                                                    const isEnabled = enabledMcps[app.provider] || false;
                                                    const Icon = app.icon;
                                                    const iconPath = APP_ICONS[app.provider];

                                                    return (
                                                        <div
                                                            key={app.id}
                                                            className="flex items-center justify-between px-2 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-sm"
                                                            role="menuitem"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                e.preventDefault();
                                                            }}
                                                            onPointerDown={(e) => {
                                                                e.stopPropagation();
                                                            }}
                                                            onTouchStart={(e) => {
                                                                e.stopPropagation();
                                                            }}
                                                            onMouseDown={(e) => {
                                                                e.stopPropagation();
                                                            }}
                                                        >
                                                            <div className="flex items-center gap-2 flex-1 min-w-0">
                                                                {iconPath ? (

                                                                    <div className="flex h-4 w-4 shrink-0 items-center justify-center">
                                                                        <Image
                                                                            src={iconPath}
                                                                            alt={app.name}
                                                                            width={16}
                                                                            height={16}
                                                                            className="h-4 w-4 object-contain"
                                                                            unoptimized
                                                                        />
                                                                    </div>
                                                                ) : (
                                                                    <Icon className={`h-4 w-4 shrink-0 ${app.color}`} />
                                                                )}
                                                                <div className="flex flex-col min-w-0 flex-1">
                                                                    <span className="text-sm text-zinc-950 dark:text-white truncate">
                                                                        {app.name}
                                                                    </span>
                                                                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                                                                        {isConnected ? 'Conectado' : 'Desconectado'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            {isConnected ? (
                                                                <Switch
                                                                    checked={isEnabled}
                                                                    onCheckedChange={(checked) => {
                                                                        if (onToggleMcp) {
                                                                            onToggleMcp(app.provider, checked);
                                                                        }
                                                                    }}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        e.preventDefault();
                                                                    }}
                                                                    onPointerDown={(e) => {
                                                                        e.stopPropagation();
                                                                    }}
                                                                    onMouseDown={(e) => {
                                                                        e.stopPropagation();
                                                                    }}
                                                                    className="ml-2 shrink-0"
                                                                />
                                                            ) : (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleConnectApp(app.provider);
                                                                    }}
                                                                    className="ml-2 shrink-0 h-7 px-2 text-xs dark:hover:text-zinc-900 dark:hover:bg-gray-300"
                                                                >
                                                                    Conectar
                                                                </Button>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                                <DropdownMenuSeparator className="dark:bg-zinc-700" />
                                                <DropdownMenuItem
                                                    onClick={() => setConnectAppsModalOpen(true)}
                                                    className="text-zinc-950 dark:text-white focus:bg-zinc-100 dark:focus:bg-zinc-800 cursor-pointer"
                                                >
                                                    <Squares2X2Icon className="h-4 w-4 mr-2" />
                                                    <span className="text-sm">Gerenciar Conectores</span>
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    )}
                                </div>
                            )}

                            {/* Right side - Mic + Send */}
                            <div className="flex items-center gap-1">
                                {isRecording ? (
                                    <>
                                        <div className="flex items-center px-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                            <span className="mr-1.5 h-2 w-2 animate-pulse rounded-full bg-red-500"></span>
                                            {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}
                                        </div>
                                        <button
                                            type="button"
                                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                                            onClick={handleCancelRecording}
                                            title="Cancelar gravação"
                                        >
                                            <XMarkIcon className="h-5 w-5" />
                                        </button>
                                        <button
                                            type="button"
                                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-500 text-white hover:bg-green-600 transition-colors"
                                            onClick={handleConfirmRecording}
                                            title="Confirmar"
                                        >
                                            <CheckIcon className="h-5 w-5" />
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            type="button"
                                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition-colors disabled:opacity-50"
                                            onClick={handleVoiceRecord}
                                            disabled={isLoading || disabled}
                                            title="Gravar voz"
                                        >
                                            <MicrophoneIcon className="h-5 w-5" />
                                        </button>
                                        {isLoading ? (
                                            <button
                                                type="button"
                                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 transition-all duration-200"
                                                onClick={onStopGeneration}
                                                title="Parar geração"
                                            >
                                                <StopIcon className="h-5 w-5" />
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${hasContent
                                                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 hover:opacity-90'
                                                    : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed'
                                                    }`}
                                                onClick={handleSendMessage}
                                                disabled={disabled || !hasContent}
                                                title="Enviar mensagem"
                                            >
                                                <ArrowUpIcon className="h-5 w-5" />
                                            </button>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <p className="mt-2 pb-3 text-center text-xs text-zinc-400 dark:text-zinc-500">
                A IA pode cometer erros. Considere verificar informações importantes.
            </p>

            {/* Connect Apps Modal */}
            <ConnectAppsModal open={connectAppsModalOpen} onOpenChange={setConnectAppsModalOpen} />
        </>
    );
}
