import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Eye,
  Gauge,
  Layers3,
  Lock,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Workflow,
  Zap,
} from 'lucide-react'

const valuePillars = [
  {
    title: 'Publicação backend-first',
    description: 'A publicação e o agendamento passam por uma camada operacional real, com fila, status persistido e leitura clara do que aconteceu.',
    icon: Sparkles,
  },
  {
    title: 'Recuperação guiada',
    description: 'Quando algo falha, a plataforma classifica o problema, sugere a próxima ação e abre o recorte certo em Admin, Contas ou Settings.',
    icon: CalendarClock,
  },
  {
    title: 'Operação local-first',
    description: 'Banco, auth, storage e IA local entram como prioridade para dar mais privacidade, previsibilidade e controle de custo.',
    icon: BarChart3,
  },
]

const stepFlow = [
  {
    step: '01',
    title: 'Conecte contas e conectores',
    description: 'Prepare OAuth, variáveis do conector e destinos de publicação com uma leitura clara do que já está pronto e do que ainda falta.',
  },
  {
    step: '02',
    title: 'Crie, revise e agende',
    description: 'Produza com IA, ajuste manualmente e envie para o calendário ou para publicação imediata com o mesmo fluxo.',
  },
  {
    step: '03',
    title: 'Monitore fila e recuperação',
    description: 'Se houver erro, o sistema mostra categoria de falha, cooldown, retry automático, DLQ e ação recomendada por item.',
  },
  {
    step: '04',
    title: 'Aprenda com dados reais',
    description: 'Dashboard, Calendar, Analytics, Contas e Settings viram pontos de entrada operacionais, não apenas telas de consulta.',
  },
]

const reasonsToBuy = [
  'Não depende de tentativa e erro cega: a operação mostra onde travou e o que fazer em seguida.',
  'Reduz retrabalho com retry inteligente, cooldown, DLQ e recuperação guiada de contas e tokens.',
  'Conecta criação, publicação, monitoramento e correção em um fluxo único, sem saltos entre ferramentas.',
  'Permite vender privacidade e controle real com arquitetura local-first e IA híbrida.',
]

const featureHighlights = [
  {
    title: 'Admin que opera de verdade',
    description: 'O painel não só mostra números: ele expõe fila ativa, cooldown, DLQ, contas críticas e a prioridade operacional do momento.',
    icon: Lock,
  },
  {
    title: 'Navegação contextual',
    description: 'Os cards e alertas abrem exatamente o recorte certo em Admin, Contas, Settings, Dashboard, Calendar e Analytics.',
    icon: Gauge,
  },
  {
    title: 'Recuperação operacional',
    description: 'Token expirado, erro de credencial, falha de API, sync pendente e itens quarentenados já têm leitura e ação recomendada.',
    icon: BrainCircuit,
  },
  {
    title: 'Local-first e híbrido',
    description: 'Você pode operar com stack local por padrão e usar serviços externos apenas como fallback quando fizer sentido.',
    icon: Workflow,
  },
]

const proofBlocks = [
  {
    label: 'Recuperação',
    value: 'retry + DLQ',
    detail: 'para não perder operação quando algo falha',
  },
  {
    label: 'Navegação',
    value: 'superfícies conectadas',
    detail: 'cada alerta abre o ponto certo para agir',
  },
  {
    label: 'Arquitetura',
    value: 'local-first',
    detail: 'dados, modelos e operação sob sua governança',
  },
]

const platformDifferentials = [
  {
    title: 'Publicação com rastreabilidade',
    description: 'Cada publicação ou agendamento passa pela camada operacional, gerando status, eventos, origem e contexto para auditoria e suporte.',
    icon: Layers3,
  },
  {
    title: 'Contas e tokens sob controle',
    description: 'A plataforma já detecta token expirado, tenta refresh quando possível e orienta a recuperação por OAuth, conector ou sync.',
    icon: ShieldCheck,
  },
  {
    title: 'Fila inteligente em vez de fila cega',
    description: 'Falhas recuperáveis entram em cooldown com ETA. Falhas terminais viram DLQ com severidade, prescrição e ação principal.',
    icon: Gauge,
  },
  {
    title: 'IA integrada à operação',
    description: 'A criação com IA deixa de ser isolada e passa a conviver com calendário, contas, métricas e monitoração operacional.',
    icon: BrainCircuit,
  },
]

