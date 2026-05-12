import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { BarChart3, Calendar, Link2, MessageSquare, Plus, TrendingUp, User, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useWorkspaceSnapshot } from '@/hooks/useWorkspace'

export default function DashboardPage() {
  const { data, isLoading } = useWorkspaceSnapshot()

  const posts = data?.posts || []
  const analytics = data?.analytics || []
  const scheduledPosts = data?.scheduledPosts || []
  const socialAccounts = data?.socialAccounts || []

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
    { title: 'Total de Posts', value: posts.length, helper: `${posts.filter((post) => post.status === 'published').length} publicados`, icon: MessageSquare },
    { title: 'Posts Agendados', value: scheduledPosts.length, helper: 'Fila ativa do workspace', icon: Calendar },
    { title: 'Engajamento Médio', value: `${avgEngagement.toFixed(0)}`, helper: 'Interações por publicação', icon: TrendingUp },
    { title: 'Alcance Total', value: totalReach.toLocaleString('pt-BR'), helper: `${socialAccounts.length} contas conectadas`, icon: Users },
  ]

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

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-slate-500">{stat.title}</p>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{stat.value}</p>
                  <p className="mt-2 text-sm text-slate-500">{stat.helper}</p>
                </div>
                <div className="rounded-2xl bg-violet-50 p-3 text-violet-600">
                  <stat.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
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
          </CardContent>
        </Card>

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
            <CardTitle>Próximos passos</CardTitle>
            <CardDescription>Atalhos úteis para continuar populando o workspace.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Link to="/app/accounts">
              <Button variant="outline" className="w-full justify-start">
                <Link2 className="mr-2 h-4 w-4" />
                Configurar contas sociais
              </Button>
            </Link>
            <Link to="/app/calendar">
              <Button variant="outline" className="w-full justify-start">
                <Calendar className="mr-2 h-4 w-4" />
                Ver agenda de publicações
              </Button>
            </Link>
            <Link to="/app/analytics">
              <Button variant="outline" className="w-full justify-start">
                <BarChart3 className="mr-2 h-4 w-4" />
                Abrir analytics
              </Button>
            </Link>
            <Link to="/app/profile">
              <Button variant="outline" className="w-full justify-start">
                <User className="mr-2 h-4 w-4" />
                Ajustar perfil e brand voice
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
