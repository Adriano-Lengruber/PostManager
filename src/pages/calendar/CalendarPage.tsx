import { useMemo, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, Calendar, Clock, Plus } from 'lucide-react'
import { eachDayOfInterval, endOfMonth, format, isSameMonth, isToday, parseISO, startOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { buildAccountsPageHref, buildAdminPageHref, buildCalendarPlaybooks, buildCalendarPriority, buildSettingsPageHref, formatRetryEta, isRetryPendingItem } from '@/lib/ops-navigation'
import { Link } from 'react-router-dom'
import { useWorkspaceSnapshot } from '@/hooks/useWorkspace'

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const { data, isLoading } = useWorkspaceSnapshot()

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd })

  const scheduledPosts = data?.scheduledPosts || []
  const socialAccounts = data?.socialAccounts || []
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
  const failedPosts = useMemo(() => scheduledPosts.filter((item) => item.status === 'failed'), [scheduledPosts])
  const retryPendingPosts = useMemo(
    () =>
      scheduledPosts
        .filter((item) => isRetryPendingItem(item))
        .sort((a, b) => new Date(a.schedule_time).getTime() - new Date(b.schedule_time).getTime()),
    [scheduledPosts]
  )
  const nextScheduledPost = useMemo(
    () =>
      scheduledPosts
        .filter((item) => item.status === 'pending' && new Date(item.schedule_time).getTime() >= Date.now())
        .sort((a, b) => new Date(a.schedule_time).getTime() - new Date(b.schedule_time).getTime())[0] || null,
    [scheduledPosts]
  )
  const expiredAccounts = useMemo(
    () => socialAccounts.filter((item) => !!item.token_expires_at && new Date(item.token_expires_at).getTime() <= Date.now()),
    [socialAccounts]
  )
  const nextRetryLabel = retryPendingPosts[0] ? formatRetryEta(retryPendingPosts[0].schedule_time) : null
  const nextScheduledLabel = nextScheduledPost ? format(parseISO(nextScheduledPost.schedule_time), "dd/MM/yyyy 'às' HH:mm") : null
  const calendarPriority = buildCalendarPriority({
    failedCount: failedPosts.length,
    retryCount: retryPendingPosts.length,
    nextRetryLabel,
    expiredCount: expiredAccounts.length,
    nextScheduledLabel,
  })
  const calendarPlaybooks = buildCalendarPlaybooks({
    failedCount: failedPosts.length,
    retryCount: retryPendingPosts.length,
    nextRetryLabel,
    nextScheduledLabel,
    expiredCount: expiredAccounts.length,
    connectedAccountsCount: socialAccounts.length,
  })
  const monthlyScheduledCount = scheduledPosts.filter((item) => format(parseISO(item.schedule_time), 'MM/yyyy') === format(currentDate, 'MM/yyyy')).length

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

      <Card className={`shadow-sm ${calendarPriority.toneClassName}`}>
        <CardContent className="p-5">
          <div className="grid gap-4 lg:grid-cols-[1.35fr_0.55fr_0.9fr] lg:items-center">
            <div>
              <Badge variant="outline" className={`border-current bg-white/70 ${calendarPriority.metricClassName}`}>
                Prioridade do momento
              </Badge>
              <div className="mt-3 flex items-start gap-3">
                <AlertTriangle className={`mt-0.5 h-5 w-5 ${calendarPriority.iconClassName}`} />
                <div>
                  <p className="text-lg font-semibold text-slate-950">{calendarPriority.title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{calendarPriority.description}</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/70 p-4">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">Ordem atual</p>
              <p className={`mt-2 text-sm font-semibold ${calendarPriority.metricClassName}`}>Falhas {'->'} Cooldown {'->'} OAuth {'->'} Agenda</p>
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              <Link to={calendarPriority.primaryHref}>
                <Button className="rounded-full">{calendarPriority.primaryLabel}</Button>
              </Link>
              <Link to={calendarPriority.secondaryHref}>
                <Button variant="outline" className="rounded-full border-slate-300 bg-white/80">
                  {calendarPriority.secondaryLabel}
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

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
              <Link
                key={post.id}
                to={
                  isRetryPendingItem(post)
                    ? buildAdminPageHref({ queue: 'cooldown', status: 'pending', platform: post.account?.platform || null })
                    : buildAdminPageHref({ queue: 'active', status: post.status, platform: post.account?.platform || null })
                }
                className="block"
              >
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-violet-300 hover:bg-violet-50/40">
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
                <p className="mt-3 text-xs font-medium text-violet-700">
                  {retryPending ? 'Abrir cooldown operacional' : 'Abrir item na fila'}
                </p>
                    </>
                  )
                })()}
                </div>
              </Link>
            ))}
            {scheduledPosts.length === 0 && <p className="text-sm text-slate-500">Nenhum agendamento criado ainda.</p>}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard
          title="Agendados no mês"
          value={monthlyScheduledCount}
          href={buildAdminPageHref({ queue: 'active', status: 'pending' })}
          cta="Abrir fila ativa"
        />
        <StatCard
          title="LinkedIn"
          value={platformStats.linkedin}
          href={buildAccountsPageHref({ platform: 'linkedin' })}
          cta="Abrir contas"
        />
        <StatCard
          title="Instagram"
          value={platformStats.instagram}
          href={buildAccountsPageHref({ platform: 'instagram' })}
          cta="Abrir contas"
        />
        <StatCard
          title="Facebook"
          value={platformStats.facebook}
          href={buildAccountsPageHref({ platform: 'facebook' })}
          cta="Abrir contas"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader>
            <CardTitle>Leitura da agenda</CardTitle>
            <CardDescription>Resumo rápido para decidir se vale agir agora ou apenas acompanhar.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <OperationalMiniMetric
              label="Falhas abertas"
              value={failedPosts.length}
              helper="Itens já fora da cadência normal do calendário."
              href={buildAdminPageHref({ queue: 'failed' })}
              cta="Abrir falhas"
            />
            <OperationalMiniMetric
              label="Em cooldown"
              value={retryPendingPosts.length}
              helper="Itens aguardando retry automático."
              href={buildAdminPageHref({ queue: 'cooldown', status: 'pending' })}
              cta="Abrir cooldown"
            />
            <OperationalMiniMetric
              label="OAuth crítico"
              value={expiredAccounts.length}
              helper="Contas que podem bloquear a próxima janela."
              href={buildAccountsPageHref({ status: 'token_expired' })}
              cta="Abrir contas"
            />
            <OperationalMiniMetric
              label="Próxima janela"
              value={nextScheduledPost ? format(parseISO(nextScheduledPost.schedule_time), 'dd/MM HH:mm') : 'sem agenda'}
              helper="Próximo item saudável previsto neste recorte."
              href={nextScheduledPost ? buildAdminPageHref({ queue: 'active', status: 'pending' }) : { pathname: '/app/create' }}
              cta={nextScheduledPost ? 'Abrir fila ativa' : 'Criar conteúdo'}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Playbooks da agenda</CardTitle>
            <CardDescription>Ações mais úteis para destravar ou consolidar o calendário atual.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {calendarPlaybooks.map((playbook) => (
              <div key={playbook.title} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-sm font-semibold text-slate-950">{playbook.title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{playbook.description}</p>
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

function StatCard({ title, value, href, cta }: { title: string; value: number; href: { pathname: string; search?: string }; cta: string }) {
  return (
    <Link to={href} className="block">
      <Card className="transition-colors hover:border-violet-300 hover:bg-violet-50/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-500">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold text-slate-950">{value}</div>
          <p className="mt-2 text-xs font-medium text-violet-700">{cta}</p>
        </CardContent>
      </Card>
    </Link>
  )
}

function OperationalMiniMetric({
  label,
  value,
  helper,
  href,
  cta,
}: {
  label: string
  value: number | string
  helper: string
  href: { pathname: string; search?: string }
  cta: string
}) {
  return (
    <Link to={href} className="block">
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-violet-300 hover:bg-violet-50/40">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-medium text-slate-700">{label}</p>
          <p className="text-xl font-semibold text-slate-950">{value}</p>
        </div>
        <p className="mt-2 text-xs leading-5 text-slate-500">{helper}</p>
        <p className="mt-3 text-xs font-medium text-violet-700">{cta}</p>
      </div>
    </Link>
  )
}
