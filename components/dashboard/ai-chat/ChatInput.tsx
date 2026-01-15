import React, { useState, useRef, useEffect, useCallback } from 'react';
import { PaperClipIcon, MicrophoneIcon, ArrowUpIcon, XMarkIcon, CheckIcon, DocumentTextIcon, DocumentIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { toast } from 'sonner';

interface ChatInputProps {
    onSendMessage: (message: string, files: File[]) => void;
    isLoading: boolean;
    placeholder?: string;
    disabled?: boolean;
}

export function ChatInput({
    onSendMessage,
    isLoading,
    placeholder = "Pergunte algo...",
    disabled = false
}: ChatInputProps) {
    // Input States
    const [inputMessage, setInputMessage] = useState<string>('');
    const [isMultiline, setIsMultiline] = useState(false);
    const inputRef = useRef<HTMLTextAreaElement>(null);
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
                currentKeys.add(key); // Prevent adding the same file multiple times in the same selection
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

    const adjustHeight = useCallback(() => {
        const textarea = inputRef.current;
        if (!textarea) return;

        // Reset height to auto to get correct scrollHeight
        textarea.style.height = 'auto';

        // Calculate new height, capped at 200px
        const scrollHeight = textarea.scrollHeight;
        const newHeight = Math.min(scrollHeight, 200);

        textarea.style.height = `${newHeight}px`;

        // Detect if multiline (more than one line of text)
        // Line height is 24px (leading-6), so if scrollHeight > 32px it's likely multiline
        setIsMultiline(scrollHeight > 32 || inputMessage.includes('\n'));
    }, [inputMessage]);

    useEffect(() => {
        adjustHeight();
    }, [inputMessage, selectedFiles, adjustHeight]);

    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setInputMessage(e.target.value);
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

        // Reset state
        setInputMessage('');
        setSelectedFiles([]);
        setIsMultiline(false);

        if (inputRef.current) {
            inputRef.current.style.height = 'auto';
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

            // Start duration timer
            recordingDurationIntervalRef.current = setInterval(() => {
                if (recordingStartTimeRef.current) {
                    const duration = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000);
                    setRecordingDuration(duration);
                }
            }, 1000);

            // Auto-stop after 2 minutes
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

            // Update input with current transcript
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
        // Message is already in inputMessage via onresult
    };

    // --- Render ---

    const isExpanded = selectedFiles.length > 0;

    return (
        <>
            <div
                ref={inputContainerRef}
                className={`relative flex flex-col gap-2 border border-zinc-200 bg-white px-4 pt-3 pb-4 md:pb-3 shadow-sm transition-all duration-200 focus-within:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 focus-within:dark:border-zinc-700 ${isExpanded || isMultiline ? 'rounded-2xl' : 'rounded-[28px]'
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

                {/* Selected Files Preview */}
                {selectedFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-1">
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

                {/* Input Row */}
                <div className={`flex ${isMultiline ? 'flex-col' : 'items-end gap-2'}`}>
                    <div className="flex-1 flex items-end gap-2">
                        {/* Attach button - Only show on side if NOT multiline */}
                        {!isMultiline && !isRecording && (
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={selectedFiles.length >= 5 || isLoading || disabled}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed mb-0.5"
                                title={selectedFiles.length >= 5 ? 'Máximo de 5 arquivos' : 'Anexar arquivo'}
                            >
                                <PaperClipIcon className="h-5 w-5" />
                            </button>
                        )}

                        {/* Textarea Field */}
                        <div className="flex-1 flex flex-col min-h-[40px] justify-center">
                            <textarea
                                ref={inputRef}
                                value={inputMessage}
                                onChange={handleInputChange}
                                onKeyDown={handleKeyPress}
                                placeholder={selectedFiles.length > 0 ? "Adicione uma mensagem..." : placeholder}
                                disabled={isLoading || disabled}
                                rows={1}
                                className="w-full resize-none border-0 bg-transparent px-0 text-base leading-6 focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 dark:placeholder:text-zinc-500 max-h-[120px] md:max-h-[200px] overflow-y-auto placeholder:leading-6 py-2 chat-input-scrollbar"
                                style={{
                                    minHeight: '40px',
                                    lineHeight: '1.5rem'
                                }}
                            />
                        </div>

                        {/* Right side controls - Only show on side if NOT multiline */}
                        {!isMultiline && !isRecording && (
                            <div className="flex items-center gap-2 mb-0.5">
                                {/* Voice Button */}
                                <button
                                    type="button"
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white transition-colors"
                                    onClick={handleVoiceRecord}
                                    disabled={isLoading || disabled}
                                    title="Gravar voz"
                                >
                                    <MicrophoneIcon className="h-5 w-5" />
                                </button>

                                {/* Send Button */}
                                <button
                                    type="button"
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${(inputMessage.trim() || selectedFiles.length > 0)
                                        ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90'
                                        : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600'
                                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                                    onClick={handleSendMessage}
                                    disabled={isLoading || disabled || (!inputMessage.trim() && selectedFiles.length === 0)}
                                    title="Enviar mensagem"
                                >
                                    {isLoading ? (
                                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
                                    ) : (
                                        <ArrowUpIcon className="h-5 w-5" />
                                    )}
                                </button>
                            </div>
                        )}

                        {/* Recording controls on side (always on side for now as they are compact) */}
                        {!isMultiline && isRecording && (
                            <div className="flex items-center gap-2 mb-0.5">
                                <div className="flex items-center px-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                    <span className="mr-1 h-2 w-2 animate-pulse rounded-full bg-red-500"></span>
                                    {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}
                                </div>
                                <button
                                    type="button"
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors"
                                    onClick={handleCancelRecording}
                                    disabled={isLoading}
                                    title="Cancelar gravação"
                                >
                                    <XMarkIcon className="h-5 w-5" />
                                </button>
                                <button
                                    type="button"
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-500 text-white hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    onClick={handleConfirmRecording}
                                    disabled={isLoading || (!transcriptRef.current.trim() && !inputMessage.trim())}
                                    title="Confirmar e enviar"
                                >
                                    {isLoading ? (
                                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                                    ) : (
                                        <CheckIcon className="h-5 w-5" />
                                    )}
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Bottom Row - Only show if multiline */}
                {isMultiline && (
                    <div className="flex flex-col mt-2">
                        {/* Gradient Separator Line */}
                        <div className="h-px w-full bg-gradient-to-r from-transparent via-zinc-200/60 to-transparent dark:via-zinc-700/40 mb-2" />

                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                                {/* Attach button */}
                                {!isRecording && (
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={selectedFiles.length >= 5 || isLoading || disabled}
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                                        title={selectedFiles.length >= 5 ? 'Máximo de 5 arquivos' : 'Anexar arquivo'}
                                    >
                                        <PaperClipIcon className="h-5 w-5" />
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                {isRecording ? (
                                    <>
                                        <div className="flex items-center px-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                            <span className="mr-1 h-2 w-2 animate-pulse rounded-full bg-red-500"></span>
                                            {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}
                                        </div>
                                        <button
                                            type="button"
                                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors"
                                            onClick={handleCancelRecording}
                                            disabled={isLoading}
                                            title="Cancelar gravação"
                                        >
                                            <XMarkIcon className="h-5 w-5" />
                                        </button>
                                        <button
                                            type="button"
                                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-500 text-white hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                            onClick={handleConfirmRecording}
                                            disabled={isLoading || (!transcriptRef.current.trim() && !inputMessage.trim())}
                                            title="Confirmar e enviar"
                                        >
                                            {isLoading ? (
                                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                                            ) : (
                                                <CheckIcon className="h-5 w-5" />
                                            )}
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        {/* Voice Button */}
                                        <button
                                            type="button"
                                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white transition-colors"
                                            onClick={handleVoiceRecord}
                                            disabled={isLoading || disabled}
                                            title="Gravar voz"
                                        >
                                            <MicrophoneIcon className="h-5 w-5" />
                                        </button>

                                        {/* Send Button */}
                                        <button
                                            type="button"
                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${(inputMessage.trim() || selectedFiles.length > 0)
                                                ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90'
                                                : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600'
                                                } disabled:opacity-50 disabled:cursor-not-allowed`}
                                            onClick={handleSendMessage}
                                            disabled={isLoading || disabled || (!inputMessage.trim() && selectedFiles.length === 0)}
                                            title="Enviar mensagem"
                                        >
                                            {isLoading ? (
                                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
                                            ) : (
                                                <ArrowUpIcon className="h-5 w-5" />
                                            )}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}

            </div>
            <p className="mt-1.5 pb-3 text-center text-xs text-zinc-400 dark:text-zinc-500">
                A IA pode cometer erros. Considere verificar informações importantes.
            </p>
        </>
    );
}
