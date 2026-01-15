"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { CakeIcon, XMarkIcon } from "@heroicons/react/24/outline"
import { motion, AnimatePresence } from "framer-motion"

export function CookieBanner() {
    const [isVisible, setIsVisible] = useState(false)

    useEffect(() => {
        // Check if user has already consented
        const hasConsented = localStorage.getItem("cookie_consent")
        if (!hasConsented) {
            // Show banner after a small delay for better UX
            const timer = setTimeout(() => setIsVisible(true), 1000)
            return () => clearTimeout(timer)
        }
    }, [])

    const handleAccept = () => {
        localStorage.setItem("cookie_consent", "true")
        setIsVisible(false)
    }

    const handleDecline = () => {
        // Even if declined, we might store that preference to not ask again immediately
        // For now, we'll just hide it, or we could store "false"
        localStorage.setItem("cookie_consent", "false")
        setIsVisible(false)
    }

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 100, opacity: 0 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-4xl md:bottom-8"
                >
                    <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white/90 p-6 shadow-2xl backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-950/90">
                        <div className="relative flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
                            <div className="flex items-start gap-4">
                                <div className="rounded-full bg-zinc-100 p-3 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
                                    <CakeIcon className="h-6 w-6" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                                        Nós valorizamos sua privacidade
                                    </h3>
                                    <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-xl">
                                        Utilizamos cookies para melhorar sua experiência e analisar o tráfego.
                                        Ao continuar navegando, você concorda com nossa{" "}
                                        <a href="/privacy" className="font-medium underline underline-offset-4 hover:text-zinc-900 dark:hover:text-zinc-100">
                                            Política de Privacidade
                                        </a>.
                                    </p>
                                </div>
                            </div>

                            <div className="flex w-full flex-col gap-2 sm:flex-row md:w-auto">
                                <Button
                                    variant="ghost"
                                    onClick={handleDecline}
                                    className="text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                                >
                                    Apenas Necessários
                                </Button>
                                <Button
                                    onClick={handleAccept}
                                    className="bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
                                >
                                    Aceitar Todos
                                </Button>
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
