import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowRight, Check, CheckCircle2, Gauge, Layers3, Lock, ShieldCheck, Sparkles, X } from 'lucide-react'

type BillingCycle = 'monthly' | 'yearly'

type Plan = {
  name: string
  slug: string
  tagline: string
  audience: string
  featured?: boolean
  priceLabel: Record<BillingCycle, string>
  yearlyHelper?: string
  highlight: string
  ctaLabel: string
  features: string[]
  limitations?: string[]
}

const plans: Plan[] = [
  {
    name: 'Starter',
    slug: 'starter',
    tagline: 'Para sair do improviso e ganhar cadência',
    audience: 'Creators, freelancers e profissionais que querem começar com uma operação enxuta.',
    priceLabel: {
      monthly: 'R$ 29',
      yearly: 'R$ 290',
    },
    yearlyHelper: 'Equivale a menos de R$ 25/mês no anual.',
    highlight: 'Começa com IA, calendário e visão básica da operação.',
    ctaLabel: 'Começar no Starter',
    features: [
      'Criação de conteúdo com IA',
      'Calendário e agendamento essencial',
      '1 conta social conectada',
      'Leitura básica de métricas',
      'Entrada simples no fluxo operacional',
      'Suporte por email',
    ],
    limitations: [
      'Sem foco em operação multi-canal',
      'Sem prioridade comercial',
      'Sem camada dedicada local-first',
    ],
  },
  {
    name: 'Professional',
    slug: 'professional',
    tagline: 'Para operar conteúdo com mais controle e previsibilidade',
    audience: 'Profissionais, pequenas equipes e agências enxutas que já precisam de escala e resposta rápida.',
    featured: true,
    priceLabel: {
      monthly: 'R$ 79',
      yearly: 'R$ 790',
    },
    yearlyHelper: 'Economia equivalente a 2 meses no plano anual.',
    highlight: 'É o melhor ponto entre criação, publicação, recuperação e leitura operacional.',
    ctaLabel: 'Escolher Professional',
    features: [
      'Posts ilimitados',
      'Até 5 contas sociais',
      'IA mais forte no dia a dia',
      'Dashboard, Calendar e Analytics completos',
      'Admin com fila, cooldown e leitura de falhas',
      'Recuperação guiada de contas e tokens',
      'Exportação de relatórios',
      'Suporte prioritário',
    ],
  },
  {
    name: 'Private Studio',
    slug: 'private-studio',
    tagline: 'Para quem quer controle real da stack e da operação',
    audience: 'Operações privadas, estúdios internos e times que querem local-first, governança e flexibilidade.',
    priceLabel: {
      monthly: 'Sob consulta',
      yearly: 'Sob consulta',
    },
    highlight: 'Faz sentido quando privacidade, operação própria e IA híbrida viram prioridade do negócio.',
    ctaLabel: 'Falar sobre Private Studio',
    features: [
      'Arquitetura local-first priorizada',
      'Operação híbrida com IA local e fallback externo',
      'Contas e conectores sob governança própria',
      'Customização de fluxo operacional',
      'Acompanhamento consultivo',
      'Possibilidade de ambiente mais dedicado',
    ],
    limitations: ['Escopo e investimento definidos por necessidade operacional real.'],
  },
]

const valueSignals = [
  {
    label: 'Mais que geração',
    title: 'Você paga por operação explicável',
    description: 'Os planos começam na criação, mas o valor real cresce quando a publicação, a recuperação e a leitura operacional entram no mesmo fluxo.',
    icon: Gauge,
  },
  {
    label: 'Mais previsibilidade',
    title: 'Você não fica no escuro quando algo falha',
    description: 'Fila, cooldown, retries e contexto operacional ajudam a entender o que aconteceu e o que fazer em seguida.',
    icon: ShieldCheck,
  },
  {
    label: 'Mais controle',
    title: 'Você escolhe entre SaaS simples ou direção local-first',
    description: 'O produto já aponta uma evolução real para operações que precisam mais privacidade, governança e flexibilidade.',
    icon: Lock,
  },
]

