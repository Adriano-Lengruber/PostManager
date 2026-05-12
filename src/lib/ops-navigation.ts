import type { LucideIcon } from 'lucide-react'
import { CalendarClock, Database, RefreshCw } from 'lucide-react'

export type OpsPlatform = 'all' | 'linkedin' | 'instagram' | 'facebook'
export type OpsSettingsSection = 'all' | 'ai' | 'infrastructure' | 'oauth' | 'connectors'
export type OpsAccountsStatus = 'all' | 'connected' | 'disconnected' | 'token_expired' | 'error' | 'needs_sync' | 'oauth' | 'manual'
export type OpsAdminQueue = 'all' | 'active' | 'cooldown' | 'failed' | 'publish_now'
export type OpsAdminStatus = 'all' | 'pending' | 'failed' | 'processing' | 'posted'
export type OpsFailureCategory = 'token' | 'credentials' | 'configuration' | 'account' | 'rate_limit' | 'simulation' | 'api' | 'unknown'
export type OpsHref = { pathname: string; search?: string; hash?: string }
export type OpsRouteTarget = { pathname?: string; search?: string; hash?: string }
export type OpsPriorityCard = {
  title: string
  description: string
  toneClassName: string
  iconClassName: string
  metricClassName: string
  primaryHref: OpsHref
  primaryLabel: string
  secondaryHref: OpsHref
  secondaryLabel: string
}
export type OpsPlaybook = {
  title: string
  description: string
  primaryHref: OpsHref
  primaryLabel: string
  secondaryHref: OpsHref
  secondaryLabel: string
}
export type OpsAdminPlaybook = {
  title: string
  description: string
  helper: string
  metricLabel: string
  metricValue: number
  icon: LucideIcon
  badgeClassName: string
  actionHref: OpsRouteTarget
  actionLabel: string
  secondaryHref: OpsRouteTarget
  secondaryLabel: string
}
export type OpsDlqSeverityMeta = {
  label: string
  badgeClassName: string
  prescription: string
}

type OpsAdminAccountLike = OpsAccountLike & {
  last_connector_error?: string | null
  last_error_action?: string | null
  last_error_category?: string | null
}

export type OpsAdminAccountRecoveryState = {
  expired: boolean
  hasError: boolean
  needsSync: boolean
  canRefreshToken: boolean
  nextAction: string
  primaryLabel: string
  prescription: string
  accountsStatus: OpsAccountsStatus
  badgeLabel: string
  badgeClassName: string
}

type OpsConnectorLike = {
  ready?: boolean | null
  missingEnv?: string[] | null
  authProvider?: string | null
}

type OpsAccountLike = {
  token_expires_at?: string | null
  connector_status?: string | null
  auth_provider?: string | null
  last_sync_at?: string | null
}

type OpsRetryPendingItemLike = {
  status: string
  schedule_time: string
  last_error?: string | null
  attempt_count?: number | null
}

function buildSearchString(updates: Record<string, string | null | undefined>) {
  const params = new URLSearchParams()

  Object.entries(updates).forEach(([key, value]) => {
    if (value && value !== 'all') {
      params.set(key, value)
    }
  })

  const search = params.toString()
  return search ? `?${search}` : ''
}

export function getSettingsHash(section?: OpsSettingsSection) {
  if (section === 'oauth') return '#settings-oauth'
  if (section === 'connectors') return '#settings-connectors'
  if (section === 'infrastructure') return '#settings-infrastructure'
  if (section === 'ai') return '#settings-ai'
  return ''
}

export function buildAccountsPageHref(updates: {
  platform?: string | null
  status?: string | null
}) {
  return {
    pathname: '/app/accounts',
    search: buildSearchString({
      platform: updates.platform || null,
      status: updates.status || null,
    }),
  }
}

export function buildSettingsPageHref(updates: {
  section?: OpsSettingsSection | null
  platform?: string | null
}) {
  return {
    pathname: '/app/settings',
    search: buildSearchString({
      section: updates.section || null,
      platform: updates.platform || null,
    }),
    hash: getSettingsHash(updates.section || undefined),
  }
}

export function buildAdminPageHref(updates: {
  platform?: string | null
  queue?: string | null
  status?: string | null
  failure?: string | null
  mode?: 'all' | 'published' | 'scheduled' | null
  dlq?: 'all' | 'active' | 'quarantined' | 'publish_now' | null
  hash?: string
}) {
  return {
    pathname: '/app/admin',
    search: buildSearchString({
      platform: updates.platform || null,
      queue: updates.queue || null,
      status: updates.status || null,
      failure: updates.failure || null,
      mode: updates.mode || null,
      dlq: updates.dlq || null,
    }),
    hash: updates.hash || '#fila-backend-first',
  }
}

export function getSettingsSectionForFailure(category?: string | null): OpsSettingsSection {
  if (category === 'token' || category === 'credentials') return 'oauth'
  return 'connectors'
}

export function getSettingsSectionForAccountState(account: {
  expired?: boolean
  hasError?: boolean
  needsSync?: boolean
  last_error_category?: string | null
  connector_status?: string | null
}): OpsSettingsSection {
  if (account.expired) return 'oauth'
  if (account.last_error_category) return getSettingsSectionForFailure(account.last_error_category)
  if (account.hasError || account.needsSync || account.connector_status === 'error') return 'connectors'
  return 'oauth'
}

export function isTokenExpired(tokenExpiresAt?: string | null) {
  return !!tokenExpiresAt && new Date(tokenExpiresAt).getTime() <= Date.now()
}

export function getFailureCategoryLabel(category?: string | null) {
  if (category === 'token') return 'Token'
  if (category === 'credentials') return 'Credenciais'
  if (category === 'rate_limit') return 'Rate limit'
  if (category === 'configuration') return 'Configuração'
  if (category === 'account') return 'Conta'
  if (category === 'simulation') return 'Simulação'
  if (category === 'api') return 'API'
  return 'Indefinida'
}

