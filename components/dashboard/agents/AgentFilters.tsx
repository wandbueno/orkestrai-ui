'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { AdjustmentsHorizontalIcon, MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { apiClient } from '@/lib/apiClient';
import { MultiSelect, type Option } from '@/components/ui/multi-select';

interface Category {
    id: number;
    name: string;
}

interface AgentFiltersProps {
    onFilterChange: (filters: FilterState) => void;
    showVisibilityFilter?: boolean;
    initialFilters?: FilterState;
}

export interface FilterState {
    search: string;
    model: string;
    agentType: string;
    categoryIds: number[];
    tools: string[];
    isPublic: boolean | null;
}

const AGENT_TYPES = [
    { value: 'llm', label: 'LLM' },
    { value: 'sequential', label: 'Sequential' },
    { value: 'loop', label: 'Loop' },
    { value: 'parallel', label: 'Parallel' },
    { value: 'custom', label: 'Custom' },
];

const COMMON_TOOLS = [
    'calculator',
    'get_current_time',
    'tavily_web_search',
    'google_calendar_list_events',
    'google_calendar_create_event',
];

export function AgentFilters({ onFilterChange, showVisibilityFilter = true, initialFilters }: AgentFiltersProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [categories, setCategories] = useState<Category[]>([]);
    const [models, setModels] = useState<string[]>([]);

    const [filters, setFilters] = useState<FilterState>(initialFilters || {
        search: '',
        model: 'all',
        agentType: 'all',
        categoryIds: [],
        tools: [],
        isPublic: null,
    });

    useEffect(() => {
        const fetchMetadata = async () => {
            try {
                const [categoriesRes, modelsRes] = await Promise.all([
                    apiClient.get<Category[]>('/api/categories'),
                    apiClient.get<{ providers: Record<string, string[]> }>('/api/models'),
                ]);

                setCategories(categoriesRes || []);

                if (modelsRes?.providers) {
                    const allModels = Object.values(modelsRes.providers).flat();
                    setModels(allModels);
                }
            } catch (error) {
                console.error('Error fetching filter metadata:', error);
            }
        };

        fetchMetadata();
    }, []);

    const handleApply = () => {
        onFilterChange(filters);
        setIsOpen(false);
    };

    const handleReset = () => {
        const resetFilters: FilterState = {
            search: '',
            model: 'all',
            agentType: 'all',
            categoryIds: [],
            tools: [],
            isPublic: null,
        };
        setFilters(resetFilters);
        onFilterChange(resetFilters);
        setIsOpen(false);
    };

    const activeFilterCount = [
        filters.model !== 'all',
        filters.agentType !== 'all',
        filters.categoryIds.length > 0,
        filters.tools.length > 0,
        filters.isPublic !== null,
    ].filter(Boolean).length;

    return (
        <div className="flex items-center gap-2">
            <div className="relative flex-1 max-w-md">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400 dark:text-zinc-500" />
                <Input
                    type="text"
                    placeholder="Pesquisar agentes..."
                    value={filters.search}
                    onChange={(e) => {
                        const newSearch = e.target.value;
                        const newFilters = { ...filters, search: newSearch };
                        setFilters(newFilters);
                        onFilterChange(newFilters);
                    }}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            onFilterChange(filters);
                        }
                    }}
                    className="pl-10 h-10 bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 dark:placeholder:text-zinc-400"
                />
            </div>

            <Popover modal={false} open={isOpen} onOpenChange={setIsOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        className="h-10 border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    >
                        <AdjustmentsHorizontalIcon className="h-5 w-5 mr-2" />
                        Filtros
                        {activeFilterCount > 0 && (
                            <Badge className="ml-2 bg-blue-600 dark:bg-blue-500 text-white h-5 w-5 p-0 flex items-center justify-center rounded-full text-[10px]">
                                {activeFilterCount}
                            </Badge>
                        )}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-96 p-0 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800" align="end">
                    <div className="p-4 space-y-4">
                        {/* Header */}
                        <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
                            <h4 className="font-semibold text-base text-zinc-900 dark:text-zinc-100">Filtros Avançados</h4>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleReset}
                                className="h-8 text-xs text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                                Limpar Tudo
                            </Button>
                        </div>

                        {/* Model Filter */}
                        <div className="space-y-2.5">
                            <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Modelo</Label>
                            <Select
                                value={filters.model}
                                onValueChange={(val) => setFilters(prev => ({ ...prev, model: val }))}
                            >
                                <SelectTrigger className="h-10 text-sm bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100">
                                    <SelectValue placeholder="Todos os modelos" />
                                </SelectTrigger>
                                <SelectContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                                    <SelectItem value="all" className="text-zinc-900 dark:text-zinc-100">Todos os modelos</SelectItem>
                                    {models.map(m => (
                                        <SelectItem key={m} value={m} className="text-zinc-900 dark:text-zinc-100">{m}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <Separator className="bg-zinc-200 dark:bg-zinc-800" />

                        {/* Agent Type Filter */}
                        <div className="space-y-2.5">
                            <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Tipo de Agente</Label>
                            <Select
                                value={filters.agentType}
                                onValueChange={(val) => setFilters(prev => ({ ...prev, agentType: val }))}
                            >
                                <SelectTrigger className="h-10 text-sm bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100">
                                    <SelectValue placeholder="Todos os tipos" />
                                </SelectTrigger>
                                <SelectContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                                    <SelectItem value="all" className="text-zinc-900 dark:text-zinc-100">Todos os tipos</SelectItem>
                                    {AGENT_TYPES.map(t => (
                                        <SelectItem key={t.value} value={t.value} className="text-zinc-900 dark:text-zinc-100">{t.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Visibility Filter */}
                        {showVisibilityFilter && (
                            <>
                                <Separator className="bg-zinc-200 dark:bg-zinc-800" />
                                <div className="space-y-2.5">
                                    <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Visibilidade</Label>
                                    <Select
                                        value={filters.isPublic === null ? 'all' : filters.isPublic ? 'public' : 'private'}
                                        onValueChange={(val) => setFilters(prev => ({
                                            ...prev,
                                            isPublic: val === 'all' ? null : val === 'public'
                                        }))}
                                    >
                                        <SelectTrigger className="h-10 text-sm bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100">
                                            <SelectValue placeholder="Todas" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                                            <SelectItem value="all" className="text-zinc-900 dark:text-zinc-100">Todas</SelectItem>
                                            <SelectItem value="public" className="text-zinc-900 dark:text-zinc-100">Público</SelectItem>
                                            <SelectItem value="private" className="text-zinc-900 dark:text-zinc-100">Privado</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </>
                        )}

                        <Separator className="bg-zinc-200 dark:bg-zinc-800" />

                        {/* Categories Filter */}
                        <div className="space-y-2.5">
                            <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                Categorias
                                {filters.categoryIds.length > 0 && (
                                    <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">
                                        ({filters.categoryIds.length} selecionada{filters.categoryIds.length > 1 ? 's' : ''})
                                    </span>
                                )}
                            </Label>
                            <MultiSelect
                                options={categories.map(cat => ({
                                    label: cat.name,
                                    value: cat.id.toString()
                                }))}
                                selected={filters.categoryIds.map(id => id.toString())}
                                onChange={(values) => setFilters(prev => ({
                                    ...prev,
                                    categoryIds: values.map(v => parseInt(v))
                                }))}
                                placeholder="Selecione categorias..."
                            />
                        </div>

                        <Separator className="bg-zinc-200 dark:bg-zinc-800" />

                        {/* Tools Filter */}
                        <div className="space-y-2.5">
                            <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                Ferramentas
                                {filters.tools.length > 0 && (
                                    <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">
                                        ({filters.tools.length} selecionada{filters.tools.length > 1 ? 's' : ''})
                                    </span>
                                )}
                            </Label>
                            <MultiSelect
                                options={COMMON_TOOLS.map(tool => ({
                                    label: tool.replace(/_/g, ' '),
                                    value: tool
                                }))}
                                selected={filters.tools}
                                onChange={(values) => setFilters(prev => ({
                                    ...prev,
                                    tools: values
                                }))}
                                placeholder="Selecione ferramentas..."
                            />
                        </div>
                    </div>

                    {/* Footer with Apply Button */}
                    <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                        <Button
                            className="w-full h-10 text-sm font-medium bg-blue-600 dark:bg-blue-500 hover:bg-blue-700 dark:hover:bg-blue-600 text-white"
                            onClick={handleApply}
                        >
                            Aplicar Filtros
                        </Button>
                    </div>
                </PopoverContent>
            </Popover>
            <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                className="h-10 px-4 rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-bold text-xs uppercase tracking-wider"
            >
                <XMarkIcon className="h-4 w-4 mr-2" />
                Limpar
            </Button>
        </div>
    );
}
