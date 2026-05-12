import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { findProviderProfile, providerProfiles } from '@/lib/ai/catalog'
import {
  buildSettingsPriority,
  buildAccountsPageHref as buildSettingsAccountsHref,
  buildAdminPageHref as buildSettingsAdminHref,
  buildSettingsPageHref as buildSettingsSelfHref,
  getPlatformOperationalState,
} from '@/lib/ops-navigation'
import { useConnectors, useRefreshConnectorAccountToken, useStartConnectorAuth, useSyncConnectorAccount, useTestConnector } from '@/hooks/useOps'
import { useWorkspaceSnapshot } from '@/hooks/useWorkspace'
import { useAuthStore, useSettingsStore } from '@/stores'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Blocks,
  BrainCircuit,
  Cloud,
  Cpu,
  Database,
  ExternalLink,
  Gauge,
  HardDriveDownload,
  KeyRound,
  Network,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react'

const modeDescriptions = {
  'local-first': 'Executa local sempre que possivel e usa cloud apenas como excecao.',
  hybrid: 'Mantem a privacidade como padrao, com fallback externo para tarefas mais pesadas.',
  'external-first': 'Privilegia conveniencia e throughput, mantendo local como laboratorio.',
}

const migrationSteps = [
  'Subir o Supabase local com Docker e aplicar as migrations versionadas.',
  'Mover as variaveis do projeto para `.env.local` apontando para `127.0.0.1`.',
  'Padronizar o uso de modelos locais para criacao e usar APIs externas apenas como fallback.',
  'Centralizar publicacao, coleta de metricas e filas em servicos locais/background jobs.',
]

const publishingGuides = [
  {
    title: 'Modo aventureiro',
    description: 'Baixe um modelo local, gere o texto, revise a copia, selecione a rede e envie manualmente ou por conector.',
  },
  {
    title: 'Modo studio privado',
    description: 'Rode Supabase local + Ollama + gateway compativel para ter auth, banco, filas, auditoria e controle de custos.',
  },
  {
    title: 'Modo hibrido',
    description: 'Use modelo local no dia a dia e reserve provedores premium para revisao final, visao ou demandas sazonais.',
  },
]

const hardwareRecommendations = [
  {
    title: 'Seu setup atual',
    description: 'RTX 4070 Ti Super 16GB, Ryzen 9 5950X e 96GB RAM permitem operar muito bem com modelos 7B, 8B e boa parte dos 14B quantizados.',
  },
  {
    title: 'Modelos ideais para uso diario',
    description: 'Qwen 3 7B, Llama 3.3 8B e Mistral Small sao o melhor ponto de equilibrio entre qualidade, latencia e VRAM.',
  },
  {
    title: 'Modelos para revisao mais forte',
    description: 'Qwen 14B quantizado e gateways OpenAI-compatible locais fazem sentido quando voce quiser mais consistencia editorial.',
  },
  {
    title: 'Estratégia operacional',
    description: 'Use GPU local para texto/copy, RAM para folga de contexto e armazenamento para manter varios modelos e checkpoints lado a lado.',
  },
]

const oauthGuide = [
  {
    title: 'LinkedIn callback',
    value: 'http://127.0.0.1:8787/api/connectors/callback/linkedin',
  },
  {
    title: 'Instagram callback',
    value: 'http://127.0.0.1:8787/api/connectors/callback/instagram',
  },
  {
    title: 'Facebook callback',
    value: 'http://127.0.0.1:8787/api/connectors/callback/facebook',
  },
]

