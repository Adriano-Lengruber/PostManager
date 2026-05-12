import http from 'node:http'
import { parse as parseUrl } from 'node:url'
import { Pool } from 'pg'
import { getConnectorCatalog, handleConnectorCallback, publishUsingConnector, refreshConnectedAccountToken, startConnectorAuth, syncConnectedAccount, testConnector } from './connectors.mjs'

const port = Number(process.env.OPS_PORT || 8787)
const databaseUrl = process.env.OPS_DATABASE_URL || process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
const allowedOrigin = process.env.OPS_ALLOWED_ORIGIN || '*'
const schedulerAutorun = /^true$/i.test(process.env.OPS_SCHEDULER_AUTORUN || 'false')
const schedulerIntervalMs = Number(process.env.OPS_SCHEDULER_INTERVAL_MS || 30000)
const schedulerLockTimeoutMs = Number(process.env.OPS_SCHEDULER_LOCK_TIMEOUT_MS || 10 * 60 * 1000)
const workerId = process.env.OPS_WORKER_ID || `ops-worker-${process.pid}`

const pool = new Pool({
  connectionString: databaseUrl,
})

let schedulerTimer = null
let lastSchedulerRunAt = null
let lastSchedulerResult = null
let lastSchedulerError = null

const sendJson = (res, statusCode, payload) => {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(JSON.stringify(payload))
}

const sendHtml = (res, statusCode, html) => {
  res.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    'Access-Control-Allow-Origin': allowedOrigin,
  })
  res.end(html)
}

const readJsonBody = async (req) =>
  new Promise((resolve, reject) => {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
    })
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {})
      } catch (error) {
        reject(error)
      }
    })
    req.on('error', reject)
  })

function classifyOperationalIssue(input) {
  const message = typeof input === 'string'
    ? input
    : input instanceof Error
      ? input.message
      : 'Falha operacional desconhecida.'
  const normalized = message.toLowerCase()

  if (
    normalized.includes('token') ||
    normalized.includes('oauth') ||
    normalized.includes('access token') ||
    normalized.includes('refresh token')
  ) {
    return {
      category: 'token',
      suggestedAction: 'Renove o token ou refaça o OAuth da conta.',
      message,
    }
  }

  if (
    normalized.includes('client_id') ||
    normalized.includes('client_secret') ||
    normalized.includes('variaveis ausentes') ||
    normalized.includes('nao esta pronto') ||
    normalized.includes('env')
  ) {
    return {
      category: 'configuration',
      suggestedAction: 'Revise as variáveis do conector no ambiente local.',
      message,
    }
  }

  if (
    normalized.includes('credencial') ||
    normalized.includes('scope') ||
    normalized.includes('permission') ||
    normalized.includes('permiss') ||
    normalized.includes('unauthorized') ||
    normalized.includes('forbidden')
  ) {
    return {
      category: 'credentials',
      suggestedAction: 'Revise credenciais, permissões e escopos do provedor.',
      message,
    }
  }

  if (
    normalized.includes('rate limit') ||
    normalized.includes('too many requests') ||
    normalized.includes('429') ||
    normalized.includes('limite')
  ) {
    return {
      category: 'rate_limit',
      suggestedAction: 'Aguarde a janela do provedor e tente novamente mais tarde.',
      message,
    }
  }

  if (
    normalized.includes('desconectada') ||
    normalized.includes('nao encontrada') ||
    normalized.includes('não encontrada') ||
    normalized.includes('sem sync') ||
    normalized.includes('sem access token') ||
    normalized.includes('conta manual')
  ) {
    return {
      category: 'account',
      suggestedAction: 'Revise a conta conectada, sincronize novamente ou reconecte.',
      message,
    }
  }

  if (
    normalized.includes('simulad') ||
    normalized.includes('teste de retry')
  ) {
    return {
      category: 'simulation',
      suggestedAction: 'Valide o cenário de teste ou desative a falha simulada.',
      message,
    }
  }

  if (
    normalized.includes('falha ao obter') ||
    normalized.includes('falha ao trocar') ||
    normalized.includes('graph.facebook.com') ||
    normalized.includes('linkedin') ||
    normalized.includes('meta')
  ) {
    return {
      category: 'api',
      suggestedAction: 'Verifique a resposta do provedor e repita a operação.',
      message,
    }
  }

  return {
    category: 'unknown',
    suggestedAction: 'Inspecione o erro bruto e valide a configuração operacional.',
    message,
  }
}

function isRetryableIssueCategory(category) {
  return category === 'rate_limit' || category === 'api' || category === 'unknown'
}

function getRetryDelayMs(category) {
  if (category === 'rate_limit') return 10 * 60 * 1000
  if (category === 'api') return 2 * 60 * 1000
  if (category === 'unknown') return 60 * 1000
  return 0
}

function buildRetryDecision(issue, attemptCount, maxAttempts, now) {
  const retryable = isRetryableIssueCategory(issue.category)
  const maxAttemptsReached = attemptCount >= Number(maxAttempts || 3)
  const shouldRetry = retryable && !maxAttemptsReached
  const retryDelayMs = shouldRetry ? getRetryDelayMs(issue.category) : 0
  const retryAt = shouldRetry ? new Date(now.getTime() + retryDelayMs).toISOString() : null

  return {
    retryable,
    maxAttemptsReached,
    shouldRetry,
    retryDelayMs,
    retryAt,
    nextStatus: shouldRetry ? 'pending' : 'failed',
    policyReason: shouldRetry
      ? 'Retry automático permitido por categoria.'
      : retryable
        ? 'Falha marcou estado terminal por atingir o limite de tentativas.'
        : 'Falha exige ação humana antes de novo processamento automático.',
  }
}

function buildTerminalFailureInfo(issue, attemptCount, maxAttempts) {
  const exhaustedRetries =
    isRetryableIssueCategory(issue.category) && Number(attemptCount || 0) >= Number(maxAttempts || 3)

  return {
    terminalReason: exhaustedRetries ? 'retry_exhausted' : 'manual_action',
    terminalReasonLabel: exhaustedRetries ? 'Tentativas esgotadas' : 'Ação manual',
    suggestedAction: exhaustedRetries
      ? 'Reprocesse manualmente e investigue a persistência da falha antes de liberar novo retry.'
      : issue.suggestedAction,
  }
}

