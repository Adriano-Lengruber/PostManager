import { useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuthStore } from '@/stores'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Bot,
  CalendarClock,
  CheckCircle2,
  Database,
  Gauge,
  HardDrive,
  Layers3,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Users,
  Wand2,
} from 'lucide-react'
import { useOpsSummary, useQuarantineScheduledPost, useRefreshConnectorAccountToken, useRequeueScheduledPost, useRunScheduledPostNow, useRunScheduler } from '@/hooks/useOps'
import { useWorkspaceSnapshot } from '@/hooks/useWorkspace'

type FailureCategory = 'all' | 'token' | 'credentials' | 'configuration' | 'account' | 'rate_limit' | 'simulation' | 'api' | 'unknown'
type ActiveFailureCategory = Exclude<FailureCategory, 'all'>
type SettingsSection = 'oauth' | 'connectors' | 'ai' | 'infrastructure' | 'all'

export default function AdminPage() {
  const { user } = useAuthStore()
  const { data, isLoading } = useWorkspaceSnapshot()
  const { data: opsSummary, isLoading: opsLoading, isError: opsUnavailable } = useOpsSummary()
  const [searchParams, setSearchParams] = useSearchParams()
  const runScheduler = useRunScheduler()
  const runScheduledPostNow = useRunScheduledPostNow()
  const requeueScheduledPost = useRequeueScheduledPost()
  const quarantineScheduledPost = useQuarantineScheduledPost()
  const refreshConnectorToken = useRefreshConnectorAccountToken()
  const statusFilter = parseAdminSearchParam(searchParams.get('status'), ['all', 'failed', 'pending', 'processing', 'posted'], 'all')
  const platformFilter = parseAdminSearchParam(searchParams.get('platform'), ['all', 'linkedin', 'instagram', 'facebook'], 'all')
  const modeFilter = parseAdminSearchParam(searchParams.get('mode'), ['all', 'published', 'scheduled'], 'all')
  const dlqView = parseAdminSearchParam(searchParams.get('dlq'), ['active', 'quarantined', 'publish_now'], 'active')
  const queuePreset = parseAdminSearchParam(searchParams.get('queue'), ['all', 'active', 'cooldown', 'failed', 'publish_now'], 'all')
  const failureCategory = parseAdminSearchParam<FailureCategory>(
    searchParams.get('failure'),
    ['all', 'token', 'credentials', 'configuration', 'account', 'rate_limit', 'simulation', 'api', 'unknown'],
    'all'
  )
  const setStatusFilter = (value: 'all' | 'failed' | 'pending' | 'processing' | 'posted') =>
    setAdminSearchParam(setSearchParams, searchParams, 'status', value, 'all')
  const setPlatformFilter = (value: 'all' | 'linkedin' | 'instagram' | 'facebook') =>
    setAdminSearchParam(setSearchParams, searchParams, 'platform', value, 'all')
  const setModeFilter = (value: 'all' | 'published' | 'scheduled') =>
    setAdminSearchParam(setSearchParams, searchParams, 'mode', value, 'all')
  const setDlqView = (value: 'active' | 'quarantined' | 'publish_now') =>
    setAdminSearchParam(setSearchParams, searchParams, 'dlq', value, 'active')
  const setQueuePreset = (value: 'all' | 'active' | 'cooldown' | 'failed' | 'publish_now') =>
    setAdminSearchParam(setSearchParams, searchParams, 'queue', value, 'all')
  const setFailureCategory = (value: FailureCategory) =>
    setAdminSearchParam(setSearchParams, searchParams, 'failure', value, 'all')
  const queueSectionHref = '#fila-backend-first'
  const hasActiveAdminFilters =
    statusFilter !== 'all' ||
    platformFilter !== 'all' ||
    modeFilter !== 'all' ||
    dlqView !== 'active' ||
    queuePreset !== 'all' ||
    failureCategory !== 'all'
  const clearAdminFilters = () =>
    setAdminSearchParams(setSearchParams, searchParams, {
      status: null,
      platform: null,
      mode: null,
      dlq: null,
      queue: null,
      failure: null,
    })
  const failedQueueHref = buildAdminHref(searchParams, { queue: 'failed', status: 'failed', dlq: 'active' }, queueSectionHref)
  const cooldownQueueHref = buildAdminHref(searchParams, { queue: 'cooldown', status: 'pending' }, queueSectionHref)
  const publishNowQueueHref = buildAdminHref(searchParams, { queue: 'publish_now', mode: 'published' }, queueSectionHref)
  const activeQueueHref = buildAdminHref(searchParams, { queue: 'active' }, queueSectionHref)
  const processingQueueHref = buildAdminHref(searchParams, { queue: 'active', status: 'processing' }, queueSectionHref)
  const postedQueueHref = buildAdminHref(searchParams, { status: 'posted', queue: null, failure: null }, queueSectionHref)
  const buildFailureQueueHref = (category: ActiveFailureCategory) =>
    buildAdminHref(searchParams, { queue: 'failed', status: 'failed', dlq: 'active', failure: category }, queueSectionHref)
  const buildCooldownQueueHref = (category: FailureCategory = 'all') =>
    buildAdminHref(
      searchParams,
      { queue: 'cooldown', status: 'pending', failure: category === 'all' ? null : category },
      queueSectionHref
    )
  const buildAccountsHref = (updates: { platform?: string | null; status?: string | null }) => ({
    pathname: '/app/accounts',
    search: buildAccountsSearchString({
      platform: updates.platform || null,
      status: updates.status || null,
    }),
  })
  const accountsExpiredHref = buildAccountsHref({ status: 'token_expired' })
  const accountsErroredHref = buildAccountsHref({ status: 'error' })
  const accountsNeedsSyncHref = buildAccountsHref({ status: 'needs_sync' })
  const accountsOAuthHref = buildAccountsHref({ status: 'oauth' })
  const buildSettingsHref = (updates: { section?: SettingsSection; platform?: string | null }) => ({
    pathname: '/app/settings',
    search: buildAccountsSearchString({
      section: updates.section && updates.section !== 'all' ? updates.section : null,
      platform: updates.platform || null,
    }),
    hash:
      updates.section === 'oauth'
        ? '#settings-oauth'
        : updates.section === 'connectors'
          ? '#settings-connectors'
          : updates.section === 'infrastructure'
            ? '#settings-infrastructure'
            : updates.section === 'ai'
              ? '#settings-ai'
              : '',
  })

  if (!user?.is_admin) {
    return <Navigate to="/app/dashboard" replace />
  }

  const posts = data?.posts || []
  const scheduledPosts = data?.scheduledPosts || []
  const socialAccounts = data?.socialAccounts || []
  const analytics = data?.analytics || []

  const totalEngagement = analytics.reduce((acc, item) => acc + item.likes + item.comments + item.shares + item.saves, 0)
  const totalReach = analytics.reduce((acc, item) => acc + item.reach, 0)
  const effectivePending = opsSummary?.scheduler.pending ?? scheduledPosts.filter((item) => item.status === 'pending').length
  const effectiveProcessing = opsSummary?.scheduler.processing ?? scheduledPosts.filter((item) => item.status === 'processing').length
  const effectivePosted = opsSummary?.scheduler.posted ?? scheduledPosts.filter((item) => item.status === 'posted').length
  const dueNow = opsSummary?.scheduler.dueNow ?? 0
  const connectors = opsSummary?.connectors || []
  const accountHealth = opsSummary?.accountHealth
  const tokenRefresh = opsSummary?.tokenRefresh
  const dlq = opsSummary?.dlq
  const failureBreakdown = opsSummary?.failureBreakdown
  const accountDetails = opsSummary?.accountDetails || []
  const publicationBreakdown = opsSummary?.publicationBreakdown
  const dlqActiveItems = dlq?.recentItems || []
  const dlqQuarantinedItems = dlq?.quarantinedItems || []
  const dlqPublishNowItems = dlqActiveItems.filter((item) => item.publish_mode === 'published')
  const oauthConnectedCount = socialAccounts.filter((item) => item.auth_provider && item.auth_provider !== 'manual').length
  const immediateQueue = scheduledPosts.filter(
    (item) => (item.platform_specific_data as Record<string, unknown> | null)?.publishMode === 'published'
  )
  const scheduledQueue = scheduledPosts.filter(
    (item) => (item.platform_specific_data as Record<string, unknown> | null)?.publishMode === 'scheduled'
  )
  const operationalQueue = useMemo(
    () => [...scheduledPosts].sort((a, b) => new Date(b.schedule_time).getTime() - new Date(a.schedule_time).getTime()),
    [scheduledPosts]
  )
  const filteredOperationalPostsBase = useMemo(() => {
    return operationalQueue.filter((item) => {
      const platformData = (item.platform_specific_data as Record<string, unknown> | null) || null
      const publishMode = typeof platformData?.publishMode === 'string' ? platformData.publishMode : null
      const matchesPreset =
        queuePreset === 'all'
          ? true
          : queuePreset === 'active'
            ? item.status === 'pending' || item.status === 'processing'
            : queuePreset === 'cooldown'
              ? isRetryPendingItem(item)
              : queuePreset === 'failed'
                ? item.status === 'failed'
                : publishMode === 'published'
      const matchesStatus = statusFilter === 'all' ? true : item.status === statusFilter
      const matchesPlatform = platformFilter === 'all' ? true : item.account?.platform === platformFilter
      const matchesMode = modeFilter === 'all' ? true : publishMode === modeFilter
      return matchesPreset && matchesStatus && matchesPlatform && matchesMode
    })
  }, [modeFilter, operationalQueue, platformFilter, queuePreset, statusFilter])
  const filteredOperationalPosts = useMemo(() => {
    return filteredOperationalPostsBase.filter((item) => {
      if (failureCategory === 'all') return true
      if (!item.last_error) return false
      return classifyOperationalMessage(item.last_error).category === failureCategory
    })
  }, [failureCategory, filteredOperationalPostsBase])
  const visibleOperationalPosts = filteredOperationalPosts.slice(0, 12)
  const visibleFailedIds = filteredOperationalPosts.filter((item) => item.status === 'failed').map((item) => item.id)
  const visiblePendingIds = filteredOperationalPosts.filter((item) => item.status === 'pending').map((item) => item.id)
  const criticalAccounts = accountDetails
    .map((account) => {
      const expired = !!account.token_expires_at && new Date(account.token_expires_at).getTime() <= Date.now()
      const hasError = account.connector_status === 'error' || !!account.last_connector_error
      const needsSync = !account.last_sync_at
      const canRefreshToken = account.auth_provider !== 'manual'
      const nextAction = expired
        ? 'Abrir em Contas'
        : hasError
          ? 'Revisar conta'
          : needsSync
            ? 'Sincronizar conta'
            : 'Monitorar'

      return { ...account, expired, hasError, needsSync, canRefreshToken, nextAction }
    })
    .filter((account) => account.expired || account.hasError || account.needsSync)
    .slice(0, 5)
  const recentlyRefreshedAccounts = [...accountDetails]
    .filter((account) => !!account.last_refresh_at)
    .sort((a, b) => new Date(b.last_refresh_at || 0).getTime() - new Date(a.last_refresh_at || 0).getTime())
    .slice(0, 5)
  const failureStatesBase = filteredOperationalPostsBase
    .filter((item) => item.status === 'failed')
    .map((item) => ({
      id: item.id,
      platform: item.account?.platform || 'plataforma',
      ...classifyOperationalMessage(item.last_error),
    }))
  const visibleFailureStates =
    failureCategory === 'all' ? failureStatesBase : failureStatesBase.filter((item) => item.category === failureCategory)
  const visibleFailureCategoryCounts = failureStatesBase.reduce<Record<ActiveFailureCategory, number>>(
    (acc, item) => {
      acc[item.category] += 1
      return acc
    },
    {
      token: 0,
      credentials: 0,
      configuration: 0,
      account: 0,
      rate_limit: 0,
      simulation: 0,
      api: 0,
      unknown: 0,
    }
  )
  const visibleFailureCategoryEntries = (Object.entries(visibleFailureCategoryCounts) as Array<[ActiveFailureCategory, number]>)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
  const visibleFailurePreview = visibleFailureStates.slice(0, 4)
  const visibleFailedRetryableIds = visibleFailureStates
    .filter((item) => isRetryableFailureCategory(item.category))
    .map((item) => item.id)
  const visibleFailedHumanActionCount = visibleFailureStates.filter((item) => !isRetryableFailureCategory(item.category)).length
  const cooldownItemsBase = filteredOperationalPostsBase
    .filter((item) => isRetryPendingItem(item))
    .map((item) => {
      const insight = classifyOperationalMessage(item.last_error)
      return {
        id: item.id,
        platform: item.account?.platform || 'plataforma',
        targetName:
          typeof (item.platform_specific_data as Record<string, unknown> | null)?.targetAssetName === 'string'
            ? String((item.platform_specific_data as Record<string, unknown>).targetAssetName)
            : item.account?.username || 'Destino padrão',
        retryAt: item.schedule_time,
        attemptCount: Number(item.attempt_count || 0),
        ...insight,
      }
    })
    .sort((a, b) => new Date(a.retryAt).getTime() - new Date(b.retryAt).getTime())
  const cooldownItems =
    failureCategory === 'all' ? cooldownItemsBase : cooldownItemsBase.filter((item) => item.category === failureCategory)
  const visibleRetryCooldownCount = cooldownItems.length
  const cooldownCategoryCounts = cooldownItemsBase.reduce(
    (acc, item) => {
      if (item.category === 'rate_limit') acc.rateLimit += 1
      else if (item.category === 'api') acc.api += 1
      else acc.unknown += 1
      return acc
    },
    { rateLimit: 0, api: 0, unknown: 0 }
  )
  const cooldownSummary = cooldownItems.reduce(
    (acc, item) => {
      if (item.category === 'rate_limit') acc.rateLimit += 1
      else if (item.category === 'api') acc.api += 1
      else acc.unknown += 1
      return acc
    },
    { rateLimit: 0, api: 0, unknown: 0 }
  )
  const nextCooldownItems = cooldownItems.slice(0, 5)
  const queuePresetCounts = {
    all: operationalQueue.length,
    active: operationalQueue.filter((item) => item.status === 'pending' || item.status === 'processing').length,
    cooldown: operationalQueue.filter((item) => isRetryPendingItem(item)).length,
    failed: operationalQueue.filter((item) => item.status === 'failed').length,
    publish_now: operationalQueue.filter((item) => {
      const platformData = (item.platform_specific_data as Record<string, unknown> | null) || null
      return platformData?.publishMode === 'published'
    }).length,
  }
  const queuePresetMeta =
    queuePreset === 'active'
      ? {
          label: 'Fluxo ativo',
          helper: 'Foca itens pendentes ou em processamento na fila operacional.',
        }
      : queuePreset === 'cooldown'
        ? {
            label: 'Cooldown',
            helper: 'Mostra somente itens retryáveis aguardando a próxima janela automática.',
          }
        : queuePreset === 'failed'
          ? {
              label: 'Falhas / DLQ',
              helper: 'Recorta itens com falha terminal ou ainda aguardando intervenção operacional.',
            }
          : queuePreset === 'publish_now'
            ? {
                label: 'Publish now',
                helper: 'Isola a fila originada de publicação imediata backend-first.',
              }
            : {
                label: 'Todos os itens',
                helper: 'Visão completa da fila operacional com os filtros manuais atuais.',
              }
  const oauthRecoveryCount = criticalAccounts.filter((account) => account.expired || (account.hasError && account.canRefreshToken)).length
  const connectorsAttentionCount = connectors.filter((connector) => !connector.ready || !!connector.missingEnv.length).length
  const syncAttentionCount = criticalAccounts.filter((account) => account.needsSync && !account.expired).length
  const criticalQueueCount = (dlq?.manualActionRequired ?? 0) + (dlq?.retryExhausted ?? 0) + visibleRetryCooldownCount
  const globalPriority =
    (dlq?.manualActionRequired ?? 0) > 0 || (dlq?.retryExhausted ?? 0) > 0
      ? {
          badge: 'Prioridade do momento',
          title: 'DLQ exige ação humana agora',
          description: `Existem ${(dlq?.manualActionRequired ?? 0) + (dlq?.retryExhausted ?? 0)} item(ns) terminais fora do retry automático. Corrija a causa principal antes de liberar novo processamento.`,
          toneClassName: 'border-red-200 bg-red-50',
          iconClassName: 'text-red-600',
          metricClassName: 'text-red-700',
          primaryHref: failedQueueHref,
          primaryLabel: 'Abrir DLQ',
          secondaryHref: buildSettingsHref({ section: 'connectors', platform: null }),
          secondaryLabel: 'Revisar Settings',
        }
      : oauthRecoveryCount > 0
        ? {
            badge: 'Prioridade do momento',
            title: 'OAuth bloqueia a próxima janela operacional',
            description: `${oauthRecoveryCount} conta(s) pedem refresh, reconexão ou revisão do fluxo OAuth para voltar a sincronizar e publicar.`,
            toneClassName: 'border-amber-200 bg-amber-50',
            iconClassName: 'text-amber-600',
            metricClassName: 'text-amber-700',
            primaryHref: accountsExpiredHref,
            primaryLabel: 'Resolver em Contas',
            secondaryHref: buildSettingsHref({ section: 'oauth', platform: null }),
            secondaryLabel: 'Revisar OAuth',
          }
        : connectorsAttentionCount > 0 || syncAttentionCount > 0
          ? {
              badge: 'Prioridade do momento',
              title: 'Conectores e sync ainda pedem consolidação',
              description: `${connectorsAttentionCount} conector(es) e ${syncAttentionCount} conta(s) ainda precisam de ajuste para sair do modo parcial e consolidar leitura operacional.`,
              toneClassName: 'border-violet-200 bg-violet-50',
              iconClassName: 'text-violet-600',
              metricClassName: 'text-violet-700',
              primaryHref: buildSettingsHref({ section: 'connectors', platform: null }),
              primaryLabel: 'Revisar conectores',
              secondaryHref: accountsNeedsSyncHref,
              secondaryLabel: 'Abrir contas',
            }
          : visibleRetryCooldownCount > 0
            ? {
                badge: 'Prioridade do momento',
                title: 'Cooldown pede acompanhamento antes de nova reentrada',
                description: `${visibleRetryCooldownCount} item(ns) aguardam nova janela automática. Vale decidir se o tempo de espera é aceitável ou se já existe ação manual melhor.`,
                toneClassName: 'border-blue-200 bg-blue-50',
                iconClassName: 'text-blue-600',
                metricClassName: 'text-blue-700',
                primaryHref: cooldownQueueHref,
                primaryLabel: 'Abrir cooldown',
                secondaryHref: activeQueueHref,
                secondaryLabel: 'Ver fila ativa',
              }
            : {
                badge: 'Prioridade do momento',
                title: 'Operação estável neste recorte',
                description: 'Não há gargalo crítico dominante entre DLQ, OAuth, conectores e cooldown. O próximo passo é monitorar a fila ativa e manter a cadência operacional.',
                toneClassName: 'border-emerald-200 bg-emerald-50',
                iconClassName: 'text-emerald-600',
                metricClassName: 'text-emerald-700',
                primaryHref: activeQueueHref,
                primaryLabel: 'Abrir fila ativa',
                secondaryHref: '/app/accounts',
                secondaryLabel: 'Revisar contas',
              }
  const adminPlaybooks = [
    {
      title: 'Recuperacao OAuth',
      description: 'Centraliza contas com token expirado ou erro recuperavel para destravar sync e publicacao antes da proxima janela.',
      helper:
        oauthRecoveryCount > 0
          ? `${oauthRecoveryCount} conta(s) pedem reconexao, refresh ou revisao do fluxo OAuth.`
          : 'Nenhuma conta pede recuperacao OAuth imediata no momento.',
      metricLabel: 'Contas em foco',
      metricValue: oauthRecoveryCount,
      icon: RefreshCw,
      badgeClassName:
        oauthRecoveryCount > 0 ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-emerald-300 bg-emerald-50 text-emerald-700',
      actionHref: oauthRecoveryCount > 0 ? accountsExpiredHref : accountsOAuthHref,
      actionLabel: oauthRecoveryCount > 0 ? 'Abrir contas criticas' : 'Revisar OAuth',
      secondaryHref: buildSettingsHref({ section: 'oauth', platform: null }),
      secondaryLabel: 'Abrir Settings',
    },
    {
      title: 'Conectores e env',
      description: 'Agrupa plataformas com conector incompleto, env ausente ou sync inicial pendente para sair do modo parcial.',
      helper:
        connectorsAttentionCount > 0 || syncAttentionCount > 0
          ? `${connectorsAttentionCount} conector(es) pedem ajustes e ${syncAttentionCount} conta(s) ainda precisam consolidar sync.`
          : 'Conectores prontos e contas sincronizadas no recorte operacional atual.',
      metricLabel: 'Pendencias',
      metricValue: connectorsAttentionCount + syncAttentionCount,
      icon: Database,
      badgeClassName:
        connectorsAttentionCount > 0 || syncAttentionCount > 0
          ? 'border-violet-300 bg-violet-50 text-violet-700'
          : 'border-emerald-300 bg-emerald-50 text-emerald-700',
      actionHref: buildSettingsHref({ section: 'connectors', platform: null }),
      actionLabel: 'Revisar conectores',
      secondaryHref:
        connectorsAttentionCount > 0
          ? accountsErroredHref
          : syncAttentionCount > 0
            ? accountsNeedsSyncHref
            : '/app/accounts',
      secondaryLabel: connectorsAttentionCount > 0 || syncAttentionCount > 0 ? 'Abrir Contas' : 'Ver contas',
    },
    {
      title: 'Fila critica',
      description: 'Prioriza a leitura entre DLQ e cooldown para decidir o que pede acao humana e o que pode aguardar retry automatico.',
      helper:
        criticalQueueCount > 0
          ? `${dlq?.manualActionRequired ?? 0} em acao manual, ${dlq?.retryExhausted ?? 0} com retry esgotado e ${visibleRetryCooldownCount} em cooldown.`
          : 'Sem acumulado critico na fila; o fluxo operacional segue estavel.',
      metricLabel: 'Itens em foco',
      metricValue: criticalQueueCount,
      icon: CalendarClock,
      badgeClassName:
        criticalQueueCount > 0 ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-emerald-300 bg-emerald-50 text-emerald-700',
      actionHref: criticalQueueCount > 0 ? failedQueueHref : activeQueueHref,
      actionLabel: criticalQueueCount > 0 ? 'Abrir fila critica' : 'Abrir fila ativa',
      secondaryHref: visibleRetryCooldownCount > 0 ? cooldownQueueHref : publishNowQueueHref,
      secondaryLabel: visibleRetryCooldownCount > 0 ? 'Abrir cooldown' : 'Abrir publish now',
    },
  ]
  const selectedDlqItems = (dlqView === 'quarantined' ? dlqQuarantinedItems : dlqView === 'publish_now' ? dlqPublishNowItems : dlqActiveItems).filter(
    (item) => failureCategory === 'all' || item.error_category === failureCategory
  )
  const dlqViewMeta =
    dlqView === 'quarantined'
      ? {
          title: 'Quarentena recente',
          description: 'Auditoria dos itens removidos da triagem ativa da DLQ, preservando contexto e motivo do arquivamento.',
          empty: 'Nenhum item foi quarentenado recentemente.',
        }
      : dlqView === 'publish_now'
        ? {
            title: 'Publish now parado',
            description: 'Recorte dos casos terminais originados de publicacao imediata, para priorizar desbloqueios com maior urgencia.',
            empty: 'Nenhum item terminal de publish now esta pendente na DLQ ativa.',
          }
        : {
            title: 'Casos mais urgentes da DLQ',
            description: 'Prioriza os itens terminais mais recentes para destravar a operacao com contexto suficiente.',
            empty: 'Nenhum item permanece na triagem ativa da DLQ. Os casos ja quarentenados continuam contabilizados no resumo.',
          }
  const localOperationalBreakdown = analytics.reduce(
    (acc, item) => {
      const raw = (item.raw_data as Record<string, unknown> | null) || null
      const source = typeof raw?.source === 'string' ? raw.source : ''
      const simulated = raw?.simulated === true
      const delivery = typeof (raw?.connectorResult as Record<string, unknown> | undefined)?.delivery === 'string'
        ? String((raw?.connectorResult as Record<string, unknown>).delivery)
        : ''

      if (source === 'workspace-seed') acc.seedSnapshots += 1
      if (source === 'ops-scheduler') acc.schedulerSnapshots += 1
      if (simulated) acc.simulatedSnapshots += 1
      if (delivery === 'prepared-real') acc.backendReadySnapshots += 1
      if (delivery === 'simulated') acc.connectorSimulatedSnapshots += 1
      if (typeof raw?.scheduled_post_id === 'string' && raw.scheduled_post_id) acc.operationalSnapshots += 1
      return acc
    },
    {
      seedSnapshots: 0,
      schedulerSnapshots: 0,
      simulatedSnapshots: 0,
      backendReadySnapshots: 0,
      connectorSimulatedSnapshots: 0,
      operationalSnapshots: 0,
    }
  )

  const overview = [
    { label: 'Posts publicados', value: posts.filter((post) => post.status === 'published').length, delta: `${posts.length} totais`, icon: TrendingUp },
    { label: 'Fila aguardando', value: effectivePending, delta: `${scheduledPosts.length} agendados`, icon: CalendarClock },
    { label: 'Geracoes IA', value: posts.length, delta: 'persistidas no banco local', icon: Bot },
    { label: 'Contas ativas', value: socialAccounts.length, delta: `${oauthConnectedCount} OAuth / ${socialAccounts.filter((item) => (item.metadata as Record<string, unknown> | null)?.connected !== false).length} conectadas`, icon: Users },
  ]

  const alerts = [
    {
      title: 'Banco local ativo',
      description: 'Supabase local em Docker está servindo auth, dados e storage para a aplicação.',
      tone: 'success',
    },
    {
      title: scheduledPosts.length ? 'Fila em funcionamento' : 'Sem fila ativa',
      description: scheduledPosts.length
        ? `Existem ${effectivePending} agendamentos pendentes e ${dueNow} prontos para processamento imediato pelo scheduler local.`
        : 'Crie agendamentos para validar workers, retries e observabilidade operacional.',
      tone: 'info',
    },
    {
      title: socialAccounts.length < 3 ? 'Integrações ainda parciais' : 'Contas configuradas',
      description: socialAccounts.length < 3
        ? 'Vale conectar mais contas para validar o fluxo completo de publicação e métricas por rede.'
        : 'As plataformas principais já têm configuração suficiente para continuar a integração real.',
      tone: 'warning',
    },
  ]

  const queues = [
    { name: 'Scheduler local', pending: effectivePending, sla: effectivePending > 0 ? 'Saudavel' : 'Aguardando uso', owner: 'ops-server' },
    { name: 'Collector de métricas', pending: analytics.length, sla: analytics.length ? 'Saudavel' : 'Baixa atividade', owner: 'post_analytics' },
    { name: 'Camada de contas', pending: socialAccounts.length, sla: socialAccounts.length ? 'Saudavel' : 'Necessita setup', owner: 'social_accounts' },
    { name: 'Workspace seed', pending: posts.length, sla: posts.length ? 'Concluido' : 'Pendente', owner: 'bootstrap inicial' },
  ]

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-3">
          <Badge className="border-0 bg-slate-950 text-white">Admin Control Tower</Badge>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Operacao, filas e metricas do studio</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Painel pensado para gestao real da plataforma: acompanha geracao por IA, saude de filas, distribuicao por
              provider, gargalos de publicacao e sinais de crescimento do produto.
            </p>
          </div>
        </div>

        <Card className="max-w-xl border-slate-200 bg-slate-950 text-white shadow-sm">
          <CardContent className="grid gap-4 p-5 sm:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Modo</p>
              <p className="mt-2 text-sm font-medium">Local-first</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Banco</p>
              <p className="mt-2 text-sm font-medium">Supabase local</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Saude</p>
              <p className="mt-2 text-sm font-medium text-emerald-300">
                {opsUnavailable ? (isLoading ? 'Carregando' : 'Front online') : opsLoading ? 'Carregando' : 'Front + Ops online'}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section>
        <Card className={`shadow-sm ${globalPriority.toneClassName}`}>
          <CardContent className="p-5">
            <div className="grid gap-4 lg:grid-cols-[1.4fr_0.5fr_0.9fr] lg:items-center">
              <div>
                <Badge variant="outline" className={`border-current bg-white/70 ${globalPriority.metricClassName}`}>
                  {globalPriority.badge}
                </Badge>
                <div className="mt-3 flex items-start gap-3">
                  <AlertTriangle className={`mt-0.5 h-5 w-5 ${globalPriority.iconClassName}`} />
                  <div>
                    <p className="text-lg font-semibold text-slate-950">{globalPriority.title}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-700">{globalPriority.description}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-white/80 bg-white/70 p-4">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">Ordem atual</p>
                <p className={`mt-2 text-sm font-semibold ${globalPriority.metricClassName}`}>DLQ {'->'} OAuth {'->'} Contas {'->'} Cooldown</p>
              </div>
              <div className="flex flex-wrap gap-2 lg:justify-end">
                <Link to={globalPriority.primaryHref}>
                  <Button className="rounded-full">{globalPriority.primaryLabel}</Button>
                </Link>
                <Link to={globalPriority.secondaryHref}>
                  <Button variant="outline" className="rounded-full border-slate-300 bg-white/80">
                    {globalPriority.secondaryLabel}
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {overview.map((item) => (
          <Card key={item.label} className="border-slate-200 bg-white/90 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-slate-500">{item.label}</p>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{item.value}</p>
                  <p className="mt-2 text-sm font-medium text-emerald-600">{item.delta}</p>
                </div>
                <div className="rounded-2xl bg-violet-50 p-3 text-violet-600">
                  <item.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Database className="h-5 w-5 text-violet-600" />
              Dados persistidos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-6 text-slate-600">
            <p>Posts: {posts.length}</p>
            <p>Agendamentos: {scheduledPosts.length}</p>
            <p>Snapshots de analytics: {analytics.length}</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Layers3 className="h-5 w-5 text-violet-600" />
              Mix operacional
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-6 text-slate-600">
            <p>Contas sociais configuradas: {socialAccounts.length}</p>
            <p>Contas OAuth: {opsSummary?.workspace.oauthAccounts ?? oauthConnectedCount}</p>
            <p>Alcance total observado: {totalReach.toLocaleString('pt-BR')}</p>
            <p>Engajamento acumulado: {totalEngagement.toLocaleString('pt-BR')}</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Gauge className="h-5 w-5 text-violet-600" />
              Progresso da fase
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-6 text-slate-600">
            <p>Banco local funcional</p>
            <p>Seed inicial do workspace ativo</p>
            <p>Dashboard, calendário e analytics já em dados reais</p>
            <p>Scheduler local disponível via backend operacional</p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <AlertTriangle className="h-5 w-5 text-violet-600" />
              Alertas e oportunidades
            </CardTitle>
            <CardDescription>
              Leituras de operacao para agir antes que o usuario sinta o problema.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.title}
                className={`rounded-2xl border p-4 ${
                  alert.tone === 'warning'
                    ? 'border-amber-200 bg-amber-50'
                    : alert.tone === 'success'
                      ? 'border-emerald-200 bg-emerald-50'
                      : 'border-blue-200 bg-blue-50'
                }`}
              >
                <p className="text-sm font-semibold text-slate-950">{alert.title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{alert.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-slate-950">
                  <Gauge className="h-5 w-5 text-violet-600" />
                  Estado das filas
                </CardTitle>
                <CardDescription>
                  Visao unica das rotinas de postagem, metricas e enriquecimento por IA.
                </CardDescription>
              </div>
              <Button
                onClick={() => runScheduler.mutate({})}
                disabled={runScheduler.isPending}
                className="rounded-full"
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${runScheduler.isPending ? 'animate-spin' : ''}`} />
                Processar fila agora
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {!opsUnavailable && opsSummary && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-600">
                <p className="font-medium text-slate-950">Ops backend online</p>
                <p className="mt-1">Autorun: {opsSummary.scheduler.autorun ? 'ativo' : 'manual'}</p>
                <p className="mt-1">Due now: {opsSummary.scheduler.dueNow}</p>
                <p className="mt-1">Em processamento: {effectiveProcessing}</p>
                <p className="mt-1">Processados: {effectivePosted}</p>
                <p className="mt-1">Tentativas acumuladas: {opsSummary.scheduler.totalAttempts}</p>
                <p className="mt-1">Última leitura: {new Date(opsSummary.checkedAt).toLocaleString('pt-BR')}</p>
              </div>
            )}

            {opsUnavailable && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                O painel continua funcional só com o frontend, mas o `ops-server` ainda não está acessível. Suba `npm run ops:server` para ativar o processamento real da fila.
              </div>
            )}

            {queues.map((queue) => (
              <div key={queue.name} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 md:grid-cols-[1.3fr_0.6fr_0.5fr_0.8fr] md:items-center">
                <div>
                  <p className="text-sm font-semibold text-slate-950">{queue.name}</p>
                  <p className="text-xs text-slate-500">{queue.owner}</p>
                </div>
                <p className="text-sm text-slate-600">{queue.pending} itens pendentes</p>
                <Badge
                  variant="outline"
                  className={queue.sla === 'Atencao' ? 'border-amber-300 text-amber-700' : 'border-emerald-300 text-emerald-700'}
                >
                  {queue.sla}
                </Badge>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  {queue.sla === 'Atencao' ? (
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  )}
                  <span>Worker online</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {!opsUnavailable && accountHealth ? (
        <section className="grid gap-6 xl:grid-cols-[0.7fr_1.3fr]">
          <Card className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <CardTitle className="text-slate-950">Saude das contas conectadas</CardTitle>
              <CardDescription>
                Leitura operacional para expiração, erro e maturidade do OAuth.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-6 text-slate-600">
              <p>Conectadas: {accountHealth.connected}</p>
              <p>Pendentes: {accountHealth.pending}</p>
              <p>Com erro: {accountHealth.errored}</p>
              <p>OAuth: {accountHealth.oauth}</p>
              <p>Expiradas: {accountHealth.expired}</p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <CardTitle className="text-slate-950">Diagnostico das contas</CardTitle>
              <CardDescription>
                Ultimo status das contas sociais mantidas pelo backend operacional, com proximo passo recomendado por conta.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {accountDetails.length ? (
                accountDetails.map((account) => {
                  const expired = !!account.token_expires_at && new Date(account.token_expires_at).getTime() <= Date.now()
                  const hasError = account.connector_status === 'error' || !!account.last_connector_error
                  const needsSync = !account.last_sync_at
                  const settingsHref = buildSettingsHref({ section: getSettingsSectionForAccount({ ...account, expired, hasError, needsSync }), platform: account.platform })
                  const accountsHref = buildAccountsHref({
                    platform: account.platform,
                    status: expired ? 'token_expired' : hasError ? 'error' : needsSync ? 'needs_sync' : 'all',
                  })
                  const prescription = expired
                    ? 'Faça agora: recupere OAuth ou renove o token antes da próxima sync/publicação.'
                    : hasError
                      ? account.last_error_action || 'Faça agora: revise credenciais, configuração ou estado da conta antes de insistir em novo processamento.'
                      : needsSync
                        ? 'Faça agora: rode a sync inicial para consolidar destinos e leitura operacional.'
                        : 'Próximo passo: apenas validar o conector e monitorar novos eventos.'
                  const primaryLabel = expired ? 'Resolver OAuth' : hasError ? 'Corrigir conta' : needsSync ? 'Abrir sync em Contas' : 'Monitorar conta'

                  return (
                    <div key={account.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <div className="grid gap-3 md:grid-cols-[0.8fr_0.55fr_0.75fr_1.35fr] md:items-center">
                        <div>
                          <p className="text-sm font-semibold capitalize text-slate-950">{account.platform}</p>
                          <p className="text-xs text-slate-500">{account.username}</p>
                        </div>
                        <Badge
                          variant="outline"
                          className={
                            account.connector_status === 'error'
                              ? 'border-red-300 text-red-700'
                              : account.connector_status === 'connected'
                                ? 'border-emerald-300 text-emerald-700'
                                : 'border-amber-300 text-amber-700'
                          }
                        >
                          {account.connector_status}
                        </Badge>
                        <div className="text-xs leading-5 text-slate-500">
                          <p>{account.auth_provider}</p>
                          <p>{account.assets_count} asset(s)</p>
                          <p>{account.last_sync_at ? new Date(account.last_sync_at).toLocaleString('pt-BR') : 'Sem sync'}</p>
                        </div>
                        <p className="text-sm text-slate-600">
                          {account.last_connector_error || (account.token_expires_at ? `Token: ${new Date(account.token_expires_at).toLocaleString('pt-BR')}` : 'Sem alertas operacionais.')}
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {account.last_error_category ? (
                          <Badge variant="outline" className={failureBadgeClassName(account.last_error_category)}>
                            {failureCategoryLabel(account.last_error_category)}
                          </Badge>
                        ) : null}
                        {expired ? (
                          <Badge variant="outline" className="border-amber-300 text-amber-700">
                            Ação imediata
                          </Badge>
                        ) : hasError ? (
                          <Badge variant="outline" className="border-red-300 text-red-700">
                            Corrigir antes de retry
                          </Badge>
                        ) : needsSync ? (
                          <Badge variant="outline" className="border-blue-300 text-blue-700">
                            Sync pendente
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="border-emerald-300 text-emerald-700">
                            Monitoramento
                          </Badge>
                        )}
                      </div>
                      <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-4">
                        <p className="text-sm font-medium text-slate-900">{primaryLabel}</p>
                        <p className="mt-2 text-sm leading-6 text-slate-600">{prescription}</p>
                        {account.last_refresh_at ? (
                          <p className="mt-2 text-xs text-slate-500">
                            Último refresh: {new Date(account.last_refresh_at).toLocaleString('pt-BR')} via {account.last_refresh_source || 'manual'}
                          </p>
                        ) : null}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 md:justify-end">
                        {account.auth_provider !== 'manual' && (expired || hasError) ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-full border-amber-300 bg-white text-amber-700 hover:bg-amber-50"
                            disabled={refreshConnectorToken.isPending}
                            onClick={() => refreshConnectorToken.mutate(account.id)}
                          >
                            <RefreshCw className={`mr-2 h-3.5 w-3.5 ${refreshConnectorToken.isPending ? 'animate-spin' : ''}`} />
                            Renovar token
                          </Button>
                        ) : null}
                        <Link to={expired || hasError ? settingsHref : accountsHref}>
                          <Button size="sm" className="rounded-full">
                            {primaryLabel}
                          </Button>
                        </Link>
                        <Link to={accountsHref}>
                          <Button size="sm" variant="outline" className="rounded-full border-slate-300 bg-white">
                            Abrir em Contas
                          </Button>
                        </Link>
                        <Link to={settingsHref}>
                          <Button size="sm" variant="outline" className="rounded-full border-violet-300 bg-white text-violet-700 hover:bg-violet-50">
                            Abrir em Settings
                          </Button>
                        </Link>
                      </div>
                    </div>
                  )
                })
              ) : (
                <p className="text-sm text-slate-500">Nenhuma conta social disponível para diagnostico.</p>
              )}
            </CardContent>
          </Card>
        </section>
      ) : null}

      {!opsUnavailable && tokenRefresh ? (
        <section className="grid gap-6 xl:grid-cols-[0.78fr_1.22fr]">
          <Card className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-950">
                <RefreshCw className="h-5 w-5 text-violet-600" />
                Observabilidade de refresh
              </CardTitle>
              <CardDescription>
                Quanto o backend já conseguiu renovar token manualmente ou de forma automática.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <OperationalMetricRow label="Contas já renovadas" value={tokenRefresh.totalRefreshed} helper="Contas OAuth que já registraram pelo menos uma renovação de token." />
              <OperationalMetricRow label="Últimas 24h" value={tokenRefresh.refreshedLast24h} helper="Renovações recentes registradas no estado atual do workspace." />
              <OperationalMetricRow label="Auto-refresh no sync" value={tokenRefresh.autoSyncRefreshes} helper="Contas cuja última renovação veio automaticamente antes de sincronizar." />
              <OperationalMetricRow label="Auto-refresh no publish" value={tokenRefresh.autoPublishRefreshes} helper="Contas cuja última renovação veio automaticamente antes de publicar." />
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <CardTitle className="text-slate-950">Últimos refreshes por conta</CardTitle>
              <CardDescription>
                Ajuda a entender onde o pipeline já se recuperou sozinho e qual modo o conector usou.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentlyRefreshedAccounts.length ? (
                recentlyRefreshedAccounts.map((account) => (
                  <div key={account.id} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-[0.72fr_0.8fr_1.15fr_0.85fr] md:items-center">
                    <div>
                      <p className="text-sm font-semibold capitalize text-slate-950">{account.platform}</p>
                      <p className="text-xs text-slate-500">{account.username}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className="border-violet-200 text-violet-700">
                        {account.last_refresh_source || 'manual'}
                      </Badge>
                      {account.last_refresh_mode ? (
                        <Badge variant="outline" className="border-slate-300 text-slate-600">
                          {account.last_refresh_mode}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-sm text-slate-600">
                      {account.last_refresh_at ? new Date(account.last_refresh_at).toLocaleString('pt-BR') : 'Sem refresh recente.'}
                    </p>
                    <div className="flex justify-start md:justify-end">
                      <Link to={buildAccountsHref({ platform: account.platform, status: 'oauth' })}>
                        <Button variant="outline" className="rounded-full border-slate-300 bg-white">
                          Abrir conta
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">Nenhuma conta registrou renovação de token até agora.</p>
              )}
            </CardContent>
          </Card>
        </section>
      ) : null}

      {!opsUnavailable && failureBreakdown ? (
        <section className="grid gap-6 xl:grid-cols-[0.82fr_1.18fr]">
          <Card className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-950">
                <AlertTriangle className="h-5 w-5 text-violet-600" />
                Taxonomia de falhas
              </CardTitle>
              <CardDescription>
                Classificação operacional para acelerar diagnóstico e decisão no backend local.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <QueueStateCard title="Token" value={failureBreakdown.token} tone="amber" href={buildFailureQueueHref('token')} />
              <QueueStateCard title="Credenciais" value={failureBreakdown.credentials} tone="red" href={buildFailureQueueHref('credentials')} />
              <QueueStateCard title="Configuração" value={failureBreakdown.configuration} tone="amber" href={buildFailureQueueHref('configuration')} />
              <QueueStateCard title="Conta" value={failureBreakdown.account} tone="violet" href={buildFailureQueueHref('account')} />
              <QueueStateCard title="API / provedor" value={failureBreakdown.api} tone="red" href={buildFailureQueueHref('api')} />
              <QueueStateCard title="Rate limit" value={failureBreakdown.rateLimit} tone="amber" href={buildFailureQueueHref('rate_limit')} />
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <CardTitle className="text-slate-950">Leituras acionáveis</CardTitle>
              <CardDescription>
                O que as falhas visíveis no momento pedem fazer agora, com ação principal por cenário.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={`rounded-full ${
                      failureCategory === 'all' ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                    }`}
                    onClick={() => setFailureCategory('all')}
                  >
                    Todas ({visibleFailureStates.length})
                  </Button>
                  {visibleFailureCategoryEntries.map(([category, count]) => (
                    <Button
                      key={category}
                      type="button"
                      size="sm"
                      variant="outline"
                      className={`rounded-full ${
                        failureCategory === category ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                      }`}
                      onClick={() => setFailureCategory(category)}
                    >
                      {formatFailureCategoryLabel(category)} ({count})
                    </Button>
                  ))}
                </div>
                <p className="mt-3 text-sm text-slate-600">
                  {failureCategory === 'all'
                    ? 'Troque rapidamente a leitura por categoria sem sair do contexto de diagnóstico atual.'
                    : `Recorte ativo em Leituras acionáveis: ${formatFailureCategoryLabel(failureCategory)}.`}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <OperationalMetricRow
                  label="Retry automático"
                  value={visibleFailedRetryableIds.length}
                  helper="Falhas que ainda fazem sentido para reprocessamento automático controlado."
                />
                <OperationalMetricRow
                  label="Exigem ajuste"
                  value={visibleFailedHumanActionCount}
                  helper="Falhas que pedem correção manual antes de insistir em novo processamento."
                />
              </div>
              {visibleFailurePreview.length ? (
                visibleFailurePreview.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold capitalize text-slate-950">{item.platform}</p>
                      <Badge variant="outline" className={item.badgeClassName}>
                        {item.label}
                      </Badge>
                      <Badge variant="outline" className={isRetryableFailureCategory(item.category) ? 'border-emerald-300 text-emerald-700' : 'border-slate-300 text-slate-600'}>
                        {isRetryableFailureCategory(item.category) ? 'Retry automático' : 'Ação humana'}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{item.message}</p>
                    <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-4">
                      <p className="text-sm font-medium text-slate-900">
                        {isRetryableFailureCategory(item.category) ? 'Faça agora: escolha se vale reprocessar ou acompanhar o cooldown.' : 'Faça agora: corrija a causa antes de novo processamento.'}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{item.suggestedAction}</p>
                    </div>
                    <div className="mt-3">
                      <div className="flex flex-wrap gap-2">
                        {isRetryableFailureCategory(item.category) ? (
                          <Button
                            size="sm"
                            className="rounded-full"
                            disabled={requeueScheduledPost.isPending}
                            onClick={() => requeueScheduledPost.mutate({ scheduledPostId: item.id, processNow: true })}
                          >
                            <RefreshCw className={`mr-2 h-3.5 w-3.5 ${requeueScheduledPost.isPending ? 'animate-spin' : ''}`} />
                            Reprocessar agora
                          </Button>
                        ) : (
                          <Link to={buildSettingsHref({ section: getSettingsSectionForFailure(item.category), platform: item.platform })}>
                            <Button size="sm" className="rounded-full">
                              Corrigir em Settings
                            </Button>
                          </Link>
                        )}
                        <Link to={buildFailureQueueHref(item.category as Exclude<FailureCategory, 'all'>)}>
                          <Button size="sm" variant="outline" className="rounded-full border-slate-300 bg-white">
                            Abrir na fila
                          </Button>
                        </Link>
                        <Link to={buildSettingsHref({ section: getSettingsSectionForFailure(item.category), platform: item.platform })}>
                          <Button size="sm" variant="outline" className="rounded-full border-violet-300 bg-white text-violet-700 hover:bg-violet-50">
                            Revisar em Settings
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">Nenhuma falha visível na fila atual para classificar.</p>
              )}
            </CardContent>
          </Card>
        </section>
      ) : null}

      {visibleRetryCooldownCount ? (
        <section className="grid gap-6 xl:grid-cols-[0.78fr_1.22fr]">
          <Card className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-950">
                <CalendarClock className="h-5 w-5 text-violet-600" />
                Fila em cooldown
              </CardTitle>
              <CardDescription>
                Itens retryáveis aguardando a próxima janela automática de processamento.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <OperationalMetricRow
                label="Rate limit"
                value={cooldownSummary.rateLimit}
                helper="Aguardando janela maior antes de nova tentativa."
              />
              <OperationalMetricRow
                label="API / provedor"
                value={cooldownSummary.api}
                helper="Falhas transitórias com reentrada automática curta."
              />
              <OperationalMetricRow
                label="Indefinidas"
                value={cooldownSummary.unknown}
                helper="Falhas genéricas que ainda merecem mais uma tentativa controlada."
              />
              <OperationalMetricRow
                label="Total em cooldown"
                value={visibleRetryCooldownCount}
                helper="Itens hoje fora da execução imediata, mas já programados para voltar."
              />
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <CardTitle className="text-slate-950">Próximas retomadas automáticas</CardTitle>
              <CardDescription>
                Prioriza a leitura por ETA para decidir se vale esperar ou agir manualmente antes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={buildCooldownQueueHref('all')}>
                    <Button
                      size="sm"
                      variant="outline"
                      className={`rounded-full ${
                        queuePreset === 'cooldown' && failureCategory === 'all'
                          ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      Todos ({cooldownItemsBase.length})
                    </Button>
                  </Link>
                  {cooldownCategoryCounts.rateLimit ? (
                    <Link to={buildCooldownQueueHref('rate_limit')}>
                      <Button
                        size="sm"
                        variant="outline"
                        className={`rounded-full ${
                          queuePreset === 'cooldown' && failureCategory === 'rate_limit'
                            ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        Rate limit ({cooldownCategoryCounts.rateLimit})
                      </Button>
                    </Link>
                  ) : null}
                  {cooldownCategoryCounts.api ? (
                    <Link to={buildCooldownQueueHref('api')}>
                      <Button
                        size="sm"
                        variant="outline"
                        className={`rounded-full ${
                          queuePreset === 'cooldown' && failureCategory === 'api'
                            ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        API / provedor ({cooldownCategoryCounts.api})
                      </Button>
                    </Link>
                  ) : null}
                  {cooldownCategoryCounts.unknown ? (
                    <Link to={buildCooldownQueueHref('unknown')}>
                      <Button
                        size="sm"
                        variant="outline"
                        className={`rounded-full ${
                          queuePreset === 'cooldown' && failureCategory === 'unknown'
                            ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        Indefinidas ({cooldownCategoryCounts.unknown})
                      </Button>
                    </Link>
                  ) : null}
                </div>
                <Link to={cooldownQueueHref}>
                  <Button size="sm" variant="outline" className="rounded-full border-slate-300 bg-white">
                    Abrir cooldown na fila
                  </Button>
                </Link>
              </div>
              {queuePreset === 'cooldown' ? (
                <p className="text-sm text-slate-600">
                  {failureCategory === 'all'
                    ? 'Cooldown ativo com visão completa dos itens retryáveis aguardando nova janela.'
                    : `Cooldown focado em ${formatFailureCategoryLabel(failureCategory)}.`}
                </p>
              ) : null}
              {nextCooldownItems.map((item) => (
                <div key={item.id} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-[0.72fr_0.95fr_1fr_0.8fr] md:items-center">
                  <div>
                    <p className="text-sm font-semibold capitalize text-slate-950">{item.platform}</p>
                    <p className="text-xs text-slate-500">{item.targetName}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className={item.badgeClassName}>
                      {item.label}
                    </Badge>
                    <Badge variant="outline" className="border-emerald-300 text-emerald-700">
                      Cooldown
                    </Badge>
                  </div>
                  <div className="text-sm text-slate-600">
                    <p>{formatRetryEta(item.retryAt)}</p>
                    <p className="text-xs text-slate-500">Tentativa {item.attemptCount}</p>
                  </div>
                  <div className="text-xs text-slate-500">
                    <p>{item.suggestedAction}</p>
                    <div className="mt-3">
                      <Link to={buildCooldownQueueHref(item.category as FailureCategory)}>
                        <Button size="sm" variant="outline" className="rounded-full border-slate-300 bg-white">
                          Abrir na fila
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      ) : null}

      {!opsUnavailable && (dlq?.total || dlq?.quarantinedTotal) ? (
        <section className="grid gap-6 xl:grid-cols-[0.78fr_1.22fr]">
          <Card className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-950">
                <AlertTriangle className="h-5 w-5 text-violet-600" />
                DLQ operacional
              </CardTitle>
              <CardDescription>
                Falhas terminais que saíram do retry automático e agora precisam de leitura manual.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <OperationalMetricRow
                label="Total terminal"
                value={dlq.total}
                helper="Itens atualmente parados fora do fluxo de retry automático."
              />
              <OperationalMetricRow
                label="Ação manual"
                value={dlq.manualActionRequired}
                helper="Falhas de token, credenciais, conta ou configuração que pedem correção explícita."
              />
              <OperationalMetricRow
                label="Retry esgotado"
                value={dlq.retryExhausted}
                helper="Itens retryáveis que já consumiram o limite de tentativas automáticas."
              />
              <OperationalMetricRow
                label="Publish now parado"
                value={dlq.publishNow}
                helper="Publicações imediatas que não concluíram e hoje exigem acompanhamento manual."
              />
              <OperationalMetricRow
                label="Quarentenados"
                value={dlq.quarantinedTotal}
                helper="Itens já retirados da triagem ativa, mas preservados para auditoria operacional."
              />
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-slate-950">{dlqViewMeta.title}</CardTitle>
                  <CardDescription>{dlqViewMeta.description}</CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={`rounded-full ${
                      dlqView === 'active' ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                    }`}
                    onClick={() => setDlqView('active')}
                  >
                    Triagem ativa ({dlqActiveItems.length})
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={`rounded-full ${
                      dlqView === 'publish_now' ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                    }`}
                    onClick={() => setDlqView('publish_now')}
                  >
                    Publish now ({dlqPublishNowItems.length})
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={`rounded-full ${
                      dlqView === 'quarantined' ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                    }`}
                    onClick={() => setDlqView('quarantined')}
                  >
                    Quarentenados ({dlqQuarantinedItems.length})
                  </Button>
                  <Link to={failedQueueHref}>
                    <Button size="sm" variant="outline" className="rounded-full border-slate-300 bg-white">
                      Abrir DLQ na fila
                    </Button>
                  </Link>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedDlqItems.length ? (
                selectedDlqItems.map((item) => {
                  const quarantined = 'quarantined_at' in item && !!item.quarantined_at
                  const severity = getDlqSeverityMeta(item.error_category, item.terminal_reason, item.publish_mode, quarantined)
                  const settingsHref = buildSettingsHref({ section: getSettingsSectionForFailure(item.error_category), platform: item.platform })
                  const accountsHref = buildAccountsHref({ platform: item.platform, status: item.error_category === 'token' ? 'token_expired' : 'error' })
                  const primaryAction =
                    quarantined
                      ? { kind: 'requeue' as const, label: 'Reprocessar da quarentena' }
                      : item.error_category === 'token'
                        ? { kind: 'accounts' as const, label: 'Resolver em Contas', href: accountsHref }
                        : item.error_category === 'credentials' || item.error_category === 'configuration' || item.error_category === 'account' || item.error_category === 'simulation'
                          ? { kind: 'settings' as const, label: 'Corrigir em Settings', href: settingsHref }
                          : { kind: 'requeue' as const, label: 'Reprocessar manualmente' }

                  return (
                    <div key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <div className="grid gap-3 md:grid-cols-[0.72fr_1fr_1.2fr_0.95fr] md:items-center">
                        <div>
                          <p className="text-sm font-semibold capitalize text-slate-950">{item.platform}</p>
                          <p className="text-xs text-slate-500">{item.target_name}</p>
                          <p className="mt-1 text-xs text-slate-400">
                            {quarantined
                              ? `Quarentenado em ${new Date(item.quarantined_at).toLocaleString('pt-BR')}`
                              : item.username || 'Conta sem username visível'}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="outline" className={failureBadgeClassName(item.error_category)}>
                            {failureCategoryLabel(item.error_category)}
                          </Badge>
                          <Badge variant="outline" className={terminalReasonBadgeClassName(item.terminal_reason)}>
                            {item.terminal_reason_label}
                          </Badge>
                          <Badge variant="outline" className="border-slate-300 text-slate-600">
                            {item.publish_mode === 'published' ? 'Publish now' : 'Agendado'}
                          </Badge>
                          <Badge variant="outline" className={severity.badgeClassName}>
                            {severity.label}
                          </Badge>
                        </div>
                        <div className="text-sm text-slate-600">
                          <p>
                            {'quarantine_reason' in item && item.quarantine_reason
                              ? item.quarantine_reason
                              : item.last_error || item.content_preview || 'Falha terminal sem mensagem adicional.'}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {quarantined ? item.last_error || item.content_preview || 'Sem erro adicional registrado.' : item.suggested_action}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            Tentativa {item.attempt_count}/{item.max_attempts}
                            {item.last_attempt_at ? ` • Última em ${new Date(item.last_attempt_at).toLocaleString('pt-BR')}` : ''}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-4">
                          <p className="text-sm font-medium text-slate-900">{primaryAction.label}</p>
                          <p className="mt-2 text-sm leading-6 text-slate-600">{severity.prescription}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 md:justify-end">
                        {primaryAction.kind === 'requeue' ? (
                          <Button
                            size="sm"
                            className="rounded-full"
                            disabled={requeueScheduledPost.isPending}
                            onClick={() => requeueScheduledPost.mutate({ scheduledPostId: item.id, processNow: true })}
                          >
                            <RefreshCw className={`mr-2 h-3.5 w-3.5 ${requeueScheduledPost.isPending ? 'animate-spin' : ''}`} />
                            {primaryAction.label}
                          </Button>
                        ) : (
                          <Link to={primaryAction.href}>
                            <Button size="sm" className="rounded-full">
                              {primaryAction.label}
                            </Button>
                          </Link>
                        )}
                        {!quarantined ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-full border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                            disabled={quarantineScheduledPost.isPending}
                            onClick={() =>
                              quarantineScheduledPost.mutate({
                                scheduledPostId: item.id,
                                reason: 'Arquivado manualmente no Admin após triagem de DLQ.',
                              })
                            }
                          >
                            <AlertTriangle className="mr-2 h-3.5 w-3.5" />
                            Quarentenar
                          </Button>
                        ) : null}
                        <Link to={accountsHref}>
                          <Button size="sm" variant="outline" className="rounded-full border-slate-300 bg-white">
                            Abrir Contas
                          </Button>
                        </Link>
                        <Link to={settingsHref}>
                          <Button size="sm" variant="outline" className="rounded-full border-violet-300 bg-white text-violet-700 hover:bg-violet-50">
                            Abrir Settings
                          </Button>
                        </Link>
                      </div>
                    </div>
                  )
                })
              ) : (
                <p className="text-sm text-slate-500">{dlqViewMeta.empty}</p>
              )}
            </CardContent>
          </Card>
        </section>
      ) : null}

      <section className="grid gap-6 xl:grid-cols-[0.78fr_1.22fr]">
        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="text-slate-950">Ações críticas</CardTitle>
            <CardDescription>
              Atalhos para corrigir contas bloqueadas antes que afetem publicação e métricas.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <OperationalMetricRow label="Contas expiradas" value={accountHealth?.expired ?? 0} helper="Precisam de OAuth novamente antes de sincronizar ou publicar." />
            <OperationalMetricRow label="Contas com erro" value={accountHealth?.errored ?? 0} helper="Possuem falha operacional persistida e exigem revisão." />
            <OperationalMetricRow label="Sem sync" value={criticalAccounts.filter((account) => account.needsSync).length} helper="Conectadas, mas ainda sem atualização operacional recente." />
            <div className="flex flex-wrap gap-3 pt-2">
                <Link to={accountsExpiredHref}>
                  <Button variant="outline" className="rounded-full border-amber-300 bg-white text-amber-700 hover:bg-amber-50">
                    Ver expiradas
                  </Button>
                </Link>
                <Link to={accountsErroredHref}>
                  <Button variant="outline" className="rounded-full border-red-300 bg-white text-red-700 hover:bg-red-50">
                    Ver com erro
                  </Button>
                </Link>
                <Link to={accountsNeedsSyncHref}>
                  <Button variant="outline" className="rounded-full border-blue-300 bg-white text-blue-700 hover:bg-blue-50">
                    Ver sem sync
                  </Button>
                </Link>
                <Link to={accountsOAuthHref}>
                  <Button variant="outline" className="rounded-full border-slate-300 bg-white">
                    Ver OAuth
                  </Button>
                </Link>
              {(accountHealth?.expired ?? 0) > 0 ? (
                <Link to={buildSettingsHref({ section: 'oauth' })}>
                  <Button className="rounded-full">
                    Revisar OAuth
                  </Button>
                </Link>
              ) : null}
              {((accountHealth?.errored ?? 0) > 0 || criticalAccounts.some((account) => account.needsSync)) ? (
                <Link to={buildSettingsHref({ section: 'connectors' })}>
                  <Button variant="outline" className="rounded-full border-violet-300 bg-white text-violet-700 hover:bg-violet-50">
                    Revisar conectores
                  </Button>
                </Link>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="text-slate-950">Fila de recuperação</CardTitle>
            <CardDescription>
              Contas que hoje merecem ação manual para destravar a operação.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {criticalAccounts.length ? (
              criticalAccounts.map((account) => (
                <div key={account.id} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-[0.72fr_0.85fr_1.25fr_0.72fr] md:items-center">
                  <div>
                    <p className="text-sm font-semibold capitalize text-slate-950">{account.platform}</p>
                    <p className="text-xs text-slate-500">{account.username}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {account.expired ? (
                      <Badge variant="outline" className="border-amber-300 text-amber-700">
                        Token expirado
                      </Badge>
                    ) : null}
                    {account.hasError ? (
                      <Badge variant="outline" className="border-red-300 text-red-700">
                        Com erro
                      </Badge>
                    ) : null}
                    {account.needsSync && !account.expired ? (
                      <Badge variant="outline" className="border-blue-300 text-blue-700">
                        Sem sync
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-sm text-slate-600">
                    {account.last_connector_error || (account.last_sync_at ? `Última sync: ${new Date(account.last_sync_at).toLocaleString('pt-BR')}` : 'Conta ainda sem sincronização operacional.')}
                  </p>
                  {account.last_error_category ? (
                    <Badge variant="outline" className={failureBadgeClassName(account.last_error_category)}>
                      {failureCategoryLabel(account.last_error_category)}
                    </Badge>
                  ) : null}
                  <div className="flex flex-wrap justify-start gap-2 md:justify-end">
                    {account.canRefreshToken ? (
                      <Button
                        variant="outline"
                        className="rounded-full border-amber-300 bg-white text-amber-700 hover:bg-amber-50"
                        disabled={refreshConnectorToken.isPending}
                        onClick={() => refreshConnectorToken.mutate(account.id)}
                      >
                        <RefreshCw className={`mr-2 h-4 w-4 ${refreshConnectorToken.isPending ? 'animate-spin' : ''}`} />
                        Renovar token
                      </Button>
                    ) : null}
                    <Link
                      to={buildAccountsHref({
                        platform: account.platform,
                        status: account.expired ? 'token_expired' : account.hasError ? 'error' : account.needsSync ? 'needs_sync' : 'all',
                      })}
                    >
                      <Button variant="outline" className="rounded-full border-slate-300 bg-white">
                        {account.nextAction}
                      </Button>
                    </Link>
                    <Link
                      to={buildSettingsHref({ section: getSettingsSectionForAccount(account), platform: account.platform })}
                    >
                      <Button variant="outline" className="rounded-full border-slate-300 bg-white">
                        Revisar em Settings
                      </Button>
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">Nenhuma conta pedindo intervenção imediata.</p>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        {adminPlaybooks.map((item) => (
          <Card key={item.title} className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <item.icon className="h-5 w-5" />
              </div>
              <CardTitle className="text-slate-950">{item.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-6 text-slate-600">{item.description}</p>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">{item.metricLabel}</p>
                  <Badge variant="outline" className={item.badgeClassName}>
                    {item.metricValue}
                  </Badge>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{item.helper}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to={item.actionHref}>
                  <Button className="rounded-full">{item.actionLabel}</Button>
                </Link>
                <Link to={item.secondaryHref}>
                  <Button variant="outline" className="rounded-full border-slate-300 bg-white">
                    {item.secondaryLabel}
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      {!opsUnavailable && connectors.length ? (
        <section>
          <Card className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <CardTitle className="text-slate-950">Readiness dos conectores</CardTitle>
              <CardDescription>
                Estado atual do backend por plataforma e o que falta para sair do modo simulado.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 lg:grid-cols-3">
              {connectors.map((connector) => (
                <div key={connector.platform} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-950">{connector.name}</p>
                    <Badge variant="outline" className={connector.ready ? 'border-emerald-300 text-emerald-700' : 'border-amber-300 text-amber-700'}>
                      {connector.mode}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{connector.description}</p>
                  <p className="mt-2 text-xs text-slate-500">{connector.capabilities.join(' • ')}</p>
                  {!!connector.missingEnv.length && (
                    <p className="mt-3 text-xs text-amber-700">Pendências: {connector.missingEnv.join(', ')}</p>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      ) : null}

      {!opsUnavailable && opsSummary?.recentEvents?.length ? (
        <section>
          <Card className="border-slate-200 bg-white/90 shadow-sm">
            <CardHeader>
              <CardTitle className="text-slate-950">Eventos recentes do scheduler</CardTitle>
              <CardDescription>
                Trilha operacional de processamento, retries e publicações do backend local.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {opsSummary.recentEvents.map((event, index) => (
                <div key={`${event.created_at}-${index}`} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-[0.7fr_0.65fr_1.65fr_0.95fr] md:items-center">
                  {(() => {
                    const eventCategory = toActiveFailureCategory(event.error_category)
                    const eventActionHref =
                      event.retry_at
                        ? buildCooldownQueueHref(eventCategory || 'all')
                        : eventCategory
                          ? buildFailureQueueHref(eventCategory)
                          : event.event_type === 'processing'
                            ? processingQueueHref
                            : event.event_type === 'requeued'
                              ? activeQueueHref
                              : event.event_type === 'posted'
                                ? postedQueueHref
                                : event.event_type === 'token_refreshed'
                                  ? '/app/accounts'
                                  : queueSectionHref
                    const eventActionLabel =
                      event.retry_at
                        ? 'Abrir cooldown'
                        : eventCategory
                          ? 'Abrir falhas'
                          : event.event_type === 'processing'
                            ? 'Abrir processamento'
                            : event.event_type === 'requeued'
                              ? 'Abrir fluxo ativo'
                              : event.event_type === 'posted'
                                ? 'Abrir postados'
                                : event.event_type === 'token_refreshed'
                                  ? 'Abrir contas'
                                  : 'Abrir fila'

                    return (
                      <>
                        <div>
                    <p className="text-sm font-medium capitalize text-slate-950">{event.platform}</p>
                    <p className="text-xs text-slate-500">{new Date(event.created_at).toLocaleString('pt-BR')}</p>
                        </div>
                        <Badge
                          variant="outline"
                          className={`w-fit capitalize ${
                            event.event_type === 'token_refreshed'
                              ? 'border-violet-300 text-violet-700'
                              : event.error_category
                                ? failureBadgeClassName(event.error_category)
                                : 'border-slate-300 text-slate-600'
                          }`}
                        >
                          {event.error_category ? `${event.event_type} · ${failureCategoryLabel(event.error_category)}` : event.event_type}
                        </Badge>
                        <div className="space-y-1">
                          <p className="text-sm text-slate-600">{event.message || 'Sem mensagem adicional.'}</p>
                          {event.suggested_action ? <p className="text-xs text-slate-500">{event.suggested_action}</p> : null}
                          {event.retry_at ? (
                            <p className="text-xs text-emerald-700">
                              Próxima tentativa automática em {formatRetryEta(event.retry_at)}.
                              {event.retry_policy_reason ? ` ${event.retry_policy_reason}` : ''}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex flex-col items-start gap-2 md:items-end">
                          <p className="text-xs text-slate-500">worker local</p>
                          <Link to={eventActionHref}>
                            <Button size="sm" variant="outline" className="rounded-full border-slate-300 bg-white">
                              {eventActionLabel}
                            </Button>
                          </Link>
                        </div>
                      </>
                    )
                  })()}
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      ) : null}

      <section id="fila-backend-first">
        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div>
                <CardTitle className="text-slate-950">Fila backend-first</CardTitle>
                <CardDescription>
                  Leituras da publicação imediata e dos alvos persistidos em `scheduled_posts.platform_specific_data`.
                </CardDescription>
              </div>
              <div className="grid gap-3 md:grid-cols-3 xl:min-w-[620px]">
                <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as typeof statusFilter)}>
                  <SelectTrigger className="bg-white">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os status</SelectItem>
                    <SelectItem value="failed">Com falha</SelectItem>
                    <SelectItem value="pending">Pendentes</SelectItem>
                    <SelectItem value="processing">Em processamento</SelectItem>
                    <SelectItem value="posted">Postados</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={platformFilter} onValueChange={(value) => setPlatformFilter(value as typeof platformFilter)}>
                  <SelectTrigger className="bg-white">
                    <SelectValue placeholder="Plataforma" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as plataformas</SelectItem>
                    <SelectItem value="linkedin">LinkedIn</SelectItem>
                    <SelectItem value="instagram">Instagram</SelectItem>
                    <SelectItem value="facebook">Facebook</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={modeFilter} onValueChange={(value) => setModeFilter(value as typeof modeFilter)}>
                  <SelectTrigger className="bg-white">
                    <SelectValue placeholder="Modo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os modos</SelectItem>
                    <SelectItem value="published">Publish now</SelectItem>
                    <SelectItem value="scheduled">Agendado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-4 md:grid-cols-3">
              <QueueStateCard title="Publish now" value={publicationBreakdown?.publishNowQueue ?? immediateQueue.length} tone="violet" href={publishNowQueueHref} />
              <QueueStateCard title="Em processamento" value={effectiveProcessing} tone="amber" href={processingQueueHref} />
              <QueueStateCard title="Com falha" value={scheduledPosts.filter((item) => item.status === 'failed').length} tone="red" href={failedQueueHref} />
            </div>

            <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className={`rounded-full ${
                  queuePreset === 'all' ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                }`}
                onClick={() => setQueuePreset('all')}
              >
                Todos ({queuePresetCounts.all})
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className={`rounded-full ${
                  queuePreset === 'active' ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                }`}
                onClick={() => setQueuePreset('active')}
              >
                Fluxo ativo ({queuePresetCounts.active})
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className={`rounded-full ${
                  queuePreset === 'cooldown' ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                }`}
                onClick={() => setQueuePreset('cooldown')}
              >
                Cooldown ({queuePresetCounts.cooldown})
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className={`rounded-full ${
                  queuePreset === 'failed' ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                }`}
                onClick={() => setQueuePreset('failed')}
              >
                Falhas / DLQ ({queuePresetCounts.failed})
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className={`rounded-full ${
                  queuePreset === 'publish_now' ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                }`}
                onClick={() => setQueuePreset('publish_now')}
              >
                Publish now ({queuePresetCounts.publish_now})
              </Button>
              <Link to={activeQueueHref}>
                <Button size="sm" variant="outline" className="rounded-full border-slate-300 bg-white">
                  Fluxo ativo
                </Button>
              </Link>
              <Link to={publishNowQueueHref}>
                <Button size="sm" variant="outline" className="rounded-full border-slate-300 bg-white">
                  Deep link Publish now
                </Button>
              </Link>
              {failureCategory !== 'all' ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="rounded-full border-red-300 bg-red-50 text-red-700 hover:bg-red-100"
                  onClick={() => setFailureCategory('all')}
                >
                  Falha: {formatFailureCategoryLabel(failureCategory)}
                </Button>
              ) : null}
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="text-sm text-slate-600">
                <p className="font-medium text-slate-950">Itens visíveis: {filteredOperationalPosts.length}</p>
                <p className="mt-1">{queuePresetMeta.label}: {queuePresetMeta.helper}</p>
                <p className="mt-1">
                  {visibleFailedIds.length} com falha, {visibleFailedRetryableIds.length} retryáveis, {visibleRetryCooldownCount} em cooldown e {visiblePendingIds.length} pendentes dentro do filtro atual.
                </p>
                {failureCategory !== 'all' ? (
                  <p className="mt-1 text-red-700">Categoria de falha ativa: {formatFailureCategoryLabel(failureCategory)}.</p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {hasActiveAdminFilters ? (
                  <Button
                    variant="outline"
                    className="rounded-full border-slate-300 bg-white"
                    onClick={clearAdminFilters}
                  >
                    Limpar filtros
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  className="rounded-full border-red-300 bg-white text-red-700 hover:bg-red-50"
                  disabled={!visibleFailedRetryableIds.length || requeueScheduledPost.isPending}
                  onClick={() => requeueScheduledPost.mutate({ scheduledPostIds: visibleFailedRetryableIds, processNow: true })}
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${requeueScheduledPost.isPending ? 'animate-spin' : ''}`} />
                  Reprocessar falhas retryáveis
                </Button>
                <Button
                  variant="outline"
                  className="rounded-full border-violet-300 bg-white text-violet-700 hover:bg-violet-50"
                  disabled={!visiblePendingIds.length || runScheduler.isPending}
                  onClick={() => runScheduler.mutate({ scheduledPostIds: visiblePendingIds, source: 'admin-bulk-run' })}
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${runScheduler.isPending ? 'animate-spin' : ''}`} />
                  Processar pendentes visíveis
                </Button>
              </div>
            </div>

            {visibleOperationalPosts.length ? (
              visibleOperationalPosts.map((item) => {
                const platformData = (item.platform_specific_data as Record<string, unknown> | null) || null
                const targetAssetName = typeof platformData?.targetAssetName === 'string' ? platformData.targetAssetName : null
                const publishMode = typeof platformData?.publishMode === 'string' ? platformData.publishMode : null
                const failureInsight = item.last_error ? classifyOperationalMessage(item.last_error) : null
                const failureRetryable = failureInsight ? isRetryableFailureCategory(failureInsight.category) : false
                const retryPending = isRetryPendingItem(item)
                const retryAt = retryPending ? item.schedule_time : null

                return (
                  <div key={item.id} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-[0.7fr_0.7fr_0.8fr_1.4fr] md:items-center">
                    <div>
                      <p className="text-sm font-semibold capitalize text-slate-950">{item.account?.platform || 'plataforma'}</p>
                      <p className="text-xs text-slate-500">
                        {targetAssetName || item.account?.username || 'Destino padrão'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge
                        variant="outline"
                        className={
                          item.status === 'failed'
                            ? 'border-red-300 text-red-700'
                            : item.status === 'posted'
                              ? 'border-emerald-300 text-emerald-700'
                              : item.status === 'processing'
                                ? 'border-amber-300 text-amber-700'
                                : 'border-slate-300 text-slate-700'
                        }
                      >
                        {item.status}
                      </Badge>
                      {publishMode ? (
                        <Badge variant="outline" className="border-violet-200 text-violet-700">
                          {publishMode === 'published' ? 'Publish now' : 'Agendado'}
                        </Badge>
                      ) : null}
                      {retryPending ? (
                        <Badge variant="outline" className="border-emerald-300 text-emerald-700">
                          Cooldown ativo
                        </Badge>
                      ) : null}
                    </div>
                    <div className="text-xs leading-5 text-slate-500">
                      <p>{new Date(item.schedule_time).toLocaleString('pt-BR')}</p>
                      <p>Tentativas: {item.attempt_count ?? 0}</p>
                      {retryAt ? <p>Próxima tentativa: {formatRetryEta(retryAt)}</p> : null}
                    </div>
                    <div className="space-y-3">
                      <p className="text-sm text-slate-600">
                        {item.last_error || item.post?.content || 'Sem conteúdo associado.'}
                      </p>
                      {failureInsight ? (
                        <p className="text-xs text-slate-500">{failureInsight.suggestedAction}</p>
                      ) : null}
                      {retryAt ? (
                        <p className="text-xs text-emerald-700">
                          Retry automático em {formatRetryEta(retryAt)}.
                        </p>
                      ) : null}
                      <div className="flex flex-wrap gap-2">
                        {failureInsight ? (
                          <Badge variant="outline" className={failureInsight.badgeClassName}>
                            {failureInsight.label}
                          </Badge>
                        ) : null}
                        {failureInsight ? (
                          <Badge variant="outline" className={failureRetryable ? 'border-emerald-300 text-emerald-700' : 'border-slate-300 text-slate-600'}>
                            {failureRetryable ? 'Retry automático' : 'Ajuste manual'}
                          </Badge>
                        ) : null}
                        {item.status === 'failed' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-full border-red-300 bg-white text-red-700 hover:bg-red-50"
                            disabled={requeueScheduledPost.isPending}
                            onClick={() => requeueScheduledPost.mutate({ scheduledPostId: item.id, processNow: true })}
                          >
                            <RefreshCw className={`mr-2 h-3.5 w-3.5 ${requeueScheduledPost.isPending ? 'animate-spin' : ''}`} />
                            {failureRetryable ? 'Reprocessar falha' : 'Reprocessar após ajuste'}
                          </Button>
                        ) : null}
                        {item.status === 'pending' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-full border-violet-300 bg-white text-violet-700 hover:bg-violet-50"
                            disabled={runScheduledPostNow.isPending}
                            onClick={() => runScheduledPostNow.mutate(item.id)}
                          >
                            <RefreshCw className={`mr-2 h-3.5 w-3.5 ${runScheduledPostNow.isPending ? 'animate-spin' : ''}`} />
                            Processar agora
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="text-sm text-slate-500">Nenhuma publicação corresponde aos filtros atuais.</p>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="text-slate-950">Maturidade operacional</CardTitle>
            <CardDescription>
              Diferencia seeds, simulação controlada e pipeline pronto para API real.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <QueueStateCard
              title="Snapshots operacionais"
              value={publicationBreakdown?.operationalSnapshots ?? localOperationalBreakdown.operationalSnapshots}
              tone="violet"
            />
            <QueueStateCard
              title="Pronto para API real"
              value={publicationBreakdown?.backendReadySnapshots ?? localOperationalBreakdown.backendReadySnapshots}
              tone="amber"
            />
            <QueueStateCard
              title="Simulados"
              value={publicationBreakdown?.simulatedSnapshots ?? localOperationalBreakdown.simulatedSnapshots}
              tone="red"
            />
            <QueueStateCard
              title="Agendados clássicos"
              value={publicationBreakdown?.scheduledQueue ?? scheduledQueue.length}
              tone="violet"
            />
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="text-slate-950">Origem dos snapshots</CardTitle>
            <CardDescription>
              Leitura de onde os dados do analytics vieram e o quanto já passa pelo backend operacional.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <OperationalMetricRow
              label="Workspace seed"
              value={publicationBreakdown?.seedSnapshots ?? localOperationalBreakdown.seedSnapshots}
              helper="Snapshots iniciais para popular o ambiente local."
            />
            <OperationalMetricRow
              label="Ops scheduler"
              value={publicationBreakdown?.schedulerSnapshots ?? localOperationalBreakdown.schedulerSnapshots}
              helper="Publicações processadas pela fila operacional."
            />
            <OperationalMetricRow
              label="Conector simulado"
              value={publicationBreakdown?.connectorSimulatedSnapshots ?? localOperationalBreakdown.connectorSimulatedSnapshots}
              helper="Entrega controlada enquanto a API externa real não está plugada."
            />
            <OperationalMetricRow
              label="Backend ready"
              value={publicationBreakdown?.backendReadySnapshots ?? localOperationalBreakdown.backendReadySnapshots}
              helper="Pipeline já preparado para plugar a API real do provedor."
            />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <HardDrive className="h-5 w-5 text-violet-600" />
              Infraestrutura
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-6 text-slate-600">
            <p>API local: 127.0.0.1:54321</p>
            <p>Studio: 127.0.0.1:54323</p>
            <p>Ops backend: 127.0.0.1:8787</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Bot className="h-5 w-5 text-violet-600" />
              Camada de IA
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-6 text-slate-600">
            <p>Modelo default: Qwen / Llama para copy e insights.</p>
            <p>Fallback premium: apenas para excecoes e revisao.</p>
            <p>Meta: aumentar uso local sem perder qualidade editorial.</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Users className="h-5 w-5 text-violet-600" />
              Gestao de usuarios
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-6 text-slate-600">
            <p>Usuarios explorando IA local precisam onboarding guiado dentro do produto.</p>
            <p>Admin deve ver consumo por workspace, rede e provider.</p>
            <p>Proximo ganho: permissao por equipe e dashboard por tenant.</p>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

function QueueStateCard({
  title,
  value,
  tone,
  href,
}: {
  title: string
  value: number
  tone: 'violet' | 'amber' | 'red'
  href?: string | { search?: string; hash?: string }
}) {
  const toneClass =
    tone === 'red'
      ? 'border-red-200 bg-red-50 text-red-700'
      : tone === 'amber'
        ? 'border-amber-200 bg-amber-50 text-amber-700'
        : 'border-violet-200 bg-violet-50 text-violet-700'

  const content = (
    <div
      className={`rounded-2xl border p-4 ${toneClass} ${
        href ? 'transition hover:-translate-y-0.5 hover:shadow-sm' : ''
      }`}
    >
      <p className="text-xs uppercase tracking-[0.18em]">Estado</p>
      <p className="mt-3 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-sm">{title}</p>
      {href ? <p className="mt-2 text-xs font-medium">Abrir fila filtrada</p> : null}
    </div>
  )

  if (href) {
    return <Link to={href}>{content}</Link>
  }

  return (
    content
  )
}

function OperationalMetricRow({ label, value, helper }: { label: string; value: number; helper: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-950">{label}</p>
        <p className="text-lg font-semibold text-slate-950">{value}</p>
      </div>
      <p className="mt-2 text-sm leading-6 text-slate-600">{helper}</p>
    </div>
  )
}

function formatFailureCategoryLabel(category: FailureCategory) {
  if (category === 'token') return 'Token'
  if (category === 'credentials') return 'Credenciais'
  if (category === 'configuration') return 'Configuração'
  if (category === 'account') return 'Conta'
  if (category === 'rate_limit') return 'Rate limit'
  if (category === 'simulation') return 'Simulação'
  if (category === 'api') return 'API / provedor'
  if (category === 'unknown') return 'Indefinida'
  return 'Todas'
}

function toActiveFailureCategory(category?: string | null): ActiveFailureCategory | null {
  if (
    category === 'token' ||
    category === 'credentials' ||
    category === 'configuration' ||
    category === 'account' ||
    category === 'rate_limit' ||
    category === 'simulation' ||
    category === 'api' ||
    category === 'unknown'
  ) {
    return category
  }

  return null
}

function classifyOperationalMessage(message?: string | null) {
  const safeMessage = message || 'Falha operacional desconhecida.'
  const normalized = safeMessage.toLowerCase()

  if (normalized.includes('token') || normalized.includes('oauth') || normalized.includes('access token') || normalized.includes('refresh token')) {
    return {
      category: 'token',
      label: 'Token',
      suggestedAction: 'Renove o token ou refaça o OAuth da conta.',
      message: safeMessage,
      badgeClassName: failureBadgeClassName('token'),
    }
  }

  if (normalized.includes('client_id') || normalized.includes('client_secret') || normalized.includes('variaveis ausentes') || normalized.includes('nao esta pronto')) {
    return {
      category: 'configuration',
      label: 'Configuração',
      suggestedAction: 'Revise as variáveis e a prontidão do conector no ambiente local.',
      message: safeMessage,
      badgeClassName: failureBadgeClassName('configuration'),
    }
  }

  if (normalized.includes('credencial') || normalized.includes('scope') || normalized.includes('permission') || normalized.includes('permiss')) {
    return {
      category: 'credentials',
      label: 'Credenciais',
      suggestedAction: 'Revise credenciais, permissões e escopos autorizados no provedor.',
      message: safeMessage,
      badgeClassName: failureBadgeClassName('credentials'),
    }
  }

  if (normalized.includes('rate limit') || normalized.includes('too many requests') || normalized.includes('429') || normalized.includes('limite')) {
    return {
      category: 'rate_limit',
      label: 'Rate limit',
      suggestedAction: 'Aguarde a janela do provedor e reprocesse a operação depois.',
      message: safeMessage,
      badgeClassName: failureBadgeClassName('rate_limit'),
    }
  }

  if (normalized.includes('desconectada') || normalized.includes('nao encontrada') || normalized.includes('não encontrada') || normalized.includes('sem access token') || normalized.includes('conta manual')) {
    return {
      category: 'account',
      label: 'Conta',
      suggestedAction: 'Revise a conta conectada, sincronize novamente ou reconecte.',
      message: safeMessage,
      badgeClassName: failureBadgeClassName('account'),
    }
  }

  if (normalized.includes('simulad') || normalized.includes('retry')) {
    return {
      category: 'simulation',
      label: 'Simulação',
      suggestedAction: 'Revise o cenário de teste e desative a falha simulada quando necessário.',
      message: safeMessage,
      badgeClassName: failureBadgeClassName('simulation'),
    }
  }

  if (normalized.includes('linkedin') || normalized.includes('meta') || normalized.includes('falha ao obter') || normalized.includes('falha ao trocar')) {
    return {
      category: 'api',
      label: 'API',
      suggestedAction: 'Verifique a resposta do provedor e tente novamente após validar a integração.',
      message: safeMessage,
      badgeClassName: failureBadgeClassName('api'),
    }
  }

  return {
    category: 'unknown',
    label: 'Indefinida',
    suggestedAction: 'Inspecione o erro bruto e valide a configuração operacional.',
    message: safeMessage,
    badgeClassName: failureBadgeClassName('unknown'),
  }
}

function failureCategoryLabel(category?: string | null) {
  if (category === 'token') return 'Token'
  if (category === 'credentials') return 'Credenciais'
  if (category === 'rate_limit') return 'Rate limit'
  if (category === 'configuration') return 'Configuração'
  if (category === 'account') return 'Conta'
  if (category === 'simulation') return 'Simulação'
  if (category === 'api') return 'API'
  return 'Indefinida'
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

function parseAdminSearchParam<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value && allowed.includes(value as T) ? (value as T) : fallback
}

function setAdminSearchParam(
  setSearchParams: ReturnType<typeof useSearchParams>[1],
  currentSearchParams: URLSearchParams,
  key: string,
  value: string,
  defaultValue: string
) {
  setAdminSearchParams(setSearchParams, currentSearchParams, {
    [key]: value === defaultValue ? null : value,
  })
}

function setAdminSearchParams(
  setSearchParams: ReturnType<typeof useSearchParams>[1],
  currentSearchParams: URLSearchParams,
  updates: Record<string, string | null>
) {
  const nextParams = buildAdminSearchParams(currentSearchParams, updates)
  setSearchParams(nextParams, { replace: true })
}

function buildAccountsSearchString(updates: Record<string, string | null>) {
  const params = new URLSearchParams()

  Object.entries(updates).forEach(([key, value]) => {
    if (value) {
      params.set(key, value)
    }
  })

  const search = params.toString()
  return search ? `?${search}` : ''
}

function buildAdminHref(currentSearchParams: URLSearchParams, updates: Record<string, string | null>, hash?: string) {
  const nextParams = buildAdminSearchParams(currentSearchParams, updates)
  const search = nextParams.toString()
  return {
    search: search ? `?${search}` : '',
    hash: hash || '',
  }
}

function buildAdminSearchParams(currentSearchParams: URLSearchParams, updates: Record<string, string | null>) {
  const nextParams = new URLSearchParams(currentSearchParams)
  for (const [key, value] of Object.entries(updates)) {
    if (!value) {
      nextParams.delete(key)
    } else {
      nextParams.set(key, value)
    }
  }
  return nextParams
}

function failureBadgeClassName(category?: string | null) {
  if (category === 'token' || category === 'configuration' || category === 'rate_limit') {
    return 'border-amber-300 text-amber-700'
  }
  if (category === 'credentials' || category === 'api') {
    return 'border-red-300 text-red-700'
  }
  if (category === 'account' || category === 'simulation') {
    return 'border-violet-300 text-violet-700'
  }
  return 'border-slate-300 text-slate-600'
}

function terminalReasonBadgeClassName(reason?: string | null) {
  if (reason === 'retry_exhausted') {
    return 'border-red-300 text-red-700'
  }
  return 'border-amber-300 text-amber-700'
}

function getDlqSeverityMeta(
  errorCategory?: string | null,
  terminalReason?: string | null,
  publishMode?: string | null,
  quarantined?: boolean
) {
  if (quarantined) {
    return {
      label: 'Arquivado',
      badgeClassName: 'border-slate-300 text-slate-600',
      prescription: 'Item fora da triagem ativa. Só reprocesse depois de confirmar que a causa original já foi corrigida.',
    }
  }

  if (errorCategory === 'token' || errorCategory === 'credentials' || errorCategory === 'configuration') {
    return {
      label: 'Crítica',
      badgeClassName: 'border-red-300 text-red-700',
      prescription: 'Faça agora: corrija autenticação, credenciais ou configuração antes de qualquer novo processamento.',
    }
  }

  if (terminalReason === 'retry_exhausted' || publishMode === 'published') {
    return {
      label: 'Alta',
      badgeClassName: 'border-amber-300 text-amber-700',
      prescription: 'Faça agora: valide o contexto do erro e decida se vale reprocessar manualmente ou revisar a integração.',
    }
  }

  return {
    label: 'Moderada',
    badgeClassName: 'border-violet-300 text-violet-700',
    prescription: 'Próximo passo: revise o contexto operacional e aplique a correção mais direta antes de liberar novo fluxo.',
  }
}

function getSettingsSectionForFailure(category?: string | null): SettingsSection {
  if (category === 'token' || category === 'credentials') return 'oauth'
  if (category === 'configuration' || category === 'account' || category === 'simulation' || category === 'api' || category === 'rate_limit' || category === 'unknown') {
    return 'connectors'
  }
  return 'connectors'
}

function getSettingsSectionForAccount(account: {
  expired?: boolean
  hasError?: boolean
  needsSync?: boolean
  last_error_category?: string | null
  connector_status?: string | null
}): SettingsSection {
  if (account.expired) return 'oauth'
  if (account.last_error_category) return getSettingsSectionForFailure(account.last_error_category)
  if (account.hasError || account.needsSync || account.connector_status === 'error') return 'connectors'
  return 'oauth'
}
