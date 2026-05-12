import { useMemo, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Calendar, Clock, Plus } from 'lucide-react'
import { eachDayOfInterval, endOfMonth, format, isSameMonth, isToday, parseISO, startOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Link } from 'react-router-dom'
import { useWorkspaceSnapshot } from '@/hooks/useWorkspace'

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const { data, isLoading } = useWorkspaceSnapshot()

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd })

  const scheduledPosts = data?.scheduledPosts || []
  const getTargetName = (platformSpecificData: Record<string, unknown> | null | undefined) =>
    typeof platformSpecificData?.targetAssetName === 'string' ? platformSpecificData.targetAssetName : null
  const getPublishMode = (platformSpecificData: Record<string, unknown> | null | undefined) =>
    typeof platformSpecificData?.publishMode === 'string' ? platformSpecificData.publishMode : null

  const getPostsForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd')
    return scheduledPosts.filter((post) => format(parseISO(post.schedule_time), 'yyyy-MM-dd') === dateStr)
  }

  const platformStats = useMemo(() => {
    const counts = { linkedin: 0, instagram: 0, facebook: 0 }
    scheduledPosts.forEach((item) => {
      const platform = item.account?.platform
      if (platform && platform in counts) counts[platform] += 1
    })
    return counts
  }, [scheduledPosts])

  if (isLoading) {
    return <div className="text-sm text-slate-500">Carregando calendário...</div>
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Calendário de Posts</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Agenda real baseada em `scheduled_posts`, com a próxima janela de publicação do workspace.
          </p>
        </div>
        <Link to="/app/create">
          <Button className="rounded-full">
            <Plus className="mr-2 h-4 w-4" />
            Novo Post
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{format(currentDate, 'MMMM yyyy', { locale: ptBR })}</CardTitle>
                <CardDescription>Visualização mensal da fila de agendamento.</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))}>
                  ←
                </Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))}>
                  →
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'].map((day) => (
                <div key={day} className="py-2 text-center text-sm font-medium text-slate-500">
                  {day}
                </div>
              ))}
              {days.map((day) => {
                const items = getPostsForDate(day)
                return (
                  <div
                    key={day.toISOString()}
                    className={`min-h-[94px] rounded-2xl border p-3 ${
                      isToday(day)
                        ? 'border-violet-300 bg-violet-50'
                        : !isSameMonth(day, currentDate)
                          ? 'border-slate-200 bg-slate-50/60 text-slate-300'
                          : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="text-sm font-medium">{format(day, 'd')}</div>
                    <div className="mt-2 space-y-1">
                      {items.slice(0, 2).map((item) => (
                        <div key={item.id} className="truncate rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-600">
                          {[
                            item.account?.platform || 'conta',
                            getTargetName(item.platform_specific_data as Record<string, unknown> | null)?.split(' ')[0],
                            isRetryPendingItem(item) ? 'retry' : null,
                          ]
                            .filter(Boolean)
                            .join(' • ')}
                        </div>
                      ))}
                      {items.length > 2 && <div className="text-[11px] text-slate-500">+{items.length - 2} itens</div>}
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Próximos agendamentos</CardTitle>
            <CardDescription>Fila ordenada pela data de publicação.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {scheduledPosts.slice(0, 6).map((post) => (
              <div key={post.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                {(() => {
                  const targetName = getTargetName(post.platform_specific_data as Record<string, unknown> | null)
                  const publishMode = getPublishMode(post.platform_specific_data as Record<string, unknown> | null)
                  const retryPending = isRetryPendingItem(post)

                  return (
                    <>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-violet-500" />
                    <span className="text-sm font-medium capitalize text-slate-900">{post.account?.platform || 'plataforma'}</span>
                  </div>
                  <Badge variant="outline" className="capitalize border-slate-300 text-slate-600">
                    {post.status}
                  </Badge>
                </div>
                <p className="mt-3 text-sm text-slate-700 line-clamp-2">{post.post?.content || 'Post associado'}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {targetName ? (
                    <Badge variant="outline" className="border-slate-300 text-slate-600">
                      Destino: {targetName}
                    </Badge>
                  ) : null}
                  {publishMode ? (
                    <Badge variant="outline" className="border-violet-200 text-violet-700">
                      {publishMode === 'published' ? 'Publicar agora' : 'Agendado'}
                    </Badge>
                  ) : null}
                  {typeof post.attempt_count === 'number' && post.attempt_count > 0 ? (
                    <Badge variant="outline" className="border-amber-200 text-amber-700">
                      Tentativas: {post.attempt_count}
                    </Badge>
                  ) : null}
                  {retryPending ? (
                    <Badge variant="outline" className="border-emerald-300 text-emerald-700">
                      Retry automático
                    </Badge>
                  ) : null}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {format(parseISO(post.schedule_time), 'dd/MM/yyyy')}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {format(parseISO(post.schedule_time), 'HH:mm')}
                  </span>
                </div>
                {retryPending ? (
                  <p className="mt-3 text-xs text-emerald-700">
                    Próxima tentativa automática em {formatRetryEta(post.schedule_time)}.
                  </p>
                ) : null}
                {post.last_error ? <p className="mt-3 text-xs text-red-600">{post.last_error}</p> : null}
                    </>
                  )
                })()}
              </div>
            ))}
            {scheduledPosts.length === 0 && <p className="text-sm text-slate-500">Nenhum agendamento criado ainda.</p>}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard title="Agendados no mês" value={scheduledPosts.filter((item) => format(parseISO(item.schedule_time), 'MM/yyyy') === format(currentDate, 'MM/yyyy')).length} />
        <StatCard title="LinkedIn" value={platformStats.linkedin} />
        <StatCard title="Instagram" value={platformStats.instagram} />
        <StatCard title="Facebook" value={platformStats.facebook} />
      </div>
    </div>
  )
}

function StatCard({ title, value }: { title: string; value: number }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-slate-500">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold text-slate-950">{value}</div>
      </CardContent>
    </Card>
  )
}

function classifyOperationalMessage(message?: string | null) {
  const safeMessage = message || 'Falha operacional desconhecida.'
  const normalized = safeMessage.toLowerCase()

  if (normalized.includes('rate limit') || normalized.includes('too many requests') || normalized.includes('429') || normalized.includes('limite')) {
    return { category: 'rate_limit' }
  }

  if (normalized.includes('linkedin') || normalized.includes('meta') || normalized.includes('falha ao obter') || normalized.includes('falha ao trocar')) {
    return { category: 'api' }
  }

  if (normalized.includes('token') || normalized.includes('oauth') || normalized.includes('access token') || normalized.includes('refresh token')) {
    return { category: 'token' }
  }

  if (normalized.includes('client_id') || normalized.includes('client_secret') || normalized.includes('variaveis ausentes') || normalized.includes('nao esta pronto')) {
    return { category: 'configuration' }
  }

  if (normalized.includes('credencial') || normalized.includes('scope') || normalized.includes('permission') || normalized.includes('permiss')) {
    return { category: 'credentials' }
  }

  if (normalized.includes('desconectada') || normalized.includes('nao encontrada') || normalized.includes('não encontrada') || normalized.includes('sem access token') || normalized.includes('conta manual')) {
    return { category: 'account' }
  }

  if (normalized.includes('simulad') || normalized.includes('retry')) {
    return { category: 'simulation' }
  }

  return { category: 'unknown' }
}

function isRetryableFailureCategory(category?: string | null) {
  return category === 'rate_limit' || category === 'api' || category === 'unknown'
}

function isRetryPendingItem(item: {
  status: string
  schedule_time: string
  last_error?: string | null
  attempt_count?: number | null
}) {
  const insight = classifyOperationalMessage(item.last_error)
  return (
    item.status === 'pending' &&
    !!item.last_error &&
    isRetryableFailureCategory(insight.category) &&
    Number(item.attempt_count || 0) > 0 &&
    new Date(item.schedule_time).getTime() > Date.now()
  )
}

function formatRetryEta(iso: string) {
  const retryAt = new Date(iso)
  const diffMs = retryAt.getTime() - Date.now()
  if (diffMs <= 0) {
    return 'agora'
  }

  const totalMinutes = Math.ceil(diffMs / 60000)
  if (totalMinutes < 60) {
    return `${retryAt.toLocaleString('pt-BR')} (${totalMinutes} min)`
  }

  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${retryAt.toLocaleString('pt-BR')} (${hours}h${minutes ? ` ${minutes}min` : ''})`
}