async function getOpsSummary() {
  const client = await pool.connect()
  try {
    const [
      usersResult,
      postsResult,
      scheduledResult,
      dueResult,
      analyticsResult,
      publicationBreakdownResult,
      accountsResult,
      accountHealthResult,
      tokenRefreshResult,
      failedQueueStateResult,
      quarantinedDlqResult,
      accountErrorDetailsResult,
      accountDetailsResult,
      topPlatformsResult,
      recentEventsResult,
      dlqItemsResult,
      quarantinedDlqItemsResult,
    ] = await Promise.all([
      client.query('select count(*)::int as count from public.users'),
      client.query("select count(*)::int as total, count(*) filter (where status = 'published')::int as published, count(*) filter (where status = 'draft')::int as draft, count(*) filter (where status = 'scheduled')::int as scheduled from public.posts"),
      client.query("select count(*)::int as total, count(*) filter (where status = 'pending')::int as pending, count(*) filter (where status = 'processing')::int as processing, count(*) filter (where status = 'posted')::int as posted, count(*) filter (where status = 'failed')::int as failed, coalesce(sum(attempt_count), 0)::int as attempts from public.scheduled_posts"),
      client.query("select count(*)::int as count from public.scheduled_posts where status = 'pending' and schedule_time <= now() and attempt_count < max_attempts"),
      client.query('select count(*)::int as total, coalesce(sum(reach), 0)::int as reach, coalesce(sum(likes + comments + shares + saves), 0)::int as engagement from public.post_analytics'),
      client.query(`
        select
          count(*) filter (where coalesce(raw_data->>'source', '') = 'workspace-seed')::int as seed_snapshots,
          count(*) filter (where coalesce(raw_data->>'source', '') = 'ops-scheduler')::int as scheduler_snapshots,
          count(*) filter (where coalesce(raw_data->>'simulated', 'false') = 'true')::int as simulated_snapshots,
          count(*) filter (
            where coalesce(raw_data->'connectorResult'->>'delivery', '') = 'prepared-real'
          )::int as backend_ready_snapshots,
          count(*) filter (
            where coalesce(raw_data->'connectorResult'->>'delivery', '') = 'simulated'
          )::int as connector_simulated_snapshots,
          count(*) filter (
            where coalesce(raw_data->>'scheduled_post_id', '') != ''
          )::int as operational_snapshots,
          (
            select count(*)::int
            from public.scheduled_posts
            where coalesce(platform_specific_data->>'publishMode', '') = 'published'
          ) as publish_now_queue,
          (
            select count(*)::int
            from public.scheduled_posts
            where coalesce(platform_specific_data->>'publishMode', '') = 'scheduled'
          ) as scheduled_queue
        from public.post_analytics
      `),
      client.query('select count(*)::int as total from public.social_accounts'),
      client.query(`
        select
          count(*) filter (where connector_status = 'connected')::int as connected,
          count(*) filter (where connector_status = 'pending')::int as pending,
          count(*) filter (where connector_status = 'error')::int as errored,
          count(*) filter (where auth_provider != 'manual')::int as oauth,
          count(*) filter (
            where token_expires_at is not null and token_expires_at <= now()
          )::int as expired
        from public.social_accounts
      `),
      client.query(`
        select
          count(*) filter (
            where coalesce(metadata->>'lastRefreshAt', '') != ''
          )::int as total_refreshed,
          count(*) filter (
            where nullif(metadata->>'lastRefreshAt', '') is not null
              and (metadata->>'lastRefreshAt')::timestamptz >= now() - interval '24 hours'
          )::int as refreshed_last_24h,
          count(*) filter (
            where coalesce(metadata->>'lastRefreshSource', '') = 'manual'
          )::int as manual_refreshes,
          count(*) filter (
            where coalesce(metadata->>'lastRefreshSource', '') = 'sync-auto'
          )::int as auto_sync_refreshes,
          count(*) filter (
            where coalesce(metadata->>'lastRefreshSource', '') = 'publish-auto'
          )::int as auto_publish_refreshes
        from public.social_accounts
      `),
      client.query(`
        select
          id,
          last_error,
          attempt_count,
          max_attempts,
          coalesce(platform_specific_data->>'publishMode', 'scheduled') as publish_mode
        from public.scheduled_posts
        where status = 'failed'
          and coalesce(last_error, '') != ''
          and nullif(coalesce(platform_specific_data->'dlq'->>'quarantinedAt', ''), '') is null
      `),
      client.query(`
        select count(*)::int as total
        from public.scheduled_posts
        where status = 'failed'
          and nullif(coalesce(platform_specific_data->'dlq'->>'quarantinedAt', ''), '') is not null
      `),
      client.query(`
        select
          last_connector_error,
          metadata->>'lastErrorCategory' as last_error_category,
          metadata->>'lastErrorAction' as last_error_action
        from public.social_accounts
        where connector_status = 'error'
          and coalesce(last_connector_error, '') != ''
      `),
      client.query(`
        select
          id,
          platform,
          username,
          auth_provider,
          connector_status,
          external_account_id,
          token_expires_at,
          last_sync_at,
          last_connector_error,
          metadata->>'lastErrorCategory' as last_error_category,
          metadata->>'lastErrorAction' as last_error_action,
          metadata->>'lastRefreshAt' as last_refresh_at,
          metadata->>'lastRefreshMode' as last_refresh_mode,
          metadata->>'lastRefreshSource' as last_refresh_source,
          (
            select count(*)::int
            from public.social_account_assets saa
            where saa.account_id = social_accounts.id
          ) as assets_count,
          connected_at,
          updated_at
        from public.social_accounts
        order by updated_at desc
        limit 12
      `),
      client.query(`
        select
          coalesce(sa.platform, pa.platform, 'linkedin') as platform,
          count(distinct p.id)::int as posts,
          coalesce(sum(pa.reach), 0)::int as reach,
          coalesce(sum(pa.likes + pa.comments + pa.shares + pa.saves), 0)::int as engagement
        from public.posts p
        left join public.scheduled_posts sp on sp.post_id = p.id
        left join public.social_accounts sa on sa.id = sp.account_id
        left join public.post_analytics pa on pa.post_id = p.id
        group by 1
        order by engagement desc, reach desc
      `),
      client.query(`
        select
          event_type,
          platform,
          message,
          payload->>'errorCategory' as error_category,
          payload->>'suggestedAction' as suggested_action,
          payload->>'retryAt' as retry_at,
          payload->>'retryPolicyReason' as retry_policy_reason,
          created_at
        from public.publication_events
        order by created_at desc
        limit 8
      `),
      client.query(`
        select
          sp.id,
          sp.schedule_time,
          sp.attempt_count,
          sp.max_attempts,
          sp.last_attempt_at,
          sp.last_error,
          coalesce(sp.platform_specific_data->>'publishMode', 'scheduled') as publish_mode,
          coalesce(sp.platform_specific_data->>'targetAssetName', sa.username, 'Destino padrão') as target_name,
          coalesce(sa.platform, 'linkedin') as platform,
          sa.username,
          p.content
        from public.scheduled_posts sp
        left join public.social_accounts sa on sa.id = sp.account_id
        left join public.posts p on p.id = sp.post_id
        where sp.status = 'failed'
          and nullif(coalesce(sp.platform_specific_data->'dlq'->>'quarantinedAt', ''), '') is null
        order by coalesce(sp.last_attempt_at, sp.created_at) desc
        limit 6
      `),
      client.query(`
        select
          sp.id,
          sp.schedule_time,
          sp.attempt_count,
          sp.max_attempts,
          sp.last_attempt_at,
          sp.last_error,
          coalesce(sp.platform_specific_data->>'publishMode', 'scheduled') as publish_mode,
          coalesce(sp.platform_specific_data->>'targetAssetName', sa.username, 'Destino padrão') as target_name,
          coalesce(sa.platform, 'linkedin') as platform,
          sa.username,
          p.content,
          sp.platform_specific_data->'dlq'->>'quarantinedAt' as quarantined_at,
          sp.platform_specific_data->'dlq'->>'quarantineReason' as quarantine_reason
        from public.scheduled_posts sp
        left join public.social_accounts sa on sa.id = sp.account_id
        left join public.posts p on p.id = sp.post_id
        where sp.status = 'failed'
          and nullif(coalesce(sp.platform_specific_data->'dlq'->>'quarantinedAt', ''), '') is not null
        order by (sp.platform_specific_data->'dlq'->>'quarantinedAt')::timestamptz desc
        limit 5
      `),
    ])

    const failureBreakdown = [
      ...failedQueueStateResult.rows.map((row) => classifyOperationalIssue(row.last_error)),
      ...accountErrorDetailsResult.rows.map((row) =>
        row.last_error_category
          ? {
              category: row.last_error_category,
              suggestedAction: row.last_error_action || null,
              message: row.last_connector_error,
            }
          : classifyOperationalIssue(row.last_connector_error)
      ),
    ].reduce(
      (acc, item) => {
        const category = item.category || 'unknown'
        if (category === 'token') acc.token += 1
        else if (category === 'credentials') acc.credentials += 1
        else if (category === 'rate_limit') acc.rateLimit += 1
        else if (category === 'configuration') acc.configuration += 1
        else if (category === 'account') acc.account += 1
        else if (category === 'simulation') acc.simulation += 1
        else if (category === 'api') acc.api += 1
        else acc.unknown += 1
        return acc
      },
      {
        token: 0,
        credentials: 0,
        rateLimit: 0,
        configuration: 0,
        account: 0,
        simulation: 0,
        api: 0,
        unknown: 0,
      }
    )

    const dlq = failedQueueStateResult.rows.reduce(
      (acc, row) => {
        const issue = classifyOperationalIssue(row.last_error)
        const terminal = buildTerminalFailureInfo(issue, row.attempt_count, row.max_attempts)

        acc.total += 1
        if (terminal.terminalReason === 'retry_exhausted') acc.retryExhausted += 1
        else acc.manualActionRequired += 1

        if (row.publish_mode === 'published') acc.publishNow += 1
        else acc.scheduled += 1

        return acc
      },
      {
        total: 0,
        manualActionRequired: 0,
        retryExhausted: 0,
        publishNow: 0,
        scheduled: 0,
      }
    )

    const dlqItems = dlqItemsResult.rows.map((row) => {
      const issue = classifyOperationalIssue(row.last_error)
      const terminal = buildTerminalFailureInfo(issue, row.attempt_count, row.max_attempts)
      return {
        id: row.id,
        platform: row.platform,
        username: row.username,
        target_name: row.target_name,
        publish_mode: row.publish_mode,
        attempt_count: Number(row.attempt_count || 0),
        max_attempts: Number(row.max_attempts || 0),
        schedule_time: row.schedule_time,
        last_attempt_at: row.last_attempt_at,
        last_error: row.last_error,
        error_category: issue.category,
        suggested_action: terminal.suggestedAction,
        retryable: isRetryableIssueCategory(issue.category),
        terminal_reason: terminal.terminalReason,
        terminal_reason_label: terminal.terminalReasonLabel,
        content_preview: typeof row.content === 'string' ? row.content : null,
      }
    })

    const quarantinedItems = quarantinedDlqItemsResult.rows.map((row) => {
      const issue = classifyOperationalIssue(row.last_error)
      const terminal = buildTerminalFailureInfo(issue, row.attempt_count, row.max_attempts)
      return {
        id: row.id,
        platform: row.platform,
        username: row.username,
        target_name: row.target_name,
        publish_mode: row.publish_mode,
        attempt_count: Number(row.attempt_count || 0),
        max_attempts: Number(row.max_attempts || 0),
        schedule_time: row.schedule_time,
        last_attempt_at: row.last_attempt_at,
        last_error: row.last_error,
        error_category: issue.category,
        suggested_action: terminal.suggestedAction,
        terminal_reason: terminal.terminalReason,
        terminal_reason_label: terminal.terminalReasonLabel,
        content_preview: typeof row.content === 'string' ? row.content : null,
        quarantined_at: row.quarantined_at,
        quarantine_reason: row.quarantine_reason,
      }
    })

    return {
      uptime: process.uptime(),
      database: 'online',
      connectors: getConnectorCatalog(),
      scheduler: {
        autorun: schedulerAutorun,
        intervalMs: schedulerIntervalMs,
        dueNow: dueResult.rows[0]?.count || 0,
        pending: scheduledResult.rows[0]?.pending || 0,
        processing: scheduledResult.rows[0]?.processing || 0,
        posted: scheduledResult.rows[0]?.posted || 0,
        failed: scheduledResult.rows[0]?.failed || 0,
        totalAttempts: scheduledResult.rows[0]?.attempts || 0,
        lastRunAt: lastSchedulerRunAt,
        lastRun: lastSchedulerResult,
        lastError: lastSchedulerError,
      },
      publicationBreakdown: {
        seedSnapshots: publicationBreakdownResult.rows[0]?.seed_snapshots || 0,
        schedulerSnapshots: publicationBreakdownResult.rows[0]?.scheduler_snapshots || 0,
        simulatedSnapshots: publicationBreakdownResult.rows[0]?.simulated_snapshots || 0,
        backendReadySnapshots: publicationBreakdownResult.rows[0]?.backend_ready_snapshots || 0,
        connectorSimulatedSnapshots: publicationBreakdownResult.rows[0]?.connector_simulated_snapshots || 0,
        operationalSnapshots: publicationBreakdownResult.rows[0]?.operational_snapshots || 0,
        publishNowQueue: publicationBreakdownResult.rows[0]?.publish_now_queue || 0,
        scheduledQueue: publicationBreakdownResult.rows[0]?.scheduled_queue || 0,
      },
      workspace: {
        users: usersResult.rows[0]?.count || 0,
        posts: postsResult.rows[0]?.total || 0,
        publishedPosts: postsResult.rows[0]?.published || 0,
        draftPosts: postsResult.rows[0]?.draft || 0,
        scheduledPosts: postsResult.rows[0]?.scheduled || 0,
        analytics: analyticsResult.rows[0]?.total || 0,
        reach: analyticsResult.rows[0]?.reach || 0,
        engagement: analyticsResult.rows[0]?.engagement || 0,
        socialAccounts: accountsResult.rows[0]?.total || 0,
        oauthAccounts: accountHealthResult.rows[0]?.oauth || 0,
      },
      tokenRefresh: {
        totalRefreshed: tokenRefreshResult.rows[0]?.total_refreshed || 0,
        refreshedLast24h: tokenRefreshResult.rows[0]?.refreshed_last_24h || 0,
        manualRefreshes: tokenRefreshResult.rows[0]?.manual_refreshes || 0,
        autoSyncRefreshes: tokenRefreshResult.rows[0]?.auto_sync_refreshes || 0,
        autoPublishRefreshes: tokenRefreshResult.rows[0]?.auto_publish_refreshes || 0,
      },
      dlq: {
        ...dlq,
        quarantinedTotal: quarantinedDlqResult.rows[0]?.total || 0,
        recentItems: dlqItems,
        quarantinedItems,
      },
      failureBreakdown,
      accountHealth: {
        connected: accountHealthResult.rows[0]?.connected || 0,
        pending: accountHealthResult.rows[0]?.pending || 0,
        errored: accountHealthResult.rows[0]?.errored || 0,
        oauth: accountHealthResult.rows[0]?.oauth || 0,
        expired: accountHealthResult.rows[0]?.expired || 0,
      },
      accountDetails: accountDetailsResult.rows,
      platformBreakdown: topPlatformsResult.rows,
      recentEvents: recentEventsResult.rows,
      checkedAt: new Date().toISOString(),
    }
  } finally {
    client.release()
  }
}

