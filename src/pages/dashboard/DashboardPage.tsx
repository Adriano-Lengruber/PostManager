import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AlertTriangle, Calendar, Link2, MessageSquare, Plus, TrendingUp, Users } from 'lucide-react'
import { buildAccountsPageHref, buildDashboardPlaybooks, buildDashboardPriority, isRetryPendingItem } from '@/lib/ops-navigation'
import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useWorkspaceSnapshot } from '@/hooks/useWorkspace'

export default function DashboardPage() {
  const { data, isLoading } = useWorkspaceSnapshot()

  const posts = data?.posts || []
  const analytics = data?.analytics || []
  const scheduledPosts = data?.scheduledPosts || []
  const socialAccounts = data?.socialAccounts || []
  const tokenExpiredAccounts = socialAccounts.filter((item) => !!item.token_expires_at && new Date(item.token_expires_at).getTime() <= Date.now())
  const errorAccounts = socialAccounts.filter((item) => item.connector_status === 'error')
  const retryPendingPosts = scheduledPosts.filter((item) => isRetryPendingItem(item))
  const failedPosts = scheduledPosts.filter((item) => item.status === 'failed')
  const missingPlatforms = (['linkedin', 'instagram', 'facebook'] as const).filter(
    (platform) => !socialAccounts.some((item) => item.platform === platform)
  )

  const totalEngagement = analytics.reduce((acc, item) => acc + item.likes + item.comments + item.shares + item.saves, 0)
  const avgEngagement = analytics.length ? totalEngagement / analytics.length : 0
  const totalReach = analytics.reduce((acc, item) => acc + item.reach, 0)

  const chartData = analytics
    .slice()
    .reverse()
    .slice(0, 7)
    .map((item, index) => ({
      name: `P${index + 1}`,
      likes: item.likes,
      comments: item.comments,
      reach: item.reach,
    }))

  const platformData = ['linkedin', 'instagram', 'facebook'].map((platform) => ({
    name: platform === 'linkedin' ? 'LinkedIn' : platform === 'instagram' ? 'Instagram' : 'Facebook',
    total: analytics.filter((item) => item.platform === platform).reduce((acc, item) => acc + item.reach, 0),
  }))

  const stats = [
    {
      title: 'Total de Posts',
      value: posts.length,
      helper: `${posts.filter((post) => post.status === 'published').length} publicados`,
      icon: MessageSquare,
      href: { pathname: '/app/create' },
      cta: 'Abrir conteúdo',
    },
    {
      title: 'Posts Agendados',
      value: scheduledPosts.length,
      helper: 'Fila ativa do workspace',
      icon: Calendar,
      href: { pathname: '/app/calendar' },
      cta: 'Ver agenda',
    },
    {
      title: 'Engajamento Médio',
      value: `${avgEngagement.toFixed(0)}`,
      helper: 'Interações por publicação',
      icon: TrendingUp,
      href: { pathname: '/app/analytics' },
      cta: 'Abrir analytics',
    },
    {
      title: 'Alcance Total',
      value: totalReach.toLocaleString('pt-BR'),
      helper: `${socialAccounts.length} contas conectadas`,
      icon: Users,
      href: { pathname: '/app/analytics' },
      cta: 'Revisar alcance',
    },
  ]
  const platformQuickLinks = [
    { label: 'LinkedIn', href: buildAccountsPageHref({ platform: 'linkedin' }) },
    { label: 'Instagram', href: buildAccountsPageHref({ platform: 'instagram' }) },
    { label: 'Facebook', href: buildAccountsPageHref({ platform: 'facebook' }) },
  ]
  const dashboardPlaybooks = buildDashboardPlaybooks({
    failedCount: failedPosts.length,
    expiredCount: tokenExpiredAccounts.length,
    errorCount: errorAccounts.length,
    retryCount: retryPendingPosts.length,
    missingPlatformsCount: missingPlatforms.length,
    connectedAccountsCount: socialAccounts.length,
    analyticsCount: analytics.length,
  })
  const dashboardPriority = buildDashboardPriority({
    failedCount: failedPosts.length,
    expiredCount: tokenExpiredAccounts.length,
    errorCount: errorAccounts.length,
    retryCount: retryPendingPosts.length,
    missingPlatformsCount: missingPlatforms.length,
  })

  if (isLoading) {
    return <div className="text-sm text-slate-500">Carregando dashboard...</div>
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Dashboard</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Visao geral real do seu workspace local: posts, contas conectadas, alcance e fila de agendamento.
          </p>
        </div>
        <Link to="/app/create">
          <Button className="rounded-full">
            <Plus className="mr-2 h-4 w-4" />
            Criar Conteúdo
          </Button>
        </Link>
      </div>

      <Card className={`shadow-sm ${dashboardPriority.toneClassName}`}>
        <CardContent className="p-5">
          <div className="grid gap-4 lg:grid-cols-[1.35fr_0.55fr_0.9fr] lg:items-center">
            <div>
              <p className={`text-sm font-medium ${dashboardPriority.metricClassName}`}>Prioridade do momento</p>
              <div className="mt-3 flex items-start gap-3">
                <AlertTriangle className={`mt-0.5 h-5 w-5 ${dashboardPriority.iconClassName}`} />
                <div>
                  <p className="text-lg font-semibold text-slate-950">{dashboardPriority.title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{dashboardPriority.description}</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/70 p-4">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">Ordem atual</p>
              <p className={`mt-2 text-sm font-semibold ${dashboardPriority.metricClassName}`}>Fila {'->'} Contas {'->'} Cooldown {'->'} Expansão</p>
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              <Link to={dashboardPriority.primaryHref}>
                <Button className="rounded-full">{dashboardPriority.primaryLabel}</Button>
              </Link>
              <Link to={dashboardPriority.secondaryHref}>
                <Button variant="outline" className="rounded-full border-slate-300 bg-white/80">
                  {dashboardPriority.secondaryLabel}
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.title} to={stat.href} className="block">
            <Card className="transition-colors hover:border-violet-300 hover:bg-violet-50/40">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-slate-500">{stat.title}</p>
                    <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{stat.value}</p>
                    <p className="mt-2 text-sm text-slate-500">{stat.helper}</p>
                    <p className="mt-3 text-xs font-medium text-violet-700">{stat.cta}</p>
                  </div>
                  <div className="rounded-2xl bg-violet-50 p-3 text-violet-600">
                    <stat.icon className="h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Link to="/app/analytics" className="block">
          <Card className="transition-colors hover:border-violet-300 hover:bg-violet-50/30">
          <CardHeader>
            <CardTitle>Interações recentes</CardTitle>
            <CardDescription>Últimos registros de performance capturados no banco local.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="likesFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="likes" stroke="#7c3aed" fill="url(#likesFill)" strokeWidth={2.5} />
                  <Area type="monotone" dataKey="comments" stroke="#2563eb" fillOpacity={0} strokeWidth={2.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-4 text-xs font-medium text-violet-700">Abrir analytics detalhado</p>
          </CardContent>
          </Card>
        </Link>

        <Card>
          <CardHeader>
            <CardTitle>Alcance por plataforma</CardTitle>
            <CardDescription>Comparativo com base nos snapshots de analytics.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={platformData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#0f172a" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {platformQuickLinks.map((item) => (
                <Link key={item.label} to={item.href}>
                  <Button size="sm" variant="outline" className="rounded-full border-slate-300 bg-white">
                    {item.label}
                  </Button>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Posts recentes</CardTitle>
            <CardDescription>Conteúdo salvo no banco local para publicação, agendamento e análise.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {posts.slice(0, 4).map((post) => (
              <div key={post.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-900 line-clamp-1">{post.content}</p>
                  <span className="rounded-full bg-white px-3 py-1 text-xs capitalize text-slate-500">{post.status}</span>
                </div>
                <p className="mt-2 text-xs text-slate-500">{new Date(post.created_at).toLocaleString('pt-BR')}</p>
              </div>
            ))}
            {posts.length === 0 && <p className="text-sm text-slate-500">Nenhum post salvo ainda.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Playbooks do momento</CardTitle>
            <CardDescription>Próximos passos priorizados para destravar ou acelerar o workspace.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {dashboardPlaybooks.map((playbook) => (
              <div key={playbook.title} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-950">{playbook.title}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{playbook.description}</p>
                  </div>
                  <div className="rounded-2xl bg-white p-2 text-slate-500">
                    <Link2 className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to={playbook.primaryHref}>
                    <Button size="sm" className="rounded-full">
                      {playbook.primaryLabel}
                    </Button>
                  </Link>
                  <Link to={playbook.secondaryHref}>
                    <Button size="sm" variant="outline" className="rounded-full border-slate-300 bg-white">
                      {playbook.secondaryLabel}
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
