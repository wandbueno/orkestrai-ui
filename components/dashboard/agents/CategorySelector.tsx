'use client';

import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { apiClient } from '@/lib/apiClient';
import { getToken } from '@/lib/auth';
import { cn } from '@/lib/utils';
import * as HeroIcons from '@heroicons/react/24/outline';
import { TagIcon, CheckIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { toast } from 'sonner';

interface Category {
  id: number;
  slug: string;
  name: string;
  icon?: string | null;
}

// Fallback: slug -> Heroicon name for categories without icon from API
const SLUG_TO_ICON: Record<string, string> = {
  saude: 'HeartIcon',
  triagem: 'ClipboardDocumentListIcon',
  atendimento: 'ChatBubbleLeftRightIcon',
  clinico: 'UserGroupIcon',
  suporte: 'LifebuoyIcon',
  geral: 'Squares2X2Icon',
};

interface CategorySelectorProps {
  selectedCategoryIds: number[];
  onCategoryChange: (categoryIds: number[]) => void;
  /** When set, only categories for this vertical (and general) are listed. */
  vertical?: string | null;
  className?: string;
}

export default function CategorySelector({ 
  selectedCategoryIds, 
  onCategoryChange,
  vertical,
  className 
}: CategorySelectorProps) {
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Load categories from API when mounted (client) so token is available; filter by vertical when provided
  useEffect(() => {
    if (!mounted) return;
    const token = getToken();
    if (!token) return;

    const loadCategories = async () => {
      try {
        setLoading(true);
        const response = await apiClient.getCategories(vertical ?? undefined);
        if (response && Array.isArray(response)) {
          setCategories(response);
        }
      } catch (error: any) {
        console.error('Error loading categories:', error);
        toast.error('Falha ao carregar categorias. Tente novamente.');
      } finally {
        setLoading(false);
      }
    };

    loadCategories();
  }, [mounted, vertical]);

  const handleToggleCategory = (categoryId: number) => {
    const isSelected = selectedCategoryIds.includes(categoryId);
    if (isSelected) {
      // Remove category
      const newIds = selectedCategoryIds.filter(id => id !== categoryId);
      onCategoryChange(newIds);
    } else {
      // Add category
      onCategoryChange([...selectedCategoryIds, categoryId]);
    }
  };

  const selectedCategories = categories.filter(cat => selectedCategoryIds.includes(cat.id));

  const getCategoryIcon = (category: Category) => {
    const iconName = category.icon || SLUG_TO_ICON[category.slug] || 'TagIcon';
    const IconComponent = (HeroIcons as Record<string, React.ComponentType<{ className?: string }>>)[iconName];
    return IconComponent ? <IconComponent className="h-4 w-4 shrink-0" /> : <TagIcon className="h-4 w-4 shrink-0" />;
  };

  return (
    <>
      <div className={cn("space-y-3", className)}>
        <div className="flex items-center justify-between">
          <Label className="text-base font-semibold text-zinc-900 dark:text-white">
            Categorias <span className="text-red-500">*</span>
          </Label>
          {selectedCategoryIds.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onCategoryChange([])}
              className="h-7 text-xs text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              <XMarkIcon className="h-3 w-3 mr-1" />
              Limpar
            </Button>
          )}
        </div>
        
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            setIsOpen(true);
            if (categories.length === 0 && !loading && mounted) {
              try {
                setLoading(true);
                const response = await apiClient.getCategories(vertical ?? undefined);
                if (response && Array.isArray(response)) setCategories(response);
              } catch (e) {
                console.error('Error loading categories:', e);
              } finally {
                setLoading(false);
              }
            }
          }}
          className={cn(
            "w-full h-20 border-2 border-dashed transition-all",
            selectedCategoryIds.length > 0
              ? "border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/50"
              : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
          )}
        >
          <div className="flex flex-col items-center justify-center gap-2 w-full">
            {selectedCategoryIds.length > 0 ? (
              <>
                <div className="flex items-center gap-2 flex-wrap justify-center max-w-full">
                  {selectedCategories.slice(0, 3).map((category) => (
                    <Badge
                      key={category.id}
                      variant="secondary"
                      className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800 flex items-center gap-1"
                    >
                      {getCategoryIcon(category)}
                      {category.name}
                    </Badge>
                  ))}
                  {selectedCategories.length > 3 && (
                    <Badge
                      variant="secondary"
                      className="px-2 py-1 text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                    >
                      +{selectedCategories.length - 3}
                    </Badge>
                  )}
                </div>
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  {selectedCategoryIds.length} categoria{selectedCategoryIds.length > 1 ? 's' : ''} selecionada{selectedCategoryIds.length > 1 ? 's' : ''}
                </span>
              </>
            ) : (
              <>
                <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800">
                  <TagIcon className="h-6 w-6 text-zinc-400" />
                </div>
                <span className="text-xs text-zinc-500 dark:text-zinc-500">
                  Clique para escolher categorias
                </span>
              </>
            )}
          </div>
        </Button>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <DialogHeader>
            <DialogTitle className="text-zinc-950 dark:text-white">
              Escolher Categorias
            </DialogTitle>
            <DialogDescription className="text-zinc-600 dark:text-zinc-400">
              Selecione uma ou mais categorias para organizar seu agente
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-sm text-zinc-500 dark:text-zinc-400">
                  Carregando categorias...
                </div>
              </div>
            ) : categories.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-sm text-zinc-500 dark:text-zinc-400">
                  Nenhuma categoria disponível
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
                {categories.map((category) => {
                  const isSelected = selectedCategoryIds.includes(category.id);
                  return (
                    <div
                      key={category.id}
                      className={cn(
                        "flex items-center space-x-3 p-3 rounded-lg border-2 transition-all cursor-pointer",
                        isSelected
                          ? "border-blue-500 dark:border-blue-400 bg-blue-50 dark:bg-blue-950/30"
                          : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-zinc-50 dark:bg-zinc-950/50"
                      )}
                      onClick={() => handleToggleCategory(category.id)}
                    >
                      <Checkbox
                        id={`category-${category.id}`}
                        checked={isSelected}
                        onCheckedChange={() => handleToggleCategory(category.id)}
                        className="shrink-0"
                      />
                      <Label
                        htmlFor={`category-${category.id}`}
                        className="flex-1 cursor-pointer text-sm font-medium text-zinc-900 dark:text-white flex items-center gap-2"
                      >
                        <span className={cn(
                          "shrink-0",
                          isSelected 
                            ? "text-blue-600 dark:text-blue-400" 
                            : "text-zinc-500 dark:text-zinc-400"
                        )}>
                          {getCategoryIcon(category)}
                        </span>
                        {category.name}
                      </Label>
                      {isSelected && (
                        <CheckIcon className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {selectedCategoryIds.length > 0 && (
            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 mt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-600 dark:text-zinc-400">
                  {selectedCategoryIds.length} categoria{selectedCategoryIds.length > 1 ? 's' : ''} selecionada{selectedCategoryIds.length > 1 ? 's' : ''}
                </span>
                <Button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="h-9"
                >
                  Confirmar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