export function getFailureBadgeClassName(category?: string | null) {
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

export function classifyOperationalMessage(message?: string | null) {
  const safeMessage = message || 'Falha operacional desconhecida.'
  const normalized = safeMessage.toLowerCase()

  if (normalized.includes('token') || normalized.includes('oauth') || normalized.includes('access token') || normalized.includes('refresh token')) {
    return {
      category: 'token' as OpsFailureCategory,
      label: 'Token',
      suggestedAction: 'Renove o token ou refaça o OAuth da conta.',
      message: safeMessage,
      badgeClassName: getFailureBadgeClassName('token'),
    }
  }

  if (normalized.includes('client_id') || normalized.includes('client_secret') || normalized.includes('variaveis ausentes') || normalized.includes('nao esta pronto')) {
    return {
      category: 'configuration' as OpsFailureCategory,
      label: 'Configuração',
      suggestedAction: 'Revise as variáveis e a prontidão do conector no ambiente local.',
      message: safeMessage,
      badgeClassName: getFailureBadgeClassName('configuration'),
    }
  }

  if (normalized.includes('credencial') || normalized.includes('scope') || normalized.includes('permission') || normalized.includes('permiss')) {
    return {
      category: 'credentials' as OpsFailureCategory,
      label: 'Credenciais',
      suggestedAction: 'Revise credenciais, permissões e escopos autorizados no provedor.',
      message: safeMessage,
      badgeClassName: getFailureBadgeClassName('credentials'),
    }
  }

  if (normalized.includes('rate limit') || normalized.includes('too many requests') || normalized.includes('429') || normalized.includes('limite')) {
    return {
      category: 'rate_limit' as OpsFailureCategory,
      label: 'Rate limit',
      suggestedAction: 'Aguarde a janela do provedor e reprocesse a operação depois.',
      message: safeMessage,
      badgeClassName: getFailureBadgeClassName('rate_limit'),
    }
  }

  if (normalized.includes('desconectada') || normalized.includes('nao encontrada') || normalized.includes('não encontrada') || normalized.includes('sem access token') || normalized.includes('conta manual')) {
    return {
      category: 'account' as OpsFailureCategory,
      label: 'Conta',
      suggestedAction: 'Revise a conta conectada, sincronize novamente ou reconecte.',
      message: safeMessage,
      badgeClassName: getFailureBadgeClassName('account'),
    }
  }

  if (normalized.includes('simulad') || normalized.includes('retry')) {
    return {
      category: 'simulation' as OpsFailureCategory,
      label: 'Simulação',
      suggestedAction: 'Revise o cenário de teste e desative a falha simulada quando necessário.',
      message: safeMessage,
      badgeClassName: getFailureBadgeClassName('simulation'),
    }
  }

  if (normalized.includes('linkedin') || normalized.includes('meta') || normalized.includes('falha ao obter') || normalized.includes('falha ao trocar')) {
    return {
      category: 'api' as OpsFailureCategory,
      label: 'API',
      suggestedAction: 'Verifique a resposta do provedor e tente novamente após validar a integração.',
      message: safeMessage,
      badgeClassName: getFailureBadgeClassName('api'),
    }
  }

  return {
    category: 'unknown' as OpsFailureCategory,
    label: 'Indefinida',
    suggestedAction: 'Inspecione o erro bruto e valide a configuração operacional.',
    message: safeMessage,
    badgeClassName: getFailureBadgeClassName('unknown'),
  }
}

export function isRetryableFailureCategory(category?: string | null) {
  return category === 'rate_limit' || category === 'api' || category === 'unknown'
}

export function isRetryPendingItem(item: OpsRetryPendingItemLike) {
  const insight = classifyOperationalMessage(item.last_error)
  return (
    item.status === 'pending' &&
    !!item.last_error &&
    isRetryableFailureCategory(insight.category) &&
    Number(item.attempt_count || 0) > 0 &&
    new Date(item.schedule_time).getTime() > Date.now()
  )
}

export function formatRetryEta(iso: string, immediateLabel = 'agora') {
  const retryAt = new Date(iso)
  const diffMs = retryAt.getTime() - Date.now()
  if (diffMs <= 0) {
    return immediateLabel
  }

  const totalMinutes = Math.ceil(diffMs / 60000)
  if (totalMinutes < 60) {
    return `${retryAt.toLocaleString('pt-BR')} (${totalMinutes} min)`
  }

  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${retryAt.toLocaleString('pt-BR')} (${hours}h${minutes ? ` ${minutes}min` : ''})`
}

export function getPlatformOperationalState({
  account,
  connector,
  assetsCount,
}: {
  account?: OpsAccountLike | null
  connector?: OpsConnectorLike | null
  assetsCount?: number
}) {
  const tokenExpired = isTokenExpired(account?.token_expires_at)
  const hasError = account?.connector_status === 'error'
  const needsSync = !!account && !account.last_sync_at
  const missingEnvCount = connector?.missingEnv?.length || 0
  const connectorReady = !!connector?.ready
  const oauthConnected = !!account && account.auth_provider !== 'manual'
  const syncBlockedByToken = oauthConnected && tokenExpired
  const hasAssets = Number(assetsCount || 0) > 0
  const recommendedSection: OpsSettingsSection =
    !account || tokenExpired ? 'oauth' : hasError || missingEnvCount || !connectorReady || needsSync || !hasAssets ? 'connectors' : 'all'
  const nextAction = !account
    ? 'Conectar a conta primeiro.'
    : tokenExpired
      ? 'Refaça o OAuth ou renove o token antes da próxima sync.'
      : hasError
        ? missingEnvCount
          ? 'Revise as variáveis obrigatórias do conector e teste novamente.'
          : 'Inspecione o erro salvo, valide credenciais e teste o conector.'
        : !hasAssets
          ? 'Execute uma sync para carregar destinos e páginas disponíveis.'
          : connector && !connectorReady
            ? 'Finalize a configuração do conector para sair do modo simulado.'
            : needsSync
              ? 'Rode uma sync inicial para consolidar a leitura operacional.'
              : 'Plataforma pronta para operar com backend-first.'

  return {
    tokenExpired,
    hasError,
    needsSync,
    missingEnvCount,
    connectorReady,
    oauthConnected,
    syncBlockedByToken,
    hasAssets,
    recommendedSection,
    nextAction,
  }
}

export function getAdminAccountRecoveryState(account: OpsAdminAccountLike): OpsAdminAccountRecoveryState {
  const expired = isTokenExpired(account.token_expires_at)
  const hasError = account.connector_status === 'error' || !!account.last_connector_error
  const needsSync = !account.last_sync_at
  const canRefreshToken = account.auth_provider !== 'manual'

  if (expired) {
    return {
      expired,
      hasError,
      needsSync,
      canRefreshToken,
      nextAction: 'Abrir em Contas',
      primaryLabel: 'Resolver OAuth',
      prescription: 'Faça agora: recupere OAuth ou renove o token antes da próxima sync/publicação.',
      accountsStatus: 'token_expired',
      badgeLabel: 'Ação imediata',
      badgeClassName: 'border-amber-300 text-amber-700',
    }
  }

  if (hasError) {
    return {
      expired,
      hasError,
      needsSync,
      canRefreshToken,
      nextAction: 'Revisar conta',
      primaryLabel: 'Corrigir conta',
      prescription: account.last_error_action || 'Faça agora: revise credenciais, configuração ou estado da conta antes de insistir em novo processamento.',
      accountsStatus: 'error',
      badgeLabel: 'Corrigir antes de retry',
      badgeClassName: 'border-red-300 text-red-700',
    }
  }

  if (needsSync) {
    return {
      expired,
      hasError,
      needsSync,
      canRefreshToken,
      nextAction: 'Sincronizar conta',
      primaryLabel: 'Abrir sync em Contas',
      prescription: 'Faça agora: rode a sync inicial para consolidar destinos e leitura operacional.',
      accountsStatus: 'needs_sync',
      badgeLabel: 'Sync pendente',
      badgeClassName: 'border-blue-300 text-blue-700',
    }
  }

  return {
    expired,
    hasError,
    needsSync,
    canRefreshToken,
    nextAction: 'Monitorar',
    primaryLabel: 'Monitorar conta',
    prescription: 'Próximo passo: apenas validar o conector e monitorar novos eventos.',
    accountsStatus: 'all',
    badgeLabel: 'Monitoramento',
    badgeClassName: 'border-emerald-300 text-emerald-700',
  }
}

export function buildDashboardPriority(params: {
  failedCount: number
  expiredCount: number
  errorCount: number
  retryCount: number
  missingPlatformsCount: number
}): OpsPriorityCard {
  if (params.failedCount > 0) {
    return {
      title: 'Falhas da fila dominam o momento',
      description: `${params.failedCount} item(ns) já saíram da cadência normal e exigem triagem no Admin antes de novas publicações.`,
      toneClassName: 'border-red-200 bg-red-50',
      iconClassName: 'text-red-600',
      metricClassName: 'text-red-700',
      primaryHref: buildAdminPageHref({ queue: 'failed' }),
      primaryLabel: 'Abrir falhas no Admin',
      secondaryHref: buildSettingsPageHref({ section: 'connectors' }),
      secondaryLabel: 'Revisar Settings',
    }
  }

  if (params.expiredCount > 0 || params.errorCount > 0) {
    const hasExpired = params.expiredCount > 0
    return {
      title: 'Contas bloqueiam a próxima janela operacional',
      description: `${params.expiredCount} token(ns) expirado(s) e ${params.errorCount} conta(s) com erro pedem correção antes do próximo sync ou publish.`,
      toneClassName: 'border-amber-200 bg-amber-50',
      iconClassName: 'text-amber-600',
      metricClassName: 'text-amber-700',
      primaryHref: buildAccountsPageHref({ status: hasExpired ? 'token_expired' : 'error' }),
      primaryLabel: 'Resolver em Contas',
      secondaryHref: buildSettingsPageHref({ section: hasExpired ? 'oauth' : 'connectors' }),
      secondaryLabel: hasExpired ? 'Revisar OAuth' : 'Revisar conectores',
    }
  }

  if (params.retryCount > 0) {
    return {
      title: 'Cooldown merece acompanhamento',
      description: `${params.retryCount} item(ns) aguardam nova tentativa automática. Vale decidir se compensa esperar ou agir antes no Admin.`,
      toneClassName: 'border-blue-200 bg-blue-50',
      iconClassName: 'text-blue-600',
      metricClassName: 'text-blue-700',
      primaryHref: buildAdminPageHref({ queue: 'cooldown', status: 'pending' }),
      primaryLabel: 'Abrir cooldown',
      secondaryHref: { pathname: '/app/calendar' },
      secondaryLabel: 'Revisar agenda',
    }
  }

  if (params.missingPlatformsCount > 0) {
    return {
      title: 'Ainda faltam plataformas conectadas',
      description: `${params.missingPlatformsCount} plataforma(s) seguem sem conta conectada. Isso limita alcance e cobertura operacional do workspace.`,
      toneClassName: 'border-violet-200 bg-violet-50',
      iconClassName: 'text-violet-600',
      metricClassName: 'text-violet-700',
      primaryHref: buildAccountsPageHref({ status: 'disconnected' }),
      primaryLabel: 'Conectar contas',
      secondaryHref: buildSettingsPageHref({ section: 'oauth' }),
      secondaryLabel: 'Abrir Settings',
    }
  }

  return {
    title: 'Workspace está estável neste recorte',
    description: 'Não há gargalo dominante entre fila, contas e cooldown. O próximo passo é acompanhar a agenda e seguir produzindo conteúdo.',
    toneClassName: 'border-emerald-200 bg-emerald-50',
    iconClassName: 'text-emerald-600',
    metricClassName: 'text-emerald-700',
    primaryHref: { pathname: '/app/calendar' },
    primaryLabel: 'Abrir agenda',
    secondaryHref: { pathname: '/app/create' },
    secondaryLabel: 'Criar conteúdo',
  }
}

export function buildDashboardPlaybooks(params: {
  failedCount: number
  expiredCount: number
  errorCount: number
  retryCount: number
  missingPlatformsCount: number
  connectedAccountsCount: number
  analyticsCount: number
}): OpsPlaybook[] {
  return [
    params.failedCount > 0
      ? {
          title: 'Tratar falhas primeiro',
          description: `${params.failedCount} item(ns) já falharam e merecem triagem antes de escalar novas publicações.`,
          primaryHref: buildAdminPageHref({ queue: 'failed' }),
          primaryLabel: 'Abrir DLQ',
          secondaryHref: buildSettingsPageHref({ section: 'connectors' }),
          secondaryLabel: 'Revisar conectores',
        }
      : params.expiredCount > 0 || params.errorCount > 0
        ? {
            title: 'Recuperar contas críticas',
            description: 'O próximo ganho operacional vem de corrigir OAuth, token expirado ou conta com erro persistido.',
            primaryHref: buildAccountsPageHref({ status: params.expiredCount > 0 ? 'token_expired' : 'error' }),
            primaryLabel: 'Abrir Contas',
            secondaryHref: buildSettingsPageHref({ section: params.expiredCount > 0 ? 'oauth' : 'connectors' }),
            secondaryLabel: params.expiredCount > 0 ? 'Revisar OAuth' : 'Revisar Settings',
          }
        : {
            title: 'Manter operação saudável',
            description: 'Sem falhas críticas na fila ou nas contas. O próximo passo é acompanhar a agenda e manter o ritmo de publicação.',
            primaryHref: { pathname: '/app/calendar' },
            primaryLabel: 'Abrir agenda',
            secondaryHref: { pathname: '/app/create' },
            secondaryLabel: 'Criar conteúdo',
          },
    params.missingPlatformsCount > 0
      ? {
          title: 'Expandir cobertura de plataformas',
          description: `${params.missingPlatformsCount} plataforma(s) ainda sem conta conectada limitam a cobertura operacional do workspace.`,
          primaryHref: buildAccountsPageHref({ status: 'disconnected' }),
          primaryLabel: 'Conectar contas',
          secondaryHref: buildSettingsPageHref({ section: 'oauth' }),
          secondaryLabel: 'Abrir OAuth',
        }
      : {
          title: 'Consolidar stack atual',
          description: `${params.connectedAccountsCount} conta(s) já conectadas. O foco agora é manter sync, fila e conectores estáveis.`,
          primaryHref: buildAccountsPageHref({}),
          primaryLabel: 'Revisar contas',
          secondaryHref: buildAdminPageHref({ queue: 'active', status: 'pending' }),
          secondaryLabel: 'Abrir fila ativa',
        },
    params.retryCount > 0
      ? {
          title: 'Acompanhar cooldown',
          description: `${params.retryCount} item(ns) aguardam retry automático; vale observar ETA e decidir se já existe ação humana melhor.`,
          primaryHref: buildAdminPageHref({ queue: 'cooldown', status: 'pending' }),
          primaryLabel: 'Abrir cooldown',
          secondaryHref: { pathname: '/app/calendar' },
          secondaryLabel: 'Ver agenda',
        }
      : {
          title: 'Aprofundar análise',
          description:
            params.analyticsCount > 0
              ? 'A operação está estável o suficiente para revisar performance e orientar a próxima leva de conteúdo.'
              : 'Ainda há pouca leitura analítica. Vale avançar na produção e nas próximas publicações para enriquecer a base.',
          primaryHref: { pathname: params.analyticsCount > 0 ? '/app/analytics' : '/app/create' },
          primaryLabel: params.analyticsCount > 0 ? 'Abrir analytics' : 'Criar conteúdo',
          secondaryHref: { pathname: '/app/profile' },
          secondaryLabel: 'Ajustar perfil',
        },
  ]
}

export function buildSettingsPriority(params: {
  oauthPriorityRow?: {
    title: string
    platform: OpsPlatform
    hasAccount: boolean
  } | null
  connectorsPriorityRow?: {
    title: string
    platform: OpsPlatform
    hasError: boolean
    missingEnvCount: number
  } | null
  syncPriorityRow?: {
    title: string
    platform: OpsPlatform
    hasAssets: boolean
  } | null
  currentPlatform?: OpsPlatform
}): OpsPriorityCard {
  if (params.oauthPriorityRow) {
    return {
      title: `OAuth é a prioridade em ${params.oauthPriorityRow.title}`,
      description: params.oauthPriorityRow.hasAccount
        ? 'A plataforma precisa recuperar autenticação antes da próxima sync ou publicação.'
        : 'Ainda não existe conta conectada para a plataforma em foco. O caminho mais curto é abrir o fluxo OAuth.',
      toneClassName: 'border-amber-200 bg-amber-50',
      iconClassName: 'text-amber-600',
      metricClassName: 'text-amber-700',
      primaryHref: buildSettingsPageHref({ section: 'oauth', platform: params.oauthPriorityRow.platform }),
      primaryLabel: 'Abrir OAuth',
      secondaryHref: buildAccountsPageHref({
        platform: params.oauthPriorityRow.platform,
        status: params.oauthPriorityRow.hasAccount ? 'token_expired' : 'oauth',
      }),
      secondaryLabel: params.oauthPriorityRow.hasAccount ? 'Abrir Contas críticas' : 'Abrir Contas',
    }
  }

  if (params.connectorsPriorityRow) {
    return {
      title: `Conectores pedem ajuste em ${params.connectorsPriorityRow.title}`,
      description: params.connectorsPriorityRow.hasError
        ? 'Há falha persistida na conta ou no conector. Corrija configuração, credenciais ou estado salvo antes de insistir em novo fluxo.'
        : params.connectorsPriorityRow.missingEnvCount > 0
          ? 'Ainda existem pendências mínimas de ambiente para operar fora do modo parcial.'
          : 'O conector ainda não está pronto para operação real e precisa ser revisado antes de escalar o uso.',
      toneClassName: 'border-violet-200 bg-violet-50',
      iconClassName: 'text-violet-600',
      metricClassName: 'text-violet-700',
      primaryHref: buildSettingsPageHref({ section: 'connectors', platform: params.connectorsPriorityRow.platform }),
      primaryLabel: 'Revisar conectores',
      secondaryHref: buildAdminPageHref({
        platform: params.connectorsPriorityRow.platform,
        queue: params.connectorsPriorityRow.hasError ? 'failed' : 'cooldown',
        status: params.connectorsPriorityRow.hasError ? null : 'pending',
        failure: null,
      }),
      secondaryLabel: params.connectorsPriorityRow.hasError ? 'Abrir falhas no Admin' : 'Abrir cooldown',
    }
  }

  if (params.syncPriorityRow) {
    return {
      title: `Sync é o próximo passo em ${params.syncPriorityRow.title}`,
      description: !params.syncPriorityRow.hasAssets
        ? 'A conta já existe, mas ainda não carregou destinos suficientes para publicar com segurança.'
        : 'A plataforma ainda precisa consolidar a leitura inicial para sair do estado parcial.',
      toneClassName: 'border-blue-200 bg-blue-50',
      iconClassName: 'text-blue-600',
      metricClassName: 'text-blue-700',
      primaryHref: buildAccountsPageHref({ platform: params.syncPriorityRow.platform, status: 'needs_sync' }),
      primaryLabel: 'Abrir Contas para sync',
      secondaryHref: buildAdminPageHref({
        platform: params.syncPriorityRow.platform,
        queue: 'cooldown',
        status: 'pending',
      }),
      secondaryLabel: 'Abrir cooldown',
    }
  }

  return {
    title: 'Settings está estável neste recorte',
    description: 'Não há gargalo dominante entre OAuth, conectores e sync. O próximo passo é manter monitoramento e revisar a plataforma apenas sob demanda.',
    toneClassName: 'border-emerald-200 bg-emerald-50',
    iconClassName: 'text-emerald-600',
    metricClassName: 'text-emerald-700',
    primaryHref: buildSettingsPageHref({ section: 'all', platform: params.currentPlatform || 'all' }),
    primaryLabel: 'Manter visão atual',
    secondaryHref: buildAdminPageHref({ platform: params.currentPlatform || 'all', queue: null, status: null, failure: null }),
    secondaryLabel: 'Abrir Admin',
  }
}

export function buildAccountsPriority(params: {
  tokenPrioritySummary?: {
    platform: OpsPlatform
    platformTitle: string
  } | null
  disconnectedPrioritySummary?: {
    platform: OpsPlatform
    platformTitle: string
    connectorReady: boolean
  } | null
  connectorPrioritySummary?: {
    platform: OpsPlatform
    platformTitle: string
  } | null
  syncPrioritySummary?: {
    platform: OpsPlatform
    platformTitle: string
    hasAssets: boolean
  } | null
  currentPlatform?: OpsPlatform
  currentStatus?: OpsAccountsStatus
}): OpsPriorityCard {
  if (params.tokenPrioritySummary) {
    return {
      title: `Reconectar ${params.tokenPrioritySummary.platformTitle} é a prioridade do momento`,
      description: 'Existe conta com token expirado no recorte atual. Recupere a autenticação antes da próxima sync ou publicação.',
      toneClassName: 'border-amber-200 bg-amber-50',
      iconClassName: 'text-amber-600',
      metricClassName: 'text-amber-700',
      primaryHref: buildSettingsPageHref({ section: 'oauth', platform: params.tokenPrioritySummary.platform }),
      primaryLabel: 'Abrir OAuth em Settings',
      secondaryHref: buildAccountsPageHref({ platform: params.tokenPrioritySummary.platform, status: 'token_expired' }),
      secondaryLabel: 'Filtrar conta crítica',
    }
  }

  if (params.disconnectedPrioritySummary) {
    return {
      title: `Conectar ${params.disconnectedPrioritySummary.platformTitle} é o próximo passo`,
      description: params.disconnectedPrioritySummary.connectorReady
        ? 'A plataforma ainda não possui conta conectada. O fluxo OAuth é o caminho mais direto para destravar a operação.'
        : 'A plataforma ainda não possui conta conectada e o conector não está pronto; revise a configuração antes de insistir em OAuth.',
      toneClassName: 'border-blue-200 bg-blue-50',
      iconClassName: 'text-blue-600',
      metricClassName: 'text-blue-700',
      primaryHref: buildSettingsPageHref({
        section: params.disconnectedPrioritySummary.connectorReady ? 'oauth' : 'connectors',
        platform: params.disconnectedPrioritySummary.platform,
      }),
      primaryLabel: params.disconnectedPrioritySummary.connectorReady ? 'Iniciar OAuth' : 'Revisar conector',
      secondaryHref: buildAccountsPageHref({ platform: params.disconnectedPrioritySummary.platform, status: 'disconnected' }),
      secondaryLabel: 'Focar plataforma',
    }
  }

  if (params.connectorPrioritySummary) {
    return {
      title: `Corrigir ${params.connectorPrioritySummary.platformTitle} vem antes de novo retry`,
      description: 'Há erro operacional persistido na conta. Corrija credenciais, conector ou estado salvo antes de forçar novo processamento.',
      toneClassName: 'border-red-200 bg-red-50',
      iconClassName: 'text-red-600',
      metricClassName: 'text-red-700',
      primaryHref: buildSettingsPageHref({ section: 'connectors', platform: params.connectorPrioritySummary.platform }),
      primaryLabel: 'Corrigir em Settings',
      secondaryHref: buildAdminPageHref({ platform: params.connectorPrioritySummary.platform, queue: 'failed', status: null, failure: null }),
      secondaryLabel: 'Abrir falhas no Admin',
    }
  }

  if (params.syncPrioritySummary) {
    return {
      title: `Sync pendente em ${params.syncPrioritySummary.platformTitle}`,
      description: !params.syncPrioritySummary.hasAssets
        ? 'A conta já existe, mas ainda não trouxe destinos suficientes para publicar.'
        : 'A leitura operacional ainda não foi consolidada para essa conta.',
      toneClassName: 'border-emerald-200 bg-emerald-50',
      iconClassName: 'text-emerald-600',
      metricClassName: 'text-emerald-700',
      primaryHref: buildAccountsPageHref({ platform: params.syncPrioritySummary.platform, status: 'needs_sync' }),
      primaryLabel: 'Filtrar contas sem sync',
      secondaryHref: buildAdminPageHref({ platform: params.syncPrioritySummary.platform, queue: 'cooldown', status: 'pending', failure: null }),
      secondaryLabel: 'Abrir cooldown',
    }
  }

  return {
    title: 'Accounts está estável neste recorte',
    description: 'Não há bloqueio dominante entre OAuth, erro operacional e sync pendente. O próximo passo é monitorar e agir apenas por exceção.',
    toneClassName: 'border-emerald-200 bg-emerald-50',
    iconClassName: 'text-emerald-600',
    metricClassName: 'text-emerald-700',
    primaryHref: buildAccountsPageHref({ platform: params.currentPlatform || 'all', status: params.currentStatus || 'all' }),
    primaryLabel: 'Manter recorte atual',
    secondaryHref: buildSettingsPageHref({ section: 'all', platform: params.currentPlatform || 'all' }),
    secondaryLabel: 'Abrir Settings',
  }
}

export function buildAdminPriority(params: {
  manualActionCount: number
  retryExhaustedCount: number
  oauthRecoveryCount: number
  connectorsAttentionCount: number
  syncAttentionCount: number
  visibleRetryCooldownCount: number
}): OpsPriorityCard {
  const terminalCount = params.manualActionCount + params.retryExhaustedCount

  if (terminalCount > 0) {
    return {
      title: 'DLQ exige ação humana agora',
      description: `Existem ${terminalCount} item(ns) terminais fora do retry automático. Corrija a causa principal antes de liberar novo processamento.`,
      toneClassName: 'border-red-200 bg-red-50',
      iconClassName: 'text-red-600',
      metricClassName: 'text-red-700',
      primaryHref: buildAdminPageHref({ queue: 'failed' }),
      primaryLabel: 'Abrir DLQ',
      secondaryHref: buildSettingsPageHref({ section: 'connectors', platform: null }),
      secondaryLabel: 'Revisar Settings',
    }
  }

  if (params.oauthRecoveryCount > 0) {
    return {
      title: 'OAuth bloqueia a próxima janela operacional',
      description: `${params.oauthRecoveryCount} conta(s) pedem refresh, reconexão ou revisão do fluxo OAuth para voltar a sincronizar e publicar.`,
      toneClassName: 'border-amber-200 bg-amber-50',
      iconClassName: 'text-amber-600',
      metricClassName: 'text-amber-700',
      primaryHref: buildAccountsPageHref({ status: 'token_expired' }),
      primaryLabel: 'Resolver em Contas',
      secondaryHref: buildSettingsPageHref({ section: 'oauth', platform: null }),
      secondaryLabel: 'Revisar OAuth',
    }
  }

  if (params.connectorsAttentionCount > 0 || params.syncAttentionCount > 0) {
    return {
      title: 'Conectores e sync ainda pedem consolidação',
      description: `${params.connectorsAttentionCount} conector(es) e ${params.syncAttentionCount} conta(s) ainda precisam de ajuste para sair do modo parcial e consolidar leitura operacional.`,
      toneClassName: 'border-violet-200 bg-violet-50',
      iconClassName: 'text-violet-600',
      metricClassName: 'text-violet-700',
      primaryHref: buildSettingsPageHref({ section: 'connectors', platform: null }),
      primaryLabel: 'Revisar conectores',
      secondaryHref: buildAccountsPageHref({ status: 'needs_sync' }),
      secondaryLabel: 'Abrir contas',
    }
  }

  if (params.visibleRetryCooldownCount > 0) {
    return {
      title: 'Cooldown pede acompanhamento antes de nova reentrada',
      description: `${params.visibleRetryCooldownCount} item(ns) aguardam nova janela automática. Vale decidir se o tempo de espera é aceitável ou se já existe ação manual melhor.`,
      toneClassName: 'border-blue-200 bg-blue-50',
      iconClassName: 'text-blue-600',
      metricClassName: 'text-blue-700',
      primaryHref: buildAdminPageHref({ queue: 'cooldown', status: 'pending' }),
      primaryLabel: 'Abrir cooldown',
      secondaryHref: buildAdminPageHref({ queue: 'active', status: 'pending' }),
      secondaryLabel: 'Ver fila ativa',
    }
  }

  return {
    title: 'Operação estável neste recorte',
    description: 'Não há gargalo crítico dominante entre DLQ, OAuth, conectores e cooldown. O próximo passo é monitorar a fila ativa e manter a cadência operacional.',
    toneClassName: 'border-emerald-200 bg-emerald-50',
    iconClassName: 'text-emerald-600',
    metricClassName: 'text-emerald-700',
    primaryHref: buildAdminPageHref({ queue: 'active', status: 'pending' }),
    primaryLabel: 'Abrir fila ativa',
    secondaryHref: { pathname: '/app/accounts' },
    secondaryLabel: 'Revisar contas',
  }
}

export function buildAdminPlaybooks(params: {
  oauthRecoveryCount: number
  connectorsAttentionCount: number
  syncAttentionCount: number
  criticalQueueCount: number
  manualActionCount: number
  retryExhaustedCount: number
  visibleRetryCooldownCount: number
  accountsExpiredHref: OpsRouteTarget
  accountsOAuthHref: OpsRouteTarget
  accountsErroredHref: OpsRouteTarget
  accountsNeedsSyncHref: OpsRouteTarget
  settingsOAuthHref: OpsRouteTarget
  settingsConnectorsHref: OpsRouteTarget
  failedQueueHref: OpsRouteTarget
  activeQueueHref: OpsRouteTarget
  cooldownQueueHref: OpsRouteTarget
  publishNowQueueHref: OpsRouteTarget
}): OpsAdminPlaybook[] {
  return [
    {
      title: 'Recuperacao OAuth',
      description: 'Centraliza contas com token expirado ou erro recuperavel para destravar sync e publicacao antes da proxima janela.',
      helper:
        params.oauthRecoveryCount > 0
          ? `${params.oauthRecoveryCount} conta(s) pedem reconexao, refresh ou revisao do fluxo OAuth.`
          : 'Nenhuma conta pede recuperacao OAuth imediata no momento.',
      metricLabel: 'Contas em foco',
      metricValue: params.oauthRecoveryCount,
      icon: RefreshCw,
      badgeClassName:
        params.oauthRecoveryCount > 0 ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-emerald-300 bg-emerald-50 text-emerald-700',
      actionHref: params.oauthRecoveryCount > 0 ? params.accountsExpiredHref : params.accountsOAuthHref,
      actionLabel: params.oauthRecoveryCount > 0 ? 'Abrir contas criticas' : 'Revisar OAuth',
      secondaryHref: params.settingsOAuthHref,
      secondaryLabel: 'Abrir Settings',
    },
    {
      title: 'Conectores e env',
      description: 'Agrupa plataformas com conector incompleto, env ausente ou sync inicial pendente para sair do modo parcial.',
      helper:
        params.connectorsAttentionCount > 0 || params.syncAttentionCount > 0
          ? `${params.connectorsAttentionCount} conector(es) pedem ajustes e ${params.syncAttentionCount} conta(s) ainda precisam consolidar sync.`
          : 'Conectores prontos e contas sincronizadas no recorte operacional atual.',
      metricLabel: 'Pendencias',
      metricValue: params.connectorsAttentionCount + params.syncAttentionCount,
      icon: Database,
      badgeClassName:
        params.connectorsAttentionCount > 0 || params.syncAttentionCount > 0
          ? 'border-violet-300 bg-violet-50 text-violet-700'
          : 'border-emerald-300 bg-emerald-50 text-emerald-700',
      actionHref: params.settingsConnectorsHref,
      actionLabel: 'Revisar conectores',
      secondaryHref:
        params.connectorsAttentionCount > 0
          ? params.accountsErroredHref
          : params.syncAttentionCount > 0
            ? params.accountsNeedsSyncHref
            : { pathname: '/app/accounts' },
      secondaryLabel: params.connectorsAttentionCount > 0 || params.syncAttentionCount > 0 ? 'Abrir Contas' : 'Ver contas',
    },
    {
      title: 'Fila critica',
      description: 'Prioriza a leitura entre DLQ e cooldown para decidir o que pede acao humana e o que pode aguardar retry automatico.',
      helper:
        params.criticalQueueCount > 0
          ? `${params.manualActionCount} em acao manual, ${params.retryExhaustedCount} com retry esgotado e ${params.visibleRetryCooldownCount} em cooldown.`
          : 'Sem acumulado critico na fila; o fluxo operacional segue estavel.',
      metricLabel: 'Itens em foco',
      metricValue: params.criticalQueueCount,
      icon: CalendarClock,
      badgeClassName:
        params.criticalQueueCount > 0 ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-emerald-300 bg-emerald-50 text-emerald-700',
      actionHref: params.criticalQueueCount > 0 ? params.failedQueueHref : params.activeQueueHref,
      actionLabel: params.criticalQueueCount > 0 ? 'Abrir fila critica' : 'Abrir fila ativa',
      secondaryHref: params.visibleRetryCooldownCount > 0 ? params.cooldownQueueHref : params.publishNowQueueHref,
      secondaryLabel: params.visibleRetryCooldownCount > 0 ? 'Abrir cooldown' : 'Abrir publish now',
    },
  ]
}

export function getDlqSeverityMeta(
  errorCategory?: string | null,
  terminalReason?: string | null,
  publishMode?: string | null,
  quarantined?: boolean
): OpsDlqSeverityMeta {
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

export function buildCalendarPriority(params: {
  failedCount: number
  retryCount: number
  nextRetryLabel?: string | null
  expiredCount: number
  nextScheduledLabel?: string | null
}): OpsPriorityCard {
  if (params.failedCount > 0) {
    return {
      title: 'A agenda está impactada por falhas terminais',
      description: `${params.failedCount} item(ns) saíram da cadência esperada e pedem triagem no Admin antes de confiar na próxima janela.`,
      toneClassName: 'border-red-200 bg-red-50',
      iconClassName: 'text-red-600',
      metricClassName: 'text-red-700',
      primaryHref: buildAdminPageHref({ queue: 'failed' }),
      primaryLabel: 'Abrir falhas no Admin',
      secondaryHref: buildSettingsPageHref({ section: 'connectors' }),
      secondaryLabel: 'Revisar Settings',
    }
  }

  if (params.retryCount > 0) {
    return {
      title: 'Cooldown é o principal gargalo da agenda',
      description: `A próxima retomada automática acontece em ${params.nextRetryLabel || 'breve'}. Vale decidir se compensa esperar ou agir antes.`,
      toneClassName: 'border-blue-200 bg-blue-50',
      iconClassName: 'text-blue-600',
      metricClassName: 'text-blue-700',
      primaryHref: buildAdminPageHref({ queue: 'cooldown', status: 'pending' }),
      primaryLabel: 'Abrir cooldown',
      secondaryHref: { pathname: '/app/calendar' },
      secondaryLabel: 'Manter agenda',
    }
  }

  if (params.expiredCount > 0) {
    return {
      title: 'OAuth ainda bloqueia a agenda',
      description: `${params.expiredCount} conta(s) com token expirado podem impedir sync e publicação na próxima janela útil.`,
      toneClassName: 'border-amber-200 bg-amber-50',
      iconClassName: 'text-amber-600',
      metricClassName: 'text-amber-700',
      primaryHref: buildAccountsPageHref({ status: 'token_expired' }),
      primaryLabel: 'Resolver em Contas',
      secondaryHref: buildSettingsPageHref({ section: 'oauth' }),
      secondaryLabel: 'Revisar OAuth',
    }
  }

  if (params.nextScheduledLabel) {
    return {
      title: 'A próxima janela operacional já está definida',
      description: `O próximo item previsto está em ${params.nextScheduledLabel}. O melhor passo agora é monitorar a agenda e manter o fluxo saudável.`,
      toneClassName: 'border-emerald-200 bg-emerald-50',
      iconClassName: 'text-emerald-600',
      metricClassName: 'text-emerald-700',
      primaryHref: buildAdminPageHref({ queue: 'active', status: 'pending' }),
      primaryLabel: 'Abrir fila ativa',
      secondaryHref: { pathname: '/app/create' },
      secondaryLabel: 'Criar novo post',
    }
  }

  return {
    title: 'Não há agenda operacional montada',
    description: 'Ainda não existem publicações pendentes no calendário. O próximo passo é criar um novo conteúdo e alimentar a fila.',
    toneClassName: 'border-violet-200 bg-violet-50',
    iconClassName: 'text-violet-600',
    metricClassName: 'text-violet-700',
    primaryHref: { pathname: '/app/create' },
    primaryLabel: 'Criar conteúdo',
    secondaryHref: buildAccountsPageHref({}),
    secondaryLabel: 'Revisar contas',
  }
}

export function buildCalendarPlaybooks(params: {
  failedCount: number
  retryCount: number
  nextRetryLabel?: string | null
  nextScheduledLabel?: string | null
  expiredCount: number
  connectedAccountsCount: number
}): OpsPlaybook[] {
  return [
    params.failedCount > 0
      ? {
          title: 'Remover bloqueios terminais',
          description: `${params.failedCount} item(ns) já falharam. O melhor próximo passo é triagem manual antes de confiar em novas datas do calendário.`,
          primaryHref: buildAdminPageHref({ queue: 'failed' }),
          primaryLabel: 'Abrir falhas no Admin',
          secondaryHref: buildSettingsPageHref({ section: 'connectors' }),
          secondaryLabel: 'Revisar Settings',
        }
      : params.retryCount > 0
        ? {
            title: 'Observar retomada automática',
            description: `A agenda já está com retry programado. A próxima retomada será em ${params.nextRetryLabel || 'breve'}.`,
            primaryHref: buildAdminPageHref({ queue: 'cooldown', status: 'pending' }),
            primaryLabel: 'Abrir cooldown',
            secondaryHref: { pathname: '/app/calendar' },
            secondaryLabel: 'Manter agenda',
          }
        : {
            title: 'Proteger a próxima janela',
            description: params.nextScheduledLabel ? `O próximo item está marcado para ${params.nextScheduledLabel}.` : 'Ainda não existe próxima janela cadastrada no calendário.',
            primaryHref: params.nextScheduledLabel ? buildAdminPageHref({ queue: 'active', status: 'pending' }) : { pathname: '/app/create' },
            primaryLabel: params.nextScheduledLabel ? 'Abrir fila ativa' : 'Criar novo post',
            secondaryHref: { pathname: params.nextScheduledLabel ? '/app/create' : '/app/accounts' },
            secondaryLabel: params.nextScheduledLabel ? 'Criar conteúdo' : 'Revisar contas',
          },
    params.expiredCount > 0
      ? {
          title: 'Destravar OAuth antes da agenda',
          description: `${params.expiredCount} conta(s) com token expirado podem comprometer sync e publicação quando chegar a próxima janela.`,
          primaryHref: buildAccountsPageHref({ status: 'token_expired' }),
          primaryLabel: 'Resolver em Contas',
          secondaryHref: buildSettingsPageHref({ section: 'oauth' }),
          secondaryLabel: 'Revisar OAuth',
        }
      : {
          title: 'Conferir cobertura de contas',
          description: `${params.connectedAccountsCount} conta(s) conectadas no workspace. Use esse recorte para decidir onde expandir a agenda.`,
          primaryHref: buildAccountsPageHref({}),
          primaryLabel: 'Abrir Contas',
          secondaryHref: buildSettingsPageHref({ section: 'all' }),
          secondaryLabel: 'Abrir Settings',
        },
  ]
}
