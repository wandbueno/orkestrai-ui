'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { SpeakerWaveIcon, PlayIcon, StopIcon } from '@heroicons/react/24/solid';
import { apiClient } from '@/lib/apiClient';
import { toast } from 'sonner';

interface SummaryPreferences {
    tts_voice: string;
    tts_model: string;
    tts_speed: number;
    audio_format: string;
    llm_model: string;
    context_type: string;
    custom_system_prompt: string | null;
    max_messages: number;
}

const VOICE_OPTIONS = [
    { value: 'nova', label: 'Nova', description: 'Voz feminina, suave e profissional' },
    { value: 'alloy', label: 'Alloy', description: 'Voz neutra e versátil' },
    { value: 'echo', label: 'Echo', description: 'Voz masculina, clara e direta' },
    { value: 'fable', label: 'Fable', description: 'Voz expressiva e narrativa' },
    { value: 'onyx', label: 'Onyx', description: 'Voz masculina, profunda e autoritária' },
    { value: 'shimmer', label: 'Shimmer', description: 'Voz feminina, leve e amigável' },
];

const MODEL_OPTIONS = [
    { value: 'tts-1', label: 'Standard', description: 'Mais rápido, boa qualidade' },
    { value: 'tts-1-hd', label: 'HD', description: 'Maior qualidade, mais lento' },
];

const CONTEXT_OPTIONS = [
    { value: 'general', label: 'Geral', description: 'Resumo genérico da conversa' },
    { value: 'medical', label: 'Médico', description: 'Focado em sintomas, diagnósticos e tratamentos' },
    { value: 'legal', label: 'Jurídico', description: 'Focado em termos legais, obrigações e prazos' },
    { value: 'technical', label: 'Técnico', description: 'Focado em especificações e decisões técnicas' },
];

