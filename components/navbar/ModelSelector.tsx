'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { HiChevronDown } from 'react-icons/hi2';
import { HiSparkles as HiSparklesSolid } from 'react-icons/hi2';
import { useModel } from '@/contexts/ModelContext';
import { useMounted } from '@/hooks/use-mounted';

// Provider logo component
const ProviderLogo = ({ providerKey, className = "h-4 w-4" }: { providerKey: string; className?: string }) => {
  const normalizedKey = providerKey.toLowerCase();

  const sizeMatch = className.match(/h-(\d+)/);
  const size = sizeMatch ? parseInt(sizeMatch[1]) * 4 : 16;

  if (normalizedKey.includes('google') || normalizedKey.includes('gemini')) {
    return (
      <Image
        src="/img/gemini-color.svg"
        alt="Google"
        width={size}
        height={size}
        className={className}
      />
    );
  }

  if (normalizedKey.includes('openai') || normalizedKey.includes('gpt')) {
    return (
      <Image
        src="/img/openai.svg"
        alt="OpenAI"
        width={size}
        height={size}
        className={`${className} dark:invert`}
      />
    );
  }

  if (normalizedKey.includes('anthropic') || normalizedKey.includes('claude')) {
    return (
      <Image
        src="/img/anthropic.svg"
        alt="Anthropic"
        width={size}
        height={size}
        className={`${className} dark:invert`}
      />
    );
  }

  if (normalizedKey.includes('deepseek')) {
    return <HiSparklesSolid className={`${className} text-blue-500`} />;
  }

  if (normalizedKey.includes('llama') || normalizedKey.includes('meta')) {
    return (
      <Image
        src="/img/meta-color.svg"
        alt="Meta Llama"
        width={size}
        height={size}
        className={className}
      />
    );
  }

  return <HiSparklesSolid className={className} />;
};

// Get provider key from model ID
const getProviderKey = (modelId: string): string => {
  if (modelId.includes('gemini')) return 'google';
  if (modelId.includes('gpt') || modelId.includes('openai') || modelId.includes('o1')) return 'openai';
  if (modelId.includes('claude')) return 'anthropic';
  if (modelId.includes('deepseek')) return 'deepseek';
  if (modelId.includes('llama')) return 'llama';
  return 'default';
};

// Get model icon
const getModelIcon = (modelId: string) => {
  if (modelId.includes('gemini')) {
    return '/img/gemini-color.svg';
  } else if (modelId.includes('gpt') || modelId.includes('openai') || modelId.includes('o1')) {
    return '/img/openai.svg';
  } else if (modelId.includes('llama')) {
    return '/img/meta-color.svg';
  }
  return null;
};

export default function ModelSelector() {
  const { model, setModel, models, loadingModels, currentModel } = useModel();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const mounted = useMounted();

  if (!mounted) {
    return null;
  }

  return (
    <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen} modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="flex items-center gap-1.5 border-zinc-300 bg-white hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800 h-9 px-3 text-zinc-900 dark:text-zinc-100 hover:text-zinc-950 dark:hover:text-white"
        >
          {currentModel && getModelIcon(currentModel.id) ? (
            <div className="flex items-center justify-center h-5 w-5 rounded bg-white">
              <Image
                src={getModelIcon(currentModel.id)!}
                alt={currentModel.name}
                width={14}
                height={14}
                className="h-3.5 w-3.5"
              />
            </div>
          ) : (
            <div className="flex items-center justify-center h-5 w-5 rounded bg-white">
              <HiSparklesSolid className="h-3.5 w-3.5 text-zinc-700" />
            </div>
          )}
          <span className="font-medium text-sm max-w-[120px] truncate">
            {loadingModels ? 'Carregando...' : currentModel?.name || 'Modelo'}
          </span>
          <HiChevronDown className="h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        side="bottom"
        sideOffset={8}
        avoidCollisions={false}
        className="w-56 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 max-h-[400px] overflow-y-auto z-[9999] dropdown-scrollbar"
      >
        {loadingModels ? (
          <DropdownMenuItem disabled className="text-zinc-500 dark:text-zinc-400">
            <span className="text-sm">Carregando modelos...</span>
          </DropdownMenuItem>
        ) : models.length === 0 ? (
          <DropdownMenuItem disabled className="text-zinc-500 dark:text-zinc-400">
            <span className="text-sm">Nenhum modelo disponível</span>
          </DropdownMenuItem>
        ) : (
          models.map((m) => {
            const providerKey = getProviderKey(m.id);
            const isSelected = model === m.id;
            return (
              <DropdownMenuItem
                key={m.id}
                onClick={() => {
                  console.log('🎯 User selected model:', m.id, m.name);
                  console.log('🎯 Current model before update:', model);
                  setModel(m.id);
                  console.log('🎯 Model updated to:', m.id);
                  setDropdownOpen(false);
                }}
                className={`group cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 focus:bg-zinc-100 dark:focus:bg-zinc-800 ${isSelected ? 'bg-zinc-100 dark:bg-zinc-800' : ''
                  }`}
              >
                <div className="flex w-full items-center gap-2">
                  <ProviderLogo providerKey={providerKey} className="h-4 w-4 shrink-0" />
                  <div className="flex w-full flex-col">
                    <span className={`font-medium group-hover:text-zinc-950 dark:group-hover:text-white ${isSelected ? 'text-zinc-950 dark:text-white' : 'text-zinc-950 dark:text-zinc-300'
                      }`}>{m.name}</span>
                    <span className={`text-xs group-hover:text-zinc-700 dark:group-hover:text-zinc-300 ${isSelected ? 'text-zinc-700 dark:text-zinc-300' : 'text-zinc-600 dark:text-zinc-500'
                      }`}>{m.provider}</span>
                  </div>
                </div>
              </DropdownMenuItem>
            );
          })
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

