'use client';

import { useState, useEffect, useContext } from 'react';
import React from 'react';
import { motion } from 'framer-motion';
import * as HeroIcons from '@heroicons/react/24/outline';
import { CheckIcon, XMarkIcon, MagnifyingGlassIcon, SparklesIcon } from '@heroicons/react/24/outline';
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
import { OpenContext } from '@/contexts/layout';

// Heroicons categories with curated selection
const ICON_CATEGORIES = {
  'Saúde': [
    'HeartIcon', 'PlusIcon', 'ShieldCheckIcon', 'IdentificationIcon', 'UserIcon',
    'ClipboardDocumentListIcon', 'BeakerIcon', 'LifebuoyIcon', 'HandThumbUpIcon',
    'FaceSmileIcon', 'SparklesIcon', 'AcademicCapIcon'
  ],
  'IA & Tecnologia': [
    'CpuChipIcon', 'SparklesIcon', 'BoltIcon', 'CodeBracketIcon', 'CommandLineIcon',
    'CircleStackIcon', 'ServerIcon', 'CloudIcon', 'GlobeAltIcon', 'WifiIcon',
    'CogIcon', 'Cog6ToothIcon', 'Cog8ToothIcon', 'WrenchIcon', 'WrenchScrewdriverIcon'
  ],
  'Comunicação': [
    'ChatBubbleLeftIcon', 'ChatBubbleLeftRightIcon', 'ChatBubbleOvalLeftIcon',
    'EnvelopeIcon', 'EnvelopeOpenIcon', 'PhoneIcon', 'VideoCameraIcon',
    'MicrophoneIcon', 'SpeakerWaveIcon', 'MegaphoneIcon', 'BellIcon', 'BellAlertIcon',
    'PaperAirplaneIcon', 'InboxIcon', 'InboxStackIcon'
  ],
  'Análise & Dados': [
    'ChartBarIcon', 'ChartPieIcon', 'PresentationChartLineIcon', 'ArrowTrendingUpIcon',
    'ArrowTrendingDownIcon', 'DocumentTextIcon', 'DocumentMagnifyingGlassIcon',
    'CircleStackIcon', 'TableCellsIcon', 'FunnelIcon', 'MagnifyingGlassIcon',
    'DocumentChartBarIcon', 'ClipboardDocumentListIcon', 'CalculatorIcon'
  ],
  'Criatividade': [
    'PaintBrushIcon', 'PhotoIcon', 'CameraIcon', 'FilmIcon', 'MusicalNoteIcon',
    'VideoCameraIcon', 'PencilIcon', 'SparklesIcon', 'LightBulbIcon', 'RocketLaunchIcon',
    'SwatchIcon', 'EyeDropperIcon', 'ScissorsIcon', 'PencilSquareIcon'
  ],
  'Produtividade': [
    'CheckCircleIcon', 'CheckIcon', 'ClipboardIcon', 'ClipboardDocumentCheckIcon',
    'CalendarIcon', 'CalendarDaysIcon', 'ClockIcon', 'FlagIcon', 'BookmarkIcon',
    'StarIcon', 'TrophyIcon', 'AcademicCapIcon', 'BriefcaseIcon', 'BuildingOfficeIcon'
  ],
  'Navegação & Ação': [
    'ArrowRightIcon', 'ArrowLeftIcon', 'ArrowUpIcon', 'ArrowDownIcon',
    'PlayIcon', 'PauseIcon', 'StopIcon', 'ForwardIcon', 'BackwardIcon',
    'ArrowPathIcon', 'ArrowsPointingOutIcon', 'ArrowsPointingInIcon', 'CursorArrowRaysIcon'
  ],
  'Segurança & Configuração': [
    'ShieldCheckIcon', 'ShieldExclamationIcon', 'LockClosedIcon', 'LockOpenIcon',
    'KeyIcon', 'FingerPrintIcon', 'EyeIcon', 'EyeSlashIcon', 'Cog6ToothIcon',
    'AdjustmentsHorizontalIcon', 'AdjustmentsVerticalIcon', 'UserCircleIcon'
  ],
  'Objetos & Símbolos': [
    'CubeIcon', 'CubeTransparentIcon', 'SquaresPlusIcon', 'Squares2X2Icon',
    'HeartIcon', 'StarIcon', 'MoonIcon', 'SunIcon', 'GlobeAmericasIcon',
    'MapIcon', 'MapPinIcon', 'HomeIcon', 'BuildingOffice2Icon', 'GiftIcon'
  ],
  'Usuários & Pessoas': [
    'UserIcon', 'UserCircleIcon', 'UserGroupIcon', 'UsersIcon', 'UserPlusIcon',
    'UserMinusIcon', 'IdentificationIcon', 'HandRaisedIcon', 'HandThumbUpIcon',
    'HandThumbDownIcon', 'FaceSmileIcon', 'FaceFrownIcon'
  ],
  'Documentos & Arquivos': [
    'DocumentIcon', 'DocumentTextIcon', 'DocumentDuplicateIcon', 'DocumentArrowUpIcon',
    'DocumentArrowDownIcon', 'FolderIcon', 'FolderOpenIcon', 'FolderPlusIcon',
    'PaperClipIcon', 'LinkIcon', 'CloudArrowUpIcon', 'CloudArrowDownIcon'
  ]
};

