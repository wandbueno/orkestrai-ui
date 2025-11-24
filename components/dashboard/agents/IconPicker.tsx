'use client';

import { useState } from 'react';
import React from 'react';
import { motion } from 'framer-motion';
import * as LucideIcons from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { HiMagnifyingGlass, HiXMark } from 'react-icons/hi2';

// Categorias de ícones com seleção sofisticada
const ICON_CATEGORIES = {
  'IA & Tecnologia': [
    'Brain', 'Cpu', 'Bot', 'Sparkles', 'Zap', 'Code', 'Terminal', 'Database',
    'Server', 'Cloud', 'Network', 'Wifi', 'Chip', 'CircuitBoard', 'Cog'
  ],
  'Comunicação': [
    'MessageSquare', 'MessagesSquare', 'Mail', 'Phone', 'Video', 'Mic',
    'Headphones', 'Radio', 'Megaphone', 'Bell', 'BellRing', 'Send'
  ],
  'Análise & Dados': [
    'BarChart', 'LineChart', 'PieChart', 'TrendingUp', 'TrendingDown',
    'Activity', 'FileText', 'FileSearch', 'Database', 'Table', 'Filter',
    'Search', 'ScanSearch', 'FileBarChart'
  ],
  'Criatividade': [
    'Palette', 'Brush', 'Image', 'Camera', 'Film', 'Music', 'Video',
    'PenTool', 'Paintbrush', 'Sparkles', 'Wand2', 'Lightbulb', 'Rocket'
  ],
  'Produtividade': [
    'CheckCircle', 'CheckSquare', 'List', 'Calendar', 'Clock', 'Timer',
    'Target', 'Flag', 'Bookmark', 'Star', 'Award', 'Trophy', 'Medal'
  ],
  'Navegação & Ação': [
    'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Play', 'Pause',
    'Stop', 'SkipForward', 'SkipBack', 'RotateCw', 'RefreshCw', 'Move'
  ],
  'Segurança & Configuração': [
    'Shield', 'Lock', 'Key', 'Fingerprint', 'Eye', 'EyeOff', 'Settings',
    'Cog', 'Wrench', 'Tool', 'Hammer', 'Screwdriver'
  ],
  'Objetos & Símbolos': [
    'Box', 'Package', 'Cube', 'Circle', 'Square', 'Triangle', 'Diamond',
    'Heart', 'Star', 'Moon', 'Sun', 'Globe', 'Map', 'Compass'
  ]
};

interface IconPickerProps {
  selectedIcon: string | null;
  onIconSelect: (iconName: string | null) => void;
  className?: string;
}

