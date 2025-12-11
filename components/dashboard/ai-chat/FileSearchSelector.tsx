'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { apiClient } from '@/lib/apiClient';
import { HiFolder, HiDocument, HiCheckCircle } from 'react-icons/hi2';
import { toast } from 'sonner';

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
  const [stores, setStores] = useState<FileSearchStore[]>([]);
  const [filesByStore, setFilesByStore] = useState<Record<number, FileSearchFile[]>>({});
  const [loading, setLoading] = useState(false);
  const [expandedStores, setExpandedStores] = useState<Set<number>>(new Set());
  const [showFileDetails, setShowFileDetails] = useState(false);

  useEffect(() => {
    if (enabled) {
      loadStores();
    }
  }, [enabled]);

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

  const loadFilesForStore = async (storeId: number) => {
    if (filesByStore[storeId]) {
      // Already loaded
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
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={loading || stores.length === 0}
        >
          <HiFolder className="h-4 w-4" />
          {loading ? (
            'Carregando...'
          ) : totalSelected > 0 ? (
            <>
              RAG: {totalSelected} store{totalSelected !== 1 ? 's' : ''}
              {totalFilesSelected > 0 && `, ${totalFilesSelected} arquivo${totalFilesSelected !== 1 ? 's' : ''}`}
            </>
          ) : stores.length === 0 ? (
            'Nenhum store disponível'
          ) : (
            'Selecionar Stores para RAG'
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" align="start">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm">Stores para RAG</h3>
            <Badge variant="secondary" className="text-xs">
              {totalSelected} selecionado{totalSelected !== 1 ? 's' : ''}
            </Badge>
          </div>
          
          {stores.length === 0 ? (
            <div className="text-sm text-zinc-500 dark:text-zinc-400 text-center py-4">
              Nenhum store disponível. Crie um store em <strong>Arquivos</strong> para usar RAG.
            </div>
          ) : (
            <ScrollArea className="h-[400px]">
              <div className="space-y-2">
                {stores.map((store) => {
                  const isSelected = selectedStoreIds.includes(store.id);
                  const isExpanded = expandedStores.has(store.id);
                  const storeFiles = filesByStore[store.id] || [];
                  const selectedFilesInStore = storeFiles.filter(f => selectedFileIds.includes(f.id));

                  return (
                    <div key={store.id} className="border rounded-lg p-3 space-y-2">
                      <div className="flex items-start gap-2">
                        <Checkbox
                          id={`store-${store.id}`}
                          checked={isSelected}
                          onCheckedChange={() => toggleStore(store.id)}
                          className="mt-1"
                        />
                        <div className="flex-1 min-w-0">
                          <Label
                            htmlFor={`store-${store.id}`}
                            className="font-medium text-sm cursor-pointer flex items-center gap-2"
                          >
                            <HiFolder className="h-4 w-4 text-blue-500" />
                            <span className="truncate">{store.display_name}</span>
                            {isSelected && <HiCheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />}
                          </Label>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                            {store.file_count} arquivo{store.file_count !== 1 ? 's' : ''}
                          </p>
                        </div>
                        {storeFiles.length > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 px-2 text-xs"
                            onClick={() => toggleStoreExpansion(store.id)}
                          >
                            {isExpanded ? 'Ocultar' : 'Ver arquivos'}
                          </Button>
                        )}
                      </div>

                      {isExpanded && storeFiles.length > 0 && (
                        <div className="ml-6 mt-2 space-y-1 border-l-2 border-zinc-200 dark:border-zinc-700 pl-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                              Arquivos ({selectedFilesInStore.length}/{storeFiles.length} selecionados)
                            </span>
                            {selectedFilesInStore.length > 0 && selectedFilesInStore.length < storeFiles.length && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-5 px-2 text-xs"
                                onClick={() => {
                                  // Select all files in store
                                  const allFileIds = storeFiles.map(f => f.id);
                                  onFileSelectionChange([...new Set([...selectedFileIds, ...allFileIds])]);
                                }}
                              >
                                Selecionar todos
                              </Button>
                            )}
                          </div>
                          <ScrollArea className="h-[200px]">
                            {storeFiles.map((file) => {
                              const isFileSelected = selectedFileIds.includes(file.id);
                              return (
                                <div
                                  key={file.id}
                                  className="flex items-start gap-2 py-1 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded px-2"
                                >
                                  <Checkbox
                                    id={`file-${file.id}`}
                                    checked={isFileSelected}
                                    onCheckedChange={() => toggleFile(file.id, store.id)}
                                    className="mt-0.5"
                                  />
                                  <Label
                                    htmlFor={`file-${file.id}`}
                                    className="flex-1 text-xs cursor-pointer"
                                  >
                                    <div className="flex items-center gap-1">
                                      <HiDocument className="h-3 w-3 text-zinc-400" />
                                      <span className="truncate">{file.display_name || 'Sem nome'}</span>
                                      {isFileSelected && <HiCheckCircle className="h-3 w-3 text-green-500 flex-shrink-0" />}
                                    </div>
                                    <div className="text-xs text-zinc-400 mt-0.5">
                                      {file.file_type || 'Tipo desconhecido'} • {formatFileSize(file.size_bytes)}
                                    </div>
                                  </Label>
                                </div>
                              );
                            })}
                          </ScrollArea>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          )}

          {totalSelected > 0 && (
            <div className="mt-4 pt-4 border-t">
              <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                <span>
                  {totalSelected} store{totalSelected !== 1 ? 's' : ''} selecionado{totalSelected !== 1 ? 's' : ''}
                  {totalFilesSelected > 0 && ` • ${totalFilesSelected} arquivo${totalFilesSelected !== 1 ? 's' : ''} específico${totalFilesSelected !== 1 ? 's' : ''}`}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs"
                  onClick={() => {
                    onStoreSelectionChange([]);
                    onFileSelectionChange([]);
                  }}
                >
                  Limpar
                </Button>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-2">
                💡 RAG só funciona com <strong>Gemini 3 Pro</strong>. O modelo será ajustado automaticamente se necessário.
              </p>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