const audienceProfiles = [
  {
    title: 'Creator ou infoprodutor',
    description: 'Para quem quer produzir com mais consistência sem depender de planilha, ferramenta solta e tentativa manual para descobrir o que travou.',
    bullets: ['Cria com IA e revisa rápido', 'Agenda e acompanha o calendário', 'Entende falhas sem depender de suporte técnico'],
    icon: Sparkles,
  },
  {
    title: 'Agência ou time enxuto',
    description: 'Para operações que precisam publicar em mais de um canal, manter cadência e responder rápido quando conta, token ou integração saem do ideal.',
    bullets: ['Centraliza filas, contas e conectores', 'Ganha visibilidade de cooldown e DLQ', 'Reduz retrabalho na operação diária'],
    icon: Layers3,
  },
  {
    title: 'Operação privada local-first',
    description: 'Para quem valoriza governança de dados, stack própria e liberdade para usar IA local no dia a dia com fallback externo só quando necessário.',
    bullets: ['Banco e operação sob seu controle', 'Modelos locais como prioridade', 'Mais previsibilidade de custo e privacidade'],
    icon: Lock,
  },
]

const recoveryFlow = [
  {
    title: 'A plataforma detecta o tipo de problema',
    description: 'Falhas de token, credencial, configuração, API ou rate limit deixam de ser apenas um erro solto.',
  },
  {
    title: 'Ela mostra a prioridade e o próximo passo',
    description: 'Admin, Contas e Settings apontam onde agir e qual é a ação mais direta para destravar a operação.',
  },
  {
    title: 'Ela separa o que pode esperar do que exige ação humana',
    description: 'Retries recuperáveis entram em cooldown com ETA; casos terminais viram DLQ ou quarentena com leitura clara.',
  },
  {
    title: 'Ela transforma monitoramento em ação',
    description: 'Os cards e alertas abrem o recorte certo para corrigir o problema sem navegação cega entre telas.',
  },
]

const comparisonRows = [
  {
    topic: 'Publicação',
    generic: 'Dispara a ação, mas explica pouco quando algo sai do ideal.',
    platform: 'Publica com backend operacional, fila rastreável e status persistido.',
  },
  {
    topic: 'Falhas',
    generic: 'Mostra erro bruto ou exige investigação manual.',
    platform: 'Classifica falhas, sugere ação e separa retry, cooldown, DLQ e quarentena.',
  },
  {
    topic: 'Navegação',
    generic: 'Exige pular entre várias telas para entender o contexto.',
    platform: 'Cada alerta abre o ponto certo em Admin, Contas, Settings, Dashboard, Calendar ou Analytics.',
  },
  {
    topic: 'Arquitetura',
    generic: 'Depende de SaaS externos como padrão.',
    platform: 'Prioriza operação local-first e IA híbrida com mais controle e privacidade.',
  },
]

