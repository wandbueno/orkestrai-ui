'use client';

import { Button } from '../ui/button';
import { useTheme } from 'next-themes';
import { PropsWithChildren, useEffect, useState } from 'react';
import Link from 'next/link';
import { FaChevronLeft } from 'react-icons/fa6';
import { HiBolt } from 'react-icons/hi2';
import { IoMoon, IoSunny } from 'react-icons/io5';

interface DefaultAuthLayoutProps extends PropsWithChildren {
  children: React.ReactElement;
  viewProp: any;
}

export default function DefaultAuthLayout(props: DefaultAuthLayoutProps) {
  const { children } = props;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const { theme, setTheme } = useTheme();
  if (!mounted) {
    return null;
  }
  return (
    <div className="relative min-h-screen w-full dark:bg-zinc-950 flex flex-col xl:flex-row">
      {/* Left Column: Auth Form */}
      <div className="flex w-full flex-col justify-center px-5 py-10 md:px-10 lg:px-20 xl:w-[50vw] 2xl:w-[56vw] xl:py-0">
        <div className="mx-auto w-full max-w-[450px] xl:max-w-[500px]">
          <Link className="mb-10 block w-fit text-zinc-950 dark:text-white" href="/">
            <div className="flex items-center">
              <FaChevronLeft className="mr-3 h-[13px] w-[8px] text-zinc-950 dark:text-white" />
              <p className="text-sm font-medium">Back to the website</p>
            </div>
          </Link>
          {children}
        </div>
      </div>

      {/* Right Column: Branding (Hidden on smaller screens) */}
      <div className="hidden xl:flex xl:w-[50vw] 2xl:w-[44vw] h-screen sticky top-0 bg-zinc-950 dark:bg-zinc-900 flex-col items-center justify-center overflow-hidden">
        <div className="mb-12 flex items-center justify-center">
          <div className="mr-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-white text-zinc-950 shadow-2xl">
            <HiBolt className="h-10 w-10" />
          </div>
          <h5 className="text-5xl font-black tracking-tighter text-white">
            orkestrAI
          </h5>
        </div>
        <div className="max-w-[600px] px-10 text-center">
          <h4 className="text-2xl font-bold leading-tight text-white opacity-90">
            “orkestrAI, a força que transforma a sua expertise em impacto real, no dobro da velocidade.”
          </h4>
        </div>
      </div>

      {/* Theme Toggle Button */}
      <Button
        className="fixed bottom-6 right-6 z-50 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-zinc-950 p-0 text-xl text-white shadow-xl transition-all hover:scale-110 active:scale-95 dark:bg-white dark:text-zinc-950 xl:bg-white xl:text-zinc-950"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      >
        {theme === 'light' ? (
          <IoMoon className="h-5 w-5" />
        ) : (
          <IoSunny className="h-5 w-5" />
        )}
      </Button>
    </div>
  );
}