async function upsertConnectorAccount(result) {
  const client = await pool.connect()
  try {
    const existing = await client.query(
      `
        select id
        from public.social_accounts
        where user_id = $1 and platform = $2
        limit 1
      `,
      [result.userId, result.platform]
    )

    if (existing.rows[0]?.id) {
      await client.query(
        `
          update public.social_accounts
          set username = $2,
              access_token = $3,
              refresh_token = $4,
              token_expires_at = $5,
              external_account_id = $6,
              auth_provider = $7,
              connector_status = $8,
              last_connector_error = $9,
              metadata = coalesce(metadata, '{}'::jsonb) || $10::jsonb,
              updated_at = now(),
              connected_at = now()
          where id = $1
        `,
        [
          existing.rows[0].id,
          result.account.username,
          result.account.accessToken,
          result.account.refreshToken,
          result.account.tokenExpiresAt,
          result.account.externalAccountId,
          result.authProvider,
          result.account.connectorStatus,
          result.account.lastConnectorError,
          JSON.stringify(result.account.metadata || {}),
        ]
      )
      return existing.rows[0].id
    }

    const inserted = await client.query(
      `
        insert into public.social_accounts (
          user_id, platform, username, access_token, refresh_token, token_expires_at,
          external_account_id, auth_provider, connector_status, last_connector_error, metadata
        )
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb)
        returning id
      `,
      [
        result.userId,
        result.platform,
        result.account.username,
        result.account.accessToken,
        result.account.refreshToken,
        result.account.tokenExpiresAt,
        result.account.externalAccountId,
        result.authProvider,
        result.account.connectorStatus,
        result.account.lastConnectorError,
        JSON.stringify(result.account.metadata || {}),
      ]
    )

    return inserted.rows[0]?.id
  } finally {
    client.release()
  }
}

