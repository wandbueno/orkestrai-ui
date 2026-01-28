'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { PlayIcon, PauseIcon, StopIcon, SpeakerWaveIcon, XMarkIcon } from '@heroicons/react/24/solid';
import { Button } from '@/components/ui/button';

interface AudioSummaryPlayerProps {
    audioBase64: string | null;
    isLoading?: boolean;
    onGenerate?: () => void;
    onClose?: () => void;
}

export default function AudioSummaryPlayer({
    audioBase64,
    isLoading = false,
    onGenerate,
    onClose
}: AudioSummaryPlayerProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const animationRef = useRef<number | null>(null);
    const audioUrlRef = useRef<string | null>(null);

    // Create audio element from base64
    useEffect(() => {
        if (!audioBase64) {
            // Cleanup previous audio if any
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.src = '';
            }
            if (audioUrlRef.current) {
                URL.revokeObjectURL(audioUrlRef.current);
                audioUrlRef.current = null;
            }
            setIsPlaying(false);
            setProgress(0);
            setCurrentTime(0);
            setDuration(0);
            return;
        }

        const audioBlob = new Blob(
            [Uint8Array.from(atob(audioBase64), c => c.charCodeAt(0))],
            { type: 'audio/mp3' }
        );
        const audioUrl = URL.createObjectURL(audioBlob);
        audioUrlRef.current = audioUrl;
        const audio = new Audio(audioUrl);
        audioRef.current = audio;

        audio.addEventListener('loadedmetadata', () => {
            setDuration(audio.duration);
        });

        audio.addEventListener('ended', () => {
            setIsPlaying(false);
            setProgress(0);
            setCurrentTime(0);
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        });

        // Auto-play on mount
        audio.play().then(() => {
            setIsPlaying(true);
        }).catch(console.error);

        return () => {
            audio.pause();
            audio.src = '';
            if (audioUrlRef.current) {
                URL.revokeObjectURL(audioUrlRef.current);
            }
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [audioBase64]);

    // Update progress during playback
    const updateProgress = useCallback(() => {
        if (audioRef.current) {
            const audio = audioRef.current;
            setCurrentTime(audio.currentTime);
            setProgress((audio.currentTime / audio.duration) * 100);
            if (isPlaying) {
                animationRef.current = requestAnimationFrame(updateProgress);
            }
        }
    }, [isPlaying]);

    useEffect(() => {
        if (isPlaying) {
            animationRef.current = requestAnimationFrame(updateProgress);
        } else if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
        }
        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [isPlaying, updateProgress]);

    const togglePlay = () => {
        if (audioRef.current) {
            if (isPlaying) {
                audioRef.current.pause();
                setIsPlaying(false);
            } else {
                audioRef.current.play();
                setIsPlaying(true);
            }
        }
    };

    const handleStop = () => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            setIsPlaying(false);
            setProgress(0);
            setCurrentTime(0);
            // Don't call onClose - just stop playback, keep audio available
        }
    };

    const handleDismiss = () => {
        handleStop();
        onClose?.();
    };

    const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
        if (audioRef.current && audioBase64) {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const percentage = x / rect.width;
            audioRef.current.currentTime = percentage * audioRef.current.duration;
            setProgress(percentage * 100);
            setCurrentTime(audioRef.current.currentTime);
        }
    };

    const formatTime = (time: number) => {
        if (!isFinite(time) || time === 0) return '0:00';
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    // If no audio and not loading, show generate button
    if (!audioBase64 && !isLoading) {
        return (
            <Button
                variant="outline"
                size="sm"
                onClick={onGenerate}
                className="bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
            >
                <SpeakerWaveIcon className="h-3.5 w-3.5 mr-2" />
                Gerar resumo em áudio
            </Button>
        );
    }

    // If loading, show loading button
    if (isLoading) {
        return (
            <Button
                variant="outline"
                size="sm"
                disabled
                className="bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
            >
                <div className="h-3.5 w-3.5 mr-2 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent"></div>
                Gerando resumo...
            </Button>
        );
    }

    // Audio player
    return (
        <div className="flex items-center gap-2 px-3 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
            {/* Play/Pause Button - Left side */}
            <button
                onClick={togglePlay}
                className="w-7 h-7 rounded-full bg-zinc-900 dark:bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                title={isPlaying ? 'Pausar' : 'Reproduzir'}
            >
                {isPlaying ? (
                    <PauseIcon className="w-3.5 h-3.5 text-white dark:text-zinc-900" />
                ) : (
                    <PlayIcon className="w-3.5 h-3.5 text-white dark:text-zinc-900 ml-0.5" />
                )}
            </button>

            {/* Progress Bar - Center */}
            <div className="flex-1 flex items-center gap-2 min-w-0">
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 w-9 text-right">
                    {formatTime(currentTime)}
                </span>

                <div
                    className="flex-1 h-1.5 bg-zinc-300 dark:bg-zinc-600 rounded-full cursor-pointer overflow-hidden min-w-[60px]"
                    onClick={handleSeek}
                >
                    <div
                        className="h-full bg-zinc-700 dark:bg-zinc-300 rounded-full transition-all duration-100"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 w-9">
                    {formatTime(duration)}
                </span>
            </div>

            {/* Stop Button - Right side, resets to beginning */}
            <button
                onClick={handleStop}
                className="w-7 h-7 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors"
                title="Parar e voltar ao início"
            >
                <StopIcon className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-300" />
            </button>

            {/* Dismiss Button - Far right, removes the audio completely */}
            <button
                onClick={handleDismiss}
                className="w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors"
                title="Fechar player"
            >
                <XMarkIcon className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
            </button>
        </div>
    );

}
