"use client"

import { useState, useEffect } from "react"
import { ShieldCheckIcon, ArrowDownTrayIcon, TrashIcon, EyeIcon, ClockIcon, CheckCircleIcon, XCircleIcon } from "@heroicons/react/24/outline"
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
import { deleteAccountLogout } from "@/utils/auth-helpers/server"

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

    const [showExportSuccess, setShowExportSuccess] = useState(false)
    const [showDeleteSuccess, setShowDeleteSuccess] = useState(false)
    const [showConsentModal, setShowConsentModal] = useState(false)
    const [marketingConsent, setMarketingConsent] = useState(false)

    useEffect(() => {
        fetchData()
    }, [])

    const handleSaveConsent = async () => {
        try {
            const token = localStorage.getItem("auth_token")
            const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8001"
            const response = await fetch(`${apiBaseUrl}/api/lgpd/consent`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    data_processing_consent: true,
                    marketing_consent: marketingConsent,
                    analytics_consent: true, // Defaulting to true for now as per typical SaaS
                }),
            })

            if (response.ok) {
                setShowConsentModal(false)
                fetchData() // Refresh data to show the green checks
            } else {
                alert("Erro ao salvar consentimento")
            }
        } catch (error) {
            console.error("Erro ao salvar consentimento:", error)
            alert("Erro ao salvar consentimento")
        }
    }

    const fetchData = async () => {
        try {
            const token = localStorage.getItem("auth_token")
            const headers = {
                Authorization: `Bearer ${token}`,
            }

            const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8001"
            const [consentsRes, exportsRes, deletionsRes] = await Promise.all([
                fetch(`${apiBaseUrl}/api/lgpd/consent`, { headers }),
                fetch(`${apiBaseUrl}/api/lgpd/export-data`, { headers }),
                fetch(`${apiBaseUrl}/api/lgpd/delete-account`, { headers }),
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
            const token = localStorage.getItem("auth_token")
            const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8001"
            const response = await fetch(`${apiBaseUrl}/api/lgpd/export-data`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (response.ok) {
                setShowExportSuccess(true)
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
            const token = localStorage.getItem("auth_token")
            const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8001"
            const response = await fetch(`${apiBaseUrl}/api/lgpd/delete-account`, {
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

    const handleImmediateDeletion = async () => {
        try {
            const token = localStorage.getItem("auth_token")
            const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8001"
            const response = await fetch(`${apiBaseUrl}/api/lgpd/delete-account/confirm`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            })

            if (response.ok) {
                setShowDeleteSuccess(true)
            } else {
                const error = await response.json()
                alert(error.detail || "Erro ao excluir conta")
            }
        } catch (error) {
            console.error("Erro ao excluir conta:", error)
            alert("Erro ao excluir conta")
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
                        <ShieldCheckIcon className="h-5 w-5" />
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
                                        <CheckCircleIcon className="h-5 w-5 text-green-600" />
                                    ) : (
                                        <XCircleIcon className="h-5 w-5 text-red-600" />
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
                                        <CheckCircleIcon className="h-5 w-5 text-green-600" />
                                    ) : (
                                        <XCircleIcon className="h-5 w-5 text-gray-400" />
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
                                        <CheckCircleIcon className="h-5 w-5 text-green-600" />
                                    ) : (
                                        <XCircleIcon className="h-5 w-5 text-gray-400" />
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
                                <ClockIcon className="h-4 w-4" />
                                Consentimento dado em {new Date(latestConsent.given_at).toLocaleString("pt-BR")}
                            </div>
                        </>
                    ) : (
                        <div className="space-y-4">
                            <Alert>
                                <AlertDescription>
                                    Você ainda não forneceu consentimento para processamento de dados.
                                </AlertDescription>
                            </Alert>
                            <Button onClick={() => setShowConsentModal(true)}>
                                Revisar e Aceitar Termos
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Consent Modal */}
            <Dialog open={showConsentModal} onOpenChange={setShowConsentModal}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Configurações de Privacidade</DialogTitle>
                        <DialogDescription>
                            Para continuar usando o OrkestrAI, precisamos do seu consentimento para processar seus dados.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <div className="flex items-center space-x-2">
                            <input
                                type="checkbox"
                                id="processing"
                                className="h-4 w-4 rounded border-gray-300"
                                checked={true}
                                disabled
                            />
                            <div className="grid gap-1.5 leading-none">
                                <label
                                    htmlFor="processing"
                                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                >
                                    Processamento de Dados (Essencial)
                                </label>
                                <p className="text-sm text-muted-foreground">
                                    Necessário para o funcionamento da plataforma.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center space-x-2">
                            <input
                                type="checkbox"
                                id="marketing"
                                className="h-4 w-4 rounded border-gray-300"
                                checked={marketingConsent}
                                onChange={(e) => setMarketingConsent(e.target.checked)}
                            />
                            <div className="grid gap-1.5 leading-none">
                                <label
                                    htmlFor="marketing"
                                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                >
                                    Comunicações de Marketing
                                </label>
                                <p className="text-sm text-muted-foreground">
                                    Receba novidades e atualizações sobre o produto.
                                </p>
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button onClick={handleSaveConsent}>
                            Salvar Preferências
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Data Export */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <ArrowDownTrayIcon className="h-5 w-5" />
                        Exportar Dados
                    </CardTitle>
                    <CardDescription>
                        Baixe uma cópia de todos os seus dados pessoais
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                        Você receberá um arquivo contendo seu histórico de conversas, agentes criados e dados de perfil.
                    </p>
                    <Button
                        onClick={handleRequestExport}
                        variant="outline"
                        className="dark:hover:text-white"
                    >
                        Solicitar Exportação
                    </Button>

                    {exportRequests.length > 0 && (
                        <div className="mt-4">
                            <h4 className="mb-2 text-sm font-medium">Histórico de Solicitações</h4>
                            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                                {exportRequests.map((req) => (
                                    <div key={req.id} className="flex items-center justify-between rounded-md border p-2 text-sm">
                                        <span>{new Date(req.requested_at).toLocaleString()}</span>
                                        <div className="flex items-center gap-2">
                                            {getStatusBadge(req.status)}
                                            {req.status === 'completed' && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-zinc-950 dark:text-white"
                                                    onClick={async () => {
                                                        const token = localStorage.getItem("auth_token")
                                                        const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8001"
                                                        const res = await fetch(`${apiBaseUrl}/api/lgpd/export-data/${req.id}/download`, {
                                                            headers: { Authorization: `Bearer ${token}` }
                                                        })
                                                        if (res.ok) {
                                                            const blob = await res.blob()
                                                            const url = window.URL.createObjectURL(blob)
                                                            const a = document.createElement('a')
                                                            a.href = url
                                                            a.download = `orkestrai-export-${req.id}.json`
                                                            document.body.appendChild(a)
                                                            a.click()
                                                            window.URL.revokeObjectURL(url)
                                                            document.body.removeChild(a)
                                                        } else {
                                                            alert("Erro ao baixar arquivo")
                                                        }
                                                    }}
                                                >
                                                    <ArrowDownTrayIcon className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Danger Zone */}
            <Card className="border-red-200 dark:border-red-900">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
                        <TrashIcon className="h-5 w-5" />
                        Excluir Conta
                    </CardTitle>
                    <CardDescription>
                        Ações irreversíveis relacionadas à sua conta
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="rounded-md border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-900/20">
                        <h4 className="mb-2 font-medium text-red-900 dark:text-red-200">Excluir Conta</h4>
                        <p className="mb-4 text-sm text-red-800 dark:text-red-300">
                            Você tem o direito de solicitar a exclusão permanente de todos os seus dados pessoais.
                            Esta ação não pode ser desfeita.
                        </p>

                        <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="destructive">Excluir Minha Conta</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Excluir Conta</DialogTitle>
                                    <DialogDescription>
                                        Tem certeza que deseja excluir sua conta? Todos os seus dados serão perdidos permanentemente.
                                    </DialogDescription>
                                </DialogHeader>

                                <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="reason">Motivo (opcional)</Label>
                                        <Textarea
                                            id="reason"
                                            placeholder="Por que você está nos deixando?"
                                            value={deletionReason}
                                            onChange={(e) => setDeletionReason(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <DialogFooter className="flex-col gap-2 sm:flex-row">
                                    <Button
                                        variant="destructive"
                                        onClick={handleImmediateDeletion}
                                        className="w-full sm:w-auto"
                                    >
                                        Excluir Imediatamente
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={() => document.getElementById("close-dialog")?.click()}
                                        className="w-full sm:w-auto"
                                    >
                                        Cancelar
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>

                    {deletionRequests.length > 0 && (
                        <div>
                            <h4 className="mb-2 text-sm font-medium">Solicitações de Exclusão</h4>
                            <div className="space-y-2">
                                {deletionRequests.map((req) => (
                                    <div key={req.id} className="flex items-center justify-between rounded-md border p-2 text-sm">
                                        <span>{new Date(req.requested_at).toLocaleDateString()}</span>
                                        {getStatusBadge(req.status)}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Export Success Modal */}
            <Dialog open={showExportSuccess} onOpenChange={setShowExportSuccess}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-green-600">
                            <CheckCircleIcon className="h-6 w-6" />
                            Exportação Concluída
                        </DialogTitle>
                        <DialogDescription>
                            Seus dados foram processados com sucesso.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <p className="text-sm text-muted-foreground">
                            O arquivo contendo seu histórico de conversas, agentes e dados de perfil já está disponível para download na lista abaixo.
                        </p>
                    </div>
                    <DialogFooter>
                        <Button onClick={() => setShowExportSuccess(false)}>
                            Entendi
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Success Modal */}
            <Dialog open={showDeleteSuccess} onOpenChange={setShowDeleteSuccess}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-green-600">
                            <CheckCircleIcon className="h-6 w-6" />
                            Conta Excluída
                        </DialogTitle>
                        <DialogDescription>
                            Sua conta foi excluída com sucesso.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <p className="text-sm text-muted-foreground">
                            Todos os seus dados foram removidos permanentemente. Você será desconectado agora.
                        </p>
                    </div>
                    <DialogFooter>
                        <Button onClick={async () => {
                            localStorage.clear()
                            await deleteAccountLogout()
                        }}>
                            Entendi
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
