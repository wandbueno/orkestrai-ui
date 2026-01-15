"use client"

import {
  CheckCircleIcon,
  InformationCircleIcon,
  ArrowPathIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline"
import { useTheme } from "next-themes"
import { Toaster as Sonner } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="top-right"
      icons={{
        success: <CheckCircleIcon className="h-4 w-4" />,
        info: <InformationCircleIcon className="h-4 w-4" />,
        warning: <ExclamationTriangleIcon className="h-4 w-4" />,
        error: <XCircleIcon className="h-4 w-4" />,
        loading: <ArrowPathIcon className="h-4 w-4 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:border-border group-[.toaster]:shadow-lg dark:group-[.toaster]:text-zinc-50 dark:group-[.toaster]:bg-zinc-900 group-[.toaster]:text-zinc-900",
          description: "dark:group-[.toast]:text-zinc-300 group-[.toast]:text-zinc-700",
          actionButton:
            "group-[.toast]:bg-primary dark:group-[.toast]:text-zinc-900 dark:group-[.toast]:font-semibold group-[.toast]:text-white",
          cancelButton:
            "group-[.toast]:bg-muted dark:group-[.toast]:text-zinc-300 group-[.toast]:text-zinc-700",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
