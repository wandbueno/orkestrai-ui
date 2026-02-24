'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import {
    ChatBubbleLeftRightIcon,
    CheckCircleIcon,
    ArrowTopRightOnSquareIcon,
    MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

interface Connector {
    id: string;
    name: string;
    provider: string;
    description: string;
    icon?: any;
    iconPath?: string;
    color: string;
    connected: boolean;
    loading: boolean;
}

interface ConnectAppsModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function ConnectAppsModal({ open, onOpenChange }: ConnectAppsModalProps) {
    const [connectors, setConnectors] = useState<Connector[]>([
        {
            id: 'google_calendar',
            name: 'Google Calendar',
            provider: 'google_calendar',
            description: 'Gerencie eventos e calendários do Google diretamente pelos seus agentes.',
            iconPath: '/img/google_calendar_logo.svg',
            color: 'text-blue-500',
            connected: false,
            loading: true,
        },
        {
            id: 'google_drive',
            name: 'Google Drive',
            provider: 'google_drive',
            description: 'Acesse seus arquivos, pesquise instantaneamente e gerencie documentos no Google Drive.',
            iconPath: '/img/logo-drive-google.svg',
            color: 'text-green-600',
            connected: false,
            loading: true,
        },
        {
            id: 'microsoft_teams',
            name: 'Microsoft Teams',
            provider: 'microsoft_teams',
            description: 'Integre com chats, reuniões e calendário do Microsoft Teams e Outlook.',
            icon: ChatBubbleLeftRightIcon,
            color: 'text-indigo-600',
            connected: false,
            loading: true,
        },
        {
            id: 'github',
            name: 'GitHub',
            provider: 'github',
            description: 'Execute ações no GitHub como criar PRs, commits, push e gerenciar issues diretamente pelos seus agentes.',
            iconPath: '/img/github.svg',
            color: 'text-gray-900 dark:text-gray-100',
            connected: false,
            loading: true,
        }
    ]);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (open) {
            fetchConnectionsStatus();
        }
    }, [open]);

    const fetchConnectionsStatus = async () => {
        try {
            const tokenResponse = await fetch('/api/auth/token');
            if (tokenResponse.ok) {
                const { token } = await tokenResponse.json();
                if (token) {
                    apiClient.setToken(token);
                }
            }

            const updatedConnectors = await Promise.all(
                connectors.map(async (connector) => {
                    try {
                        const status = await apiClient.get<{ connected: boolean }>(`/api/mcp/status/${connector.provider}`);
                        return { ...connector, connected: status.connected, loading: false };
                    } catch (error) {
                        return { ...connector, connected: false, loading: false };
                    }
                })
            );
            setConnectors(updatedConnectors);
        } catch (error) {
            console.error('Error fetching connections status:', error);
            setConnectors(connectors.map(c => ({ ...c, loading: false })));
        }
    };

    const handleConnect = async (provider: string) => {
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
                        const authUrl = response.authorization_url || response.authorizationUrl;
                        if (process.env.NODE_ENV === 'development') console.log(`Redirecting to GitHub OAuth: ${authUrl}`);
                        window.location.href = authUrl;
                    } else {
                        console.error('Invalid response from OAuth endpoint:', response);
                        toast.error('Não foi possível obter a URL de autorização.');
                    }
                } catch (error: any) {
                    console.error('Error getting OAuth URL:', error);
                    // If JSON request fails, the endpoint might redirect directly
                    // In that case, construct the URL manually
                    const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8001';
                    if (process.env.NODE_ENV === 'development') console.warn(`Falling back to direct redirect: ${apiBaseUrl}${authPath}`);
                    window.location.href = `${apiBaseUrl}${authPath}`;
                }
            }
        } catch (error: any) {
            console.error('Error connecting:', error);
            toast.error(error.message || 'Erro ao iniciar conexão. Tente novamente.');
        }
    };

    const handleDisconnect = async (provider: string, name: string) => {
        try {
            const tokenResponse = await fetch('/api/auth/token');
            if (tokenResponse.ok) {
                const { token } = await tokenResponse.json();
                if (token) {
                    apiClient.setToken(token);
                }
            }

            await apiClient.delete(`/api/mcp/disconnect/${provider}`);
            toast.success(`${name} desconectado com sucesso.`);
            fetchConnectionsStatus();
        } catch (error) {
            toast.error('Erro ao desconectar. Tente novamente.');
        }
    };

    // Filter connectors based on search query
    const filteredConnectors = connectors.filter(connector => {
        const query = searchQuery.toLowerCase();
        return (
            connector.name.toLowerCase().includes(query) ||
            connector.description.toLowerCase().includes(query) ||
            connector.provider.toLowerCase().includes(query)
        );
    });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
                <DialogHeader className="border-b-0 pb-0 mb-0 space-y-0">
                    <DialogTitle className="text-xl font-semibold text-zinc-950 dark:text-white pb-0 mb-0 border-b-0">
                        Conectar Aplicativos
                    </DialogTitle>
                    <DialogDescription className="text-sm text-zinc-600 dark:text-zinc-400 border-b-0 pb-0 mb-0 mt-1">
                        Conecte suas ferramentas externas para que seus agentes possam interagir com elas.
                    </DialogDescription>
                </DialogHeader>

                {/* Search Bar */}
                <div className="relative mt-4">
                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <Input
                        type="text"
                        placeholder="Pesquisar aplicativos..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
                    />
                </div>

                {/* Connectors List */}
                <div className="flex-1 overflow-y-auto mt-4 pr-2 -mr-2 space-y-3 custom-scrollbar">
                    {filteredConnectors.length === 0 ? (
                        <div className="text-center py-8 text-sm text-zinc-500 dark:text-zinc-400">
                            Nenhum aplicativo encontrado
                        </div>
                    ) : (
                        filteredConnectors.map((connector) => {
                            const Icon = connector.icon;
                            return (
                                <div
                                    key={connector.id}
                                    className="group relative flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all"
                                >
                                    <div className={cn(
                                        "flex h-10 w-10 items-center justify-center rounded-lg bg-white dark:bg-zinc-800/50 group-hover:scale-110 transition-transform shrink-0 p-1.5",
                                        !connector.iconPath && connector.color
                                    )}>
                                        {connector.iconPath ? (
                                            <Image
                                                src={connector.iconPath}
                                                alt={connector.name}
                                                width={32}
                                                height={32}
                                                className="w-full h-full object-contain"
                                                unoptimized
                                                style={{ maxWidth: '100%', maxHeight: '100%' }}
                                            />
                                        ) : Icon ? (
                                            <Icon className="h-5 w-5" />
                                        ) : null}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                                                {connector.name}
                                            </h3>
                                            {connector.loading ? (
                                                <div className="h-2 w-2 rounded-full bg-zinc-300 animate-pulse" />
                                            ) : connector.connected ? (
                                                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-1.5 py-0.5 rounded">
                                                    <CheckCircleIcon className="h-3 w-3" />
                                                    Conectado
                                                </span>
                                            ) : (
                                                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
                                                    Desconectado
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 line-clamp-2">
                                            {connector.description}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0 shrink-0">
                                        {connector.connected ? (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleDisconnect(connector.provider, connector.name)}
                                                className="w-full sm:w-auto text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 border-red-100 dark:border-red-900/30 text-xs"
                                            >
                                                Desconectar
                                            </Button>
                                        ) : (
                                            <Button
                                                size="sm"
                                                onClick={() => handleConnect(connector.provider)}
                                                className="w-full sm:w-auto bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 dark:hover:text-white gap-2 text-xs"
                                            >
                                                Conectar
                                                <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