async function getSocialAccountById(accountId) {
  const client = await pool.connect()
  try {
    const result = await client.query(
      `
        select
          id,
          user_id,
          platform,
          username,
          access_token,
          refresh_token,
          token_expires_at,
          external_account_id,
          auth_provider,
          connector_status,
          last_sync_at,
          last_connector_error,
          metadata,
          connected_at,
          updated_at
        from public.social_accounts
        where id = $1
        limit 1
      `,
      [accountId]
    )

    return result.rows[0] || null
  } finally {
    client.release()
  }
}

async function persistAccountSync(syncResult) {
  const client = await pool.connect()
  try {
    await client.query(
      `
        update public.social_accounts
        set username = $2,
            external_account_id = $3,
            connector_status = $4,
            last_sync_at = $5,
            last_connector_error = $6,
            access_token = coalesce($7, access_token),
            refresh_token = coalesce($8, refresh_token),
            token_expires_at = coalesce($9, token_expires_at),
            metadata = coalesce(metadata, '{}'::jsonb) || $10::jsonb,
            updated_at = now()
        where id = $1
      `,
      [
        syncResult.accountId,
        syncResult.profilePatch.username,
        syncResult.profilePatch.externalAccountId || null,
        syncResult.connectorStatus,
        syncResult.lastSyncAt,
        syncResult.lastConnectorError,
        syncResult.authPatch?.accessToken || null,
        syncResult.authPatch?.refreshToken || null,
        syncResult.authPatch?.tokenExpiresAt || null,
        JSON.stringify(syncResult.metadataPatch || {}),
      ]
    )
  } finally {
    client.release()
  }
}

