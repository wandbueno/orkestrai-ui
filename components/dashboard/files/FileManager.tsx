'use client';

import { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import { 
  FolderIcon, 
  PlusIcon, 
  TrashIcon, 
  DocumentIcon,
  CloudArrowUpIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface Props {
  user: any | null | undefined;
  userDetails: { [x: string]: any } | null;
}

interface FileSearchStore {
  id: number;
  display_name: string;
  google_store_name: string;
  is_active: boolean;
  created_at: string;
  file_count: number;
}

interface FileSearchFile {
  id: number;
  store_id: number;
  display_name: string | null;
  google_file_name: string | null;
  file_type: string | null;
  size_bytes: number | null;
  status: string;
  error_message: string | null;
  created_at: string;
}

export default function FileManager(props: Props) {
  const [stores, setStores] = useState<FileSearchStore[]>([]);
  const [selectedStore, setSelectedStore] = useState<FileSearchStore | null>(null);
  const [files, setFiles] = useState<FileSearchFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [createStoreDialogOpen, setCreateStoreDialogOpen] = useState(false);
  const [newStoreName, setNewStoreName] = useState('');
  const [creatingStore, setCreatingStore] = useState(false);
  const [deletingStore, setDeletingStore] = useState<number | null>(null);
  const [deletingFile, setDeletingFile] = useState<number | null>(null);
  const [deleteStoreDialogOpen, setDeleteStoreDialogOpen] = useState(false);
  const [storeToDelete, setStoreToDelete] = useState<FileSearchStore | null>(null);
  const [deleteFileDialogOpen, setDeleteFileDialogOpen] = useState(false);
  const [fileToDelete, setFileToDelete] = useState<FileSearchFile | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadFileDialogOpen, setUploadFileDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileDisplayName, setFileDisplayName] = useState('');

  const loadStores = useCallback(async () => {
    if (!getToken()) return;

    try {
      setLoading(true);
      const response = await apiClient.get<FileSearchStore[]>('/api/file-search/stores');
      setStores(response || []);
    } catch (error: any) {
      console.error('Erro ao carregar stores:', error);
      toast.error('Erro ao carregar stores de arquivos');
      setStores([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFiles = useCallback(async (storeId: number) => {
    if (!getToken()) return;

    try {
      setLoadingFiles(true);
      const response = await apiClient.get<FileSearchFile[]>(`/api/file-search/stores/${storeId}/files`);
      setFiles(response || []);
    } catch (error: any) {
      console.error('Erro ao carregar arquivos:', error);
      toast.error('Erro ao carregar arquivos');
      setFiles([]);
    } finally {
      setLoadingFiles(false);
    }
  }, []);

  useEffect(() => {
    loadStores();
  }, [loadStores]);

  useEffect(() => {
    if (selectedStore) {
      loadFiles(selectedStore.id);
    } else {
      setFiles([]);
    }
  }, [selectedStore, loadFiles]);

  const handleCreateStore = async () => {
    if (!newStoreName.trim()) {
      toast.error('Nome do store é obrigatório');
      return;
    }

    try {
      setCreatingStore(true);
      await apiClient.post('/api/file-search/stores', {
        display_name: newStoreName.trim()
      });
      
      toast.success('Store criado com sucesso');
      setCreateStoreDialogOpen(false);
      setNewStoreName('');
      loadStores();
    } catch (error: any) {
      console.error('Erro ao criar store:', error);
      toast.error(error?.message || 'Erro ao criar store');
    } finally {
      setCreatingStore(false);
    }
  };

  const handleDeleteStoreClick = (store: FileSearchStore) => {
    setStoreToDelete(store);
    setDeleteStoreDialogOpen(true);
  };

  const handleDeleteStore = async () => {
    if (!storeToDelete) return;

    try {
      setDeletingStore(storeToDelete.id);
      await apiClient.delete(`/api/file-search/stores/${storeToDelete.id}`);
      
      toast.success('Store deletado com sucesso');
      if (selectedStore?.id === storeToDelete.id) {
        setSelectedStore(null);
      }
      loadStores();
      setDeleteStoreDialogOpen(false);
      setStoreToDelete(null);
    } catch (error: any) {
      console.error('Erro ao deletar store:', error);
      toast.error(error?.response?.data?.detail || error?.message || 'Erro ao deletar store');
    } finally {
      setDeletingStore(null);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setFileDisplayName(file.name);
    }
  };

  const handleUploadFile = async () => {
    if (!selectedStore || !selectedFile) {
      toast.error('Selecione um store e um arquivo');
      return;
    }

    try {
      setUploadingFile(true);
      
      const formData = new FormData();
      formData.append('file', selectedFile);
      if (fileDisplayName.trim()) {
        formData.append('display_name', fileDisplayName.trim());
      }

      await apiClient.postForm(`/api/file-search/stores/${selectedStore.id}/files`, formData);
      
      toast.success('Arquivo enviado com sucesso');
      setUploadFileDialogOpen(false);
      setSelectedFile(null);
      setFileDisplayName('');
      loadFiles(selectedStore.id);
    } catch (error: any) {
      console.error('Erro ao enviar arquivo:', error);
      const rawMessage = error?.response?.data?.detail || error?.message || error?.detail || '';
      const isGoogle500 = typeof rawMessage === 'string' && (
        rawMessage.includes('500') ||
        rawMessage.includes('Google API') ||
        rawMessage.includes('erro interno') ||
        rawMessage.includes('Internal error')
      );
      const errorMessage = isGoogle500
        ? 'Falha temporária no servidor de upload. Tente novamente em alguns minutos ou use um arquivo com nome mais simples (ex.: documento.pdf).'
        : (rawMessage || 'Erro ao enviar arquivo');
      toast.error(errorMessage);
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteFileClick = (file: FileSearchFile) => {
    setFileToDelete(file);
    setDeleteFileDialogOpen(true);
  };

  const handleDeleteFile = async () => {
    if (!selectedStore || !fileToDelete) return;

    try {
      setDeletingFile(fileToDelete.id);
      await apiClient.delete(`/api/file-search/stores/${selectedStore.id}/files/${fileToDelete.id}`);
      
      toast.success('Arquivo deletado com sucesso');
      loadFiles(selectedStore.id);
      setDeleteFileDialogOpen(false);
      setFileToDelete(null);
    } catch (error: any) {
      console.error('Erro ao deletar arquivo:', error);
      toast.error(error?.response?.data?.detail || error?.message || 'Erro ao deletar arquivo');
    } finally {
      setDeletingFile(null);
    }
  };

  const formatFileSize = (bytes: number | null): string => {
    if (!bytes) return 'N/A';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <DashboardLayout
      user={props.user}
      userDetails={props.userDetails}
      title="Gerenciamento de Arquivos"
      description="Gerencie seus stores e arquivos para RAG (File Search)"
    >
      <div className="w-full flex flex-col gap-4 md:gap-6 p-3 md:p-6 pb-6 md:pb-6">
        {/* Header */}
        <div className="flex flex-col gap-3 md:gap-4">
          <div className="flex items-center justify-between gap-2 md:gap-3">
            <div className="flex items-center gap-2 md:gap-3">
              <div className="flex h-10 w-10 md:h-12 md:w-12 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/20 flex-shrink-0">
                <FolderIcon className="h-5 w-5 md:h-6 md:w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-xl md:text-2xl font-bold text-zinc-950 dark:text-white">
                  Arquivos
                </h1>
                <p className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400">
                  Gerencie seus stores e arquivos para RAG (File Search)
                </p>
              </div>
            </div>
            <Button
              onClick={() => setCreateStoreDialogOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700 text-white"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              Novo Store
            </Button>
          </div>
        </div>

        {/* Stores List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-zinc-950 dark:border-white mx-auto mb-4"></div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Carregando stores...</p>
            </div>
          </div>
        ) : stores.length === 0 ? (
          <Card className="border-zinc-200 dark:border-zinc-800">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FolderIcon className="h-12 w-12 text-zinc-400 dark:text-zinc-600 mb-4" />
              <h3 className="text-lg font-semibold text-zinc-950 dark:text-white mb-2">
                Nenhum store encontrado
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 text-center max-w-md mb-4">
                Crie um store para começar a gerenciar seus arquivos para RAG.
              </p>
              <Button
                onClick={() => setCreateStoreDialogOpen(true)}
                className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700 text-white"
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Criar Primeiro Store
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stores.map((store) => (
              <Card
                key={store.id}
                className={`cursor-pointer transition-all duration-200 hover:border-zinc-400 dark:hover:border-zinc-600 ${
                  selectedStore?.id === store.id
                    ? 'border-blue-500 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-900/10'
                    : 'border-zinc-200 dark:border-zinc-800'
                }`}
                onClick={() => setSelectedStore(store)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base font-semibold text-zinc-950 dark:text-white truncate mb-1">
                        {store.display_name}
                      </CardTitle>
                      <CardDescription className="text-xs text-zinc-600 dark:text-zinc-400">
                        {store.file_count} arquivo{store.file_count !== 1 ? 's' : ''}
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteStoreClick(store);
                      }}
                      disabled={deletingStore === store.id}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      {deletingStore === store.id ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                      ) : (
                        <TrashIcon className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={store.is_active ? 'default' : 'secondary'}
                      className={store.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : ''}
                    >
                      {store.is_active ? 'Ativo' : 'Inativo'}
                    </Badge>
                    <span className="text-xs text-zinc-500 dark:text-zinc-500">
                      {formatDate(store.created_at)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Files List */}
        {selectedStore && (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
                  Arquivos - {selectedStore.display_name}
                </h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Gerencie os arquivos deste store
                </p>
              </div>
              <Button
                onClick={() => setUploadFileDialogOpen(true)}
                className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700 text-white"
                disabled={!selectedStore.is_active}
              >
                <CloudArrowUpIcon className="h-4 w-4 mr-2" />
                Upload Arquivo
              </Button>
            </div>

            {loadingFiles ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-950 dark:border-white mx-auto mb-2"></div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">Carregando arquivos...</p>
                </div>
              </div>
            ) : files.length === 0 ? (
              <Card className="border-zinc-200 dark:border-zinc-800">
                <CardContent className="flex flex-col items-center justify-center py-8">
                  <DocumentIcon className="h-10 w-10 text-zinc-400 dark:text-zinc-600 mb-3" />
                  <h3 className="text-base font-semibold text-zinc-950 dark:text-white mb-1">
                    Nenhum arquivo encontrado
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 text-center mb-4">
                    Faça upload de arquivos para usar com RAG.
                  </p>
                  <Button
                    onClick={() => setUploadFileDialogOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700 text-white"
                    disabled={!selectedStore.is_active}
                  >
                    <CloudArrowUpIcon className="h-4 w-4 mr-2" />
                    Upload Arquivo
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {files.map((file) => (
                  <Card
                    key={file.id}
                    className="border-zinc-200 dark:border-zinc-800"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-sm font-semibold text-zinc-950 dark:text-white truncate mb-1">
                            {file.display_name || 'Sem nome'}
                          </CardTitle>
                          <CardDescription className="text-xs text-zinc-600 dark:text-zinc-400">
                            {file.file_type || 'Tipo desconhecido'} • {formatFileSize(file.size_bytes)}
                          </CardDescription>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteFileClick(file)}
                          disabled={deletingFile === file.id}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          {deletingFile === file.id ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                          ) : (
                            <TrashIcon className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-2 mb-2">
                        {file.status === 'completed' ? (
                          <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                          <CheckCircleIcon className="h-3 w-3 mr-1" />
                          Processado
                          </Badge>
                        ) : file.status === 'error' ? (
                          <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                          <ExclamationCircleIcon className="h-3 w-3 mr-1" />
                          Erro
                          </Badge>
                        ) : (
                          <Badge className="bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
                            Processando...
                          </Badge>
                        )}
                      </div>
                      {file.error_message && (
                        <p className="text-xs text-red-600 dark:text-red-400 mb-2">
                          {file.error_message}
                        </p>
                      )}
                      <p className="text-xs text-zinc-500 dark:text-zinc-500">
                        {formatDate(file.created_at)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Create Store Dialog */}
        <Dialog open={createStoreDialogOpen} onOpenChange={setCreateStoreDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Novo Store</DialogTitle>
              <DialogDescription>
                Crie um novo store para organizar seus arquivos para RAG.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="store-name">Nome do Store</Label>
                <Input
                  id="store-name"
                  value={newStoreName}
                  onChange={(e) => setNewStoreName(e.target.value)}
                  placeholder="Ex: Documentos da Empresa"
                  className="mt-2"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleCreateStore();
                    }
                  }}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setCreateStoreDialogOpen(false);
                  setNewStoreName('');
                }}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleCreateStore}
                disabled={creatingStore || !newStoreName.trim()}
                className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700 text-white"
              >
                {creatingStore ? 'Criando...' : 'Criar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Upload File Dialog - usa o mesmo Dialog padronizado */}
        <Dialog open={uploadFileDialogOpen} onOpenChange={(open) => {
          if (open === false && uploadingFile) return;
          setUploadFileDialogOpen(open);
          if (!open) {
            setSelectedFile(null);
            setFileDisplayName('');
          }
        }}>
          <DialogContent className="sm:max-w-md">
            <div className="flex items-start justify-between p-0 border-b border-zinc-200 dark:border-zinc-800 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950/50 flex items-center justify-center flex-shrink-0">
                  <CloudArrowUpIcon className="w-5 h-5 text-purple-600 dark:text-purple-400" strokeWidth={2} />
                </div>
                <div>
                  <DialogTitle className="text-lg font-semibold text-zinc-900 dark:text-white">
                    Upload de Arquivo
                  </DialogTitle>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Arquivos para uso em RAG
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                O arquivo será enviado para o store <strong className="text-zinc-900 dark:text-white">&quot;{selectedStore?.display_name}&quot;</strong> e ficará disponível para os agentes usarem em busca em arquivos (RAG).
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-500">
                Formatos aceitos: PDF, texto (TXT, MD, HTML, CSV), JSON, XML e arquivos de código. Tamanho máximo: <strong>100 MB</strong>.
              </p>

              <label
                htmlFor="upload-file-input"
                className="group flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-xl p-6 cursor-pointer transition border-zinc-200 dark:border-zinc-700 hover:border-purple-400 dark:hover:border-purple-500 hover:bg-purple-50 dark:hover:bg-purple-950/20 min-h-[7rem]"
              >
                <input
                  id="upload-file-input"
                  type="file"
                  className="hidden"
                  onChange={handleFileSelect}
                  accept=".pdf,.txt,.md,.rtf,.html,.csv,.json,.xml,.py,.js,.ts,.css,.sql,.java,.c,.cpp,.php"
                />
                {selectedFile ? (
                  <>
                    <CheckCircleIcon className="w-8 h-8 text-green-500 dark:text-green-400" strokeWidth={2} />
                    <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300 text-center break-all px-2">
                      {selectedFile.name}
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </>
                ) : (
                  <>
                    <CloudArrowUpIcon className="w-8 h-8 text-zinc-400 group-hover:text-purple-500 dark:group-hover:text-purple-400" strokeWidth={2} />
                    <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Escolher arquivo
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      Nenhum arquivo escolhido
                    </span>
                  </>
                )}
              </label>

              <div>
                <label htmlFor="upload-display-name" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Nome de exibição (opcional)
                </label>
                <input
                  id="upload-display-name"
                  type="text"
                  value={fileDisplayName}
                  onChange={(e) => setFileDisplayName(e.target.value)}
                  placeholder="Deixe em branco para usar o nome do arquivo"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 dark:focus:ring-purple-500 dark:focus:border-purple-500"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                onClick={() => {
                  setUploadFileDialogOpen(false);
                  setSelectedFile(null);
                  setFileDisplayName('');
                }}
                disabled={uploadingFile}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleUploadFile}
                disabled={uploadingFile || !selectedFile}
                className="bg-purple-600 hover:bg-purple-700 dark:bg-purple-600 dark:hover:bg-purple-700 text-white"
              >
                {uploadingFile ? 'Enviando...' : 'Enviar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Store Confirmation Dialog */}
        <AlertDialog open={deleteStoreDialogOpen} onOpenChange={setDeleteStoreDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja deletar o store <strong>&quot;{storeToDelete?.display_name}&quot;</strong>?
                <br />
                <br />
                Esta ação não pode ser desfeita. Todos os arquivos neste store serão removidos permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deletingStore !== null}>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteStore}
                disabled={deletingStore !== null}
                className="bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700 text-white"
              >
                {deletingStore !== null ? 'Deletando...' : 'Deletar'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete File Confirmation Dialog */}
        <AlertDialog open={deleteFileDialogOpen} onOpenChange={setDeleteFileDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja deletar o arquivo <strong>&quot;{fileToDelete?.display_name || 'Sem nome'}&quot;</strong>?
                <br />
                <br />
                Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deletingFile !== null}>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteFile}
                disabled={deletingFile !== null}
                className="bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700 text-white"
              >
                {deletingFile !== null ? 'Deletando...' : 'Deletar'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
