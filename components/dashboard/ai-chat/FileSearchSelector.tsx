'use client';

import { useState, useEffect, useRef, useContext } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { apiClient } from '@/lib/apiClient';
import { FolderIcon, DocumentIcon, CheckCircleIcon, XMarkIcon, CloudArrowUpIcon } from '@heroicons/react/24/outline';
import { toast } from 'sonner';
import { OpenContext } from '@/contexts/layout';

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

interface FileSearchSelectorProps {
  selectedStoreIds: number[];
  selectedFileIds: number[];
  onStoreSelectionChange: (storeIds: number[]) => void;
  onFileSelectionChange: (fileIds: number[]) => void;
  enabled: boolean;
}

export default function FileSearchSelector({
  selectedStoreIds,
  selectedFileIds,
  onStoreSelectionChange,
  onFileSelectionChange,
  enabled,
}: FileSearchSelectorProps) {
  const { setOpen: setSidebarOpen } = useContext(OpenContext) || { setOpen: () => {} };
  const [stores, setStores] = useState<FileSearchStore[]>([]);
  const [filesByStore, setFilesByStore] = useState<Record<number, FileSearchFile[]>>({});
  const [loading, setLoading] = useState(false);
  const [expandedStores, setExpandedStores] = useState<Set<number>>(new Set());
  const [dialogOpen, setDialogOpen] = useState(false);

  // Upload state
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadStoreId, setUploadStoreId] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileDisplayName, setFileDisplayName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load stores when component mounts and is enabled
  useEffect(() => {
    if (enabled) {
      loadStores();
    }
  }, [enabled]);

  // Reload stores when dialog opens to get latest data
  useEffect(() => {
    if (enabled && dialogOpen) {
      loadStores();
    }
  }, [dialogOpen]);

  // Close sidebar on mobile when modal opens
  useEffect(() => {
    if (dialogOpen) {
      // Check if we're on mobile (screen width < 1280px which is xl breakpoint)
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 1280;
      if (isMobile) {
        setSidebarOpen(false);
      }
    }
  }, [dialogOpen, setSidebarOpen]);

  const loadStores = async () => {
    try {
      setLoading(true);
      const availableStores = await apiClient.get<FileSearchStore[]>('/api/file-search/stores/available');
      setStores(availableStores || []);
    } catch (error: any) {
      console.error('Erro ao carregar stores:', error);
      toast.error('Erro ao carregar stores disponíveis');
      setStores([]);
    } finally {
      setLoading(false);
    }
  };

  const loadFilesForStore = async (storeId: number, forceReload: boolean = false) => {
    if (!forceReload && filesByStore[storeId]) {
      // Already loaded, skip unless force reload
      return;
    }

    try {
      const files = await apiClient.get<FileSearchFile[]>(`/api/file-search/stores/${storeId}/files`);
      setFilesByStore(prev => ({
        ...prev,
        [storeId]: files || [],
      }));
    } catch (error: any) {
      console.error(`Erro ao carregar arquivos do store ${storeId}:`, error);
      toast.error('Erro ao carregar arquivos');
    }
  };

  const toggleStore = (storeId: number) => {
    if (selectedStoreIds.includes(storeId)) {
      // Deselect store and all its files
      onStoreSelectionChange(selectedStoreIds.filter(id => id !== storeId));
      const storeFiles = filesByStore[storeId] || [];
      const storeFileIds = storeFiles.map(f => f.id);
      onFileSelectionChange(selectedFileIds.filter(id => !storeFileIds.includes(id)));
    } else {
      // Select store
      onStoreSelectionChange([...selectedStoreIds, storeId]);
      // Load files if not already loaded
      if (!filesByStore[storeId]) {
        loadFilesForStore(storeId);
      }
    }
  };

  const toggleFile = (fileId: number, storeId: number) => {
    if (selectedFileIds.includes(fileId)) {
      onFileSelectionChange(selectedFileIds.filter(id => id !== fileId));
    } else {
      // Ensure store is selected when selecting a file
      if (!selectedStoreIds.includes(storeId)) {
        onStoreSelectionChange([...selectedStoreIds, storeId]);
      }
      onFileSelectionChange([...selectedFileIds, fileId]);
    }
  };

  const toggleStoreExpansion = (storeId: number) => {
    const newExpanded = new Set(expandedStores);
    if (newExpanded.has(storeId)) {
      newExpanded.delete(storeId);
    } else {
      newExpanded.add(storeId);
      // Load files when expanding
      loadFilesForStore(storeId);
    }
    setExpandedStores(newExpanded);
  };

  const handleUploadClick = (storeId: number) => {
    setUploadStoreId(storeId);
    setSelectedFile(null);
    setFileDisplayName('');
    fileInputRef.current?.click();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setFileDisplayName(file.name);
    }
  };

  const handleUploadFile = async () => {
    if (!uploadStoreId || !selectedFile) return;

    try {
      setUploadingFile(true);

      const formData = new FormData();
      formData.append('file', selectedFile);
      if (fileDisplayName.trim()) {
        formData.append('display_name', fileDisplayName.trim());
      }

      await apiClient.postForm(`/api/file-search/stores/${uploadStoreId}/files`, formData);

      toast.success('Arquivo enviado com sucesso');

      // Force reload files for this store (clear cache)
      await loadFilesForStore(uploadStoreId, true);

      // Ensure store is expanded to show new file
      setExpandedStores(prev => new Set([...prev, uploadStoreId]));

      // Reload stores to update file count
      await loadStores();

      // Reset upload state
      setSelectedFile(null);
      setFileDisplayName('');
      setUploadStoreId(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error: any) {
      console.error('Erro ao enviar arquivo:', error);
      toast.error(error?.response?.data?.detail || error?.message || 'Erro ao enviar arquivo');
    } finally {
      setUploadingFile(false);
    }
  };

  const formatFileSize = (bytes: number | null): string => {
    if (!bytes) return '0 B';
    const kb = bytes / 1024;
    const mb = kb / 1024;
    if (mb >= 1) return `${mb.toFixed(2)} MB`;
    if (kb >= 1) return `${kb.toFixed(2)} KB`;
    return `${bytes} B`;
  };

  const totalSelected = selectedStoreIds.length;
  const totalFilesSelected = selectedFileIds.length;

  if (!enabled) {
    return null;
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 h-9 px-2.5 md:px-3 text-xs md:text-sm"
        disabled={loading}
        onClick={() => setDialogOpen(true)}
      >
        <FolderIcon className="h-3.5 w-3.5 md:h-4 md:w-4 flex-shrink-0" />
        {loading ? (
          <span className="hidden md:inline">Carregando...</span>
        ) : totalSelected > 0 ? (
          <>
            <span className="hidden md:inline">RAG: </span>
            <span>{totalSelected} store{totalSelected !== 1 ? 's' : ''}</span>
          </>
        ) : (
          <span className="hidden md:inline">Selecionar Stores para RAG</span>
        )}
      </Button>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[95vw] sm:w-full max-w-2xl max-h-[85vh] flex flex-col p-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div>
              <DialogTitle className="text-lg font-semibold">Selecionar Stores para RAG</DialogTitle>
              <DialogDescription className="mt-1">
                Escolha os stores que deseja usar nesta conversa. Todos os arquivos do store serão usados.
              </DialogDescription>
            </div>
            {totalSelected > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">
                  {totalSelected} store{totalSelected !== 1 ? 's' : ''} selecionado{totalSelected !== 1 ? 's' : ''}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs"
                  onClick={() => {
                    onStoreSelectionChange([]);
                    onFileSelectionChange([]);
                  }}
                >
                  Limpar seleção
                </Button>
              </div>
            )}
          </DialogHeader>

          <div className="flex-1 overflow-hidden flex flex-col">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-950 dark:border-white mx-auto mb-4"></div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">Carregando stores...</p>
                </div>
              </div>
            ) : stores.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-6">
                <FolderIcon className="h-12 w-12 text-zinc-400 dark:text-zinc-600 mb-4" />
                <p className="text-sm text-zinc-500 dark:text-zinc-400 text-center mb-2">
                  Nenhum store disponível.
                </p>
                <p className="text-xs text-zinc-400 dark:text-zinc-500 text-center mb-4">
                  Crie um store em <strong>Arquivos</strong> para começar a usar RAG.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDialogOpen(false);
                    window.open('/files', '_blank');
                  }}
                >
                  Ir para Arquivos
                </Button>
              </div>
            ) : (
              <ScrollArea className="flex-1 px-6">
                <div className="space-y-3 py-4">
                  {stores.map((store) => {
                    const isSelected = selectedStoreIds.includes(store.id);
                    const isExpanded = expandedStores.has(store.id);
                    const storeFiles = filesByStore[store.id] || [];
                    const selectedFilesInStore = storeFiles.filter(f => selectedFileIds.includes(f.id));

                    return (
                      <div key={store.id} className="border rounded-lg p-4 space-y-3 bg-zinc-50/50 dark:bg-zinc-900/50">
                        <div className="flex items-start gap-3">
                          <Checkbox
                            id={`store-${store.id}`}
                            checked={isSelected}
                            onCheckedChange={() => toggleStore(store.id)}
                            className="mt-1"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <Label
                                htmlFor={`store-${store.id}`}
                                className="font-medium text-sm cursor-pointer flex items-center gap-2"
                              >
                                <FolderIcon className="h-4 w-4 text-blue-500" />
                                <span className="truncate">{store.display_name}</span>
                                {isSelected && <CheckCircleIcon className="h-4 w-4 text-green-500 flex-shrink-0" />}
                              </Label>
                            </div>
                            <div className="flex items-center gap-3 mt-1">
                              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                {store.file_count === 0 ? (
                                  <span className="text-zinc-400 dark:text-zinc-500 italic">Sem arquivos</span>
                                ) : (
                                  `${store.file_count} arquivo${store.file_count !== 1 ? 's' : ''}`
                                )}
                              </p>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-xs gap-1"
                                onClick={() => handleUploadClick(store.id)}
                                disabled={uploadingFile}
                              >
                                <CloudArrowUpIcon className="h-3 w-3" />
                                {store.file_count === 0 ? 'Adicionar arquivo' : 'Upload'}
                              </Button>
                            </div>
                          </div>
                          {store.file_count === 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs gap-1"
                              onClick={() => handleUploadClick(store.id)}
                              disabled={uploadingFile}
                            >
                              <CloudArrowUpIcon className="h-3 w-3" />
                              Adicionar arquivo
                            </Button>
                          )}
                        </div>

                        {/* File selection removed - all files in selected store are used */}
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </div>

          <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50">
            <div className="flex items-center justify-between">
              <p className="text-xs text-zinc-500 dark:text-zinc-500">
                💡 RAG só funciona com <strong>Gemini 3 Flash (Preview)</strong>. O modelo será ajustado automaticamente se necessário.
              </p>
              <Button
                variant="default"
                size="sm"
                onClick={() => setDialogOpen(false)}
                disabled={selectedStoreIds.length === 0}
                className={selectedStoreIds.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}
              >
                Concluir
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Hidden file input for upload */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".pdf,.txt,.md,.rtf,.html,.csv,.json,.xml,.py,.js,.ts,.css,.sql,.java,.c,.cpp,.php"
        onChange={handleFileSelect}
      />

      {/* Upload Dialog */}
      <Dialog open={uploadStoreId !== null && selectedFile !== null} onOpenChange={(open) => {
        if (!open) {
          setUploadStoreId(null);
          setSelectedFile(null);
          setFileDisplayName('');
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        }
      }}>
        <DialogContent className="w-[95vw] max-w-md sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="pr-8">Upload de Arquivo</DialogTitle>
            <DialogDescription className="break-words">
              Enviar arquivo para o store:{' '}
              <strong className="break-words">
                {stores.find(s => s.id === uploadStoreId)?.display_name || ''}
              </strong>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="file-display-name">Nome do arquivo (opcional)</Label>
              <Input
                id="file-display-name"
                value={fileDisplayName}
                onChange={(e) => setFileDisplayName(e.target.value)}
                placeholder={selectedFile?.name || 'Nome do arquivo'}
                className="mt-1"
              />
            </div>
            {selectedFile && (
              <div className="p-3 bg-zinc-100 dark:bg-zinc-800 rounded-lg overflow-hidden">
                <div className="flex items-start gap-2 min-w-0">
                  <DocumentIcon className="h-5 w-5 text-zinc-600 dark:text-zinc-400 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0 overflow-hidden">
                    <p
                      className="text-sm font-medium text-zinc-950 dark:text-white break-words"
                      title={selectedFile.name}
                    >
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setUploadStoreId(null);
                setSelectedFile(null);
                setFileDisplayName('');
                if (fileInputRef.current) {
                  fileInputRef.current.value = '';
                }
              }}
              disabled={uploadingFile}
              className="w-full sm:w-auto"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleUploadFile}
              disabled={uploadingFile || !selectedFile}
              className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto"
            >
              {uploadingFile ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                  Enviando...
                </>
              ) : (
                <>
                  <CloudArrowUpIcon className="h-4 w-4 mr-2" />
                  Enviar
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