async function persistAccountAuthUpdateTx(client, accountId, authUpdate) {
  if (!authUpdate) {
    return
  }

  await client.query(
    `
      update public.social_accounts
      set access_token = $2,
          refresh_token = $3,
          token_expires_at = $4,
          connector_status = coalesce($5, connector_status),
          last_connector_error = null,
          metadata = coalesce(metadata, '{}'::jsonb) || $6::jsonb,
          updated_at = now()
      where id = $1
    `,
    [
      accountId,
      authUpdate.accessToken || null,
      authUpdate.refreshToken || null,
      authUpdate.tokenExpiresAt || null,
      authUpdate.connectorStatus || null,
      JSON.stringify(authUpdate.metadataPatch || {}),
    ]
  )
}

async function persistAccountTokenRefresh(refreshResult) {
  const client = await pool.connect()
  try {
    await client.query(
      `
        update public.social_accounts
        set access_token = $2,
            refresh_token = $3,
            token_expires_at = $4,
            connector_status = $5,
            last_connector_error = null,
            metadata = coalesce(metadata, '{}'::jsonb) || $6::jsonb,
            updated_at = now()
        where id = $1
      `,
      [
        refreshResult.accountId,
        refreshResult.accessToken,
        refreshResult.refreshToken,
        refreshResult.tokenExpiresAt,
        refreshResult.connectorStatus,
        JSON.stringify(refreshResult.metadataPatch || {}),
      ]
    )
  } finally {
    client.release()
  }
}

async function logOperationalEvent(event) {
  const client = await pool.connect()
  try {
    await logPublicationEvent(client, event)
  } finally {
    client.release()
  }
}

async function persistAccountAssets(accountId, platform, assets) {
  const client = await pool.connect()
  try {
    await client.query('begin')
    await client.query('delete from public.social_account_assets where account_id = $1', [accountId])

    for (const asset of assets || []) {
      await client.query(
        `
          insert into public.social_account_assets (
            account_id, platform, remote_asset_id, asset_type, name, is_default, metadata, last_synced_at, updated_at
          )
          values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,now())
        `,
        [
          accountId,
          platform,
          asset.id,
          asset.type,
          asset.name,
          asset.isDefault === true,
          JSON.stringify(asset),
          new Date().toISOString(),
        ]
      )
    }

    await client.query('commit')
  } catch (error) {
    await client.query('rollback')
    throw error
  } finally {
    client.release()
  }
}

async function markAccountSyncError(accountId, issue) {
  const normalizedIssue = typeof issue === 'string' ? classifyOperationalIssue(issue) : issue
  const client = await pool.connect()
  try {
    await client.query(
      `
        update public.social_accounts
        set connector_status = 'error',
            last_connector_error = $2,
            metadata = coalesce(metadata, '{}'::jsonb) || $3::jsonb,
            updated_at = now()
        where id = $1
      `,
      [
        accountId,
        normalizedIssue.message,
        JSON.stringify({
          lastErrorCategory: normalizedIssue.category,
          lastErrorAction: normalizedIssue.suggestedAction,
          lastErrorAt: new Date().toISOString(),
        }),
      ]
    )
  } finally {
    client.release()
  }
}

async function requeueScheduledPost({ scheduledPostId, scheduledPostIds, processNow = false }) {
  const client = await pool.connect()
  const nowIso = new Date().toISOString()
  let committed = false
  const ids = Array.from(
    new Set(
      [scheduledPostId, ...(Array.isArray(scheduledPostIds) ? scheduledPostIds : [])].filter(Boolean)
    )
  )

  try {
    if (!ids.length) {
      throw new Error('Informe ao menos um scheduledPostId para reprocessar.')
    }

    await client.query('begin')
    const scheduledResult = await client.query(
      `
        select sp.id, sp.post_id, sp.account_id, sp.schedule_time, sp.status, sa.platform
        from public.scheduled_posts sp
        left join public.social_accounts sa on sa.id = sp.account_id
        where sp.id = any($1::uuid[])
        order by sp.schedule_time asc
      `,
      [ids]
    )

    const rows = scheduledResult.rows
    if (!rows.length) {
      throw new Error('Agendamento não encontrado para reprocessamento.')
    }

    await client.query(
      `
        update public.scheduled_posts
        set status = 'pending',
            attempt_count = 0,
            last_attempt_at = null,
            locked_at = null,
            processed_by = null,
            last_error = null,
            platform_specific_data = coalesce(platform_specific_data, '{}'::jsonb) - 'dlq',
            schedule_time = case when $2 then $3 else schedule_time end,
            updated_at = now()
        where id = any($1::uuid[])
      `,
      [ids, processNow, nowIso]
    )

    const postIds = Array.from(new Set(rows.map((row) => row.post_id).filter(Boolean)))
    await client.query(
      `
        update public.posts
        set status = 'scheduled',
            updated_at = now()
        where id = any($1::uuid[])
      `,
      [postIds]
    )

    for (const row of rows) {
      await logPublicationEvent(client, {
        scheduledPostId: row.id,
        postId: row.post_id,
        platform: row.platform || 'linkedin',
        eventType: 'requeued',
        message: processNow
          ? 'Item recolocado na fila para processamento imediato.'
          : 'Item recolocado na fila operacional.',
        payload: {
          previousStatus: row.status,
          processNow,
        },
      })
    }

    await client.query('commit')
    committed = true

    let schedulerResult = null
    if (processNow) {
      schedulerResult = await runScheduler({
        source: 'manual-requeue',
        scheduledPostIds: rows.map((row) => row.id),
      })
    }

    return {
      ok: true,
      scheduledPostId: rows[0]?.id || null,
      scheduledPostIds: rows.map((row) => row.id),
      requestedCount: ids.length,
      requeuedCount: rows.length,
      status: processNow
        ? (schedulerResult?.processed[0]?.status || schedulerResult?.failed[0]?.status || 'pending')
        : 'pending',
      processNow,
      message: processNow
        ? `${rows.length} item(ns) recolocado(s) na fila e enviado(s) para processamento imediato.`
        : `${rows.length} item(ns) recolocado(s) na fila operacional.`,
      schedulerResult,
    }
  } catch (error) {
    if (!committed) {
      await client.query('rollback')
    }
    throw error
  } finally {
    client.release()
  }
}

