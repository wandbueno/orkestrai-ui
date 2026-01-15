"use client"

import * as React from "react"
import { XMarkIcon } from "@heroicons/react/24/outline"
import { Badge } from "@/components/ui/badge"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export type Option = {
    label: string
    value: string
}

interface MultiSelectProps {
    options: Option[]
    selected: string[]
    onChange: (values: string[]) => void
    placeholder?: string
    className?: string
}

export function MultiSelect({
    options,
    selected,
    onChange,
    placeholder = "Selecione...",
    className,
}: MultiSelectProps) {
    const [open, setOpen] = React.useState(false)

    const handleUnselect = (item: string) => {
        onChange(selected.filter((i) => i !== item))
    }

    const handleSelect = (item: string) => {
        if (selected.includes(item)) {
            onChange(selected.filter((i) => i !== item))
        } else {
            onChange([...selected, item])
        }
    }

    return (
        <Popover modal={false} open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <div
                    className={cn(
                        "flex min-h-10 w-full items-center justify-between rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm cursor-pointer",
                        className
                    )}
                >
                    <div className="flex flex-wrap gap-1 flex-1">
                        {selected.length > 0 ? (
                            selected.map((item) => {
                                const option = options.find((opt) => opt.value === item)
                                return (
                                    <Badge
                                        key={item}
                                        variant="secondary"
                                        className="bg-blue-600 dark:bg-blue-500 text-white hover:bg-blue-700 dark:hover:bg-blue-600 text-xs px-2 py-0.5"
                                    >
                                        {option?.label}
                                        <button
                                            className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                    handleUnselect(item)
                                                }
                                            }}
                                            onMouseDown={(e) => {
                                                e.preventDefault()
                                                e.stopPropagation()
                                            }}
                                            onClick={(e) => {
                                                e.preventDefault()
                                                e.stopPropagation()
                                                handleUnselect(item)
                                            }}
                                        >
                                            <XMarkIcon className="h-3 w-3 text-white hover:text-zinc-200" />
                                        </button>
                                    </Badge>
                                )
                            })
                        ) : (
                            <span className="text-zinc-500 dark:text-zinc-400">{placeholder}</span>
                        )}
                    </div>
                    <svg
                        className="h-4 w-4 opacity-50 ml-2 flex-shrink-0"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </div>
            </PopoverTrigger>
            <PopoverContent className="w-full p-0 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800" align="start">
                <Command className="bg-white dark:bg-zinc-900">
                    <CommandInput
                        placeholder="Pesquisar..."
                        className="h-9 text-zinc-900 dark:text-zinc-100"
                    />
                    <CommandEmpty className="text-zinc-500 dark:text-zinc-400 text-sm py-6 text-center">
                        Nenhum resultado encontrado.
                    </CommandEmpty>
                    <CommandGroup className="max-h-64 overflow-auto">
                        {options.map((option) => {
                            const isSelected = selected.includes(option.value)
                            return (
                                <CommandItem
                                    key={option.value}
                                    onSelect={() => handleSelect(option.value)}
                                    className="cursor-pointer text-zinc-900 dark:text-zinc-100"
                                >
                                    <div
                                        className={cn(
                                            "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-zinc-300 dark:border-zinc-700",
                                            isSelected
                                                ? "bg-blue-600 dark:bg-blue-500 border-blue-600 dark:border-blue-500"
                                                : "opacity-50 [&_svg]:invisible"
                                        )}
                                    >
                                        <svg
                                            className="h-4 w-4 text-white"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M5 13l4 4L19 7"
                                            />
                                        </svg>
                                    </div>
                                    <span>{option.label}</span>
                                </CommandItem>
                            )
                        })}
                    </CommandGroup>
                </Command>
            </PopoverContent>
        </Popover>
    )
}