// Mapping from old Lucide icon names to new Heroicons names
export const LUCIDE_TO_HEROICONS_MAP: Record<string, string> = {
  // IA & Tecnologia
  'Brain': 'CpuChipIcon',
  'Cpu': 'CpuChipIcon',
  'Bot': 'CpuChipIcon',
  'Sparkles': 'SparklesIcon',
  'Zap': 'BoltIcon',
  'Code': 'CodeBracketIcon',
  'Terminal': 'CommandLineIcon',
  'Database': 'CircleStackIcon',
  'Server': 'ServerIcon',
  'Cloud': 'CloudIcon',
  'Network': 'GlobeAltIcon',
  'Wifi': 'WifiIcon',
  'Chip': 'CpuChipIcon',
  'CircuitBoard': 'CpuChipIcon',
  'Cog': 'Cog6ToothIcon',
  // Comunicação
  'MessageSquare': 'ChatBubbleLeftIcon',
  'MessagesSquare': 'ChatBubbleLeftRightIcon',
  'Mail': 'EnvelopeIcon',
  'Phone': 'PhoneIcon',
  'Video': 'VideoCameraIcon',
  'Mic': 'MicrophoneIcon',
  'Headphones': 'SpeakerWaveIcon',
  'Radio': 'SpeakerWaveIcon',
  'Megaphone': 'MegaphoneIcon',
  'Bell': 'BellIcon',
  'BellRing': 'BellAlertIcon',
  'Send': 'PaperAirplaneIcon',
  // Análise & Dados
  'BarChart': 'ChartBarIcon',
  'LineChart': 'PresentationChartLineIcon',
  'PieChart': 'ChartPieIcon',
  'TrendingUp': 'ArrowTrendingUpIcon',
  'TrendingDown': 'ArrowTrendingDownIcon',
  'Activity': 'PresentationChartLineIcon',
  'FileText': 'DocumentTextIcon',
  'FileSearch': 'DocumentMagnifyingGlassIcon',
  'Table': 'TableCellsIcon',
  'Filter': 'FunnelIcon',
  'Search': 'MagnifyingGlassIcon',
  'ScanSearch': 'DocumentMagnifyingGlassIcon',
  'FileBarChart': 'DocumentChartBarIcon',
  // Criatividade
  'Palette': 'SwatchIcon',
  'Brush': 'PaintBrushIcon',
  'Image': 'PhotoIcon',
  'Camera': 'CameraIcon',
  'Film': 'FilmIcon',
  'Music': 'MusicalNoteIcon',
  'PenTool': 'PencilIcon',
  'Paintbrush': 'PaintBrushIcon',
  'Wand2': 'SparklesIcon',
  'Lightbulb': 'LightBulbIcon',
  'Rocket': 'RocketLaunchIcon',
  // Produtividade
  'CheckCircle': 'CheckCircleIcon',
  'CheckSquare': 'ClipboardDocumentCheckIcon',
  'List': 'ClipboardDocumentListIcon',
  'Calendar': 'CalendarIcon',
  'Clock': 'ClockIcon',
  'Timer': 'ClockIcon',
  'Target': 'FlagIcon',
  'Flag': 'FlagIcon',
  'Bookmark': 'BookmarkIcon',
  'Star': 'StarIcon',
  'Award': 'TrophyIcon',
  'Trophy': 'TrophyIcon',
  'Medal': 'TrophyIcon',
  // Navegação & Ação
  'ArrowRight': 'ArrowRightIcon',
  'ArrowLeft': 'ArrowLeftIcon',
  'ArrowUp': 'ArrowUpIcon',
  'ArrowDown': 'ArrowDownIcon',
  'Play': 'PlayIcon',
  'Pause': 'PauseIcon',
  'Stop': 'StopIcon',
  'SkipForward': 'ForwardIcon',
  'SkipBack': 'BackwardIcon',
  'RotateCw': 'ArrowPathIcon',
  'RefreshCw': 'ArrowPathIcon',
  'Move': 'ArrowsPointingOutIcon',
  // Segurança & Configuração
  'Shield': 'ShieldCheckIcon',
  'Lock': 'LockClosedIcon',
  'Key': 'KeyIcon',
  'Fingerprint': 'FingerPrintIcon',
  'Eye': 'EyeIcon',
  'EyeOff': 'EyeSlashIcon',
  'Settings': 'Cog6ToothIcon',
  'Wrench': 'WrenchIcon',
  'Tool': 'WrenchScrewdriverIcon',
  'Hammer': 'WrenchIcon',
  'Screwdriver': 'WrenchScrewdriverIcon',
  // Objetos & Símbolos
  'Box': 'CubeIcon',
  'Package': 'CubeIcon',
  'Cube': 'CubeIcon',
  'Circle': 'StopCircleIcon',
  'Square': 'StopIcon',
  'Triangle': 'ExclamationTriangleIcon',
  'Diamond': 'SparklesIcon',
  'Heart': 'HeartIcon',
  'Moon': 'MoonIcon',
  'Sun': 'SunIcon',
  'Globe': 'GlobeAmericasIcon',
  'Map': 'MapIcon',
  'Compass': 'MapPinIcon',
  // Usuários
  'User': 'UserIcon',
  'Users': 'UsersIcon',
  'UserPlus': 'UserPlusIcon',
  'UserMinus': 'UserMinusIcon',
  // Documentos
  'File': 'DocumentIcon',
  'Folder': 'FolderIcon',
  'FolderOpen': 'FolderOpenIcon',
  'FolderPlus': 'FolderPlusIcon',
  'Paperclip': 'PaperClipIcon',
  'Link': 'LinkIcon',
  'Upload': 'CloudArrowUpIcon',
  'Download': 'CloudArrowDownIcon',
  // Extras
  'Check': 'CheckIcon',
  'X': 'XMarkIcon',
  'Plus': 'PlusIcon',
  'Minus': 'MinusIcon',
  'Home': 'HomeIcon',
  'Gift': 'GiftIcon',
};

