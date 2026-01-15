import { ShieldCheckIcon, LockClosedIcon, EyeIcon, DocumentTextIcon, UserMinusIcon, ArrowDownTrayIcon } from "@heroicons/react/24/outline"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { PrivacyDashboard } from "@/components/lgpd/PrivacyDashboard"
import LandingNavbar from "@/components/landing/LandingNavbar"
import LandingFooter from "@/components/landing/LandingFooter"
import { getUser } from "@/utils/auth/queries"

export default async function PrivacyPage() {
    const user = await getUser();

    return (
        <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white font-sans selection:bg-purple-500/30 overflow-x-hidden">
            <LandingNavbar user={user} />
            <main className="container mx-auto max-w-6xl space-y-8 p-6 pt-32 text-zinc-950 dark:text-zinc-50">
                {/* Hero Section */}
                <div className="space-y-4">
                    <div className="flex items-center gap-3">
                        <ShieldCheckIcon className="h-10 w-10 text-blue-600 dark:text-blue-400" />
                        <div>
                            <h1 className="text-4xl font-bold">Política de Privacidade</h1>
                            <p className="text-muted-foreground">
                                Conformidade com a LGPD (Lei Geral de Proteção de Dados)
                            </p>
                        </div>
                    </div>
                </div>

                <Separator />

                {/* Privacy Dashboard */}
                <PrivacyDashboard />

                <Separator />

                {/* Privacy Policy Content */}
                <div className="space-y-6">
                    <h2 className="text-2xl font-bold">Nossa Política de Privacidade</h2>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <LockClosedIcon className="h-5 w-5" />
                                Coleta de Dados
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>Coletamos os seguintes tipos de dados pessoais:</p>
                            <ul className="list-disc space-y-1 pl-6">
                                <li>
                                    <strong>Dados de Cadastro:</strong> Nome, email, senha (criptografada)
                                </li>
                                <li>
                                    <strong>Dados de Uso:</strong> Conversas com agentes, agentes criados, preferências
                                </li>
                                <li>
                                    <strong>Dados Técnicos:</strong> Endereço IP, navegador, dispositivo
                                </li>
                                <li>
                                    <strong>Dados de Pagamento:</strong> Informações de assinatura (processadas via
                                    Stripe)
                                </li>
                            </ul>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <EyeIcon className="h-5 w-5" />
                                Uso dos Dados
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>Utilizamos seus dados para:</p>
                            <ul className="list-disc space-y-1 pl-6">
                                <li>Fornecer e melhorar nossos serviços de IA</li>
                                <li>Personalizar sua experiência na plataforma</li>
                                <li>Processar pagamentos e gerenciar assinaturas</li>
                                <li>Enviar notificações importantes sobre sua conta</li>
                                <li>Cumprir obrigações legais e regulatórias</li>
                            </ul>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <ShieldCheckIcon className="h-5 w-5" />
                                Segurança dos Dados
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>Implementamos medidas de segurança robustas:</p>
                            <ul className="list-disc space-y-1 pl-6">
                                <li>Criptografia de dados em trânsito (HTTPS/TLS)</li>
                                <li>Criptografia de dados em repouso (banco de dados)</li>
                                <li>Autenticação segura com tokens JWT</li>
                                <li>Logs de auditoria para operações sensíveis</li>
                                <li>Backups regulares e recuperação de desastres</li>
                            </ul>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <DocumentTextIcon className="h-5 w-5" />
                                Seus Direitos (LGPD)
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>De acordo com a LGPD, você tem os seguintes direitos:</p>
                            <ul className="list-disc space-y-1 pl-6">
                                <li>
                                    <strong>Confirmação e Acesso:</strong> Confirmar se tratamos seus dados e acessá-los
                                </li>
                                <li>
                                    <strong>Correção:</strong> Corrigir dados incompletos, inexatos ou desatualizados
                                </li>
                                <li>
                                    <strong>Anonimização ou Bloqueio:</strong> Solicitar anonimização ou bloqueio de
                                    dados desnecessários
                                </li>
                                <li>
                                    <strong>Eliminação:</strong> Solicitar a exclusão de dados tratados com seu
                                    consentimento
                                </li>
                                <li>
                                    <strong>Portabilidade:</strong> Solicitar a portabilidade dos dados a outro
                                    fornecedor
                                </li>
                                <li>
                                    <strong>Revogação do Consentimento:</strong> Revogar o consentimento a qualquer
                                    momento
                                </li>
                            </ul>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <ArrowDownTrayIcon className="h-5 w-5" />
                                Compartilhamento de Dados
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>Compartilhamos seus dados apenas quando necessário:</p>
                            <ul className="list-disc space-y-1 pl-6">
                                <li>
                                    <strong>Provedores de IA:</strong> OpenAI, Anthropic, Google (para processamento de
                                    conversas)
                                </li>
                                <li>
                                    <strong>Processamento de Pagamentos:</strong> Stripe (para assinaturas)
                                </li>
                                <li>
                                    <strong>Infraestrutura:</strong> Provedores de cloud (AWS, Google Cloud)
                                </li>
                                <li>
                                    <strong>Obrigações Legais:</strong> Autoridades quando exigido por lei
                                </li>
                            </ul>
                            <p className="mt-2">
                                <strong>Importante:</strong> Nunca vendemos seus dados pessoais a terceiros.
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <UserMinusIcon className="h-5 w-5" />
                                Retenção de Dados
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>Mantemos seus dados pelo tempo necessário para:</p>
                            <ul className="list-disc space-y-1 pl-6">
                                <li>Fornecer nossos serviços enquanto sua conta estiver ativa</li>
                                <li>Cumprir obrigações legais (ex: registros fiscais por 5 anos)</li>
                                <li>Resolver disputas e fazer cumprir nossos acordos</li>
                            </ul>
                            <p className="mt-2">
                                Após a exclusão da conta, seus dados serão permanentemente removidos em até 30 dias,
                                exceto quando a retenção for exigida por lei.
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="bg-blue-50 dark:bg-blue-950">
                        <CardHeader>
                            <CardTitle>Contato</CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm">
                            <p>
                                Para exercer seus direitos ou esclarecer dúvidas sobre privacidade, entre em contato:
                            </p>
                            <ul className="mt-2 space-y-1">
                                <li>
                                    <strong>Email:</strong> contato@orkestrai.com.br
                                </li>
                                <li>
                                    <strong>Encarregado de Dados (DPO):</strong> contato@orkestrai.com.br
                                </li>
                            </ul>
                        </CardContent>
                    </Card>

                    <div className="text-xs text-muted-foreground">
                        <p>Última atualização: {new Date().toLocaleDateString("pt-BR")}</p>
                        <p className="mt-1">
                            Esta política está em conformidade com a Lei nº 13.709/2018 (LGPD) e pode ser atualizada
                            periodicamente.
                        </p>
                    </div>
                </div>
            </main>
            <LandingFooter />
        </div>
    )
}
