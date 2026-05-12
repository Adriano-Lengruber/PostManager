export interface OpsSummary {
  uptime: number
  database: string
  connectors: ConnectorStatus[]
  scheduler: {
    autorun: boolean
    intervalMs: number
    dueNow: number
    pending: number
    processing: number
    posted: number
    failed: number
    totalAttempts: number
    lastRunAt: string | null
    lastRun: SchedulerRunResult | null
    lastError: string | null
  }
  publicationBreakdown: {
    seedSnapshots: number
    schedulerSnapshots: number
    simulatedSnapshots: number
    backendReadySnapshots: number
    connectorSimulatedSnapshots: number
    operationalSnapshots: number
    publishNowQueue: number
    scheduledQueue: number
  }
  workspace: {
    users: number
    posts: number
    publishedPosts: number
    draftPosts: number
    scheduledPosts: number
    analytics: number
    reach: number
    engagement: number
    socialAccounts: number
    oauthAccounts: number
  }
  tokenRefresh: {
    totalRefreshed: number
    refreshedLast24h: number
    manualRefreshes: number
    autoSyncRefreshes: number
    autoPublishRefreshes: number
  }
  dlq: {
    total: number
    manualActionRequired: number
    retryExhausted: number
    publishNow: number
    scheduled: number
    quarantinedTotal: number
    recentItems: Array<{
      id: string
      platform: string
      username: string | null
      target_name: string
      publish_mode: string
      attempt_count: number
      max_attempts: number
      schedule_time: string
      last_attempt_at: string | null
      last_error: string | null
      error_category: string
      suggested_action: string
      retryable: boolean
      terminal_reason: string
      terminal_reason_label: string
      content_preview: string | null
    }>
    quarantinedItems: Array<{
      id: string
      platform: string
      username: string | null
      target_name: string
      publish_mode: string
      attempt_count: number
      max_attempts: number
      schedule_time: string
      last_attempt_at: string | null
      last_error: string | null
      error_category: string
      suggested_action: string
      terminal_reason: string
      terminal_reason_label: string
      content_preview: string | null
      quarantined_at: string
      quarantine_reason: string | null
    }>
  }
  failureBreakdown: {
    token: number
    credentials: number
    rateLimit: number
    configuration: number
    account: number
    simulation: number
    api: number
    unknown: number
  }
  accountHealth: {
    connected: number
    pending: number
    errored: number
    oauth: number
    expired: number
  }
  accountDetails: Array<{
    id: string
    platform: string
    username: string
    auth_provider: string
    connector_status: string
    external_account_id: string | null
    token_expires_at: string | null
    last_sync_at: string | null
    last_connector_error: string | null
    last_error_category: string | null
    last_error_action: string | null
    last_refresh_at: string | null
    last_refresh_mode: string | null
    last_refresh_source: string | null
    assets_count: number
    connected_at: string
    updated_at: string
  }>
  platformBreakdown: Array<{
    platform: string
    posts: number
    reach: number
    engagement: number
  }>
  recentEvents: Array<{
    event_type: string
    platform: string
    message: string | null
    error_category?: string | null
    suggested_action?: string | null
    retry_at?: string | null
    retry_policy_reason?: string | null
    created_at: string
  }>
  checkedAt: string
}

export interface ConnectorStatus {
  platform: 'linkedin' | 'instagram' | 'facebook'
  name: string
  mode: 'simulated' | 'env-ready'
  ready: boolean
  missingEnv: string[]
  capabilities: string[]
  description: string
  authProvider?: string
}

export interface SchedulerRunResult {
  processedCount: number
  failedCount: number
  processed: Array<{
    scheduledPostId: string
    postId: string
    platform: string
    scheduleTime: string
    attemptCount: number
    status: string
  }>
  failed: Array<{
    scheduledPostId: string
    postId: string
    platform: string
    scheduleTime: string
    attemptCount: number
    status: string
    error: string
    errorCategory?: string
    suggestedAction?: string
    retryable?: boolean
    nextRetryAt?: string | null
    retryPolicyReason?: string
  }>
  executedAt: string
  source: string
}

export interface ConnectorTestResult {
  platform: string
  ok: boolean
  mode: string
  ready: boolean
  message: string
  checkedAt: string
}

export interface ConnectorStartResult {
  platform: string
  ok: boolean
  requiresSetup?: boolean
  mode: string
  missingEnv?: string[]
  message: string
  authUrl?: string
  state?: string
  redirectUri?: string
}

