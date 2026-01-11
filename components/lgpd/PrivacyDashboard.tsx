"use client"

import { useState, useEffect } from "react"
import { Shield, Download, Trash2, Eye, Clock, CheckCircle2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"

interface Consent {
    id: number
    data_processing_consent: boolean
    marketing_consent: boolean
    analytics_consent: boolean
    given_at: string
}

interface ExportRequest {
    id: number
    status: string
    requested_at: string
    processed_at?: string
}

interface DeletionRequest {
    id: number
    status: string
    requested_at: string
    reason?: string
}

export function PrivacyDashboard() {
    const [consents, setConsents] = useState<Consent[]>([])
    const [exportRequests, setExportRequests] = useState<ExportRequest[]>([])
    const [deletionRequests, setDeletionRequests] = useState<DeletionRequest[]>([])
    const [deletionReason, setDeletionReason] = useState("")
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        try {
            const token = localStorage.getItem("token")
            const headers = {
                Authorization: `Bearer ${token}`,
            }

            const [consentsRes, exportsRes, deletionsRes] = await Promise.all([
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/lgpd/consent`, { headers }),
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/lgpd/export-data`, { headers }),
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/lgpd/delete-account`, { headers }),
            ])

            if (consentsRes.ok) {
                const data = await consentsRes.json()
                setConsents(data)
            }

            if (exportsRes.ok) {
                const data = await exportsRes.json()
                setExportRequests(data)
            }

            if (deletionsRes.ok) {
                const data = await deletionsRes.json()
                setDeletionRequests(data)
            }
        } catch (error) {
            console.error("Erro ao carregar dados:", error)
        } finally {
            setLoading(false)
        }
    }

    const handleRequestExport = async () => {
        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/lgpd/export-data`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (response.ok) {
                alert("Solicitação de exportação criada! Você receberá um email quando estiver pronta.")
                fetchData()
            } else {
                const error = await response.json()
                alert(error.detail || "Erro ao solicitar exportação")
            }
        } catch (error) {
            console.error("Erro ao solicitar exportação:", error)
            alert("Erro ao solicitar exportação")
        }
    }

    const handleRequestDeletion = async () => {
        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/lgpd/delete-account`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    reason: deletionReason,
                    delete_conversations: true,
                    delete_agents: true,
                    delete_files: true,
                }),
            })

            if (response.ok) {
                alert(
                    "Solicitação de exclusão criada! Sua conta será revisada e excluída em até 30 dias."
                )
                fetchData()
                setDeletionReason("")
            } else {
                const error = await response.json()
                alert(error.detail || "Erro ao solicitar exclusão")
            }
        } catch (error) {
            console.error("Erro ao solicitar exclusão:", error)
            alert("Erro ao solicitar exclusão")
        }
    }

    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
            pending: { variant: "secondary", label: "Pendente" },
            processing: { variant: "default", label: "Processando" },
            completed: { variant: "default", label: "Concluído" },
            failed: { variant: "destructive", label: "Falhou" },
            approved: { variant: "default", label: "Aprovado" },
            rejected: { variant: "destructive", label: "Rejeitado" },
        }

        const config = statusMap[status] || { variant: "outline" as const, label: status }
        return <Badge variant={config.variant}>{config.label}</Badge>
    }

    if (loading) {
        return <div className="flex items-center justify-center p-8">Carregando...</div>
    }

    const latestConsent = consents[0]

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold">Privacidade e Dados</h1>
                <p className="text-muted-foreground">
                    Gerencie seus dados pessoais e configurações de privacidade
                </p>
            </div>

            {/* Current Consent Status */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Shield className="h-5 w-5" />
                        Consentimentos Ativos
                    </CardTitle>
                    <CardDescription>Suas preferências atuais de privacidade</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {latestConsent ? (
                        <>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <div className="flex items-center gap-2">
                                    {latestConsent.data_processing_consent ? (
                                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                                    ) : (
                                        <XCircle className="h-5 w-5 text-red-600" />
                                    )}
                                    <div>
                                        <p className="text-sm font-medium">Processamento de Dados</p>
                                        <p className="text-xs text-muted-foreground">
                                            {latestConsent.data_processing_consent ? "Autorizado" : "Não autorizado"}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    {latestConsent.marketing_consent ? (
                                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                                    ) : (
                                        <XCircle className="h-5 w-5 text-gray-400" />
                                    )}
                                    <div>
                                        <p className="text-sm font-medium">Marketing</p>
                                        <p className="text-xs text-muted-foreground">
                                            {latestConsent.marketing_consent ? "Autorizado" : "Não autorizado"}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    {latestConsent.analytics_consent ? (
                                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                                    ) : (
                                        <XCircle className="h-5 w-5 text-gray-400" />
                                    )}
                                    <div>
                                        <p className="text-sm font-medium">Análise</p>
                                        <p className="text-xs text-muted-foreground">
                                            {latestConsent.analytics_consent ? "Autorizado" : "Não autorizado"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Clock className="h-4 w-4" />
                                Consentimento dado em {new Date(latestConsent.given_at).toLocaleDateString("pt-BR")}
                            </div>
                        </>
                    ) : (
                        <Alert>
                            <AlertDescription>
                                Você ainda não forneceu consentimento para processamento de dados.
                            </AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>

        </div>
    )
}
