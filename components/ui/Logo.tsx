'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showIcon?: boolean; // For collapsed sidebar
  className?: string;
}

const sizeConfig = {
  sm: { height: 24, width: 80, text: 'text-lg' },
  md: { height: 32, width: 120, text: 'text-xl' },
  lg: { height: 40, width: 150, text: 'text-2xl' },
  xl: { height: 48, width: 180, text: 'text-3xl' },
};

export function Logo({ size = 'md', showIcon = false, className }: LogoProps) {
  const [lightError, setLightError] = useState(false);
  const [darkError, setDarkError] = useState(false);
  const config = sizeConfig[size];

  if (showIcon) {
    return (
      <div className={cn("flex items-center justify-center", className)}>
        <Image
          src="/img/logo.png"
          alt="OrkestrAI"
          width={40}
          height={40}
          className="object-contain"
          onError={() => setLightError(true)}
          style={{ display: lightError ? 'none' : 'block' }}
        />
        {lightError && (
          <span className="text-lg font-bold text-zinc-900 dark:text-white">O</span>
        )}
      </div>
    );
  }

  return (
    <div className={cn("flex items-center", className)}>
      {/* Light mode logo */}
      {!lightError ? (
        <Image
          src="/img/light/ai-chat/logo-black.png"
          alt="OrkestrAI"
          width={config.width}
          height={config.height}
          className="object-contain dark:hidden"
          onError={() => setLightError(true)}
          priority
        />
      ) : (
        <span className={cn(config.text, "font-bold text-zinc-900 dark:hidden")}>
          OrkestrAI
        </span>
      )}

      {/* Dark mode logo - uses light logo with invert filter */}
      {!darkError ? (
        <Image
          src="/img/light/ai-chat/logo-black.png"
          alt="OrkestrAI"
          width={config.width}
          height={config.height}
          className="object-contain hidden dark:block invert"
          onError={() => setDarkError(true)}
          priority
        />
      ) : (
        <span className={cn(config.text, "font-bold text-white hidden dark:block")}>
          OrkestrAI
        </span>
      )}
    </div>
  );
}

export default Logo;