export interface ConnectorSyncResult {
  ok: boolean
  platform: string
  accountId: string
  connectorStatus: string
  syncMode: string
  lastSyncAt: string
  lastConnectorError: string | null
  metadataPatch: Record<string, unknown>
  profilePatch: {
    username: string
    externalAccountId?: string
  }
  summary: {
    remoteProfile: Record<string, unknown> | null
    assets: Array<Record<string, unknown>>
  }
  message: string
}

export interface ConnectorRefreshResult {
  ok: boolean
  platform: string
  accountId: string
  connectorStatus: string
  accessToken: string
  refreshToken: string | null
  tokenExpiresAt: string | null
  metadataPatch: Record<string, unknown>
  message: string
}

export interface ScheduledPostActionResult {
  ok: boolean
  scheduledPostId?: string | null
  scheduledPostIds?: string[]
  requestedCount?: number
  requeuedCount?: number
  quarantinedCount?: number
  status: string
  processNow: boolean
  message: string
  schedulerResult?: SchedulerRunResult | null
}

const opsApiBaseUrl = import.meta.env.VITE_OPS_API_URL || 'http://127.0.0.1:8787'

export async function fetchOpsSummary(): Promise<OpsSummary> {
  const response = await fetch(`${opsApiBaseUrl}/api/ops/summary`)
  if (!response.ok) {
    throw new Error('Falha ao carregar o resumo operacional.')
  }
  return response.json()
}

export async function runScheduler(input?: {
  nowIso?: string
  source?: string
  scheduledPostId?: string
  scheduledPostIds?: string[]
}): Promise<SchedulerRunResult> {
  return runSchedulerWithInput(input || {})
}

export async function runSchedulerWithInput(input: {
  nowIso?: string
  source?: string
  scheduledPostId?: string
  scheduledPostIds?: string[]
}): Promise<SchedulerRunResult> {
  const response = await fetch(`${opsApiBaseUrl}/api/scheduler/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error('Falha ao processar a fila do scheduler.')
  }

  return response.json()
}

export async function publishScheduledPostNow(scheduledPostId: string): Promise<SchedulerRunResult> {
  return runSchedulerWithInput({
    scheduledPostId,
    source: 'publish-now',
  })
}

export async function runScheduledPostNow(scheduledPostId: string): Promise<SchedulerRunResult> {
  return runSchedulerWithInput({
    scheduledPostId,
    source: 'admin-single-run',
  })
}

export async function fetchConnectors(): Promise<{ connectors: ConnectorStatus[] }> {
  const response = await fetch(`${opsApiBaseUrl}/api/connectors`)
  if (!response.ok) {
    throw new Error('Falha ao carregar catálogo de conectores.')
  }
  return response.json()
}

export async function testConnector(platform: ConnectorStatus['platform']): Promise<ConnectorTestResult> {
  const response = await fetch(`${opsApiBaseUrl}/api/connectors/test`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ platform }),
  })

  if (!response.ok) {
    throw new Error('Falha ao testar o conector.')
  }

  return response.json()
}

export async function startConnectorAuth(input: {
  platform: ConnectorStatus['platform']
  userId: string
  origin?: string
}): Promise<ConnectorStartResult> {
  const response = await fetch(`${opsApiBaseUrl}/api/connectors/start`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error('Falha ao iniciar o fluxo de conexão.')
  }

  return response.json()
}

export async function syncConnectorAccount(accountId: string): Promise<ConnectorSyncResult> {
  const response = await fetch(`${opsApiBaseUrl}/api/connectors/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ accountId }),
  })

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload?.error || 'Falha ao sincronizar a conta conectada.')
  }

  return response.json()
}

export async function refreshConnectorAccountToken(accountId: string): Promise<ConnectorRefreshResult> {
  const response = await fetch(`${opsApiBaseUrl}/api/connectors/refresh-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ accountId }),
  })

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload?.error || 'Falha ao renovar o token da conta.')
  }

  return response.json()
}

export async function requeueScheduledPost(input: {
  scheduledPostId?: string
  scheduledPostIds?: string[]
  processNow?: boolean
}): Promise<ScheduledPostActionResult> {
  const response = await fetch(`${opsApiBaseUrl}/api/scheduler/requeue`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload?.error || 'Falha ao reprocessar o item da fila.')
  }

  return response.json()
}

export async function quarantineScheduledPost(input: {
  scheduledPostId?: string
  scheduledPostIds?: string[]
  reason?: string
}): Promise<ScheduledPostActionResult> {
  const response = await fetch(`${opsApiBaseUrl}/api/scheduler/quarantine`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload?.error || 'Falha ao mover o item para quarentena.')
  }

  return response.json()
}