export default function IconPicker({ selectedIcon, onIconSelect, className }: IconPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Get all available icons (remove duplicates)
  const allIcons = Array.from(new Set(Object.values(ICON_CATEGORIES).flat()));
  
  // Filter icons based on search
  const filteredIcons = searchQuery
    ? allIcons.filter(iconName => 
        iconName.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : selectedCategory
    ? ICON_CATEGORIES[selectedCategory as keyof typeof ICON_CATEGORIES] || []
    : allIcons;

  // Get icon component
  const getIconComponent = (iconName: string | null) => {
    if (!iconName || typeof iconName !== 'string') {
      return LucideIcons.Sparkles;
    }
    try {
      const IconComponent = (LucideIcons as any)[iconName];
      // Check if it's a valid React component
      // Lucide-react icons are objects (forwardRef components), not functions
      if (IconComponent) {
        // Check if it's a React component (has $$typeof or is a function)
        if (typeof IconComponent === 'function') {
          return IconComponent;
        }
        // Check if it's a React forwardRef component (object with $$typeof)
        if (typeof IconComponent === 'object' && IconComponent !== null) {
          // Check for React component markers
          if (IconComponent.$$typeof || IconComponent.render || IconComponent.displayName) {
            return IconComponent;
          }
        }
      }
    } catch (error) {
      console.warn(`[IconPicker] Failed to load icon "${iconName}":`, error);
    }
    return LucideIcons.Sparkles;
  };

  // Get selected icon component - recalculate when selectedIcon changes
  const SelectedIcon = getIconComponent(selectedIcon);

  return (
    <>
      <div className={cn("space-y-3", className)}>
        <div className="flex items-center justify-between">
          <label className="text-base font-semibold text-zinc-900 dark:text-white">
            Ícone do Agente
          </label>
          {selectedIcon && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onIconSelect(null)}
              className="h-7 text-xs text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              <HiXMark className="h-3 w-3 mr-1" />
              Remover
            </Button>
          )}
        </div>
        
        <Button
          type="button"
          variant="outline"
          onClick={() => setIsOpen(true)}
          className={cn(
            "w-full h-20 border-2 border-dashed transition-all",
            selectedIcon
              ? "border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/50"
              : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
          )}
        >
          <div className="flex flex-col items-center justify-center gap-2">
            {selectedIcon ? (
              <>
                <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
                  {React.createElement(SelectedIcon, {
                    className: "h-6 w-6",
                    key: selectedIcon
                  })}
                </div>
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  {selectedIcon}
                </span>
              </>
            ) : (
              <>
                <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800">
                  <LucideIcons.Sparkles className="h-6 w-6 text-zinc-400" />
                </div>
                <span className="text-xs text-zinc-500 dark:text-zinc-500">
                  Clique para escolher um ícone
                </span>
              </>
            )}
          </div>
        </Button>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <DialogHeader>
            <DialogTitle className="text-zinc-950 dark:text-white">
              Escolher Ícone
            </DialogTitle>
            <DialogDescription className="text-zinc-600 dark:text-zinc-400">
              Selecione um ícone exclusivo para o seu agente
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-hidden flex flex-col gap-4">
            {/* Search Bar */}
            <div className="relative">
              <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <Input
                placeholder="Buscar ícone..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedCategory(null);
                }}
                className="pl-10 bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white"
              />
            </div>

            {/* Main Content: Categories (Left) + Icons Grid (Right) */}
            <div className="flex-1 flex gap-4 overflow-hidden">
              {/* Category Sidebar - Left */}
              {!searchQuery && (
                <div className="w-48 shrink-0 overflow-y-auto pr-2 custom-scrollbar border-r border-zinc-200 dark:border-zinc-800">
                  <div className="flex flex-col gap-2">
                    <Button
                      type="button"
                      variant={selectedCategory === null ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedCategory(null)}
                      className={cn(
                        "w-full justify-start",
                        selectedCategory === null
                          ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900"
                          : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                      )}
                    >
                      Todos
                    </Button>
                    {Object.keys(ICON_CATEGORIES).map((category) => (
                      <Button
                        key={category}
                        type="button"
                        variant={selectedCategory === category ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedCategory(category)}
                        className={cn(
                          "w-full justify-start text-left",
                          selectedCategory === category
                            ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900"
                            : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                        )}
                      >
                        {category}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Icons Grid - Right */}
              <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                <div className="grid grid-cols-6 gap-3">
                  {filteredIcons.map((iconName) => {
                    const IconComponent = getIconComponent(iconName);
                    const isSelected = selectedIcon === iconName;
                    
                    return (
                      <motion.button
                        key={iconName}
                        type="button"
                        onClick={() => {
                          onIconSelect(iconName);
                          setIsOpen(false);
                          setSearchQuery('');
                        }}
                        className={cn(
                          "relative p-3 rounded-lg border-2 transition-all duration-200 group",
                          isSelected
                            ? "border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/30 shadow-md scale-105"
                            : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-900"
                        )}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className={cn(
                          "flex flex-col items-center justify-center gap-1",
                          isSelected && "text-blue-600 dark:text-blue-400"
                        )}>
                          {React.createElement(IconComponent, {
                            className: cn(
                              "h-5 w-5 transition-colors",
                              isSelected
                                ? "text-blue-600 dark:text-blue-400"
                                : "text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white"
                            )
                          })}
                          <span className={cn(
                            "text-[10px] font-medium truncate w-full text-center",
                            isSelected
                              ? "text-blue-600 dark:text-blue-400"
                              : "text-zinc-500 dark:text-zinc-500"
                          )}>
                            {iconName}
                          </span>
                        </div>
                        {isSelected && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center"
                          >
                            <LucideIcons.Check className="h-3 w-3 text-white" />
                          </motion.div>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