/** Resolve icon name (Heroicons or Lucide) to a Heroicon component for use in lists/cards. */
export function getAgentIconComponent(iconName: string | null): React.ComponentType<{ className?: string }> {
  if (!iconName || typeof iconName !== 'string') {
    return SparklesIcon;
  }
  try {
    let heroIconName = iconName;
    if (!iconName.endsWith('Icon')) {
      heroIconName = LUCIDE_TO_HEROICONS_MAP[iconName] || iconName;
    }
    const IconComponent = (HeroIcons as any)[heroIconName];
    if (IconComponent) {
      return IconComponent;
    }
  } catch (error) {
    if (process.env.NODE_ENV === 'development') console.warn(`Icon not found: ${iconName}`);
  }
  return SparklesIcon;
}

interface IconPickerProps {
  selectedIcon: string | null;
  onIconSelect: (iconName: string | null) => void;
  className?: string;
}

export default function IconPicker({ selectedIcon, onIconSelect, className }: IconPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const { setOpen: setSidebarOpen } = useContext(OpenContext) || { setOpen: () => { } };

  // Close sidebar on mobile when icon picker opens
  useEffect(() => {
    if (isOpen) {
      // Check if we're on mobile (screen width < 1280px which is xl breakpoint)
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 1280;
      if (isMobile) {
        setSidebarOpen(false);
      }
    }
  }, [isOpen, setSidebarOpen]);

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

  // Get icon component from Heroicons (uses shared resolver below)
  const getIconComponent = (iconName: string | null) => getAgentIconComponent(iconName);

  // Get selected icon component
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
              <XMarkIcon className="h-3 w-3 mr-1" />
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
                  <SparklesIcon className="h-6 w-6 text-zinc-400" />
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
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 z-[10000]">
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
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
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
            <div className="flex-1 flex gap-3 sm:gap-4 overflow-hidden">
              {/* Category Sidebar - Left */}
              {!searchQuery && (
                <div className="w-56 sm:w-64 shrink-0 overflow-y-auto pr-2 sm:pr-3 custom-scrollbar border-r border-zinc-200 dark:border-zinc-800">
                  <div className="flex flex-col gap-2">
                    <Button
                      type="button"
                      variant={selectedCategory === null ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedCategory(null)}
                      className={cn(
                        "w-full justify-start whitespace-nowrap text-xs sm:text-sm",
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
                          "w-full justify-start text-left whitespace-nowrap px-2 sm:px-3 text-xs sm:text-sm",
                          selectedCategory === category
                            ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900"
                            : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                        )}
                      >
                        <span className="truncate block w-full">{category}</span>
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
                            {iconName.replace('Icon', '')}
                          </span>
                        </div>
                        {isSelected && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center"
                          >
                            <CheckIcon className="h-3 w-3 text-white" />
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

