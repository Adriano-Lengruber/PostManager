import { useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, Download, Eye, Heart, Lightbulb, MessageCircle, Share2, TrendingUp } from 'lucide-react'
import { format } from 'date-fns'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useWorkspaceSnapshot } from '@/hooks/useWorkspace'

export default function AnalyticsPage() {
  const { data, isLoading } = useWorkspaceSnapshot()

  const analytics = data?.analytics || []
  const posts = data?.posts || []
  const classifiedAnalytics = analytics.map((item) => {
    const raw = (item.raw_data as Record<string, unknown> | null) || null
    const source = typeof raw?.source === 'string' ? raw.source : 'unknown'
    const delivery = typeof (raw?.connectorResult as Record<string, unknown> | undefined)?.delivery === 'string'
      ? String((raw?.connectorResult as Record<string, unknown>).delivery)
      : null

    return {
      ...item,
      source,
      delivery,
      isOperational: typeof raw?.scheduled_post_id === 'string' && !!raw.scheduled_post_id,
      isSimulated: raw?.simulated === true,
    }
  })

  const totals = classifiedAnalytics.reduce(
    (acc, item) => {
      acc.reach += item.reach
      acc.engagement += item.likes + item.comments + item.shares + item.saves
      acc.comments += item.comments
      acc.shares += item.shares
      return acc
    },
    { reach: 0, engagement: 0, comments: 0, shares: 0 }
  )

  const sourceBreakdown = classifiedAnalytics.reduce(
    (acc, item) => {
      if (item.source === 'workspace-seed') acc.seed += 1
      if (item.source === 'ops-scheduler') acc.operational += 1
      if (item.delivery === 'prepared-real') acc.backendReady += 1
      if (item.delivery === 'simulated') acc.connectorSimulated += 1
      if (item.isSimulated) acc.simulated += 1
      return acc
    },
    { seed: 0, operational: 0, backendReady: 0, connectorSimulated: 0, simulated: 0 }
  )

  const evolutionData = classifiedAnalytics
    .slice()
    .reverse()
    .map((item) => ({
      date: format(new Date(item.collected_at), 'dd/MM'),
      alcance: item.reach,
      engajamento: item.likes + item.comments + item.shares + item.saves,
      curtidas: item.likes,
    }))

  const platformMetrics = useMemo(
    () =>
      ['linkedin', 'instagram', 'facebook'].map((platform) => {
        const items = classifiedAnalytics.filter((item) => item.platform === platform)
        const reach = items.reduce((acc, item) => acc + item.reach, 0)
        const engagement = items.reduce((acc, item) => acc + item.likes + item.comments + item.shares + item.saves, 0)
        return {
          platform: platform === 'linkedin' ? 'LinkedIn' : platform === 'instagram' ? 'Instagram' : 'Facebook',
          posts: items.length,
          reach,
          engagement,
          avgEngagement: items.length ? Math.round(engagement / items.length) : 0,
          color: platform === 'linkedin' ? 'bg-blue-500' : platform === 'instagram' ? 'bg-pink-500' : 'bg-indigo-500',
        }
      }),
    [classifiedAnalytics]
  )

  const recentPosts = posts
    .filter((post) => post.status !== 'draft')
    .slice(0, 5)
    .map((post) => {
      const metrics = classifiedAnalytics.find((item) => item.post_id === post.id)
      const reach = metrics?.reach || 0
      const engagement = (metrics?.likes || 0) + (metrics?.comments || 0) + (metrics?.shares || 0) + (metrics?.saves || 0)
      return {
        post,
        reach,
        engagement,
        rate: reach ? ((engagement / reach) * 100).toFixed(1) : '0.0',
        source: metrics?.source || 'unknown',
        delivery: metrics?.delivery || null,
      }
    })

  const insights = [
    {
      title: 'Canal mais forte',
      description: `${platformMetrics.sort((a, b) => b.engagement - a.engagement)[0]?.platform || 'Sem dados'} concentra o maior engajamento do workspace.`,
      tone: 'success',
      icon: TrendingUp,
    },
    {
      title: 'Ajuste recomendado',
      description: 'Conectar mais contas e publicar mais posts reais vai enriquecer os analytics e destravar comparativos mais consistentes.',
      tone: 'warning',
      icon: AlertCircle,
    },
    {
      title: 'Leitura por IA',
      description: 'A base local já permite gerar insights automáticos com modelos locais sem depender de APIs externas para tudo.',
      tone: 'tip',
      icon: Lightbulb,
    },
  ]

  if (isLoading) {
    return <div className="text-sm text-slate-500">Carregando analytics...</div>
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Analytics</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Métricas reais vindas de `post_analytics`, agregadas por plataforma e publicação.
          </p>
        </div>
        <Button variant="outline" onClick={() => window.print()}>
          <Download className="mr-2 h-4 w-4" />
          Exportar Relatório
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={Eye} label="Alcance Total" value={totals.reach.toLocaleString('pt-BR')} helper="Somatório dos snapshots" />
        <MetricCard icon={Heart} label="Engajamento" value={totals.engagement.toLocaleString('pt-BR')} helper="Curtidas, comentários, shares e saves" />
        <MetricCard icon={MessageCircle} label="Comentários" value={totals.comments.toLocaleString('pt-BR')} helper="Interações registradas" />
        <MetricCard icon={Share2} label="Compartilhamentos" value={totals.shares.toLocaleString('pt-BR')} helper={`${posts.filter((post) => post.status === 'published').length} posts publicados`} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <SourceCard title="Workspace seed" value={sourceBreakdown.seed} helper="Base inicial para deixar o ambiente útil." />
        <SourceCard title="Ops scheduler" value={sourceBreakdown.operational} helper="Snapshots gerados pela fila operacional." />
        <SourceCard title="Backend ready" value={sourceBreakdown.backendReady} helper="Conector pronto para acoplar API real." />
        <SourceCard title="Conector simulado" value={sourceBreakdown.connectorSimulated} helper="Entrega controlada sem chamada externa." />
        <SourceCard title="Marcados simulados" value={sourceBreakdown.simulated} helper="Leitura rápida da camada ainda mockada." />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {insights.map((insight) => (
          <Card key={insight.title} className={insight.tone === 'success' ? 'border-emerald-200' : insight.tone === 'warning' ? 'border-amber-200' : 'border-blue-200'}>
            <CardContent className="flex items-start gap-4 p-5">
              <div className={`rounded-2xl p-3 ${insight.tone === 'success' ? 'bg-emerald-50 text-emerald-600' : insight.tone === 'warning' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                <insight.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-950">{insight.title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{insight.description}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Evolução dos snapshots</CardTitle>
          <CardDescription>Curva de alcance e engajamento baseada nos registros reais do banco local.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={evolutionData}>
                <defs>
                  <linearGradient id="alcanceFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="alcance" stroke="#7c3aed" fill="url(#alcanceFill)" strokeWidth={2.5} />
                <Area type="monotone" dataKey="engajamento" stroke="#0f172a" fillOpacity={0} strokeWidth={2.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Desempenho por plataforma</CardTitle>
            <CardDescription>Distribuição de alcance e engajamento por rede social.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {platformMetrics.map((platform) => (
              <div key={platform.platform} className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={`h-3 w-3 rounded-full ${platform.color}`} />
                    <span className="font-medium text-slate-900">{platform.platform}</span>
                  </div>
                  <span className="text-sm text-slate-500">{platform.posts} snapshots</span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-slate-500">Engajamento</p>
                    <p className="font-semibold text-slate-900">{platform.engagement.toLocaleString('pt-BR')}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Média</p>
                    <p className="font-semibold text-slate-900">{platform.avgEngagement}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Alcance</p>
                    <p className="font-semibold text-slate-900">{platform.reach.toLocaleString('pt-BR')}</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Posts com performance</CardTitle>
            <CardDescription>Publicações reais com alcance, engajamento e taxa.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentPosts.map((item) => (
              <div key={item.post.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="line-clamp-1 text-sm font-medium text-slate-900">{item.post.content}</p>
                  <Badge variant="outline" className="capitalize border-slate-300 text-slate-600">{item.post.status}</Badge>
                </div>
                <p className="mt-2 text-xs text-slate-500">{format(new Date(item.post.created_at), 'dd/MM/yyyy')}</p>
                <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-slate-500">Alcance</p>
                    <p className="font-semibold text-slate-900">{item.reach.toLocaleString('pt-BR')}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Engajamento</p>
                    <p className="font-semibold text-slate-900">{item.engagement.toLocaleString('pt-BR')}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Taxa</p>
                    <p className="font-semibold text-slate-900">{item.rate}%</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge variant="outline" className="border-slate-300 text-slate-600">
                    Origem: {item.source === 'ops-scheduler' ? 'ops-scheduler' : item.source === 'workspace-seed' ? 'workspace-seed' : 'desconhecida'}
                  </Badge>
                  {item.delivery ? (
                    <Badge
                      variant="outline"
                      className={item.delivery === 'prepared-real' ? 'border-amber-300 text-amber-700' : 'border-violet-300 text-violet-700'}
                    >
                      {item.delivery === 'prepared-real' ? 'Backend ready' : 'Simulado'}
                    </Badge>
                  ) : null}
                </div>
              </div>
            ))}
            {recentPosts.length === 0 && <p className="text-sm text-slate-500">Ainda não há posts publicados para analisar.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function MetricCard({ icon: Icon, label, value, helper }: { icon: typeof Eye; label: string; value: string; helper: string }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-slate-500">{label}</CardTitle>
        <Icon className="h-4 w-4 text-violet-600" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold text-slate-950">{value}</div>
        <p className="mt-2 text-xs text-slate-500">{helper}</p>
      </CardContent>
    </Card>
  )
}

function SourceCard({ title, value, helper }: { title: string; value: number; helper: string }) {
  return (
    <Card className="border-slate-200 bg-white/90 shadow-sm">
      <CardContent className="p-5">
        <p className="text-sm text-slate-500">{title}</p>
        <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{value}</p>
        <p className="mt-2 text-xs leading-5 text-slate-500">{helper}</p>
      </CardContent>
    </Card>
  )
}