export default function SummaryPreferencesTab() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [preferences, setPreferences] = useState<SummaryPreferences>({
        tts_voice: 'nova',
        tts_model: 'tts-1',
        tts_speed: 1.0,
        audio_format: 'mp3',
        llm_model: 'openai/gpt-4o-mini',
        context_type: 'general',
        custom_system_prompt: null,
        max_messages: 50,
    });
    const [useCustomPrompt, setUseCustomPrompt] = useState(false);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewPlaying, setPreviewPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const audioUrlRef = useRef<string | null>(null);

    useEffect(() => {
        loadPreferences();
        return () => {
            // Cleanup audio on unmount
            if (audioRef.current) {
                audioRef.current.pause();
            }
            if (audioUrlRef.current) {
                URL.revokeObjectURL(audioUrlRef.current);
            }
        };
    }, []);

    const loadPreferences = async () => {
        try {
            setLoading(true);
            const tokenResponse = await fetch('/api/auth/token');
            if (tokenResponse.ok) {
                const { token } = await tokenResponse.json();
                if (token) {
                    apiClient.setToken(token);
                }
            }

            const data = await apiClient.get<SummaryPreferences>('/api/user/summary-preferences');
            setPreferences(data);
            setUseCustomPrompt(!!data.custom_system_prompt);
        } catch (error) {
            console.error('Error loading preferences:', error);
            toast.error('Erro ao carregar preferências');
        } finally {
            setLoading(false);
        }
    };

    const savePreferences = async () => {
        try {
            setSaving(true);
            const tokenResponse = await fetch('/api/auth/token');
            if (tokenResponse.ok) {
                const { token } = await tokenResponse.json();
                if (token) {
                    apiClient.setToken(token);
                }
            }

            const dataToSave = {
                ...preferences,
                custom_system_prompt: useCustomPrompt ? preferences.custom_system_prompt : null,
            };

            await apiClient.put('/api/user/summary-preferences', dataToSave);
            toast.success('Preferências salvas com sucesso!');
        } catch (error) {
            console.error('Error saving preferences:', error);
            toast.error('Erro ao salvar preferências');
        } finally {
            setSaving(false);
        }
    };

    const playVoicePreview = async () => {
        try {
            // Stop any current playback
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
            if (audioUrlRef.current) {
                URL.revokeObjectURL(audioUrlRef.current);
                audioUrlRef.current = null;
            }

            setPreviewLoading(true);
            const tokenResponse = await fetch('/api/auth/token');
            if (tokenResponse.ok) {
                const { token } = await tokenResponse.json();
                if (token) {
                    apiClient.setToken(token);
                }
            }

            // Get preview text
            const previewData = await apiClient.get<{ text: string }>('/api/user/summary-preferences/voice-preview-text');

            // Generate audio using OpenAI directly through a preview endpoint
            const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8001';
            const authToken = localStorage.getItem('auth_token');

            const response = await fetch(`${apiBaseUrl}/api/user/summary-preferences/preview`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    text: previewData.text,
                    voice: preferences.tts_voice,
                    model: preferences.tts_model,
                    speed: preferences.tts_speed,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to generate preview');
            }

            const result = await response.json();

            if (result.audio) {
                const audioBlob = new Blob(
                    [Uint8Array.from(atob(result.audio), c => c.charCodeAt(0))],
                    { type: 'audio/mp3' }
                );
                const audioUrl = URL.createObjectURL(audioBlob);
                audioUrlRef.current = audioUrl;

                const audio = new Audio(audioUrl);
                audioRef.current = audio;

                audio.addEventListener('ended', () => {
                    setPreviewPlaying(false);
                });

                audio.play();
                setPreviewPlaying(true);
            }
        } catch (error) {
            console.error('Error playing preview:', error);
            toast.error('Erro ao gerar preview de voz');
        } finally {
            setPreviewLoading(false);
        }
    };

    const stopPreview = () => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            setPreviewPlaying(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-zinc-900 dark:border-zinc-600 dark:border-t-white"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-zinc-950 dark:text-white mb-2">
                    Resumo em Áudio
                </h1>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Configure como os resumos das suas conversas são gerados e narrados
                </p>
            </div>

            {/* Voice Selection */}
            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6 space-y-4">
                <div className="flex items-center gap-2 mb-4">
                    <SpeakerWaveIcon className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                    <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
                        Configurações de Voz
                    </h2>
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                    {/* Voice */}
                    <div className="space-y-2">
                        <Label className="text-sm font-medium text-zinc-950 dark:text-white">
                            Voz
                        </Label>
                        <Select
                            value={preferences.tts_voice}
                            onValueChange={(value) => setPreferences({ ...preferences, tts_voice: value })}
                        >
                            <SelectTrigger className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {VOICE_OPTIONS.map((voice) => (
                                    <SelectItem key={voice.value} value={voice.value}>
                                        <div>
                                            <div className="font-medium">{voice.label}</div>
                                            <div className="text-xs text-zinc-500">{voice.description}</div>
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Model Quality */}
                    <div className="space-y-2">
                        <Label className="text-sm font-medium text-zinc-950 dark:text-white">
                            Qualidade
                        </Label>
                        <Select
                            value={preferences.tts_model}
                            onValueChange={(value) => setPreferences({ ...preferences, tts_model: value })}
                        >
                            <SelectTrigger className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {MODEL_OPTIONS.map((model) => (
                                    <SelectItem key={model.value} value={model.value}>
                                        <div>
                                            <div className="font-medium">{model.label}</div>
                                            <div className="text-xs text-zinc-500">{model.description}</div>
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Speed Slider */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <Label className="text-sm font-medium text-zinc-950 dark:text-white">
                            Velocidade da Fala
                        </Label>
                        <span className="text-sm text-zinc-600 dark:text-zinc-400">
                            {preferences.tts_speed.toFixed(2)}x
                        </span>
                    </div>
                    <Slider
                        value={[preferences.tts_speed]}
                        onValueChange={(value) => setPreferences({ ...preferences, tts_speed: value[0] })}
                        min={0.25}
                        max={4.0}
                        step={0.05}
                        className="w-full"
                    />
                    <div className="flex justify-between text-xs text-zinc-500">
                        <span>0.25x (Lento)</span>
                        <span>1.0x (Normal)</span>
                        <span>4.0x (Rápido)</span>
                    </div>
                </div>

                {/* Preview Button */}
                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        onClick={previewPlaying ? stopPreview : playVoicePreview}
                        disabled={previewLoading}
                        className="flex items-center gap-2"
                    >
                        {previewLoading ? (
                            <>
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent"></div>
                                Gerando...
                            </>
                        ) : previewPlaying ? (
                            <>
                                <StopIcon className="h-4 w-4" />
                                Parar Preview
                            </>
                        ) : (
                            <>
                                <PlayIcon className="h-4 w-4" />
                                Ouvir Preview
                            </>
                        )}
                    </Button>
                    <span className="text-xs text-zinc-500">
                        Ouça um exemplo com as configurações atuais
                    </span>
                </div>
            </div>

            {/* Context Configuration */}
            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6 space-y-4">
                <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
                    Contexto do Resumo
                </h2>

                <div className="space-y-2">
                    <Label className="text-sm font-medium text-zinc-950 dark:text-white">
                        Tipo de Contexto
                    </Label>
                    <Select
                        value={preferences.context_type}
                        onValueChange={(value) => setPreferences({ ...preferences, context_type: value })}
                    >
                        <SelectTrigger className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {CONTEXT_OPTIONS.map((context) => (
                                <SelectItem key={context.value} value={context.value}>
                                    <div>
                                        <div className="font-medium">{context.label}</div>
                                        <div className="text-xs text-zinc-500">{context.description}</div>
                                    </div>
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <p className="text-xs text-zinc-500">
                        O contexto define como o resumo será estruturado e quais pontos serão priorizados
                    </p>
                </div>

                {/* Custom Prompt Toggle */}
                <div className="space-y-2">
                    <div className="flex items-center gap-3">
                        <input
                            type="checkbox"
                            id="useCustomPrompt"
                            checked={useCustomPrompt}
                            onChange={(e) => setUseCustomPrompt(e.target.checked)}
                            className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                        <Label htmlFor="useCustomPrompt" className="text-sm font-medium text-zinc-950 dark:text-white cursor-pointer">
                            Usar prompt personalizado
                        </Label>
                    </div>
                    <p className="text-xs text-zinc-500 ml-7">
                        Substitui o contexto padrão por um prompt customizado
                    </p>
                </div>

                {useCustomPrompt && (
                    <div className="space-y-2">
                        <Label className="text-sm font-medium text-zinc-950 dark:text-white">
                            Prompt Personalizado
                        </Label>
                        <textarea
                            value={preferences.custom_system_prompt || ''}
                            onChange={(e) => setPreferences({ ...preferences, custom_system_prompt: e.target.value })}
                            placeholder="Ex: Você é um assistente especializado em análise de entrevistas. Gere um resumo focando nos pontos principais discutidos..."
                            rows={4}
                            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
                        />
                    </div>
                )}
            </div>

            {/* Advanced Settings */}
            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6 space-y-4">
                <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
                    Configurações Avançadas
                </h2>

                <div className="grid gap-6 sm:grid-cols-2">
                    {/* Max Messages */}
                    <div className="space-y-2">
                        <Label className="text-sm font-medium text-zinc-950 dark:text-white">
                            Máximo de Mensagens
                        </Label>
                        <Input
                            type="number"
                            min={5}
                            max={100}
                            value={preferences.max_messages}
                            onChange={(e) => setPreferences({ ...preferences, max_messages: parseInt(e.target.value) || 50 })}
                            className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700"
                        />
                        <p className="text-xs text-zinc-500">
                            Número máximo de mensagens incluídas no resumo (5-100)
                        </p>
                    </div>
                </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end border-t border-zinc-200 dark:border-zinc-800 pt-6">
                <Button
                    onClick={savePreferences}
                    disabled={saving}
                    className="bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                    {saving ? 'Salvando...' : 'Salvar Preferências'}
                </Button>
            </div>
        </div>
    );
}
