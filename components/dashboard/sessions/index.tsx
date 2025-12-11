'use client';

import DashboardLayout from '@/components/layout';
import { apiClient, SessionInfo, ConversationHistory } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  HiOutlineChatBubbleLeftRight,
  HiOutlineTrash,
  HiOutlineClock,
  HiOutlineSparkles,
  HiChevronRight,
} from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Props {
  user: any | null | undefined;
  userDetails: { [x: string]: any } | null;
}

interface SessionWithInfo extends SessionInfo {
  preview?: string; // Preview of last message
  title?: string; // Generated title from first message
}

export default function SessionsList(props: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sessions, setSessions] = useState<SessionWithInfo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Load sessions on mount
  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    if (!getToken()) {
      setError('Por favor, faça login para ver suas sessões.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Get list of session IDs
      const sessionIds: string[] = await apiClient.get('/api/conversations/sessions');

      if (!sessionIds || sessionIds.length === 0) {
        setSessions([]);
        setLoading(false);
        return;
      }

      // Fetch info for each session
      const sessionsWithInfo: SessionWithInfo[] = await Promise.all(
        sessionIds.map(async (sessionId) => {
          try {
            // Get session info
            const info: SessionInfo = await apiClient.get(
              `/api/conversations/sessions/${sessionId}/info`
            );

            // Get last few messages for preview
            const history: ConversationHistory = await apiClient.get(
              `/api/conversations/sessions/${sessionId}?limit=5`
            );

            // Get title from info (backend should provide it from first message)
            let title = info.title;
            
            // If no title, try to get from first user message
            if (!title || title.trim() === '') {
              const firstUserMessage = history.messages.find((m) => m.role === 'user');
              if (firstUserMessage?.content) {
                title = firstUserMessage.content.trim().substring(0, 50);
              }
            }
            
            // Fallback only if truly no title
            if (!title || title.trim() === '') {
              title = 'Nova conversa';
            }

            // Get preview from last message
            const lastMessage = history.messages[history.messages.length - 1];
            const preview = lastMessage?.content?.substring(0, 100) || '';

            return {
              ...info,
              preview,
              title: title.length > 50 ? title + '...' : title,
            };
          } catch (err) {
            return {
              session_id: sessionId,
              message_count: 0,
              preview: '',
              title: 'Sessão',
            };
          }
        })
      );

      // Sort by last activity (most recent first)
      sessionsWithInfo.sort((a, b) => {
        const dateA = a.last_activity ? new Date(a.last_activity).getTime() : 0;
        const dateB = b.last_activity ? new Date(b.last_activity).getTime() : 0;
        return dateB - dateA;
      });

      setSessions(sessionsWithInfo);
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar sessões. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleSessionClick = (sessionId: string) => {
    // Navigate to chat with session ID
    router.push(`/dashboard/ai-chat?session=${sessionId}`);
  };

  const handleDeleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering session click

    if (!confirm('Tem certeza que deseja excluir esta sessão?')) {
      return;
    }

    try {
      await apiClient.delete(`/api/conversations/sessions/${sessionId}`);
      // Reload sessions
      loadSessions();
    } catch (err: any) {
      alert(err.message || 'Erro ao excluir sessão.');
    }
  };

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'Data desconhecida';
    try {
      return formatDistanceToNow(new Date(dateString), {
        addSuffix: true,
        locale: ptBR,
      });
    } catch {
      return 'Data desconhecida';
    }
  };

  return (
    <DashboardLayout
      user={props.user}
      userDetails={props.userDetails}
      title="Chats"
      description="Gerencie suas conversas"
    >
      <div className="mx-auto max-w-4xl px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-zinc-950 dark:text-white">
              Chats
            </h1>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              {sessions.length > 0
                ? `${sessions.length} sessão${sessions.length !== 1 ? 'ões' : ''} encontrada${sessions.length !== 1 ? 's' : ''}`
                : 'Nenhuma sessão encontrada'}
            </p>
          </div>
          <Button
            onClick={loadSessions}
            variant="outline"
            className="flex items-center gap-2"
          >
            <HiOutlineSparkles className="h-4 w-4" />
            Atualizar
          </Button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-zinc-950 dark:border-zinc-700 dark:border-t-white"></div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Carregando sessões...
            </p>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
            <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && sessions.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
              <HiOutlineChatBubbleLeftRight className="h-8 w-8 text-zinc-400 dark:text-zinc-500" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-zinc-950 dark:text-white">
              Nenhuma sessão encontrada
            </h3>
            <p className="mb-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
              Comece uma nova conversa no AI Chat para criar sua primeira sessão.
            </p>
            <Button
              onClick={() => router.push('/dashboard/ai-chat')}
              className="flex items-center gap-2"
            >
              <HiOutlineSparkles className="h-4 w-4" />
              Ir para orkestrAI
            </Button>
          </div>
        )}

        {/* Sessions List */}
        {!loading && !error && sessions.length > 0 && (
          <div className="space-y-3">
            {sessions.map((session) => (
              <div
                key={session.session_id}
                onClick={() => handleSessionClick(session.session_id)}
                className="group cursor-pointer rounded-lg border border-zinc-200 bg-white p-4 transition-all hover:border-zinc-950 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-white"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Title */}
                    <div className="mb-2 flex items-center gap-2">
                      <HiOutlineChatBubbleLeftRight className="h-5 w-5 shrink-0 text-zinc-500 dark:text-zinc-400" />
                      <h3 className="truncate font-semibold text-zinc-950 dark:text-white">
                        {session.title || 'Nova conversa'}
                      </h3>
                    </div>

                    {/* Preview */}
                    {session.preview && (
                      <p className="mb-2 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                        {session.preview}
                      </p>
                    )}

                    {/* Metadata */}
                    <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
                      <div className="flex items-center gap-1">
                        <HiOutlineClock className="h-3 w-3" />
                        <span>{formatDate(session.last_activity)}</span>
                      </div>
                      <span>
                        {session.message_count} mensagem
                        {session.message_count !== 1 ? 'ens' : ''}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={(e) => handleDeleteSession(session.session_id, e)}
                      className="rounded-lg p-2 text-zinc-400 opacity-0 transition-all hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 dark:hover:bg-red-900/20"
                      title="Excluir sessão"
                    >
                      <HiOutlineTrash className="h-4 w-4" />
                    </button>
                    <HiChevronRight className="h-5 w-5 text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