const fitGuide = [
  {
    plan: 'Starter',
    summary: 'Ideal para validar rotina, sair do improviso e começar a organizar criação + publicação sem complexidade.',
  },
  {
    plan: 'Professional',
    summary: 'Ideal para quem já depende do conteúdo como operação recorrente e quer mais rastreabilidade, leitura e recuperação.',
  },
  {
    plan: 'Private Studio',
    summary: 'Ideal para quem quer tratar a plataforma como infraestrutura própria de conteúdo e operação.',
  },
]

const comparisonRows = [
  {
    feature: 'Criação com IA',
    starter: true,
    professional: true,
    privateStudio: true,
  },
  {
    feature: 'Agendamento e calendário',
    starter: true,
    professional: true,
    privateStudio: true,
  },
  {
    feature: 'Múltiplas contas sociais',
    starter: false,
    professional: true,
    privateStudio: true,
  },
  {
    feature: 'Leitura operacional mais forte',
    starter: false,
    professional: true,
    privateStudio: true,
  },
  {
    feature: 'Recuperação guiada de falhas e tokens',
    starter: false,
    professional: true,
    privateStudio: true,
  },
  {
    feature: 'Direção local-first / híbrida',
    starter: false,
    professional: false,
    privateStudio: true,
  },
  {
    feature: 'Customização operacional',
    starter: false,
    professional: false,
    privateStudio: true,
  },
]

const faqs = [
  {
    q: 'Posso começar pequeno e evoluir depois?',
    a: 'Sim. A ideia é permitir começar com menos complexidade e subir de plano quando a operação pedir mais contas, mais controle e mais leitura operacional.',
  },
  {
    q: 'O valor está só na IA?',
    a: 'Não. A IA acelera a criação, mas o diferencial maior da plataforma é juntar criação, publicação, monitoramento e recuperação em um fluxo só.',
  },
  {
    q: 'Quando faz sentido o Private Studio?',
    a: 'Quando privacidade, operação própria, stack local-first ou necessidade de adaptação mais profunda começam a pesar na decisão de compra.',
  },
  {
    q: 'Posso mudar de plano depois?',
    a: 'Sim. A proposta comercial é crescer junto com a maturidade da sua operação de conteúdo.',
  },
]

