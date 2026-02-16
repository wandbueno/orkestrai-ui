'use client';

import { Popover, PopoverContent, PopoverAnchor } from '@/components/ui/popover';
import { CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';

const PASSWORD_RULES = [
  { id: 'min', check: (p: string) => p.length >= 8, label: 'Mínimo 8 caracteres' },
  { id: 'max', check: (p: string) => p.length <= 100, label: 'Máximo 100 caracteres' },
  { id: 'upper', check: (p: string) => /[A-Z]/.test(p), label: 'Pelo menos uma letra maiúscula' },
  { id: 'lower', check: (p: string) => /[a-z]/.test(p), label: 'Pelo menos uma letra minúscula' },
  { id: 'digit', check: (p: string) => /\d/.test(p), label: 'Pelo menos um número' },
  {
    id: 'special',
    check: (p: string) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(p),
    label: 'Pelo menos um caractere especial (!@#$%^&*...)'
  }
] as const;

interface PasswordRulesIndicatorProps {
  password: string;
  isFocused?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function PasswordRulesIndicator({ password, isFocused = false, children, className }: PasswordRulesIndicatorProps) {
  const isOpen = password.length > 0 && isFocused;

  return (
    <Popover open={isOpen} modal={false}>
      <PopoverAnchor asChild>
        <div className={cn('relative', className)}>
          {children}
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        side="bottom"
        className="z-[10002] w-72 p-3"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <p className="mb-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
          Regras da senha
        </p>
        <ul className="space-y-1.5">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.check(password);
            return (
              <li key={rule.id} className="flex items-center gap-2 text-sm">
                {met ? (
                  <CheckCircleIcon className="h-4 w-4 shrink-0 text-green-600 dark:text-green-500" />
                ) : (
                  <XCircleIcon className="h-4 w-4 shrink-0 text-red-600 dark:text-red-500" />
                )}
                <span
                  className={cn(
                    met
                      ? 'text-green-700 dark:text-green-400'
                      : 'text-red-700 dark:text-red-400'
                  )}
                >
                  {rule.label}
                </span>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
