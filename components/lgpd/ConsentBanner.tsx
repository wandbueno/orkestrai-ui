"use client"

import { useState, useEffect } from "react"
import { XMarkIcon, ShieldCheckIcon, InformationCircleIcon } from "@heroicons/react/24/outline"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import Link from "next/link"

interface ConsentBannerProps {
    onAccept?: () => void
    onReject?: () => void
}

export function ConsentBanner({ onAccept, onReject }: ConsentBannerProps) {
    const [isVisible, setIsVisible] = useState(false)
    const [dataProcessing, setDataProcessing] = useState(false)
    const [marketing, setMarketing] = useState(false)
    const [analytics, setAnalytics] = useState(false)

    useEffect(() => {
        // Check if user has already given consent
        const consentGiven = localStorage.getItem("lgpd_consent_given")
        if (!consentGiven) {
            setIsVisible(true)
        }
    }, [])

    const handleAccept = async () => {
        if (!dataProcessing) {
            alert("Você precisa aceitar o processamento de dados para usar a plataforma.")
            return
        }

        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/lgpd/consent`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    data_processing_consent: dataProcessing,
                    marketing_consent: marketing,
                    analytics_consent: analytics,
                }),
            })

            if (response.ok) {
                localStorage.setItem("lgpd_consent_given", "true")
                setIsVisible(false)
                onAccept?.()
            } else {
                throw new Error("Erro ao registrar consentimento")
            }
        } catch (error) {
            console.error("Erro ao registrar consentimento:", error)
            alert("Erro ao registrar consentimento. Por favor, tente novamente.")
        }
    }

    const handleReject = () => {
        setIsVisible(false)
        onReject?.()
        // Optionally redirect to a page explaining why consent is needed
    }

    if (!isVisible) return null

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
            {/* Backdrop */}
            <div className="fixed inset-0 bg-black/50" onClick={handleReject} />

            {/* Banner */}
            <Card className="relative z-10 w-full max-w-2xl p-6 shadow-2xl">
                <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                        <ShieldCheckIcon className="h-8 w-8 text-blue-600" />
                    </div>

                    <div className="flex-1 space-y-4">
                        <div>
                            <h2 className="text-xl font-bold">Privacidade e Proteção de Dados</h2>
                            <p className="mt-2 text-sm text-muted-foreground">
                                Respeitamos sua privacidade e estamos em conformidade com a LGPD (Lei Geral de
                                Proteção de Dados). Por favor, revise e aceite nossas políticas de uso de dados.
                            </p>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-start space-x-2">
                                <Checkbox
                                    id="data-processing"
                                    checked={dataProcessing}
                                    onCheckedChange={(checked) => setDataProcessing(checked as boolean)}
                                />
                                <div className="grid gap-1.5 leading-none">
                                    <Label
                                        htmlFor="data-processing"
                                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                    >
                                        Processamento de Dados <span className="text-red-500">*</span>
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        Autorizo o processamento dos meus dados pessoais para uso da plataforma
                                        (obrigatório).
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start space-x-2">
                                <Checkbox
                                    id="marketing"
                                    checked={marketing}
                                    onCheckedChange={(checked) => setMarketing(checked as boolean)}
                                />
                                <div className="grid gap-1.5 leading-none">
                                    <Label
                                        htmlFor="marketing"
                                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                    >
                                        Comunicações de Marketing
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        Aceito receber comunicações sobre novidades e promoções (opcional).
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start space-x-2">
                                <Checkbox
                                    id="analytics"
                                    checked={analytics}
                                    onCheckedChange={(checked) => setAnalytics(checked as boolean)}
                                />
                                <div className="grid gap-1.5 leading-none">
                                    <Label
                                        htmlFor="analytics"
                                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                    >
                                        Análise e Melhorias
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        Autorizo o uso de dados para análise e melhoria da plataforma (opcional).
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 rounded-md bg-blue-50 p-3 dark:bg-blue-950">
                            <InformationCircleIcon className="h-4 w-4 text-blue-600" />
                            <p className="text-xs text-blue-900 dark:text-blue-100">
                                Você pode revogar seu consentimento a qualquer momento em{" "}
                                <Link href="/privacy" className="font-medium underline">
                                    Configurações de Privacidade
                                </Link>
                                .
                            </p>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                            <Button variant="outline" onClick={handleReject}>
                                Rejeitar
                            </Button>
                            <Button onClick={handleAccept} disabled={!dataProcessing}>
                                Aceitar e Continuar
                            </Button>
                        </div>

                        <p className="text-xs text-muted-foreground">
                            Ao continuar, você concorda com nossa{" "}
                            <Link href="/privacy" className="underline">
                                Política de Privacidade
                            </Link>{" "}
                            e{" "}
                            <Link href="/terms" className="underline">
                                Termos de Uso
                            </Link>
                            .
                        </p>
                    </div>

                    <button
                        onClick={handleReject}
                        className="flex-shrink-0 rounded-md p-1 hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                        <XMarkIcon className="h-5 w-5" />
                    </button>
                </div>
            </Card>
        </div>
    )
}