function ComparisonIcon({ enabled }: { enabled: boolean }) {
  return enabled ? (
    <Check className="mx-auto h-5 w-5 text-emerald-400" />
  ) : (
    <X className="mx-auto h-5 w-5 text-slate-600" />
  )
}

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly')

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(168,85,247,0.22),transparent_34%),radial-gradient(circle_at_80%_20%,rgba(34,211,238,0.12),transparent_24%)]" />

      <div className="relative">
        <header className="border-b border-white/8 bg-slate-950/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
            <Link to="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 shadow-lg shadow-violet-500/20">
                <span className="text-sm font-bold text-white">AC</span>
              </div>
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-slate-400">AutoCreate AI</p>
                <p className="text-sm text-slate-300">Pricing orientado por valor</p>
              </div>
            </Link>

            <div className="flex items-center gap-3">
              <Link to="/auth/login">
                <Button variant="outline" className="border-white/10 bg-white/5 text-white hover:bg-white/10">
                  Entrar
                </Button>
              </Link>
              <Link to="/auth/register?plan=professional">
                <Button className="bg-violet-500 text-white hover:bg-violet-400">Cadastrar</Button>
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <section className="text-center">
            <Badge className="border border-violet-400/30 bg-violet-500/10 text-violet-100">
              Planos pensados para maturidade operacional, não só para geração de conteúdo
            </Badge>
            <h1 className="mx-auto mt-6 max-w-5xl text-5xl font-semibold tracking-tight text-white sm:text-6xl">
              Preço que acompanha o quanto você quer{' '}
              <span className="bg-gradient-to-r from-violet-300 via-white to-cyan-300 bg-clip-text text-transparent">
                controlar, operar e escalar
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-slate-300">
              Aqui o cliente não compra só IA para posts. Ele compra um caminho entre criação, publicação, monitoramento e recuperação operacional.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <span className={`text-sm ${billingCycle === 'monthly' ? 'font-medium text-white' : 'text-slate-500'}`}>Mensal</span>
              <button
                type="button"
                onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                  billingCycle === 'yearly' ? 'bg-violet-500' : 'bg-white/15'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    billingCycle === 'yearly' ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className={`text-sm ${billingCycle === 'yearly' ? 'font-medium text-white' : 'text-slate-500'}`}>Anual</span>
              <Badge className="border border-emerald-400/20 bg-emerald-500/10 text-emerald-200">Melhor custo no anual</Badge>
            </div>
          </section>

          <section className="mt-16 grid gap-6 lg:grid-cols-3">
            {plans.map((plan) => (
              <Card
                key={plan.name}
                className={`relative flex h-full flex-col border text-white shadow-2xl shadow-black/20 backdrop-blur-xl ${
                  plan.featured
                    ? 'border-violet-400/50 bg-gradient-to-b from-violet-500/12 to-slate-950'
                    : 'border-white/10 bg-white/[0.04]'
                }`}
              >
                {plan.featured ? (
                  <Badge className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 bg-violet-500 text-white">
                    Melhor equilíbrio
                  </Badge>
                ) : null}

                <CardHeader className="pb-6">
                  <div className="flex items-center justify-between gap-3">
                    <CardTitle className="text-2xl">{plan.name}</CardTitle>
                    <Badge className="border border-white/10 bg-white/5 text-slate-200">{plan.tagline}</Badge>
                  </div>
                  <CardDescription className="text-slate-300">{plan.audience}</CardDescription>
                  <div className="pt-4">
                    <p className="text-4xl font-semibold text-white">{plan.priceLabel[billingCycle]}</p>
                    <p className="mt-2 text-sm text-slate-400">{billingCycle === 'monthly' ? 'por mês' : 'por ano'}</p>
                    {plan.yearlyHelper ? <p className="mt-3 text-sm text-emerald-300">{plan.yearlyHelper}</p> : null}
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-slate-950/60 p-4">
                    <p className="text-sm leading-6 text-slate-200">{plan.highlight}</p>
                  </div>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col gap-6">
                  <div className="space-y-3">
                    {plan.features.map((feature) => (
                      <div key={feature} className="flex items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-300" />
                        <p className="text-sm leading-6 text-slate-200">{feature}</p>
                      </div>
                    ))}
                  </div>

                  {plan.limitations?.length ? (
                    <div className="space-y-2 rounded-2xl border border-white/8 bg-slate-950/55 p-4">
                      <p className="text-xs font-medium uppercase tracking-[0.22em] text-slate-500">Observações</p>
                      {plan.limitations.map((limitation) => (
                        <div key={limitation} className="flex items-start gap-3">
                          <X className="mt-0.5 h-4 w-4 text-slate-500" />
                          <p className="text-sm leading-6 text-slate-400">{limitation}</p>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-auto">
                    <Link to={`/auth/register?plan=${plan.slug}`} className="block">
                      <Button
                        className={`w-full ${
                          plan.featured
                            ? 'bg-violet-500 text-white hover:bg-violet-400'
                            : 'bg-white text-slate-950 hover:bg-slate-100'
                        }`}
                      >
                        {plan.ctaLabel}
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </section>

          <section className="mt-16 grid gap-6 lg:grid-cols-3">
            {valueSignals.map((item) => (
              <Card key={item.title} className="border-white/10 bg-white/[0.04] text-white backdrop-blur-xl">
                <CardHeader>
                  <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-200">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <Badge className="w-fit border border-white/10 bg-white/5 text-slate-300">{item.label}</Badge>
                  <CardTitle className="pt-3">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-7 text-slate-300">{item.description}</p>
                </CardContent>
              </Card>
            ))}
          </section>

          <section className="mt-16 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <Card className="border-white/10 bg-white/[0.04] text-white backdrop-blur-xl">
              <CardHeader>
                <CardTitle className="text-3xl">Como escolher o plano certo</CardTitle>
                <CardDescription className="text-slate-300">
                  A melhor escolha depende da maturidade da sua operação, não só do volume de conteúdo.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {fitGuide.map((item) => (
                  <div key={item.plan} className="rounded-2xl border border-white/8 bg-slate-950/60 p-4">
                    <p className="text-base font-medium text-white">{item.plan}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{item.summary}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-slate-950/70 text-white shadow-2xl shadow-black/20 backdrop-blur-xl">
              <CardHeader>
                <CardTitle className="text-3xl">Comparação por valor entregue</CardTitle>
                <CardDescription className="text-slate-300">
                  O salto entre os planos aparece principalmente quando o cliente precisa de mais rastreabilidade e controle operacional.
                </CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full min-w-[640px]">
                  <thead>
                    <tr className="border-b border-white/10 text-sm text-slate-400">
                      <th className="py-3 pr-4 text-left font-medium">Capacidade</th>
                      <th className="px-4 py-3 text-center font-medium">Starter</th>
                      <th className="px-4 py-3 text-center font-medium">Professional</th>
                      <th className="px-4 py-3 text-center font-medium">Private Studio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonRows.map((row) => (
                      <tr key={row.feature} className="border-b border-white/6">
                        <td className="py-4 pr-4 text-sm text-slate-200">{row.feature}</td>
                        <td className="px-4 py-4 text-center">
                          <ComparisonIcon enabled={row.starter} />
                        </td>
                        <td className="px-4 py-4 text-center">
                          <ComparisonIcon enabled={row.professional} />
                        </td>
                        <td className="px-4 py-4 text-center">
                          <ComparisonIcon enabled={row.privateStudio} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </section>

          <section className="mt-16 grid gap-6 lg:grid-cols-2">
            <Card className="border-white/10 bg-gradient-to-br from-violet-500/12 to-cyan-500/10 text-white backdrop-blur-xl">
              <CardHeader>
                <CardTitle className="text-3xl">O que o cliente realmente compra</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  'Menos improviso entre ideia, publicação e monitoramento.',
                  'Mais clareza quando conta, token, conector ou fila entram em estado crítico.',
                  'Mais capacidade de escalar a operação sem depender de ferramentas soltas.',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <Sparkles className="mt-0.5 h-4 w-4 text-violet-200" />
                    <p className="text-sm leading-6 text-slate-100">{item}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-white/[0.04] text-white backdrop-blur-xl">
              <CardHeader>
                <CardTitle className="text-3xl">Perguntas frequentes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {faqs.map((faq) => (
                  <div key={faq.q} className="rounded-2xl border border-white/8 bg-slate-950/60 p-4">
                    <p className="text-base font-medium text-white">{faq.q}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{faq.a}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>

          <section className="mt-16">
            <Card className="border-white/10 bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-2xl shadow-violet-500/20">
              <CardContent className="flex flex-col items-center gap-6 px-6 py-12 text-center">
                <Badge className="border border-white/20 bg-white/10 text-white">Comece simples e evolua com a operação</Badge>
                <div className="max-w-3xl">
                  <h2 className="text-4xl font-semibold tracking-tight">Escolha um plano que combine com o seu momento e com o seu nível de controle desejado</h2>
                  <p className="mt-4 text-lg leading-8 text-white/90">
                    Se a prioridade é sair do improviso, o `Starter` resolve. Se a prioridade é operar com mais rastreabilidade, o `Professional` é o melhor ponto. Se a prioridade é privacidade e stack própria, o `Private Studio` é a conversa certa.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link to="/auth/register?plan=professional">
                    <Button size="lg" className="bg-white text-slate-950 hover:bg-slate-100">
                      Criar conta
                    </Button>
                  </Link>
                  <Link to="/">
                    <Button size="lg" variant="outline" className="border-white/25 bg-white/10 text-white hover:bg-white/15">
                      Revisitar a landing
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </section>
        </main>
      </div>
    </div>
  )
}
