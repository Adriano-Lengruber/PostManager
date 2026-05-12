import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { AlertTriangle, Facebook, Instagram, Linkedin, Link2, RefreshCw, Unlink } from 'lucide-react'
import { useConnectors, useRefreshConnectorAccountToken, useStartConnectorAuth, useSyncConnectorAccount, useTestConnector } from '@/hooks/useOps'
import { useAuthStore } from '@/stores'
import { useDisconnectSocialAccount, useUpsertSocialAccount, useWorkspaceSnapshot } from '@/hooks/useWorkspace'
import {
  buildAccountsPriority,
  buildAccountsPageHref as buildAccountsSelfHref,
  buildAdminPageHref as buildAdminHref,
  buildSettingsPageHref as buildSettingsHref,
  getPlatformOperationalState,
} from '@/lib/ops-navigation'
import { Link, useSearchParams } from 'react-router-dom'

const platformMeta = {
  linkedin: {
    title: 'LinkedIn',
    description: 'Conta pessoal ou pagina gerenciada. Para preview local, a conexão pode ser manual.',
    icon: Linkedin,
    bg: 'bg-blue-50 text-blue-600',
  },
  facebook: {
    title: 'Facebook',
    description: 'Pagina de negócio via integração real futura ou configuração manual local.',
    icon: Facebook,
    bg: 'bg-indigo-50 text-indigo-600',
  },
  instagram: {
    title: 'Instagram',
    description: 'Perfil business/profissional. Nesta fase a conexão manual já alimenta o fluxo do app.',
    icon: Instagram,
    bg: 'bg-pink-50 text-pink-600',
  },
} as const

type Platform = keyof typeof platformMeta
type AccountsStatusFilter = 'all' | 'connected' | 'disconnected' | 'token_expired' | 'error' | 'needs_sync' | 'oauth' | 'manual'

