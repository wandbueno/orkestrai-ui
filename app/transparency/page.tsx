"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import LandingNavbar from "@/components/landing/LandingNavbar"
import LandingFooter from "@/components/landing/LandingFooter"
import { ChartBarIcon, ServerIcon, MapIcon, DocumentTextIcon, UsersIcon, GlobeAltIcon } from "@heroicons/react/24/outline"
import ReactMarkdown from "react-markdown"

interface ArchitectureInfo {
    system_name: string
    version: string
    architecture_type: string
    core_components: Array<{
        name: string
        description: string
        technologies: string[]
    }>
    agent_flow: {
        description: string
        steps: string[]
    }
    decision_making: string
    models_used: string[]
    open_source_compliance: string
}

interface SocialImpactMetrics {
    total_users: number
    active_agents: number
    productivity_hours_saved: number
    paper_saved_kg: number
    carbon_footprint_reduced_kg: number
    last_updated: string
}

interface RoadmapItem {
    quarter: string
    year: number
    status: "completed" | "in_progress" | "planned"
    features: string[]
}

export default function TransparencyPage() {
    const [architecture, setArchitecture] = useState<ArchitectureInfo | null>(null)
    const [metrics, setMetrics] = useState<SocialImpactMetrics | null>(null)
    const [roadmap, setRoadmap] = useState<RoadmapItem[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchData = async () => {
            const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
            try {
                const [archRes, metricsRes, roadmapRes] = await Promise.all([
                    fetch(`${API_URL}/api/transparency/architecture`),
                    fetch(`${API_URL}/api/transparency/social-impact`),
                    fetch(`${API_URL}/api/transparency/roadmap`)
                ])

                if (archRes.ok) setArchitecture(await archRes.json())

                if (metricsRes.ok) {
                    const data = await metricsRes.json();
                    setMetrics({
                        total_users: data.impact_metrics.total_users_empowered,
                        active_agents: data.impact_metrics.active_agents_deployed,
                        productivity_hours_saved: data.impact_metrics.total_time_saved_hours,
                        paper_saved_kg: 0, // Deprecated
                        carbon_footprint_reduced_kg: 0, // Deprecated
                        last_updated: data.generated_at
                    });
                }

                if (roadmapRes.ok) {
                    const data = await roadmapRes.json();
                    const mappedRoadmap = (data.quarters || []).map((q: any) => ({
                        quarter: q.quarter,
                        year: data.year,
                        status: q.status === "In Progress" ? "in_progress" : "planned",
                        features: q.milestones || []
                    }));
                    setRoadmap(mappedRoadmap);
                }
            } catch (error) {
                console.error("Error fetching transparency data:", error)
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [])

    return (
        <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white font-sans selection:bg-purple-500/30 overflow-x-hidden">
            <LandingNavbar user={null} />

            <main className="container mx-auto max-w-6xl space-y-8 p-6 pt-32 text-zinc-950 dark:text-zinc-50">
                {/* Hero Section */}
                <div className="space-y-4">
                    <div className="flex items-center gap-3">
                        <GlobeAltIcon className="h-10 w-10 text-blue-600 dark:text-blue-400" />
                        <div>
                            <h1 className="text-4xl font-bold">Portal da Transparência</h1>
                            <p className="text-muted-foreground">
                                Compromisso com a arquitetura aberta, impacto social e ética em IA.
                            </p>
                        </div>
                    </div>
                </div>

                <Tabs defaultValue="architecture" className="w-full">
                    <TabsList className="grid w-full grid-cols-3 mb-8">
                        <TabsTrigger value="architecture" className="flex items-center gap-2">
                            <ServerIcon className="h-4 w-4" />
                            Arquitetura Aberta
                        </TabsTrigger>
                        <TabsTrigger value="impact" className="flex items-center gap-2">
                            <ChartBarIcon className="h-4 w-4" />
                            Impacto Social
                        </TabsTrigger>
                        <TabsTrigger value="roadmap" className="flex items-center gap-2">
                            <MapIcon className="h-4 w-4" />
                            Roadmap
                        </TabsTrigger>
                    </TabsList>

                    {/* Architecture Tab */}
                    <TabsContent value="architecture" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Visão Geral do Sistema</CardTitle>
                                <CardDescription>
                                    Nossa arquitetura segue princípios de design modular e transparente.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {loading ? (
                                    <div className="space-y-4">
                                        <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded w-3/4 animate-pulse" />
                                        <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded w-1/2 animate-pulse" />
                                    </div>
                                ) : architecture ? (
                                    <div className="space-y-6">
                                        <div className="prose dark:prose-invert max-w-none">
                                            <p className="text-lg leading-relaxed">
                                                <strong>{architecture.system_name} v{architecture.version}</strong> uses a {architecture.architecture_type}. {architecture.open_source_compliance}
                                            </p>
                                        </div>

                                        <div className="grid gap-6 md:grid-cols-2">
                                            {architecture.core_components?.map((comp, i) => (
                                                <Card key={i} className="bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                                                    <CardHeader>
                                                        <CardTitle className="text-lg">{comp.name}</CardTitle>
                                                    </CardHeader>
                                                    <CardContent className="space-y-4">
                                                        <p className="text-sm text-muted-foreground">{comp.description}</p>
                                                        <div className="flex flex-wrap gap-2">
                                                            {comp.technologies.map((tech, j) => (
                                                                <Badge key={j} variant="secondary">{tech}</Badge>
                                                            ))}
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            ))}
                                        </div>

                                        <div className="mt-8">
                                            <h3 className="text-xl font-semibold mb-4">Fluxo de Agentes</h3>
                                            <p className="mb-4 text-muted-foreground">{architecture.agent_flow?.description}</p>
                                            <ul className="list-disc pl-6 space-y-2">
                                                {architecture.agent_flow?.steps?.map((step, i) => (
                                                    <li key={i} className="text-zinc-700 dark:text-zinc-300">{step}</li>
                                                ))}
                                            </ul>
                                        </div>

                                        <div className="mt-8">
                                            <h3 className="text-xl font-semibold mb-4">Tomada de Decisão & Modelos</h3>
                                            <p className="mb-4 text-zinc-700 dark:text-zinc-300">{architecture.decision_making}</p>
                                            <div className="flex flex-wrap gap-2">
                                                {architecture.models_used?.map((model, i) => (
                                                    <Badge key={i} variant="outline" className="border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300">
                                                        {model}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <p>Não foi possível carregar os dados da arquitetura.</p>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Social Impact Tab */}
                    <TabsContent value="impact" className="space-y-6">
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Usuários Ativos</CardTitle>
                                    <UsersIcon className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">
                                        {metrics?.total_users?.toLocaleString() || "-"}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Membros da comunidade
                                    </p>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Horas Economizadas</CardTitle>
                                    <ChartBarIcon className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">
                                        {metrics?.productivity_hours_saved?.toLocaleString() || "-"}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Produtividade gerada
                                    </p>
                                </CardContent>
                            </Card>
                        </div>

                        <Card className="mt-6">
                            <CardHeader>
                                <CardTitle>Metodologia de Cálculo</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4 text-sm text-muted-foreground">
                                <p>
                                    Nossas métricas de impacto são calculadas com base no uso real da plataforma:
                                </p>
                                <ul className="list-disc pl-6 space-y-2">
                                    <li>
                                        <strong>Horas Economizadas:</strong> Estimativa baseada na complexidade das tarefas automatizadas pelos agentes (média de 15min por interação complexa).
                                    </li>
                                    <li>
                                        <strong>Produtividade:</strong> Baseado no aumento percentual médio de eficiência relatado pelos usuários em tarefas assistidas por IA.
                                    </li>
                                </ul>
                                <p className="pt-4 text-xs">
                                    Última atualização: {metrics ? new Date(metrics.last_updated).toLocaleDateString() : "-"}
                                </p>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Roadmap Tab */}
                    <TabsContent value="roadmap" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Roadmap de Execução</CardTitle>
                                <CardDescription>
                                    Nossos planos para os próximos 12 meses.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="relative border-l border-zinc-200 dark:border-zinc-800 ml-3 space-y-8 py-4">
                                    {roadmap.map((item, i) => (
                                        <div key={i} className="relative pl-8">
                                            <span className={`absolute -left-1.5 top-1.5 h-3 w-3 rounded-full border-2 border-white dark:border-zinc-950 ${item.status === "completed" ? "bg-green-500" :
                                                item.status === "in_progress" ? "bg-blue-500" : "bg-zinc-300 dark:bg-zinc-700"
                                                }`} />

                                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                                                <h3 className="text-lg font-semibold">
                                                    {item.quarter} {item.year}
                                                </h3>
                                                <Badge variant={
                                                    item.status === "completed" ? "default" :
                                                        item.status === "in_progress" ? "secondary" : "outline"
                                                }>
                                                    {item.status === "completed" ? "Concluído" :
                                                        item.status === "in_progress" ? "Em Progresso" : "Planejado"}
                                                </Badge>
                                            </div>

                                            <ul className="space-y-2">
                                                {item.features.map((feature, j) => (
                                                    <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                                                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-zinc-400 dark:bg-zinc-600 flex-shrink-0" />
                                                        {feature}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </main>
            <LandingFooter />
        </div>
    )
}