const planTeasers = [
  {
    name: 'Starter',
    price: 'R$ 29',
    description: 'Para creators e profissionais que querem começar rápido.',
  },
  {
    name: 'Professional',
    price: 'R$ 79',
    description: 'Para quem quer mais volume, mais métricas e fluxo completo.',
    featured: true,
  },
  {
    name: 'Private Studio',
    price: 'Custom',
    description: 'Versão local-first para quem deseja controlar stack, modelos e operação.',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#050816] text-slate-100">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(124,58,237,0.22),_transparent_28%),radial-gradient(circle_at_80%_20%,_rgba(14,165,233,0.16),_transparent_24%),linear-gradient(180deg,#050816_0%,#0b1120_42%,#020617_100%)]" />

      <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 shadow-lg shadow-violet-900/40">
              <span className="text-sm font-bold text-white">AC</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">AutoCreate AI</p>
              <p className="text-xs text-slate-400">Content OS local-first</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-slate-300 lg:flex">
            <a href="#diferenciais" className="transition hover:text-white">Diferenciais</a>
            <a href="#como-funciona" className="transition hover:text-white">Como funciona</a>
            <a href="#ganhos" className="transition hover:text-white">Ganhos</a>
            <a href="#monitoramento" className="transition hover:text-white">Monitoramento</a>
            <Link to="/pricing" className="transition hover:text-white">Planos</Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link to="/auth/login">
              <Button variant="ghost" className="text-slate-200 hover:bg-white/10 hover:text-white">Entrar</Button>
            </Link>
            <Link to="/auth/register">
              <Button className="rounded-full">Criar Conta</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative">
        <section className="overflow-hidden px-4 pb-20 pt-16 sm:px-6 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="space-y-8"
            >
              <div className="space-y-4">
                <Badge className="border border-violet-400/30 bg-violet-500/10 text-violet-100">
                  Conteúdo, publicação e recuperação operacional em um só produto
                </Badge>
                <h1 className="max-w-4xl text-5xl font-semibold tracking-tight text-white sm:text-6xl xl:text-7xl">
                  A plataforma para sair da ideia e chegar em{' '}
                  <span className="bg-gradient-to-r from-violet-300 via-white to-cyan-300 bg-clip-text text-transparent">
                    publicação monitorada, recuperável e explicável
                  </span>
                </h1>
                <p className="max-w-2xl text-lg leading-8 text-slate-300">
                  O AutoCreate AI já está evoluindo para ser um sistema de conteúdo com backend operacional real:
                  cria com IA, agenda, publica, detecta falhas, orienta recuperação e conecta cada alerta ao ponto certo de ação.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/auth/register">
                  <Button size="lg" className="rounded-full px-8 text-base">
                    Começar Gratuitamente
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <Link to="/pricing">
                  <Button size="lg" variant="outline" className="rounded-full border-white/15 bg-white/5 px-8 text-base text-white hover:bg-white/10">
                    Ver Planos
                    <ChevronRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {proofBlocks.map((block) => (
                  <div key={block.label} className="rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{block.label}</p>
                    <p className="mt-3 text-2xl font-semibold text-white">{block.value}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-400">{block.detail}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.1, ease: 'easeOut' }}
              className="relative"
            >
              <div className="absolute -left-10 top-10 h-28 w-28 rounded-full bg-violet-500/20 blur-3xl" />
              <div className="absolute -right-8 bottom-8 h-36 w-36 rounded-full bg-cyan-400/15 blur-3xl" />

              <div className="rounded-[32px] border border-white/10 bg-slate-900/70 p-4 shadow-2xl shadow-black/30 backdrop-blur-2xl">
                <div className="rounded-[28px] border border-white/10 bg-slate-950/90 p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-white">Control Room</p>
                      <p className="text-sm text-slate-400">Criação, agenda, sinais e operação</p>
                    </div>
                    <Badge className="border border-emerald-400/20 bg-emerald-500/10 text-emerald-200">Local-first</Badge>
                  </div>

                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <SurfaceCard title="Pipeline de conteúdo" icon={Sparkles}>
                      Briefing → geração → revisão → publicação → métricas
                    </SurfaceCard>
                    <SurfaceCard title="Operação em foco" icon={Gauge}>
                      Fila ativa, cooldown, DLQ, contas críticas e prioridade do momento
                    </SurfaceCard>
                    <SurfaceCard title="Modelos e providers" icon={BrainCircuit}>
                      LLM local no dia a dia, fallback externo quando necessário
                    </SurfaceCard>
                    <SurfaceCard title="Analytics úteis" icon={TrendingUp}>
                      Alcance, engajamento, origem dos dados e atalhos para agir
                    </SurfaceCard>
                  </div>

                  <div className="mt-4 rounded-3xl border border-white/10 bg-white/5 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-white">Fluxo recomendado</p>
                        <p className="text-sm text-slate-400">Da ideia até a correção operacional</p>
                      </div>
                      <PlayCircle className="h-5 w-5 text-violet-300" />
                    </div>
                    <div className="mt-4 space-y-3">
                      {['Defina objetivo e canal', 'Gere a primeira versão com IA', 'Agende ou publique', 'Monitore, recupere e itere'].map((item, index) => (
                        <div key={item} className="flex items-center gap-3 rounded-2xl border border-white/8 bg-slate-900/60 px-4 py-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-500/15 text-sm font-semibold text-violet-200">
                            {index + 1}
                          </div>
                          <span className="text-sm text-slate-200">{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section id="diferenciais" className="border-y border-white/8 bg-white/[0.03] px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 text-center">
              <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Diferenciais reais</p>
              <h2 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                O valor não está só em gerar conteúdo. Está em conseguir operar sem escuro.
              </h2>
              <p className="mx-auto mt-4 max-w-3xl text-lg leading-8 text-slate-300">
                Em vez de vender uma IA genérica para posts, a plataforma está sendo construída para unir criação, execução e recuperação operacional.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {platformDifferentials.map((item) => (
                <Card key={item.title} className="border-white/10 bg-slate-950/70 text-white backdrop-blur-xl">
                  <CardHeader>
                    <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-200">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <CardTitle>{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-7 text-slate-300">{item.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 text-center">
              <p className="text-sm uppercase tracking-[0.28em] text-violet-300">Para quem é</p>
              <h2 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                A plataforma faz mais sentido para quem não quer crescer no escuro
              </h2>
              <p className="mx-auto mt-4 max-w-3xl text-lg leading-8 text-slate-300">
                O foco não é só gerar conteúdo. É sustentar uma operação de publicação com clareza, recuperação e controle.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {audienceProfiles.map((item) => (
                <Card key={item.title} className="border-white/10 bg-slate-950/70 text-white backdrop-blur-xl">
                  <CardHeader>
                    <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-200">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <CardTitle>{item.title}</CardTitle>
                    <CardDescription className="text-slate-300">{item.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {item.bullets.map((bullet) => (
                      <div key={bullet} className="flex items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-300" />
                        <p className="text-sm leading-6 text-slate-200">{bullet}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="ganhos" className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 text-center">
              <p className="text-sm uppercase tracking-[0.28em] text-violet-300">Por que assinar</p>
              <h2 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                O ganho não está só em criar mais rápido. Está em operar melhor.
              </h2>
              <p className="mx-auto mt-4 max-w-3xl text-lg leading-8 text-slate-300">
                A proposta do produto é reduzir dispersão, organizar execução e transformar conteúdo em um sistema que também sabe se recuperar.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
              <Card className="border-white/10 bg-white/5 text-white shadow-2xl shadow-black/20 backdrop-blur-xl">
                <CardHeader>
                  <CardTitle className="text-2xl">O que o cliente compra de fato</CardTitle>
                  <CardDescription className="text-slate-300">
                    Menos improviso, mais controle e um processo que mostra o próximo passo quando a operação sai do ideal.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                  {reasonsToBuy.map((reason) => (
                    <div key={reason} className="rounded-2xl border border-white/8 bg-slate-950/60 p-4">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-300" />
                        <p className="text-sm leading-6 text-slate-200">{reason}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="border-white/10 bg-slate-950/70 text-white shadow-2xl shadow-black/20 backdrop-blur-xl">
                <CardHeader>
                  <CardTitle className="text-2xl">O que muda no dia a dia</CardTitle>
                  <CardDescription className="text-slate-300">
                    A plataforma foi pensada para creators, times enxutos e operações que precisam publicar sem perder contexto técnico.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-2xl border border-violet-400/15 bg-violet-500/10 p-4">
                    <p className="text-sm font-medium text-white">Antes</p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      Ideias espalhadas, publicação sem rastreio, falhas pouco explicadas e muito tempo perdido tentando descobrir onde agir.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-cyan-400/15 bg-cyan-500/10 p-4">
                    <p className="text-sm font-medium text-white">Depois</p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      Um fluxo contínuo de criação, publicação, monitoramento e recuperação com menos atrito e mais previsibilidade operacional.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="border-y border-white/8 bg-white/[0.03] px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <Card className="border-white/10 bg-slate-950/70 text-white shadow-2xl shadow-black/20 backdrop-blur-xl">
              <CardHeader>
                <CardTitle className="text-3xl">Quando algo falha, a operação não fica no escuro</CardTitle>
                <CardDescription className="text-slate-300">
                  Esse é um dos diferenciais mais fortes do produto: a plataforma não só executa, ela também orienta recuperação.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {recoveryFlow.map((item, index) => (
                  <div key={item.title} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                    <div className="flex items-start gap-4">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-500/15 text-sm font-semibold text-violet-200">
                        {index + 1}
                      </div>
                      <div>
                        <p className="text-base font-medium text-white">{item.title}</p>
                        <p className="mt-2 text-sm leading-6 text-slate-300">{item.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-white/[0.04] text-white backdrop-blur-xl">
              <CardHeader>
                <CardTitle className="text-3xl">Por que isso é diferente de uma ferramenta genérica</CardTitle>
                <CardDescription className="text-slate-300">
                  O AutoCreate AI começa a sair da categoria de “gerador de post” e entra mais no território de sistema operacional de conteúdo.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {comparisonRows.map((row) => (
                  <div key={row.topic} className="rounded-2xl border border-white/8 bg-slate-950/60 p-4">
                    <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500">{row.topic}</p>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">Genérico</p>
                        <p className="mt-2 text-sm leading-6 text-slate-300">{row.generic}</p>
                      </div>
                      <div className="rounded-2xl border border-emerald-400/15 bg-emerald-500/10 p-3">
                        <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-200">AutoCreate AI</p>
                        <p className="mt-2 text-sm leading-6 text-emerald-50/90">{row.platform}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="como-funciona" className="border-y border-white/8 bg-white/[0.03] px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-14 text-center">
              <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Passo a passo</p>
              <h2 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                Uma experiência guiada do setup até o monitoramento
              </h2>
              <p className="mx-auto mt-4 max-w-3xl text-lg leading-8 text-slate-300">
                A plataforma precisa ensinar e operar. Principalmente para quem quer misturar SaaS, automação, publicação real e modelos locais.
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-4">
              {stepFlow.map((item, index) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.45, delay: index * 0.08 }}
                >
                  <Card className="h-full border-white/10 bg-slate-950/70 text-white backdrop-blur-xl">
                    <CardHeader>
                      <p className="text-sm uppercase tracking-[0.24em] text-violet-300">{item.step}</p>
                      <CardTitle className="text-2xl">{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-7 text-slate-300">{item.description}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section id="monitoramento" className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <Card className="border-white/10 bg-slate-950/70 text-white shadow-2xl shadow-black/20 backdrop-blur-xl">
              <CardHeader>
                <CardTitle className="text-3xl">Monitoramento que realmente ajuda a decidir</CardTitle>
                <CardDescription className="text-slate-300">
                  Não basta publicar. O diferencial está em enxergar timing, resposta do público, mix de canais e qualidade da operação em tempo real.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {featureHighlights.map((item) => (
                  <div key={item.title} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                    <div className="flex items-start gap-4">
                      <div className="rounded-2xl bg-violet-500/10 p-3 text-violet-200">
                        <item.icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-base font-medium text-white">{item.title}</p>
                        <p className="mt-2 text-sm leading-6 text-slate-300">{item.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="grid gap-6">
              {valuePillars.map((pillar, index) => (
                <motion.div
                  key={pillar.title}
                  initial={{ opacity: 0, x: 24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{ duration: 0.45, delay: index * 0.08 }}
                >
                  <Card className="border-white/10 bg-white/[0.04] text-white backdrop-blur-xl">
                    <CardHeader>
                      <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-200">
                        <pillar.icon className="h-5 w-5" />
                      </div>
                      <CardTitle>{pillar.title}</CardTitle>
                      <CardDescription className="text-slate-300">{pillar.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </motion.div>
              ))}

              <Card className="border-emerald-400/15 bg-emerald-500/10 text-white backdrop-blur-xl">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <ShieldCheck className="mt-1 h-6 w-6 text-emerald-300" />
                    <div>
                      <p className="text-lg font-medium">Ideal para operação privada e exploratória</p>
                      <p className="mt-2 text-sm leading-7 text-emerald-50/90">
                        Se você quer testar modelos, controlar o banco, publicar com rastreabilidade e ainda ter uma UX premium, essa direção faz muito sentido.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="border-y border-white/8 bg-white/[0.03] px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-violet-300">Conversão</p>
                <h2 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                  Escolha um caminho de entrada e evolua conforme sua operação amadurece
                </h2>
              </div>
              <Link to="/pricing">
                <Button variant="outline" className="rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10">
                  Ver comparação completa
                </Button>
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {planTeasers.map((plan) => (
                <Card key={plan.name} className={`border-white/10 text-white backdrop-blur-xl ${plan.featured ? 'bg-violet-500/10 shadow-2xl shadow-violet-900/20' : 'bg-slate-950/70'}`}>
                  <CardHeader>
                    {plan.featured && (
                      <Badge className="mb-3 w-fit border border-violet-300/30 bg-violet-300/10 text-violet-100">
                        Mais recomendado
                      </Badge>
                    )}
                    <CardTitle className="text-2xl">{plan.name}</CardTitle>
                    <CardDescription className="text-slate-300">{plan.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-4xl font-semibold text-white">{plan.price}</p>
                    <p className="mt-2 text-sm text-slate-400">
                      {plan.name === 'Private Studio'
                        ? 'Para quem quer personalização, stack própria e uso local-first.'
                        : 'Comece com menos atrito e evolua para um fluxo mais completo.'}
                    </p>
                    <div className="mt-6">
                      <Link to="/auth/register">
                        <Button className="w-full rounded-full">
                          Experimentar agora
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl rounded-[36px] border border-white/10 bg-gradient-to-r from-violet-500/14 via-slate-900 to-cyan-500/12 p-8 shadow-2xl shadow-black/20 backdrop-blur-2xl sm:p-12">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-3xl">
                <p className="text-sm uppercase tracking-[0.28em] text-violet-200">Pronto para ativar a operação</p>
                <h2 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                  Entre agora e comece a montar um sistema de conteúdo mais inteligente, controlado e lucrativo
                </h2>
                <p className="mt-4 text-lg leading-8 text-slate-200/90">
                  A ideia aqui não é só automatizar post. É estruturar uma máquina de conteúdo com menos desperdício, mais clareza e com capacidade real de monitorar, corrigir e evoluir.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link to="/auth/register">
                  <Button size="lg" className="w-full rounded-full px-8">
                    Criar Conta Agora
                    <Zap className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <Link to="/auth/login">
                  <Button size="lg" variant="outline" className="w-full rounded-full border-white/15 bg-white/5 px-8 text-white hover:bg-white/10">
                    Entrar no Studio
                    <Eye className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/8 bg-slate-950/70 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400">
              <span className="text-sm font-bold text-white">AC</span>
            </div>
            <div>
              <p className="text-sm font-medium text-white">AutoCreate AI</p>
              <p className="text-xs text-slate-400">Conteúdo, operação e IA em um só fluxo</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-400">
            <Link to="/pricing" className="transition hover:text-white">Planos</Link>
            <Link to="/auth/login" className="transition hover:text-white">Entrar</Link>
            <Link to="/auth/register" className="transition hover:text-white">Cadastrar</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

function SurfaceCard({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon: typeof Sparkles
  children: React.ReactNode
}) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-violet-500/10 p-2.5 text-violet-200">
          <Icon className="h-4 w-4" />
        </div>
        <p className="text-sm font-medium text-white">{title}</p>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-300">{children}</p>
    </div>
  )
}
