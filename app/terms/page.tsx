import { DocumentTextIcon, ShieldCheckIcon, ScaleIcon, ExclamationTriangleIcon, CreditCardIcon, UserCircleIcon, StarIcon as GavelIcon, NoSymbolIcon } from "@heroicons/react/24/outline"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import LandingNavbar from "@/components/landing/LandingNavbar"
import LandingFooter from "@/components/landing/LandingFooter"
import { getUser } from "@/utils/auth/queries"

export default async function TermsPage() {
    const user = await getUser();

    return (
        <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white font-sans selection:bg-purple-500/30 overflow-x-hidden">
            <LandingNavbar user={user} />
            <main className="container mx-auto max-w-6xl space-y-8 p-6 pt-32 text-zinc-950 dark:text-zinc-50">
                {/* Hero Section */}
                <div className="space-y-4">
                    <div className="flex items-center gap-3">
                        <ScaleIcon className="h-10 w-10 text-blue-600 dark:text-blue-400" />
                        <div>
                            <h1 className="text-4xl font-bold">Termos de Serviço</h1>
                            <p className="text-muted-foreground">
                                Regras e condições para uso da plataforma OrkestrAI
                            </p>
                        </div>
                    </div>
                </div>

                <Separator />

                {/* Terms Content */}
                <div className="space-y-6">
                    <div>
                        <p className="text-lg text-muted-foreground">
                            Bem-vindo à OrkestrAI. Ao acessar ou usar nossa plataforma, você concorda em ficar vinculado a estes Termos de Serviço.
                            Se você não concordar com qualquer parte destes termos, você não deve usar nossos serviços.
                        </p>
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <UserCircleIcon className="h-5 w-5" />
                                1. Aceitação dos Termos
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>
                                Ao criar uma conta na OrkestrAI, você confirma que tem pelo menos 18 anos de idade e capacidade legal para celebrar este contrato.
                                Você também concorda com nossa <a href="/privacy" className="text-blue-600 dark:text-blue-400 hover:underline">Política de Privacidade</a>,
                                que descreve como coletamos e usamos seus dados.
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <DocumentTextIcon className="h-5 w-5" />
                                2. Descrição do Serviço
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>
                                A OrkestrAI é uma plataforma que permite aos usuários criar, gerenciar e executar Agentes de Inteligência Artificial ("Agentes").
                                Nossos serviços incluem:
                            </p>
                            <ul className="list-disc space-y-1 pl-6">
                                <li>Criação de Agentes personalizados com instruções específicas.</li>
                                <li>Integração de Agentes com ferramentas externas (Google Calendar, Microsoft Teams, etc.).</li>
                                <li>Armazenamento de memória e contexto de conversas.</li>
                                <li>Acesso a modelos de IA de terceiros (OpenAI, Google Gemini, etc.).</li>
                            </ul>
                            <p className="mt-2">
                                Reservamo-nos o direito de modificar, suspender ou descontinuar qualquer parte do serviço a qualquer momento, com ou sem aviso prévio.
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <ShieldCheckIcon className="h-5 w-5" />
                                3. Responsabilidades do Usuário
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>Você é o único responsável pelo uso que faz da plataforma e pelo conteúdo gerado por seus Agentes. Você concorda em NÃO:</p>
                            <ul className="list-disc space-y-1 pl-6">
                                <li>Usar a plataforma para fins ilegais, prejudiciais ou fraudulentos.</li>
                                <li>Criar Agentes que gerem discurso de ódio, violência, discriminação ou conteúdo sexualmente explícito.</li>
                                <li>Tentar violar a segurança da plataforma ou acessar contas de outros usuários.</li>
                                <li>Realizar engenharia reversa ou tentar copiar nossa tecnologia.</li>
                                <li>Sobrecarrregar nossa infraestrutura com requisições excessivas (DDoS).</li>
                            </ul>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <GavelIcon className="h-5 w-5" />
                                4. Propriedade Intelectual
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>
                                <strong>Seu Conteúdo:</strong> Você mantém a propriedade de todos os dados, instruções e configurações que você insere na plataforma ("Conteúdo do Usuário").
                                Você nos concede uma licença mundial, não exclusiva e isenta de royalties para usar, hospedar e processar seu Conteúdo apenas para fornecer o serviço a você.
                            </p>
                            <p className="mt-2">
                                <strong>Nossa Plataforma:</strong> A OrkestrAI e seus logotipos, códigos, designs e tecnologias são propriedade exclusiva da OrkestrAI e estão protegidos por leis de direitos autorais e propriedade intelectual.
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <CreditCardIcon className="h-5 w-5" />
                                5. Pagamentos e Assinaturas
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>
                                Alguns recursos da plataforma exigem uma assinatura paga. Os pagamentos são processados via Stripe.
                            </p>
                            <ul className="list-disc space-y-1 pl-6">
                                <li>As assinaturas são renovadas automaticamente, a menos que canceladas.</li>
                                <li>Você pode cancelar sua assinatura a qualquer momento nas configurações da conta.</li>
                                <li>Não oferecemos reembolsos para períodos parciais de uso, exceto conforme exigido por lei.</li>
                                <li>Podemos alterar os preços mediante aviso prévio de 30 dias.</li>
                            </ul>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <ExclamationTriangleIcon className="h-5 w-5" />
                                6. Limitação de Responsabilidade
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>
                                A plataforma é fornecida "como está" ("as is"). Na extensão máxima permitida por lei, a OrkestrAI NÃO se responsabiliza por:
                            </p>
                            <ul className="list-disc space-y-1 pl-6">
                                <li>Erros, imprecisões ou "alucinações" geradas pelos modelos de IA.</li>
                                <li>Perda de dados, lucros cessantes ou danos indiretos decorrentes do uso da plataforma.</li>
                                <li>Indisponibilidade temporária do serviço.</li>
                                <li>Ações tomadas por Agentes autônomos configurados por você.</li>
                            </ul>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <NoSymbolIcon className="h-5 w-5" />
                                7. Rescisão
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>
                                Podemos suspender ou encerrar sua conta imediatamente se você violar estes Termos.
                                Após a rescisão, seu direito de usar o serviço cessará imediatamente e seus dados poderão ser excluídos.
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="bg-blue-50 dark:bg-blue-950">
                        <CardHeader>
                            <CardTitle>Dúvidas?</CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm">
                            <p>
                                Se você tiver alguma dúvida sobre estes Termos de Serviço, entre em contato conosco:
                            </p>
                            <ul className="mt-2 space-y-1">
                                <li>
                                    <strong>Email:</strong> contato@orkestrai.com.br
                                </li>
                            </ul>
                        </CardContent>
                    </Card>

                    <div className="text-xs text-muted-foreground">
                        <p>Última atualização: {new Date().toLocaleDateString("pt-BR")}</p>
                        <p className="mt-1">
                            Estes termos são regidos pelas leis da República Federativa do Brasil.
                            Qualquer disputa será resolvida no foro da comarca de Goiânia, Goiás.
                        </p>
                    </div>
                </div>
            </main>
            <LandingFooter />
        </div>
    )
}