async function quarantineScheduledPost({ scheduledPostId, scheduledPostIds, reason = null }) {
  const client = await pool.connect()
  const nowIso = new Date().toISOString()
  let committed = false
  const ids = Array.from(
    new Set(
      [scheduledPostId, ...(Array.isArray(scheduledPostIds) ? scheduledPostIds : [])].filter(Boolean)
    )
  )

  try {
    if (!ids.length) {
      throw new Error('Informe ao menos um scheduledPostId para quarentenar.')
    }

    await client.query('begin')
    const scheduledResult = await client.query(
      `
        select sp.id, sp.post_id, sp.status, sa.platform
        from public.scheduled_posts sp
        left join public.social_accounts sa on sa.id = sp.account_id
        where sp.id = any($1::uuid[])
        order by sp.schedule_time asc
      `,
      [ids]
    )

    const rows = scheduledResult.rows
    if (!rows.length) {
      throw new Error('Agendamento não encontrado para quarentena.')
    }

    const invalidRow = rows.find((row) => row.status !== 'failed')
    if (invalidRow) {
      throw new Error('A quarentena só pode ser aplicada a itens terminais da DLQ.')
    }

    await client.query(
      `
        update public.scheduled_posts
        set platform_specific_data = jsonb_set(
              coalesce(platform_specific_data, '{}'::jsonb),
              '{dlq}',
              coalesce(platform_specific_data->'dlq', '{}'::jsonb) || jsonb_build_object(
                'quarantinedAt', $2::text,
                'quarantineReason', $3::text,
                'quarantineSource', 'admin'
              ),
              true
            ),
            updated_at = now()
        where id = any($1::uuid[])
      `,
      [ids, nowIso, reason]
    )

    for (const row of rows) {
      await logPublicationEvent(client, {
        scheduledPostId: row.id,
        postId: row.post_id,
        platform: row.platform || 'linkedin',
        eventType: 'quarantined',
        message: 'Item terminal movido para quarentena operacional.',
        payload: {
          quarantineReason: reason || null,
          quarantinedAt: nowIso,
          source: 'admin',
        },
      })
    }

    await client.query('commit')
    committed = true

    return {
      ok: true,
      scheduledPostId: rows[0]?.id || null,
      scheduledPostIds: rows.map((row) => row.id),
      requestedCount: ids.length,
      quarantinedCount: rows.length,
      status: 'failed',
      processNow: false,
      message: `${rows.length} item(ns) movido(s) para quarentena operacional.`,
      schedulerResult: null,
    }
  } catch (error) {
    if (!committed) {
      await client.query('rollback')
    }
    throw error
  } finally {
    client.release()
  }
}

async function runScheduler(options = {}) {
  const client = await pool.connect()
  const now = options.nowIso ? new Date(options.nowIso) : new Date()
  const source = options.source || 'manual'
  const scheduledPostId = options.scheduledPostId || null
  const scheduledPostIds = Array.isArray(options.scheduledPostIds)
    ? Array.from(new Set(options.scheduledPostIds.filter(Boolean)))
    : []
  const targetedIds = scheduledPostIds.length
    ? scheduledPostIds
    : scheduledPostId
      ? [scheduledPostId]
      : []
  const processed = []
  const failed = []

  try {
    await client.query('begin')

    const queryText = `
        select
          sp.id,
          sp.post_id,
          sp.account_id,
          sp.schedule_time,
          sp.attempt_count,
          sp.max_attempts,
          sp.platform_specific_data,
          p.content,
          p.status as post_status,
          sa.platform,
          sa.username,
          sa.access_token,
          sa.auth_provider,
          sa.connector_status,
          sa.token_expires_at,
          sa.last_connector_error,
          sa.metadata as account_metadata
        from public.scheduled_posts sp
        join public.posts p on p.id = sp.post_id
        join public.social_accounts sa on sa.id = sp.account_id
        where sp.status = 'pending'
          and sp.schedule_time <= $1
          and sp.attempt_count < sp.max_attempts
          and (sp.locked_at is null or sp.locked_at < $2)
          ${targetedIds.length ? 'and sp.id = any($3::uuid[])' : ''}
        order by sp.schedule_time asc
      `
    const queryParams = [now.toISOString(), new Date(now.getTime() - schedulerLockTimeoutMs).toISOString()]
    if (targetedIds.length) queryParams.push(targetedIds)

    const dueSchedules = await client.query(queryText, queryParams)

    for (const row of dueSchedules.rows) {
      const nextAttempt = Number(row.attempt_count || 0) + 1

      await client.query(
        `
          update public.scheduled_posts
          set status = 'processing',
              attempt_count = $2,
              last_attempt_at = $3,
              locked_at = $3,
              processed_by = $4,
              last_error = null
          where id = $1
        `,
        [row.id, nextAttempt, now.toISOString(), workerId]
      )

      await logPublicationEvent(client, {
        scheduledPostId: row.id,
        postId: row.post_id,
        platform: row.platform,
        eventType: 'processing',
        message: `Processando tentativa ${nextAttempt} via ${source}.`,
        payload: {
          workerId,
          attempt: nextAttempt,
          source,
        },
      })

      try {
        const publishResult = await publishThroughConnector(row, now)

        if (publishResult?.authUpdate) {
          await persistAccountAuthUpdateTx(client, row.account_id, publishResult.authUpdate)
          await logPublicationEvent(client, {
            scheduledPostId: row.id,
            postId: row.post_id,
            platform: row.platform,
            eventType: 'token_refreshed',
            message: 'Token renovado automaticamente antes da publicacao.',
            payload: {
              accountId: row.account_id,
              source: publishResult.authUpdate.metadataPatch?.lastRefreshSource || 'publish-auto',
              refreshMode: publishResult.authUpdate.metadataPatch?.lastRefreshMode || null,
            },
          })
        }

        await client.query(
          `
            update public.scheduled_posts
            set status = 'posted',
                posted_at = $2,
                locked_at = null,
                processed_by = $3,
                last_error = null
            where id = $1
          `,
          [row.id, now.toISOString(), workerId]
        )

        await client.query(
          `
            update public.posts
            set status = 'published', updated_at = $2
            where id = $1
          `,
          [row.post_id, now.toISOString()]
        )

        const metrics = buildAnalyticsSeed(row.platform, String(row.content || '').length)
        await client.query(
          `
            insert into public.post_analytics (
              post_id, platform, likes, comments, shares, reach, impressions, clicks, saves, engagement_rate, collected_at, raw_data
            )
            values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb)
          `,
          [
            row.post_id,
            row.platform,
            metrics.likes,
            metrics.comments,
            metrics.shares,
            metrics.reach,
            metrics.impressions,
            metrics.clicks,
            metrics.saves,
            metrics.engagement_rate,
            now.toISOString(),
            JSON.stringify({
              source: 'ops-scheduler',
              simulated: true,
              scheduled_post_id: row.id,
              connectorResult: publishResult,
            }),
          ]
        )

        await logPublicationEvent(client, {
          scheduledPostId: row.id,
          postId: row.post_id,
          platform: row.platform,
          eventType: 'posted',
          message: `Publicacao concluida via ${row.platform}.`,
          payload: {
            workerId,
            attempt: nextAttempt,
            connectorResult: publishResult,
          },
        })

        processed.push({
          scheduledPostId: row.id,
          postId: row.post_id,
          platform: row.platform,
          scheduleTime: row.schedule_time,
          attemptCount: nextAttempt,
          status: 'posted',
        })
      } catch (error) {
        const issue = classifyOperationalIssue(error)
        const message = issue.message
        const retryDecision = buildRetryDecision(issue, nextAttempt, row.max_attempts, now)
        const nextStatus = retryDecision.nextStatus

        await client.query(
          `
            update public.scheduled_posts
            set status = $2,
                locked_at = null,
                processed_by = $3,
                last_error = $4,
                schedule_time = coalesce($5, schedule_time)
            where id = $1
          `,
          [row.id, nextStatus, workerId, message, retryDecision.retryAt]
        )

        await logPublicationEvent(client, {
          scheduledPostId: row.id,
          postId: row.post_id,
          platform: row.platform,
          eventType: retryDecision.shouldRetry ? 'retry' : 'failed',
          message,
          payload: {
            workerId,
            attempt: nextAttempt,
            maxAttempts: row.max_attempts,
            source,
            errorCategory: issue.category,
            suggestedAction: issue.suggestedAction,
            retryable: retryDecision.retryable,
            retryAt: retryDecision.retryAt,
            retryDelayMs: retryDecision.retryDelayMs,
            retryPolicyReason: retryDecision.policyReason,
          },
        })

        failed.push({
          scheduledPostId: row.id,
          postId: row.post_id,
          platform: row.platform,
          scheduleTime: row.schedule_time,
          attemptCount: nextAttempt,
          status: nextStatus,
          error: message,
          errorCategory: issue.category,
          suggestedAction: issue.suggestedAction,
          retryable: retryDecision.retryable,
          nextRetryAt: retryDecision.retryAt,
          retryPolicyReason: retryDecision.policyReason,
        })
      }
    }

    await client.query('commit')
    const result = {
      processedCount: processed.length,
      processed,
      failedCount: failed.length,
      failed,
      executedAt: now.toISOString(),
      source,
      scheduledPostId,
      scheduledPostIds: targetedIds,
    }
    lastSchedulerRunAt = now.toISOString()
    lastSchedulerResult = result
    lastSchedulerError = null
    return result
  } catch (error) {
    await client.query('rollback')
    lastSchedulerRunAt = now.toISOString()
    lastSchedulerError = error instanceof Error ? error.message : 'Erro desconhecido no scheduler.'
    throw error
  } finally {
    client.release()
  }
}