type SettingsSectionFilter = 'all' | 'ai' | 'infrastructure' | 'oauth' | 'connectors'
type SettingsPlatformFilter = 'all' | 'linkedin' | 'instagram' | 'facebook'

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user)
  const {
    aiMode,
    activeProviderId,
    activeModelId,
    brandVoice,
    localSupabaseUrl,
    localSupabaseStudioUrl,
    localSupabaseDbUrl,
    openAiCompatibleUrl,
    externalApiKeyName,
    setAiMode,
    setActiveProviderId,
    setActiveModelId,
    setBrandVoice,
    updateConnectionField,
  } = useSettingsStore()

  const activeProvider = findProviderProfile(activeProviderId) || providerProfiles[0]
  const recommendedModel = activeProvider?.models.find((model) => model.id === activeModelId) || activeProvider?.models[0]
  const { data: connectorData } = useConnectors()
  const { data: workspaceData } = useWorkspaceSnapshot()
  const testConnector = useTestConnector()
  const startConnectorAuth = useStartConnectorAuth()
  const syncConnectorAccount = useSyncConnectorAccount()
  const refreshConnectorToken = useRefreshConnectorAccountToken()
  const [searchParams, setSearchParams] = useSearchParams()
  const connectors = connectorData?.connectors || []
  const socialAccounts = workspaceData?.socialAccounts || []
  const socialAccountAssets = workspaceData?.socialAccountAssets || []
  const sectionFilter = parseSettingsSearchParam<SettingsSectionFilter>(
    searchParams.get('section'),
    ['all', 'ai', 'infrastructure', 'oauth', 'connectors'],
    'all'
  )
  const platformFilter = parseSettingsSearchParam<SettingsPlatformFilter>(
    searchParams.get('platform'),
    ['all', 'linkedin', 'instagram', 'facebook'],
    'all'
  )
  const setSectionFilter = (value: SettingsSectionFilter) =>
    setSettingsSearchParam(setSearchParams, searchParams, 'section', value, 'all')
  const setPlatformFilter = (value: SettingsPlatformFilter) =>
    setSettingsSearchParam(setSearchParams, searchParams, 'platform', value, 'all')
  const filteredOauthGuide = oauthGuide.filter((item) =>
    platformFilter === 'all' ? true : item.title.toLowerCase().includes(platformFilter === 'linkedin' ? 'linkedin' : platformFilter)
  )
  const filteredConnectors = connectors.filter((connector) => (platformFilter === 'all' ? true : connector.platform === platformFilter))
  const hasActiveSettingsFilters = sectionFilter !== 'all' || platformFilter !== 'all'
  const focusedPlatformTitle =
    platformFilter === 'all'
      ? 'todas as plataformas'
      : platformFilter === 'linkedin'
        ? 'LinkedIn'
        : platformFilter === 'instagram'
          ? 'Instagram'
          : 'Facebook'
  const accountsHref = buildSettingsAccountsHref({
    platform: platformFilter,
    status:
      sectionFilter === 'oauth'
        ? 'oauth'
        : sectionFilter === 'connectors'
          ? 'error'
          : sectionFilter === 'all'
            ? 'all'
            : 'all',
  })
  const accountsTokenHref = buildSettingsAccountsHref({ platform: platformFilter, status: 'token_expired' })
  const adminHref = buildSettingsAdminHref({
    platform: platformFilter,
    queue: sectionFilter === 'connectors' ? 'failed' : null,
    failure: sectionFilter === 'oauth' ? 'token' : null,
  })
  const adminCooldownHref = buildSettingsAdminHref({
    platform: platformFilter,
    queue: 'cooldown',
    status: 'pending',
  })
  const platformOperationalRows = (['linkedin', 'instagram', 'facebook'] as const).map((platform) => {
    const connector = connectors.find((item) => item.platform === platform) || null
    const account = socialAccounts.find((item) => item.platform === platform) || null
    const assets = account ? socialAccountAssets.filter((item) => item.account_id === account.id) : []
    const operationalState = getPlatformOperationalState({
      account,
      connector,
      assetsCount: assets.length,
    })

    return {
      platform,
      title: formatSettingsPlatformTitle(platform),
      connector,
      account,
      assets,
      ...operationalState,
    }
  })
  const visibleOperationalRows =
    platformFilter === 'all' ? platformOperationalRows : platformOperationalRows.filter((item) => item.platform === platformFilter)
  const focusedOperationalRow = platformFilter === 'all' ? null : visibleOperationalRows[0] || null
  const operationalOverview = {
    connected: platformOperationalRows.filter((item) => !!item.account).length,
    expired: platformOperationalRows.filter((item) => item.tokenExpired).length,
    error: platformOperationalRows.filter((item) => item.hasError).length,
    missingEnv: platformOperationalRows.filter((item) => !!item.connector?.missingEnv.length).length,
  }
  const canStartFocusedOAuth =
    !!focusedOperationalRow?.connector &&
    !!user?.id &&
    focusedOperationalRow.connector.authProvider !== 'manual'
  const canSyncFocusedAccount = !!focusedOperationalRow?.account && !focusedOperationalRow.tokenExpired
  const canRefreshFocusedToken =
    !!focusedOperationalRow?.account &&
    focusedOperationalRow.account.auth_provider !== 'manual' &&
    (focusedOperationalRow.tokenExpired || focusedOperationalRow.hasError)
  const shouldHighlightCooldown =
    !!focusedOperationalRow && !focusedOperationalRow.tokenExpired && !focusedOperationalRow.hasError && (focusedOperationalRow.needsSync || !focusedOperationalRow.assets.length || !focusedOperationalRow.connectorReady)
  const oauthPriorityRow = visibleOperationalRows.find((item) => !item.account || item.tokenExpired) || null
  const connectorsPriorityRow = visibleOperationalRows.find((item) => item.hasError || item.missingEnvCount > 0 || !item.connectorReady) || null
  const syncPriorityRow = visibleOperationalRows.find((item) => !!item.account && (item.needsSync || !item.assets.length)) || null
  const settingsPriority = buildSettingsPriority({
    oauthPriorityRow: oauthPriorityRow
      ? {
          title: oauthPriorityRow.title,
          platform: oauthPriorityRow.platform,
          hasAccount: !!oauthPriorityRow.account,
        }
      : null,
    connectorsPriorityRow: connectorsPriorityRow
      ? {
          title: connectorsPriorityRow.title,
          platform: connectorsPriorityRow.platform,
          hasError: connectorsPriorityRow.hasError,
          missingEnvCount: connectorsPriorityRow.missingEnvCount,
        }
      : null,
    syncPriorityRow: syncPriorityRow
      ? {
          title: syncPriorityRow.title,
          platform: syncPriorityRow.platform,
          hasAssets: syncPriorityRow.assets.length > 0,
        }
      : null,
    currentPlatform: platformFilter,
  })

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Badge className="border-0 bg-slate-900 text-white">Configuracoes e Modelos</Badge>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Central de infraestrutura e IA</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Controle o modo de operacao da plataforma, escolha entre modelos locais e provedores externos e
              entenda como transformar a aplicacao em um studio local-first para criacao, agendamento e analise.
            </p>
          </div>
        </div>

        <Card className="w-full max-w-xl border-slate-200 bg-white/90 shadow-sm">
          <CardContent className="grid gap-4 p-5 sm:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Modo ativo</p>
              <p className="mt-2 text-sm font-medium text-slate-900">{aiMode}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Provider</p>
              <p className="mt-2 text-sm font-medium text-slate-900">{activeProvider?.name}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Modelo</p>
              <p className="mt-2 text-sm font-medium text-slate-900">{recommendedModel?.name}</p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section>
        <Card className={`shadow-sm ${settingsPriority.toneClassName}`}>
          <CardContent className="p-5">
            <div className="grid gap-4 lg:grid-cols-[1.35fr_0.55fr_0.9fr] lg:items-center">
              <div>
                <Badge variant="outline" className={`border-current bg-white/70 ${settingsPriority.metricClassName}`}>
                  Prioridade do momento
                </Badge>
                <div className="mt-3 flex items-start gap-3">
                  <AlertTriangle className={`mt-0.5 h-5 w-5 ${settingsPriority.iconClassName}`} />
                  <div>
                    <p className="text-lg font-semibold text-slate-950">{settingsPriority.title}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-700">{settingsPriority.description}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-white/80 bg-white/70 p-4">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">Ordem atual</p>
                <p className={`mt-2 text-sm font-semibold ${settingsPriority.metricClassName}`}>OAuth {'->'} Conectores {'->'} Sync {'->'} Monitoramento</p>
              </div>
              <div className="flex flex-wrap gap-2 lg:justify-end">
                <Link to={settingsPriority.primaryHref}>
                  <Button className="rounded-full">{settingsPriority.primaryLabel}</Button>
                </Link>
                <Link to={settingsPriority.secondaryHref}>
                  <Button variant="outline" className="rounded-full border-slate-300 bg-white/80">
                    {settingsPriority.secondaryLabel}
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card className="border-slate-200 bg-white/90 shadow-sm">
        <CardHeader>
          <CardTitle className="text-slate-950">Foco operacional</CardTitle>
          <CardDescription>
            Recebe deep links de `Admin` e `Accounts` para abrir a configuração certa por contexto e plataforma.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'all', label: 'Tudo' },
              { key: 'oauth', label: 'OAuth' },
              { key: 'connectors', label: 'Conectores' },
              { key: 'infrastructure', label: 'Infra local' },
              { key: 'ai', label: 'IA' },
            ].map((item) => (
              <Button
                key={item.key}
                type="button"
                size="sm"
                variant="outline"
                className={`rounded-full ${
                  sectionFilter === item.key ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                }`}
                onClick={() => setSectionFilter(item.key as SettingsSectionFilter)}
              >
                {item.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'all', label: 'Todas as plataformas' },
              { key: 'linkedin', label: 'LinkedIn' },
              { key: 'instagram', label: 'Instagram' },
              { key: 'facebook', label: 'Facebook' },
            ].map((item) => (
              <Button
                key={item.key}
                type="button"
                size="sm"
                variant="outline"
                className={`rounded-full ${
                  platformFilter === item.key ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800' : 'border-slate-300 bg-white'
                }`}
                onClick={() => setPlatformFilter(item.key as SettingsPlatformFilter)}
              >
                {item.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-600">
            <div>
              <p className="font-medium text-slate-950">Recorte ativo: {formatSettingsSectionLabel(sectionFilter)}</p>
              <p className="mt-1">Plataforma: {focusedPlatformTitle}</p>
            </div>
            {hasActiveSettingsFilters ? (
              <Button
                type="button"
                variant="outline"
                className="rounded-full border-slate-300 bg-white"
                onClick={() => {
                  setSectionFilter('all')
                  setPlatformFilter('all')
                }}
              >
                Limpar filtros
              </Button>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <Link to={accountsHref}>
              <Button variant="outline" className="rounded-full border-slate-300 bg-white">
                Voltar para Contas
              </Button>
            </Link>
            <Link to={adminHref}>
              <Button variant="outline" className="rounded-full border-slate-300 bg-white">
                Abrir Admin
              </Button>
            </Link>
            {sectionFilter === 'oauth' ? (
              <Link to={accountsTokenHref}>
                <Button variant="outline" className="rounded-full border-amber-300 bg-white text-amber-700 hover:bg-amber-50">
                  Ver tokens expirados
                </Button>
              </Link>
            ) : null}
            {sectionFilter === 'connectors' ? (
              <Link to={adminCooldownHref}>
                <Button variant="outline" className="rounded-full border-blue-300 bg-white text-blue-700 hover:bg-blue-50">
                  Ver fila em cooldown
                </Button>
              </Link>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-6 xl:grid-cols-[0.82fr_1.18fr]">
        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="text-slate-950">Resumo operacional em foco</CardTitle>
            <CardDescription>
              Consolida conta, conector e pendências para a plataforma atualmente selecionada.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <OperationalSummaryRow label="Contas conectadas" value={operationalOverview.connected} helper="Plataformas que já possuem conta salva no workspace." />
            <OperationalSummaryRow label="Tokens expirados" value={operationalOverview.expired} helper="Contas que pedem reconexão OAuth ou refresh." />
            <OperationalSummaryRow label="Contas com erro" value={operationalOverview.error} helper="Falhas operacionais persistidas no estado da conta." />
            <OperationalSummaryRow label="Pendências de env" value={operationalOverview.missingEnv} helper="Conectores ainda sem variáveis mínimas para operação real." />
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="text-slate-950">
              {focusedOperationalRow ? `Painel de correção: ${focusedOperationalRow.title}` : 'Painel por plataforma'}
            </CardTitle>
            <CardDescription>
              Mostra o próximo passo mais útil para destravar a plataforma selecionada sem sair de `Settings`.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {focusedOperationalRow ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className={focusedOperationalRow.connectorReady ? 'border-emerald-300 text-emerald-700' : 'border-amber-300 text-amber-700'}>
                    {focusedOperationalRow.connectorReady ? 'Conector pronto' : 'Conector pendente'}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={
                      !focusedOperationalRow.account
                        ? 'border-slate-300 text-slate-600'
                        : focusedOperationalRow.tokenExpired
                          ? 'border-amber-300 text-amber-700'
                          : focusedOperationalRow.hasError
                            ? 'border-red-300 text-red-700'
                            : 'border-emerald-300 text-emerald-700'
                    }
                  >
                    {!focusedOperationalRow.account
                      ? 'Sem conta'
                      : focusedOperationalRow.tokenExpired
                        ? 'Token expirado'
                        : focusedOperationalRow.hasError
                          ? 'Conta com erro'
                          : 'Conta operacional'}
                  </Badge>
                  <Badge variant="outline" className="border-slate-300 text-slate-600">
                    {focusedOperationalRow.assets.length} destino(s)
                  </Badge>
                  <Badge variant="outline" className="border-blue-300 text-blue-700">
                    Revisar {formatSettingsSectionLabel(focusedOperationalRow.recommendedSection)}
                  </Badge>
                </div>
                <p className="mt-3 text-sm font-medium text-slate-950">{focusedOperationalRow.nextAction}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <OperationalSummaryRow
                    label="Conta"
                    value={focusedOperationalRow.account ? 'Conectada' : 'Ausente'}
                    helper={focusedOperationalRow.account?.username || 'Nenhuma conta conectada no workspace.'}
                  />
                  <OperationalSummaryRow
                    label="Auth"
                    value={focusedOperationalRow.account?.auth_provider || focusedOperationalRow.connector?.authProvider || 'manual'}
                    helper="Origem de autenticação atualmente associada à plataforma."
                  />
                  <OperationalSummaryRow
                    label="Sync"
                    value={focusedOperationalRow.account?.last_sync_at ? 'Executada' : 'Pendente'}
                    helper={
                      focusedOperationalRow.account?.last_sync_at
                        ? new Date(focusedOperationalRow.account.last_sync_at).toLocaleString('pt-BR')
                        : 'Ainda não houve sincronização desta conta.'
                    }
                  />
                  <OperationalSummaryRow
                    label="Env pendente"
                    value={String(focusedOperationalRow.missingEnvCount)}
                    helper={
                      focusedOperationalRow.missingEnvCount
                        ? focusedOperationalRow.connector?.missingEnv.join(', ') || 'Variáveis obrigatórias ausentes.'
                        : 'Conector sem pendências mínimas de ambiente.'
                    }
                  />
                </div>
                <div className="mt-3 space-y-1 text-sm text-slate-600">
                  <p>Conta: {focusedOperationalRow.account?.username || 'Nenhuma conta conectada'}</p>
                  <p>Auth: {focusedOperationalRow.account?.auth_provider || focusedOperationalRow.connector?.authProvider || 'manual'}</p>
                  <p>
                    Última sync:{' '}
                    {focusedOperationalRow.account?.last_sync_at
                      ? new Date(focusedOperationalRow.account.last_sync_at).toLocaleString('pt-BR')
                      : 'ainda não executada'}
                  </p>
                  {focusedOperationalRow.account?.last_connector_error ? (
                    <p className="text-red-700">Erro salvo: {focusedOperationalRow.account.last_connector_error}</p>
                  ) : null}
                  {focusedOperationalRow.connector?.missingEnv.length ? (
                    <p className="text-amber-700">Pendências de env: {focusedOperationalRow.connector.missingEnv.join(', ')}</p>
                  ) : null}
                </div>
                <div className="mt-4 flex flex-wrap gap-3">
                  {focusedOperationalRow.connector ? (
                    <Button
                      variant="outline"
                      className="rounded-full border-slate-300 bg-white"
                      disabled={testConnector.isPending}
                      onClick={() => testConnector.mutate(focusedOperationalRow.platform)}
                    >
                      Testar conector
                    </Button>
                  ) : null}
                  {canStartFocusedOAuth ? (
                    <Button
                      variant="outline"
                      className="rounded-full border-violet-300 bg-white text-violet-700 hover:bg-violet-50"
                      disabled={startConnectorAuth.isPending}
                      onClick={() =>
                        startConnectorAuth.mutate({
                          platform: focusedOperationalRow.platform,
                          userId: user.id,
                          origin: window.location.origin,
                        })
                      }
                    >
                      Iniciar OAuth
                    </Button>
                  ) : null}
                  {canRefreshFocusedToken ? (
                    <Button
                      variant="outline"
                      className="rounded-full border-amber-300 bg-white text-amber-700 hover:bg-amber-50"
                      disabled={refreshConnectorToken.isPending}
                      onClick={() => refreshConnectorToken.mutate(focusedOperationalRow.account!.id)}
                    >
                      Renovar token
                    </Button>
                  ) : null}
                  {canSyncFocusedAccount ? (
                    <Button
                      variant="outline"
                      className="rounded-full border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50"
                      disabled={syncConnectorAccount.isPending}
                      onClick={() => syncConnectorAccount.mutate(focusedOperationalRow.account!.id)}
                    >
                      Rodar sync
                    </Button>
                  ) : null}
                  <Link
                    to={buildSettingsSelfHref({
                      section: focusedOperationalRow.recommendedSection,
                      platform: focusedOperationalRow.platform,
                    })}
                  >
                    <Button variant="outline" className="rounded-full border-violet-300 bg-white text-violet-700 hover:bg-violet-50">
                      Revisar nesta seção
                    </Button>
                  </Link>
                  <Link
                    to={buildSettingsAccountsHref({
                      platform: focusedOperationalRow.platform,
                      status: !focusedOperationalRow.account
                        ? 'all'
                        : focusedOperationalRow.tokenExpired
                          ? 'token_expired'
                          : focusedOperationalRow.hasError
                            ? 'error'
                            : focusedOperationalRow.needsSync
                              ? 'needs_sync'
                              : 'oauth',
                    })}
                  >
                    <Button variant="outline" className="rounded-full border-slate-300 bg-white">
                      Abrir Contas
                    </Button>
                  </Link>
                  {focusedOperationalRow.tokenExpired || focusedOperationalRow.hasError || !shouldHighlightCooldown ? (
                    <Link
                      to={buildSettingsAdminHref({
                        platform: focusedOperationalRow.platform,
                        queue: focusedOperationalRow.tokenExpired || focusedOperationalRow.hasError ? 'failed' : 'cooldown',
                        status: focusedOperationalRow.tokenExpired || focusedOperationalRow.hasError ? null : 'pending',
                        failure: focusedOperationalRow.tokenExpired ? 'token' : null,
                      })}
                    >
                      <Button variant="outline" className="rounded-full border-slate-300 bg-white">
                        {focusedOperationalRow.tokenExpired || focusedOperationalRow.hasError ? 'Abrir falhas no Admin' : 'Abrir Admin'}
                      </Button>
                    </Link>
                  ) : null}
                  {shouldHighlightCooldown ? (
                    <Link
                      to={buildSettingsAdminHref({
                        platform: focusedOperationalRow.platform,
                        queue: 'cooldown',
                        status: 'pending',
                      })}
                    >
                      <Button variant="outline" className="rounded-full border-blue-300 bg-white text-blue-700 hover:bg-blue-50">
                        Ver cooldown
                      </Button>
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : (
              visibleOperationalRows.map((item) => (
                <div key={item.platform} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-950">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.nextAction}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className={item.connectorReady ? 'border-emerald-300 text-emerald-700' : 'border-amber-300 text-amber-700'}>
                        {item.connectorReady ? 'Pronto' : 'Pendente'}
                      </Badge>
                      <Badge variant="outline" className={item.account ? 'border-slate-300 text-slate-600' : 'border-slate-300 text-slate-500'}>
                        {item.account ? item.account.auth_provider || 'manual' : 'sem conta'}
                      </Badge>
                      {item.tokenExpired ? (
                        <Badge variant="outline" className="border-amber-300 text-amber-700">
                          Token expirado
                        </Badge>
                      ) : null}
                      {item.hasError ? (
                        <Badge variant="outline" className="border-red-300 text-red-700">
                          Erro operacional
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <OperationalSummaryRow
                      label="Destinos"
                      value={String(item.assets.length)}
                      helper="Assets sincronizados e disponíveis para publicação."
                    />
                    <OperationalSummaryRow
                      label="Sync"
                      value={item.account?.last_sync_at ? 'OK' : 'Pendente'}
                      helper={item.account?.last_sync_at ? new Date(item.account.last_sync_at).toLocaleString('pt-BR') : 'Ainda sem sincronização.'}
                    />
                    <OperationalSummaryRow
                      label="Env"
                      value={String(item.missingEnvCount)}
                      helper={item.missingEnvCount ? 'Há pendências de ambiente no conector.' : 'Conector pronto para operar.'}
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {!item.account && item.connector?.authProvider !== 'manual' && user?.id ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full border-violet-300 bg-white text-violet-700 hover:bg-violet-50"
                        disabled={startConnectorAuth.isPending}
                        onClick={() =>
                          startConnectorAuth.mutate({
                            platform: item.platform,
                            userId: user.id,
                            origin: window.location.origin,
                          })
                        }
                      >
                        Iniciar OAuth
                      </Button>
                    ) : item.tokenExpired && item.account?.auth_provider !== 'manual' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full border-amber-300 bg-white text-amber-700 hover:bg-amber-50"
                        disabled={refreshConnectorToken.isPending}
                        onClick={() => refreshConnectorToken.mutate(item.account!.id)}
                      >
                        Renovar token
                      </Button>
                    ) : item.account && !item.tokenExpired && (item.needsSync || !item.assets.length) ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50"
                        disabled={syncConnectorAccount.isPending}
                        onClick={() => syncConnectorAccount.mutate(item.account!.id)}
                      >
                        Rodar sync
                      </Button>
                    ) : item.connector ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full border-slate-300 bg-white"
                        disabled={testConnector.isPending}
                        onClick={() => testConnector.mutate(item.platform)}
                      >
                        Testar conector
                      </Button>
                    ) : null}
                    <Link
                      to={buildSettingsSelfHref({
                        section: item.recommendedSection,
                        platform: item.platform,
                      })}
                    >
                      <Button variant="outline" size="sm" className="rounded-full border-violet-300 bg-white text-violet-700 hover:bg-violet-50">
                        Focar plataforma
                      </Button>
                    </Link>
                    {item.tokenExpired || item.hasError ? (
                      <Link
                        to={buildSettingsAdminHref({
                          platform: item.platform,
                          queue: 'failed',
                          failure: item.tokenExpired ? 'token' : null,
                        })}
                      >
                        <Button variant="outline" size="sm" className="rounded-full border-slate-300 bg-white">
                          Abrir Admin
                        </Button>
                      </Link>
                    ) : (
                      <Link to={buildSettingsAccountsHref({ platform: item.platform, status: item.tokenExpired ? 'token_expired' : item.hasError ? 'error' : item.needsSync ? 'needs_sync' : 'oauth' })}>
                        <Button variant="outline" size="sm" className="rounded-full border-slate-300 bg-white">
                          Abrir Contas
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      <section
        id="settings-ai"
        className={`grid gap-6 xl:grid-cols-[1.25fr_0.75fr] ${
          sectionFilter === 'ai' ? 'rounded-3xl border border-violet-200 bg-violet-50/40 p-3' : ''
        }`}
      >
        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Workflow className="h-5 w-5 text-violet-600" />
              Estrategia de operacao
            </CardTitle>
            <CardDescription>
              Defina o equilibrio entre privacidade, custo e capacidade computacional.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {Object.entries(modeDescriptions).map(([mode, description]) => {
              const isActive = aiMode === mode

              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setAiMode(mode as typeof aiMode)}
                  className={`rounded-2xl border p-4 text-left transition-all ${
                    isActive
                      ? 'border-violet-300 bg-violet-50 shadow-sm'
                      : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <p className="text-sm font-semibold capitalize text-slate-950">{mode.replace('-', ' ')}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
                </button>
              )
            })}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-slate-950 text-white shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-300" />
              Direcao recomendada
            </CardTitle>
            <CardDescription className="text-slate-300">
              Para este produto, o caminho mais coerente e um stack local-first com fallback controlado.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-6 text-slate-200">
            <p>
              Use o banco, auth e storage localmente com Supabase em Docker, concentre geracao de texto em modelos
              locais e deixe modelos externos apenas para casos de pico, revisao premium ou multimodalidade.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="font-medium text-white">Privacidade</p>
                <p className="mt-1 text-slate-300">Dados, prompts e metricas sob seu controle.</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="font-medium text-white">Elasticidade</p>
                <p className="mt-1 text-slate-300">Fallback cloud apenas quando fizer sentido economico.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <BrainCircuit className="h-5 w-5 text-violet-600" />
              Catalogo de provedores
            </CardTitle>
            <CardDescription>
              Cada provider tem um papel diferente na estrategia do produto.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {providerProfiles.map((provider) => {
              const isActive = activeProviderId === provider.id

              return (
                <button
                  key={provider.id}
                  type="button"
                  onClick={() => setActiveProviderId(provider.id)}
                  className={`w-full rounded-3xl border p-5 text-left transition-all ${
                    isActive
                      ? 'border-violet-300 bg-violet-50 shadow-sm'
                      : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-base font-semibold text-slate-950">{provider.name}</p>
                        <Badge variant="outline" className="capitalize border-slate-300 text-slate-600">
                          {provider.kind}
                        </Badge>
                        <Badge variant="outline" className="border-slate-300 text-slate-600">
                          {provider.runtime}
                        </Badge>
                      </div>
                      <p className="text-sm leading-6 text-slate-600">{provider.description}</p>
                    </div>

                    <div className="grid gap-2 text-xs text-slate-500 sm:grid-cols-2 lg:max-w-sm">
                      <span className="rounded-full bg-white px-3 py-1.5">{provider.privacy}</span>
                      <span className="rounded-full bg-white px-3 py-1.5">{provider.tradeOff}</span>
                    </div>
                  </div>
                </button>
              )
            })}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Sparkles className="h-5 w-5 text-violet-600" />
              Modelos ideais
            </CardTitle>
            <CardDescription>
              Recomendacoes praticas para criacao de conteudo, velocidade e multilingualidade.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeProvider?.models.map((model) => {
              const isSelected = activeModelId === model.id

              return (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => setActiveModelId(model.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition-all ${
                    isSelected
                      ? 'border-violet-300 bg-violet-50'
                      : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-950">{model.name}</p>
                      <p className="text-xs text-slate-500">{model.family}</p>
                    </div>
                    <Badge variant="outline" className="border-slate-300 text-slate-600">
                      {model.useCases.join(' • ')}
                    </Badge>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{model.idealFor}</p>
                  <p className="mt-3 text-xs text-slate-500">{model.requirements}</p>
                </button>
              )
            })}
          </CardContent>
        </Card>
      </section>

      <section
        id="settings-infrastructure"
        className={`grid gap-6 lg:grid-cols-2 xl:grid-cols-3 ${
          sectionFilter === 'infrastructure' ? 'rounded-3xl border border-violet-200 bg-violet-50/40 p-3' : ''
        }`}
      >
        <Card className="border-slate-200 bg-white/90 shadow-sm xl:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Database className="h-5 w-5 text-violet-600" />
              Stack local com Docker
            </CardTitle>
            <CardDescription>
              Bases sugeridas para rodar a plataforma com mais controle e privacidade.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="supabase-url">API local do Supabase</Label>
              <Input
                id="supabase-url"
                value={localSupabaseUrl}
                onChange={(event) => updateConnectionField('localSupabaseUrl', event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="supabase-studio-url">Supabase Studio</Label>
              <Input
                id="supabase-studio-url"
                value={localSupabaseStudioUrl}
                onChange={(event) => updateConnectionField('localSupabaseStudioUrl', event.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="supabase-db-url">Postgres local</Label>
              <Input
                id="supabase-db-url"
                value={localSupabaseDbUrl}
                onChange={(event) => updateConnectionField('localSupabaseDbUrl', event.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="brand-voice">Brand voice global</Label>
              <textarea
                id="brand-voice"
                rows={4}
                value={brandVoice}
                onChange={(event) => setBrandVoice(event.target.value)}
                className="flex min-h-[120px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-0 transition focus:border-violet-300"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Cloud className="h-5 w-5 text-violet-600" />
              Bridge externo
            </CardTitle>
            <CardDescription>
              Use um gateway compativel ou backend seguro para APIs premium.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="openai-compatible-url">Base URL compativel</Label>
              <Input
                id="openai-compatible-url"
                value={openAiCompatibleUrl}
                onChange={(event) => updateConnectionField('openAiCompatibleUrl', event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="external-key-name">Nome da variavel/API key</Label>
              <Input
                id="external-key-name"
                value={externalApiKeyName}
                onChange={(event) => updateConnectionField('externalApiKeyName', event.target.value)}
                placeholder="OPENAI_API_KEY ou OPENROUTER_API_KEY"
              />
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              Para uso individual ou laboratorios privados, guardar a configuracao no cliente pode ser aceitavel.
              Para produto multiusuario, o ideal e mover as chaves para um backend/proxy seguro.
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Gauge className="h-5 w-5 text-violet-600" />
              Rotas de onboarding
            </CardTitle>
            <CardDescription>
              Explique isso dentro do produto para o usuario aprender do download ate a publicacao.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {publishingGuides.map((guide) => (
              <div key={guide.title} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-sm font-semibold text-slate-950">{guide.title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{guide.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Blocks className="h-5 w-5 text-violet-600" />
              Roadmap de migracao
            </CardTitle>
            <CardDescription>
              Sequencia recomendada para sair do prototipo visual e chegar em uma plataforma funcional.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {migrationSteps.map((step, index) => (
              <div key={step} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Etapa {index + 1}</p>
                <p className="mt-2 text-sm leading-6 text-slate-700">{step}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <section
        id="settings-oauth"
        className={`grid gap-6 xl:grid-cols-2 ${
          sectionFilter === 'oauth' ? 'rounded-3xl border border-violet-200 bg-violet-50/40 p-3' : ''
        }`}
      >
        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <KeyRound className="h-5 w-5 text-violet-600" />
              Base do OAuth backend-first
            </CardTitle>
            <CardDescription>
              Cadastre estes callbacks nos apps do LinkedIn e Meta quando quiser sair do modo simulado.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {filteredOauthGuide.map((item) => (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-sm font-semibold text-slate-950">{item.title}</p>
                <p className="mt-2 break-all text-xs leading-6 text-slate-600">{item.value}</p>
              </div>
            ))}
            {!filteredOauthGuide.length ? <p className="text-sm text-slate-500">Nenhum callback corresponde ao recorte atual.</p> : null}
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to={buildSettingsAccountsHref({ platform: platformFilter, status: 'oauth' })}>
                <Button variant="outline" className="rounded-full border-slate-300 bg-white">
                  Abrir Contas OAuth
                </Button>
              </Link>
              <Link to={buildSettingsAdminHref({ platform: platformFilter, failure: 'token' })}>
                <Button variant="outline" className="rounded-full border-amber-300 bg-white text-amber-700 hover:bg-amber-50">
                  Abrir Admin por token
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <ExternalLink className="h-5 w-5 text-violet-600" />
              Caminho para integração real
            </CardTitle>
            <CardDescription>
              O produto já está preparado para evoluir do modo simulado para OAuth real.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-6 text-slate-600">
            <p>1. Defina as credenciais do app em `.env`.</p>
            <p>2. Cadastre o callback do backend operacional.</p>
            <p>3. Use `Contas` para iniciar a conexão OAuth.</p>
            <p>4. Deixe o `ops-server` persistir token, conta externa e status do conector.</p>
          </CardContent>
        </Card>
      </section>

      <section
        id="settings-connectors"
        className={`grid gap-6 lg:grid-cols-3 ${
          sectionFilter === 'connectors' ? 'rounded-3xl border border-violet-200 bg-violet-50/40 p-3' : ''
        }`}
      >
        <Card className="border-slate-200 bg-white/90 shadow-sm xl:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Network className="h-5 w-5 text-violet-600" />
              Conectores de publicação
            </CardTitle>
            <CardDescription>
              Estado do backend operacional para LinkedIn, Instagram e Facebook.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {filteredConnectors.map((connector) => (
              <div key={connector.platform} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-950">{connector.name}</p>
                  <Badge variant="outline" className={connector.ready ? 'border-emerald-300 text-emerald-700' : 'border-amber-300 text-amber-700'}>
                    {connector.mode === 'env-ready' ? 'Env ready' : 'Simulado'}
                  </Badge>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{connector.description}</p>
                <p className="mt-2 text-xs text-slate-500">{connector.capabilities.join(' • ')}</p>
                {!!connector.missingEnv.length && (
                  <p className="mt-2 text-xs text-amber-700">Faltando: {connector.missingEnv.join(', ')}</p>
                )}
                <Button
                  variant="outline"
                  className="mt-4 w-full"
                  onClick={() => testConnector.mutate(connector.platform)}
                  disabled={testConnector.isPending}
                >
                  Testar conector
                </Button>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link to={buildSettingsAccountsHref({ platform: connector.platform, status: connector.ready ? 'oauth' : 'error' })}>
                    <Button variant="outline" size="sm" className="rounded-full border-slate-300 bg-white">
                      Abrir Contas
                    </Button>
                  </Link>
                  <Link to={buildSettingsAdminHref({ platform: connector.platform, queue: 'failed' })}>
                    <Button variant="outline" size="sm" className="rounded-full border-slate-300 bg-white">
                      Abrir Admin
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
            {!filteredConnectors.length ? <p className="text-sm text-slate-500">Nenhum conector corresponde ao recorte atual.</p> : null}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Cpu className="h-5 w-5 text-violet-600" />
              Hardware ideal
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-6 text-slate-600">
            <p>7B/8B: excelente para copy, brainstorming e uso diario.</p>
            <p>14B+: melhor para revisao, analise e consistencia de linguagem.</p>
            <p>MoE / 30B+: ideal quando voce quiser mais qualidade sem virar refem de API.</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <HardDriveDownload className="h-5 w-5 text-violet-600" />
              Checklist local
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-6 text-slate-600">
            <p>1. Docker Desktop ou engine compativel.</p>
            <p>2. `npx supabase start` para auth, db, storage e studio local.</p>
            <p>3. Ollama ou LM Studio para texto.</p>
            <p>4. OpenWebUI opcional para inspecionar modelos e presets.</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Network className="h-5 w-5 text-violet-600" />
              Seguranca operacional
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-6 text-slate-600">
            <p>Evite chaves sensiveis no frontend quando houver multiusuario.</p>
            <p>Versione migrations, seeds e perfis de modelo.</p>
            <p>Separe fila de postagem, coleta de metricas e auditoria em jobs locais.</p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Cpu className="h-5 w-5 text-violet-600" />
              Recomendações para seu hardware
            </CardTitle>
            <CardDescription>
              Direcionamento considerando RTX 4070 Ti Super 16GB, Ryzen 9 5950X e 96GB de RAM.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {hardwareRecommendations.map((item) => (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-sm font-semibold text-slate-950">{item.title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <Sparkles className="h-5 w-5 text-violet-600" />
              Perfis sugeridos
            </CardTitle>
            <CardDescription>
              Presets que combinam com sua máquina para a próxima etapa do produto.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-6 text-slate-600">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="font-semibold text-slate-950">Perfil Fast Studio</p>
              <p className="mt-2">Qwen 3 7B ou Mistral Small para geração rápida, testes e múltiplos rascunhos.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="font-semibold text-slate-950">Perfil Editorial</p>
              <p className="mt-2">Llama 3.3 8B ou Qwen 14B quantizado para revisar linguagem, consistência e clareza.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="font-semibold text-slate-950">Perfil Híbrido Premium</p>
              <p className="mt-2">Local para o dia a dia e provider externo apenas para visão, contexto longo ou revisão premium.</p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-950">Proximo passo recomendado</h2>
            <p className="max-w-3xl text-sm leading-6 text-slate-600">
              Consolidar a base local-first, conectar dados reais ao dashboard e trocar os mocks por queries reais de
              posts, agendamentos, contas conectadas e metricas por rede.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="rounded-full border-slate-300 bg-white">
              <KeyRound className="mr-2 h-4 w-4" />
              Revisar credenciais
            </Button>
            <Button className="rounded-full">
              <ExternalLink className="mr-2 h-4 w-4" />
              Continuar refatoracao
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}

function parseSettingsSearchParam<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value && allowed.includes(value as T) ? (value as T) : fallback
}

function setSettingsSearchParam(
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

function formatSettingsSectionLabel(section: SettingsSectionFilter) {
  if (section === 'oauth') return 'OAuth backend-first'
  if (section === 'connectors') return 'conectores de publicação'
  if (section === 'infrastructure') return 'infra local'
  if (section === 'ai') return 'IA e provedores'
  return 'visão completa'
}

function formatSettingsPlatformTitle(platform: SettingsPlatformFilter) {
  if (platform === 'linkedin') return 'LinkedIn'
  if (platform === 'instagram') return 'Instagram'
  if (platform === 'facebook') return 'Facebook'
  return 'Todas as plataformas'
}

function OperationalSummaryRow({ label, value, helper }: { label: string; value: number | string; helper: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <p className="text-2xl font-semibold text-slate-950">{value}</p>
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-500">{helper}</p>
    </div>
  )
}

