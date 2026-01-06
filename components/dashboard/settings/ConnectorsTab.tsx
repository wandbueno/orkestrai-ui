'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import {
    HiOutlineCalendar,
    HiOutlineChatBubbleLeftRight,
    HiOutlineCheckCircle,
    HiOutlineExclamationCircle,
    HiOutlineArrowTopRightOnSquare
} from 'react-icons/hi2';
import { SiGooglecalendar } from 'react-icons/si';
import { cn } from '@/lib/utils';

interface Connector {
    id: string;
    name: string;
    provider: string;
    description: string;
    icon: any;
    color: string;
    connected: boolean;
    loading: boolean;
}

export default function ConnectorsTab() {
    const [connectors, setConnectors] = useState<Connector[]>([
        {
            id: 'google_calendar',
            name: 'Google Calendar',
            provider: 'google_calendar',
            description: 'Gerencie eventos e calendários do Google diretamente pelos seus agentes.',
            icon: SiGooglecalendar,
            color: 'text-blue-500',
            connected: false,
            loading: true,
        },
        {
            id: 'microsoft_teams',
            name: 'Microsoft Teams',
            provider: 'microsoft_teams',
            description: 'Integre com chats, reuniões e calendário do Microsoft Teams e Outlook.',
            icon: HiOutlineChatBubbleLeftRight,
            color: 'text-indigo-600',
            connected: false,
            loading: true,
        }
    ]);

    useEffect(() => {
        fetchConnectionsStatus();
    }, []);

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
            } else if (provider === 'microsoft_teams') {
                authPath = '/api/oauth/microsoft/login';
            }

            if (authPath) {
                // Fetch the authorization URL using the authenticated apiClient
                // This ensures the Bearer token is sent in the headers
                const response = await apiClient.get<{ authorization_url: string }>(authPath);

                if (response && response.authorization_url) {
                    // Redirect to the authorization URL returned by the backend
                    window.location.href = response.authorization_url;
                } else {
                    toast.error('Não foi possível obter a URL de autorização.');
                }
            }
        } catch (error: any) {
            console.error('Error connecting:', error);
            toast.error(error.message || 'Erro ao iniciar conexão. Tente novamente.');
        }
    };

    const handleDisconnect = async (provider: string) => {
        if (!confirm(`Tem certeza que deseja desconectar o ${provider}?`)) return;

        try {
            const tokenResponse = await fetch('/api/auth/token');
            if (tokenResponse.ok) {
                const { token } = await tokenResponse.json();
                if (token) {
                    apiClient.setToken(token);
                }
            }

            await apiClient.delete(`/api/mcp/disconnect/${provider}`);
            toast.success(`${provider} desconectado com sucesso.`);
            fetchConnectionsStatus();
        } catch (error) {
            toast.error('Erro ao desconectar. Tente novamente.');
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-zinc-950 dark:text-white mb-2">
                    Conectores
                </h1>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Conecte suas ferramentas externas para que seus agentes possam interagir com elas.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-zinc-200 dark:border-zinc-800 pt-6">
                {connectors.map((connector) => {
                    const Icon = connector.icon;
                    return (
                        <div
                            key={connector.id}
                            className="group relative flex flex-col sm:flex-row items-start sm:items-center gap-4 p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all"
                        >
                            <div className={cn(
                                "flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-50 dark:bg-zinc-800/50 group-hover:scale-110 transition-transform",
                                connector.color
                            )}>
                                <Icon className="h-6 w-6" />
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
                                        {connector.name}
                                    </h3>
                                    {connector.loading ? (
                                        <div className="h-2 w-2 rounded-full bg-zinc-300 animate-pulse" />
                                    ) : connector.connected ? (
                                        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-1.5 py-0.5 rounded">
                                            <HiOutlineCheckCircle className="h-3 w-3" />
                                            Conectado
                                        </span>
                                    ) : (
                                        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
                                            Desconectado
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 line-clamp-2">
                                    {connector.description}
                                </p>
                            </div>

                            <div className="flex items-center gap-2 w-full sm:w-auto mt-4 sm:mt-0">
                                {connector.connected ? (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleDisconnect(connector.provider)}
                                        className="w-full sm:w-auto text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 border-red-100 dark:border-red-900/30"
                                    >
                                        Desconectar
                                    </Button>
                                ) : (
                                    <Button
                                        size="sm"
                                        onClick={() => handleConnect(connector.provider)}
                                        className="w-full sm:w-auto bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 gap-2"
                                    >
                                        Conectar
                                        <HiOutlineArrowTopRightOnSquare className="h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="rounded-lg bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/20 p-4">
                <div className="flex gap-3">
                    <HiOutlineExclamationCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                    <div className="space-y-1">
                        <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-300">
                            Segurança e Privacidade
                        </h4>
                        <p className="text-xs text-blue-800/80 dark:text-blue-400/80 leading-relaxed">
                            Suas credenciais são criptografadas e armazenadas com segurança.
                            O Orkestrai acessa apenas as informações necessárias para que seus agentes executem as tarefas solicitadas.
                            Você pode revogar o acesso a qualquer momento.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