async function logPublicationEvent(client, event) {
  await client.query(
    `
      insert into public.publication_events (
        scheduled_post_id, post_id, platform, event_type, message, payload
      )
      values ($1,$2,$3,$4,$5,$6::jsonb)
    `,
    [
      event.scheduledPostId,
      event.postId,
      event.platform,
      event.eventType,
      event.message || null,
      JSON.stringify(event.payload || {}),
    ]
  )
}

async function publishThroughConnector(row, now) {
  return publishUsingConnector(row, now)
}

function buildAnalyticsSeed(platform, contentLength) {
  const baseReach = platform === 'linkedin' ? 1700 : platform === 'instagram' ? 2400 : 1100
  const reach = baseReach + Math.max(0, contentLength * 3)
  const likes = Math.round(reach * 0.042)
  const comments = Math.max(3, Math.round(likes * 0.14))
  const shares = Math.max(2, Math.round(likes * 0.08))
  const saves = Math.max(1, Math.round(likes * 0.12))
  const clicks = Math.max(1, Math.round(reach * 0.014))
  const impressions = Math.round(reach * 1.31)
  const engagementRate = Number((((likes + comments + shares + saves) / reach) * 100).toFixed(2))

  return {
    likes,
    comments,
    shares,
    reach,
    impressions,
    clicks,
    saves,
    engagement_rate: engagementRate,
  }
}

function startSchedulerLoop() {
  if (!schedulerAutorun) {
    console.log('[ops-server] scheduler autorun disabled')
    return
  }

  const tick = async () => {
    try {
      await runScheduler({ source: 'autorun' })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro desconhecido no loop automático.'
      lastSchedulerError = message
      console.error(`[ops-server] scheduler autorun error: ${message}`)
    }
  }

  console.log(`[ops-server] scheduler autorun enabled every ${schedulerIntervalMs}ms`)
  tick()
  schedulerTimer = setInterval(tick, schedulerIntervalMs)
}