export default function AccountsPage() {
  const user = useAuthStore((state) => state.user)
  const { data, isLoading } = useWorkspaceSnapshot()
  const saveAccount = useUpsertSocialAccount()
  const disconnectAccount = useDisconnectSocialAccount()
  const { data: connectorData } = useConnectors()
  const testConnector = useTestConnector()
  const startConnectorAuth = useStartConnectorAuth()
  const syncConnectorAccount = useSyncConnectorAccount()
  const refreshConnectorToken = useRefreshConnectorAccountToken()
  const [searchParams, setSearchParams] = useSearchParams()
  const accounts = data?.socialAccounts || []
  const socialAccountAssets = data?.socialAccountAssets || []
  const connectors = connectorData?.connectors || []
  const platformFilter = parseAccountsSearchParam<Platform | 'all'>(
    searchParams.get('platform'),
    ['all', 'linkedin', 'facebook', 'instagram'],
    'all'
  )
  const statusFilter = parseAccountsSearchParam<AccountsStatusFilter>(
    searchParams.get('status'),
    ['all', 'connected', 'disconnected', 'token_expired', 'error', 'needs_sync', 'oauth', 'manual'],
    'all'
  )
  const setPlatformFilter = (value: Platform | 'all') =>
    setAccountsSearchParam(setSearchParams, searchParams, 'platform', value, 'all')
  const setStatusFilter = (value: AccountsStatusFilter) =>
    setAccountsSearchParam(setSearchParams, searchParams, 'status', value, 'all')

  const accountMap = useMemo(
    () => new Map(accounts.map((account) => [account.platform, account])),
    [accounts]
  )

  const [usernames, setUsernames] = useState<Record<Platform, string>>({
    linkedin: accountMap.get('linkedin')?.username || '',
    facebook: accountMap.get('facebook')?.username || '',
    instagram: accountMap.get('instagram')?.username || '',
  })

  useEffect(() => {
    setUsernames({
      linkedin: accountMap.get('linkedin')?.username || '',
      facebook: accountMap.get('facebook')?.username || '',
      instagram: accountMap.get('instagram')?.username || '',
    })
  }, [accountMap])

  if (isLoading) {
    return <div className="text-sm text-slate-500">Carregando contas...</div>
  }

  const platformSummaries = (Object.keys(platformMeta) as Platform[]).map((platform) => {
    const connected = accountMap.get(platform)
    const connector = connectors.find((item) => item.platform === platform)
    const accountAssets = connected ? socialAccountAssets.filter((item) => item.account_id === connected.id) : []
    const operationalState = getPlatformOperationalState({
      account: connected,
      connector,
      assetsCount: accountAssets.length,
    })

    return {
      platform,
      meta: platformMeta[platform],
      connected,
      connector,
      accountAssets,
      hasConnectorError: operationalState.hasError,
      ...operationalState,
    }
  })
  const filteredPlatformSummaries = platformSummaries.filter((item) => {
    const matchesPlatform = platformFilter === 'all' ? true : item.platform === platformFilter
    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'connected'
          ? !!item.connected && !item.tokenExpired && !item.hasConnectorError
          : statusFilter === 'disconnected'
            ? !item.connected
            : statusFilter === 'token_expired'
              ? item.tokenExpired
              : statusFilter === 'error'
                ? item.hasConnectorError
                : statusFilter === 'needs_sync'
                  ? item.needsSync
                  : statusFilter === 'oauth'
                    ? item.oauthConnected
                    : !!item.connected && item.connected.auth_provider === 'manual'

    return matchesPlatform && matchesStatus
  })
  const accountFilterCounts = {
    connected: platformSummaries.filter((item) => !!item.connected && !item.tokenExpired && !item.hasConnectorError).length,
    disconnected: platformSummaries.filter((item) => !item.connected).length,
    token_expired: platformSummaries.filter((item) => item.tokenExpired).length,
    error: platformSummaries.filter((item) => item.hasConnectorError).length,
    needs_sync: platformSummaries.filter((item) => item.needsSync).length,
    oauth: platformSummaries.filter((item) => item.oauthConnected).length,
    manual: platformSummaries.filter((item) => !!item.connected && item.connected.auth_provider === 'manual').length,
  }
  const hasActiveAccountsFilters = platformFilter !== 'all' || statusFilter !== 'all'
  const tokenPrioritySummary = filteredPlatformSummaries.find((item) => item.tokenExpired) || null
  const disconnectedPrioritySummary = filteredPlatformSummaries.find((item) => !item.connected) || null
  const connectorPrioritySummary = filteredPlatformSummaries.find((item) => item.hasConnectorError) || null
  const syncPrioritySummary = filteredPlatformSummaries.find((item) => !!item.connected && (item.needsSync || !item.accountAssets.length)) || null
  const accountsPriority = buildAccountsPriority({
    tokenPrioritySummary: tokenPrioritySummary
      ? {
          platform: tokenPrioritySummary.platform,
          platformTitle: tokenPrioritySummary.meta.title,
        }
      : null,
    disconnectedPrioritySummary: disconnectedPrioritySummary
      ? {
          platform: disconnectedPrioritySummary.platform,
          platformTitle: disconnectedPrioritySummary.meta.title,
          connectorReady: !!disconnectedPrioritySummary.connector?.ready,
        }
      : null,
    connectorPrioritySummary: connectorPrioritySummary
      ? {
          platform: connectorPrioritySummary.platform,
          platformTitle: connectorPrioritySummary.meta.title,
        }
      : null,
    syncPrioritySummary: syncPrioritySummary
      ? {
          platform: syncPrioritySummary.platform,
          platformTitle: syncPrioritySummary.meta.title,
          hasAssets: syncPrioritySummary.accountAssets.length > 0,
        }
      : null,
    currentPlatform: platformFilter,
    currentStatus: statusFilter,
  })

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Integrações de Contas</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Configure contas reais ou manuais para o fluxo local de publicação, agendamento e métricas.
        </p>
      </div>

      <Card className={`shadow-sm ${accountsPriority.toneClassName}`}>
        <CardContent className="p-5">
          <div className="grid gap-4 lg:grid-cols-[1.35fr_0.55fr_0.9fr] lg:items-center">
            <div>
              <Badge variant="outline" className={`border-current bg-white/70 ${accountsPriority.metricClassName}`}>
                Prioridade do momento
              </Badge>
              <div className="mt-3 flex items-start gap-3">
                <AlertTriangle className={`mt-0.5 h-5 w-5 ${accountsPriority.iconClassName}`} />
                <div>
                  <p className="text-lg font-semibold text-slate-950">{accountsPriority.title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{accountsPriority.description}</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/70 p-4">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">Ordem atual</p>
              <p className={`mt-2 text-sm font-semibold ${accountsPriority.metricClassName}`}>Token {'->'} Conectar {'->'} Corrigir {'->'} Sync</p>
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              <Link to={accountsPriority.primaryHref}>
                <Button className="rounded-full">{accountsPriority.primaryLabel}</Button>
              </Link>
              <Link to={accountsPriority.secondaryHref}>
                <Button variant="outline" className="rounded-full border-slate-300 bg-white/80">
                  {accountsPriority.secondaryLabel}
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Filtros operacionais</CardTitle>
          <CardDescription>
            Mantém o recorte de `Accounts` na URL para navegação vinda do `Admin`, refresh e deep link.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className={`rounded-full ${
                platformFilter === 'all' ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
              }`}
              onClick={() => setPlatformFilter('all')}
            >
              Todas
            </Button>
            {(Object.keys(platformMeta) as Platform[]).map((platform) => (
              <Button
                key={platform}
                type="button"
                size="sm"
                variant="outline"
                className={`rounded-full ${
                  platformFilter === platform ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                }`}
                onClick={() => setPlatformFilter(platform)}
              >
                {platformMeta[platform].title}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'all', label: `Todas (${platformSummaries.length})` },
              { key: 'token_expired', label: `Token expirado (${accountFilterCounts.token_expired})` },
              { key: 'error', label: `Com erro (${accountFilterCounts.error})` },
              { key: 'needs_sync', label: `Sem sync (${accountFilterCounts.needs_sync})` },
              { key: 'oauth', label: `OAuth (${accountFilterCounts.oauth})` },
              { key: 'manual', label: `Manual (${accountFilterCounts.manual})` },
              { key: 'disconnected', label: `Desconectadas (${accountFilterCounts.disconnected})` },
            ].map((item) => (
              <Button
                key={item.key}
                type="button"
                size="sm"
                variant="outline"
                className={`rounded-full ${
                  statusFilter === item.key ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                }`}
                onClick={() => setStatusFilter(item.key as AccountsStatusFilter)}
              >
                {item.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-600">
            <div>
              <p className="font-medium text-slate-950">Contas visíveis: {filteredPlatformSummaries.length}</p>
              <p className="mt-1">
                Plataforma: {platformFilter === 'all' ? 'todas' : platformMeta[platformFilter].title} ·
                Status: {formatAccountsStatusLabel(statusFilter)}
              </p>
            </div>
            {hasActiveAccountsFilters ? (
              <Button
                type="button"
                variant="outline"
                className="rounded-full border-slate-300 bg-white"
                onClick={() => {
                  setPlatformFilter('all')
                  setStatusFilter('all')
                }}
              >
                Limpar filtros
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {filteredPlatformSummaries.map((summary) => {
          const { platform, meta, connected, connector, accountAssets, tokenExpired, hasConnectorError, oauthConnected, syncBlockedByToken, needsSync } = summary
          const canUseOAuth = !!connector?.ready && !!user?.id
          const shouldReconnectOAuth = oauthConnected && (tokenExpired || hasConnectorError)
          const canRefreshToken = oauthConnected && !!connector?.ready
          const settingsHref = buildSettingsHref({
            section: tokenExpired ? 'oauth' : hasConnectorError || !!connector?.missingEnv.length || needsSync || !accountAssets.length ? 'connectors' : 'oauth',
            platform,
          })
          const adminHref = buildAdminHref({
            platform,
            queue: tokenExpired || hasConnectorError ? 'failed' : !accountAssets.length || needsSync ? 'cooldown' : null,
            status: !tokenExpired && !hasConnectorError && (!accountAssets.length || needsSync) ? 'pending' : null,
            failure: tokenExpired ? 'token' : null,
          })
          const oauthLabel = !connected
            ? 'OAuth'
            : shouldReconnectOAuth
              ? 'Reconectar OAuth'
              : oauthConnected
                ? 'Refazer OAuth'
                : 'Migrar p/ OAuth'
          const operationalAction = !connected
            ? canUseOAuth
              ? 'Iniciar OAuth'
              : 'Salvar conexão manual'
            : tokenExpired
              ? canRefreshToken
                ? 'Renovar token'
                : canUseOAuth
                  ? 'Reconectar OAuth'
                  : 'Ajustar em Settings'
              : hasConnectorError
                ? canRefreshToken
                  ? 'Tentar renovar token'
                  : canUseOAuth
                    ? 'Refazer OAuth'
                    : 'Revisar conector'
                : needsSync || !accountAssets.length
                  ? 'Rodar sync'
                  : connector
                    ? 'Testar conector'
                    : 'Monitorar'
          const operationalHelper = !connected
            ? canUseOAuth
              ? 'A conta ainda não está conectada. OAuth é o caminho mais direto para destravar a operação.'
              : 'Sem OAuth pronto no conector; use a conexão manual local como fallback.'
            : tokenExpired
              ? 'A conta precisa recuperar autenticação antes da próxima sync ou publicação.'
              : hasConnectorError
                ? 'Há uma falha persistida. Tente recuperar credenciais antes de insistir em novo processamento.'
                : needsSync
                  ? 'A conta existe, mas ainda não consolidou leitura operacional via sync.'
                  : !accountAssets.length
                    ? 'A conta está conectada, mas ainda sem destinos sincronizados para publicar.'
                    : 'Conta operacional. O próximo passo é apenas validar o conector e monitorar.'
          const statusTone = tokenExpired || hasConnectorError ? 'border-amber-300 bg-amber-50 text-amber-800' : connected ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'text-slate-500'
          const statusLabel = !connected
            ? 'Desconectado'
            : tokenExpired
              ? 'Token expirado'
              : hasConnectorError
                ? 'Erro operacional'
                : 'Conectado'

          return (
            <Card key={platform}>
              <CardHeader>
                <div className="mb-2 flex items-center justify-between">
                  <div className={`rounded-2xl p-3 ${meta.bg}`}>
                    <meta.icon className="h-6 w-6" />
                  </div>
                  {connected ? (
                    <Badge variant="outline" className={statusTone}>
                      {statusLabel}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-slate-500">Desconectado</Badge>
                  )}
                </div>
                <CardTitle>{meta.title}</CardTitle>
                <CardDescription>{meta.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Usuário / página</label>
                  <Input
                    value={usernames[platform]}
                    onChange={(event) =>
                      setUsernames((current) => ({ ...current, [platform]: event.target.value }))
                    }
                    placeholder={`Ex: ${platform === 'facebook' ? 'Minha Página' : '@minha-conta'}`}
                  />
                </div>

                {connected && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-600">
                    <p className="font-medium text-slate-900">{connected.username}</p>
                    <p className="mt-1">Conectada em {new Date(connected.connected_at).toLocaleString('pt-BR')}</p>
                    <p className="mt-1">Modo: {(connected.metadata as Record<string, unknown> | null)?.mode ? String((connected.metadata as Record<string, unknown>).mode) : 'manual'}</p>
                    <p className="mt-1">Auth provider: {connected.auth_provider || 'manual'}</p>
                    <p className="mt-1">Connector status: {connected.connector_status || 'simulated'}</p>
                    {connected.external_account_id && <p className="mt-1">Conta externa: {connected.external_account_id}</p>}
                    {connected.token_expires_at && (
                      <p className={`mt-1 ${tokenExpired ? 'text-amber-700' : ''}`}>
                        Token expira em {new Date(connected.token_expires_at).toLocaleString('pt-BR')}
                      </p>
                    )}
                    {connected.last_sync_at && <p className="mt-1">Ultima sync: {new Date(connected.last_sync_at).toLocaleString('pt-BR')}</p>}
                    {connected.last_connector_error && <p className="mt-1 text-red-600">Ultimo erro: {connected.last_connector_error}</p>}
                  </div>
                )}

                {connected && (tokenExpired || hasConnectorError || !accountAssets.length) ? (
                  <div className={`rounded-2xl border p-4 text-sm ${tokenExpired || hasConnectorError ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-blue-200 bg-blue-50 text-blue-900'}`}>
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4" />
                      <div className="space-y-1">
                        {tokenExpired ? <p>O token expirou. O próximo passo recomendado é reconectar via OAuth antes da próxima sincronização.</p> : null}
                        {hasConnectorError && !tokenExpired ? <p>Há um erro operacional salvo nesta conta. Tente renovar o token ou refaça o OAuth após revisar as credenciais.</p> : null}
                        {!accountAssets.length ? <p>Esta conta ainda não possui destinos sincronizados. Rode uma sync para popular páginas, perfis ou assets de publicação.</p> : null}
                      </div>
                    </div>
                  </div>
                ) : null}

                {connector && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-slate-900">Conector do backend</p>
                      <Badge variant="outline" className={connector.ready ? 'border-emerald-300 text-emerald-700' : 'border-amber-300 text-amber-700'}>
                        {connector.mode === 'env-ready' ? 'Pronto' : 'Simulado'}
                      </Badge>
                    </div>
                    <p className="mt-2 leading-6">{connector.description}</p>
                    <p className="mt-2 text-xs text-slate-500">Auth: {connector.authProvider || 'manual'}</p>
                    {!!connector.missingEnv.length && (
                      <p className="mt-2 text-xs text-amber-700">Pendências: {connector.missingEnv.join(', ')}</p>
                    )}
                    <div className="mt-3">
                      <Link to={settingsHref}>
                        <Button variant="outline" size="sm" className="rounded-full border-slate-300 bg-white">
                          Abrir em Settings
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}

                {connected && accountAssets.length ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-600">
                    <p className="font-medium text-slate-900">Destinos sincronizados</p>
                    <div className="mt-3 space-y-2">
                      {accountAssets.map((asset) => (
                        <div key={asset.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2">
                          <div>
                            <p className="text-sm font-medium text-slate-900">{asset.name}</p>
                            <p className="text-xs text-slate-500">{asset.asset_type}</p>
                          </div>
                          {asset.is_default ? (
                            <Badge variant="outline" className="border-emerald-300 text-emerald-700">
                              Padrao
                            </Badge>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {tokenExpired && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4" />
                      <p>O token desta conta expirou. Tente renovar o token primeiro; se o provedor não aceitar refresh, refaça o OAuth.</p>
                    </div>
                  </div>
                )}

                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-sm font-medium text-slate-900">Próxima ação operacional</p>
                  <p className="mt-2 text-sm text-slate-600">{operationalHelper}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {!connected ? (
                      canUseOAuth ? (
                        <Button
                          size="sm"
                          className="rounded-full"
                          onClick={() => startConnectorAuth.mutate({ platform, userId: user.id })}
                          disabled={startConnectorAuth.isPending}
                        >
                          {operationalAction}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          className="rounded-full"
                          disabled={!usernames[platform].trim() || saveAccount.isPending}
                          onClick={() =>
                            saveAccount.mutate({
                              platform,
                              username: usernames[platform].trim(),
                              metadata: { mode: 'manual-local' },
                            })
                          }
                        >
                          {operationalAction}
                        </Button>
                      )
                    ) : tokenExpired ? (
                      canRefreshToken ? (
                        <Button
                          size="sm"
                          className="rounded-full border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          variant="outline"
                          onClick={() => refreshConnectorToken.mutate(connected.id)}
                          disabled={refreshConnectorToken.isPending}
                        >
                          {operationalAction}
                        </Button>
                      ) : canUseOAuth ? (
                        <Button
                          size="sm"
                          className="rounded-full"
                          onClick={() => startConnectorAuth.mutate({ platform, userId: user.id })}
                          disabled={startConnectorAuth.isPending}
                        >
                          {operationalAction}
                        </Button>
                      ) : null
                    ) : hasConnectorError ? (
                      canRefreshToken ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          onClick={() => refreshConnectorToken.mutate(connected.id)}
                          disabled={refreshConnectorToken.isPending}
                        >
                          {operationalAction}
                        </Button>
                      ) : canUseOAuth ? (
                        <Button
                          size="sm"
                          className="rounded-full"
                          onClick={() => startConnectorAuth.mutate({ platform, userId: user.id })}
                          disabled={startConnectorAuth.isPending}
                        >
                          {operationalAction}
                        </Button>
                      ) : null
                    ) : needsSync || !accountAssets.length ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                        onClick={() => syncConnectorAccount.mutate(connected.id)}
                        disabled={syncConnectorAccount.isPending || syncBlockedByToken}
                      >
                        {operationalAction}
                      </Button>
                    ) : connector ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full border-slate-300 bg-white"
                        onClick={() => testConnector.mutate(platform)}
                        disabled={testConnector.isPending}
                      >
                        {operationalAction}
                      </Button>
                    ) : null}
                    <Link to={settingsHref}>
                      <Button variant="outline" size="sm" className="rounded-full border-violet-300 bg-white text-violet-700 hover:bg-violet-50">
                        Abrir Settings
                      </Button>
                    </Link>
                    {connected ? (
                      <Link to={adminHref}>
                        <Button variant="outline" size="sm" className="rounded-full border-slate-300 bg-white">
                          Abrir Admin
                        </Button>
                      </Link>
                    ) : null}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex gap-3">
                <Button
                  className="flex-1"
                  disabled={!usernames[platform].trim() || saveAccount.isPending}
                  onClick={() =>
                    saveAccount.mutate({
                      platform,
                      username: usernames[platform].trim(),
                      metadata: { mode: 'manual-local' },
                    })
                  }
                >
                  <Link2 className="mr-2 h-4 w-4" />
                  {connected ? 'Atualizar' : 'Conectar'}
                </Button>
                {canUseOAuth && (
                  <Button
                    variant="outline"
                    onClick={() => startConnectorAuth.mutate({ platform, userId: user.id })}
                    disabled={startConnectorAuth.isPending}
                    className="border-violet-300 text-violet-700 hover:bg-violet-50"
                  >
                    {oauthLabel}
                  </Button>
                )}
                {connected && (
                  canRefreshToken ? (
                    <Button
                      variant="outline"
                      onClick={() => refreshConnectorToken.mutate(connected.id)}
                      disabled={refreshConnectorToken.isPending}
                      className="border-amber-300 text-amber-700 hover:bg-amber-50"
                    >
                      <RefreshCw className={`mr-2 h-4 w-4 ${refreshConnectorToken.isPending ? 'animate-spin' : ''}`} />
                      Renovar token
                    </Button>
                  ) : null
                )}
                {connected && (
                  <Button
                    variant="outline"
                    onClick={() => syncConnectorAccount.mutate(connected.id)}
                    disabled={syncConnectorAccount.isPending || syncBlockedByToken}
                    className="border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                    title={syncBlockedByToken ? 'Reconecte via OAuth antes de sincronizar.' : 'Sincronizar conta'}
                  >
                    Sync
                  </Button>
                )}
                {connector && (
                  <Button
                    variant="outline"
                    onClick={() => testConnector.mutate(platform)}
                    disabled={testConnector.isPending}
                    className="border-slate-300"
                  >
                    <RefreshCw className={`h-4 w-4 ${testConnector.isPending ? 'animate-spin' : ''}`} />
                  </Button>
                )}
                {connected && (
                  <Button
                    variant="outline"
                    className="border-red-200 text-red-600 hover:bg-red-50"
                    onClick={() => disconnectAccount.mutate(connected.id)}
                  >
                    <Unlink className="h-4 w-4" />
                  </Button>
                )}
              </CardFooter>
            </Card>
          )
        })}
      </div>
      {!filteredPlatformSummaries.length ? (
        <Card>
          <CardContent className="p-6 text-sm text-slate-500">
            Nenhuma conta corresponde aos filtros atuais.
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}

function parseAccountsSearchParam<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value && allowed.includes(value as T) ? (value as T) : fallback
}

function setAccountsSearchParam(
  setSearchParams: ReturnType<typeof useSearchParams>[1],
  currentSearchParams: URLSearchParams,
  key: string,
  value: string,
  defaultValue: string
) {
  const nextParams = new URLSearchParams(currentSearchParams)
  if (value === defaultValue) {
    nextParams.delete(key)
  } else {
    nextParams.set(key, value)
  }
  setSearchParams(nextParams, { replace: true })
}

function formatAccountsStatusLabel(status: AccountsStatusFilter) {
  if (status === 'connected') return 'conectadas'
  if (status === 'disconnected') return 'desconectadas'
  if (status === 'token_expired') return 'token expirado'
  if (status === 'error') return 'com erro'
  if (status === 'needs_sync') return 'sem sync'
  if (status === 'oauth') return 'OAuth'
  if (status === 'manual') return 'manual'
  return 'todas'
}

