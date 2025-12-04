"use client"

import {
  CircleAlert,
  CircleCheck,
  Info,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react"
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
      closeButton
      icons={{
        success: <CircleCheck className="h-4 w-4" />,
        info: <Info className="h-4 w-4" />,
        warning: <TriangleAlert className="h-4 w-4" />,
        error: <CircleAlert className="h-4 w-4" />,
        loading: <LoaderCircle className="h-4 w-4 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-white group-[.toaster]:text-zinc-900 group-[.toaster]:border-zinc-200 group-[.toaster]:shadow-lg dark:group-[.toaster]:bg-zinc-900 dark:group-[.toaster]:text-zinc-100 dark:group-[.toaster]:border-zinc-800",
          title: "group-[.toast]:text-zinc-900 dark:group-[.toast]:text-zinc-100 group-[.toast]:font-semibold",
          description: "group-[.toast]:text-zinc-600 dark:group-[.toast]:text-zinc-400",
          actionButton:
            "group-[.toast]:bg-zinc-900 group-[.toast]:text-white dark:group-[.toast]:bg-white dark:group-[.toast]:text-zinc-900 group-[.toast]:hover:bg-zinc-800 dark:group-[.toast]:hover:bg-zinc-100",
          cancelButton:
            "group-[.toast]:bg-zinc-100 group-[.toast]:text-zinc-600 dark:group-[.toast]:bg-zinc-800 dark:group-[.toast]:text-zinc-400",
          closeButton:
            "group-[.toast]:bg-white group-[.toast]:text-zinc-500 group-[.toast]:border-zinc-200 group-[.toast]:hover:bg-zinc-100 group-[.toast]:hover:text-zinc-900 dark:group-[.toast]:bg-zinc-800 dark:group-[.toast]:text-zinc-400 dark:group-[.toast]:border-zinc-700 dark:group-[.toast]:hover:bg-zinc-700 dark:group-[.toast]:hover:text-zinc-100",
          success: "group-[.toaster]:bg-white group-[.toaster]:text-zinc-900 group-[.toaster]:border-green-200 dark:group-[.toaster]:bg-zinc-900 dark:group-[.toaster]:text-zinc-100 dark:group-[.toaster]:border-green-800 [&>svg]:text-green-600 dark:[&>svg]:text-green-400",
          error: "group-[.toaster]:bg-white group-[.toaster]:text-zinc-900 group-[.toaster]:border-red-200 dark:group-[.toaster]:bg-zinc-900 dark:group-[.toaster]:text-zinc-100 dark:group-[.toaster]:border-red-800 [&>svg]:text-red-600 dark:[&>svg]:text-red-400",
          warning: "group-[.toaster]:bg-white group-[.toaster]:text-zinc-900 group-[.toaster]:border-amber-200 dark:group-[.toaster]:bg-zinc-900 dark:group-[.toaster]:text-zinc-100 dark:group-[.toaster]:border-amber-800 [&>svg]:text-amber-600 dark:[&>svg]:text-amber-400",
          info: "group-[.toaster]:bg-white group-[.toaster]:text-zinc-900 group-[.toaster]:border-blue-200 dark:group-[.toaster]:bg-zinc-900 dark:group-[.toaster]:text-zinc-100 dark:group-[.toaster]:border-blue-800 [&>svg]:text-blue-600 dark:[&>svg]:text-blue-400",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