const server = http.createServer(async (req, res) => {
  if (!req.url) {
    sendJson(res, 404, { error: 'Not found' })
    return
  }

  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {})
    return
  }

  const { pathname } = parseUrl(req.url, true)

  try {
    if (req.method === 'GET' && pathname === '/health') {
      const summary = await getOpsSummary()
      sendJson(res, 200, { ok: true, summary })
      return
    }

    if (req.method === 'GET' && pathname === '/api/ops/summary') {
      const summary = await getOpsSummary()
      sendJson(res, 200, summary)
      return
    }

    if (req.method === 'GET' && pathname === '/api/connectors') {
      sendJson(res, 200, { connectors: getConnectorCatalog() })
      return
    }

    if (req.method === 'POST' && pathname === '/api/connectors/start') {
      const payload = await readJsonBody(req).catch(() => ({}))
      const result = startConnectorAuth({
        platform: payload?.platform,
        userId: payload?.userId,
        origin: payload?.origin || `http://127.0.0.1:${port}`,
      })
      sendJson(res, 200, result)
      return
    }

    if (req.method === 'POST' && pathname === '/api/connectors/test') {
      const payload = await readJsonBody(req).catch(() => ({}))
      if (!payload?.platform) {
        sendJson(res, 400, { error: 'Informe a plataforma para testar o conector.' })
        return
      }
      const result = await testConnector(payload.platform)
      sendJson(res, 200, result)
      return
    }

    if (req.method === 'POST' && pathname === '/api/connectors/sync') {
      const payload = await readJsonBody(req).catch(() => ({}))
      if (!payload?.accountId) {
        sendJson(res, 400, { error: 'Informe o accountId para sincronizar.' })
        return
      }

      const account = await getSocialAccountById(payload.accountId)
      if (!account) {
        sendJson(res, 404, { error: 'Conta social nao encontrada.' })
        return
      }

      try {
        const syncResult = await syncConnectedAccount({ account })
        await persistAccountSync(syncResult)
        await persistAccountAssets(account.id, account.platform, syncResult.summary.assets || [])
        if (syncResult.authPatch) {
          await logOperationalEvent({
            scheduledPostId: null,
            postId: null,
            platform: account.platform,
            eventType: 'token_refreshed',
            message: 'Token renovado automaticamente antes da sincronizacao.',
            payload: {
              accountId: account.id,
              source: syncResult.authPatch.metadataPatch?.lastRefreshSource || 'sync-auto',
              refreshMode: syncResult.authPatch.metadataPatch?.lastRefreshMode || null,
            },
          })
        }
        sendJson(res, 200, syncResult)
      } catch (error) {
        const issue = classifyOperationalIssue(error)
        await markAccountSyncError(payload.accountId, issue)
        sendJson(res, 500, {
          error: issue.message,
          errorCategory: issue.category,
          suggestedAction: issue.suggestedAction,
        })
      }
      return
    }

    if (req.method === 'POST' && pathname === '/api/connectors/refresh-token') {
      const payload = await readJsonBody(req).catch(() => ({}))
      if (!payload?.accountId) {
        sendJson(res, 400, { error: 'Informe o accountId para renovar o token.' })
        return
      }

      const account = await getSocialAccountById(payload.accountId)
      if (!account) {
        sendJson(res, 404, { error: 'Conta social nao encontrada.' })
        return
      }

      try {
        const refreshResult = await refreshConnectedAccountToken({ account, source: 'manual' })
        await persistAccountTokenRefresh(refreshResult)
        await logOperationalEvent({
          scheduledPostId: null,
          postId: null,
          platform: account.platform,
          eventType: 'token_refreshed',
          message: 'Token renovado manualmente pela operacao.',
          payload: {
            accountId: account.id,
            source: refreshResult.metadataPatch?.lastRefreshSource || 'manual',
            refreshMode: refreshResult.metadataPatch?.lastRefreshMode || null,
          },
        })
        sendJson(res, 200, refreshResult)
      } catch (error) {
        const issue = classifyOperationalIssue(error)
        await markAccountSyncError(payload.accountId, issue)
        sendJson(res, 500, {
          error: issue.message,
          errorCategory: issue.category,
          suggestedAction: issue.suggestedAction,
        })
      }
      return
    }

    if (req.method === 'GET' && pathname?.startsWith('/api/connectors/callback/')) {
      const platform = pathname.split('/').pop()
      const { query } = parseUrl(req.url, true)
      const result = await handleConnectorCallback({
        platform,
        query,
        origin: `http://127.0.0.1:${port}`,
      })
      const socialAccountId = await upsertConnectorAccount(result)
      sendHtml(
        res,
        200,
        `
          <html>
            <head><title>Conector conectado</title></head>
            <body style="font-family: Arial, sans-serif; padding: 32px; background: #020617; color: #e2e8f0;">
              <h1 style="margin-bottom: 12px;">Conector conectado com sucesso</h1>
              <p>Plataforma: <strong>${result.platform}</strong></p>
              <p>Conta local: <strong>${socialAccountId}</strong></p>
              <p>Voce pode fechar esta janela e voltar ao AutoCreate AI.</p>
            </body>
          </html>
        `
      )
      return
    }

    if (req.method === 'POST' && pathname === '/api/scheduler/run') {
      const payload = await readJsonBody(req).catch(() => ({}))
      const result = await runScheduler({
        nowIso: payload?.nowIso,
        source: payload?.source || 'manual',
        scheduledPostId: payload?.scheduledPostId || null,
        scheduledPostIds: Array.isArray(payload?.scheduledPostIds) ? payload.scheduledPostIds : [],
      })
      sendJson(res, 200, result)
      return
    }

    if (req.method === 'POST' && pathname === '/api/scheduler/requeue') {
      const payload = await readJsonBody(req).catch(() => ({}))
      if (!payload?.scheduledPostId && !(Array.isArray(payload?.scheduledPostIds) && payload.scheduledPostIds.length)) {
        sendJson(res, 400, { error: 'Informe ao menos um scheduledPostId para reprocessar.' })
        return
      }

      try {
        const result = await requeueScheduledPost({
          scheduledPostId: payload.scheduledPostId,
          scheduledPostIds: payload.scheduledPostIds,
          processNow: payload.processNow !== false,
        })
        sendJson(res, 200, result)
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Falha ao reprocessar o item da fila.'
        sendJson(res, /não encontrado/i.test(message) ? 404 : 500, { error: message })
      }
      return
    }

    if (req.method === 'POST' && pathname === '/api/scheduler/quarantine') {
      const payload = await readJsonBody(req).catch(() => ({}))
      if (!payload?.scheduledPostId && !(Array.isArray(payload?.scheduledPostIds) && payload.scheduledPostIds.length)) {
        sendJson(res, 400, { error: 'Informe ao menos um scheduledPostId para quarentenar.' })
        return
      }

      try {
        const result = await quarantineScheduledPost({
          scheduledPostId: payload.scheduledPostId,
          scheduledPostIds: payload.scheduledPostIds,
          reason: typeof payload.reason === 'string' ? payload.reason : null,
        })
        sendJson(res, 200, result)
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Falha ao mover o item para quarentena.'
        sendJson(res, /não encontrado/i.test(message) ? 404 : 500, { error: message })
      }
      return
    }

    sendJson(res, 404, { error: 'Endpoint nao encontrado.' })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro interno no servidor operacional.'
    sendJson(res, 500, { error: message })
  }
})

server.listen(port, '0.0.0.0', () => {
  console.log(`[ops-server] online on http://0.0.0.0:${port}`)
  console.log(`[ops-server] database: ${databaseUrl}`)
  console.log(`[ops-server] worker: ${workerId}`)
  startSchedulerLoop()
})

const shutdown = async () => {
  if (schedulerTimer) {
    clearInterval(schedulerTimer)
  }
  await pool.end().catch(() => {})
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
