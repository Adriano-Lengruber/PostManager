import crypto from 'node:crypto'

const connectorDefinitions = {
  linkedin: {
    platform: 'linkedin',
    name: 'LinkedIn',
    requiredEnv: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
    capabilities: ['text_post', 'image_post', 'company_page'],
    description: 'Preparado para publicacao de posts via backend com caminho futuro para OAuth e publish API.',
    authProvider: 'oauth-linkedin',
  },
  instagram: {
    platform: 'instagram',
    name: 'Instagram',
    requiredEnv: ['META_APP_ID', 'META_APP_SECRET'],
    capabilities: ['image_post', 'business_profile', 'insights'],
    description: 'Opera via stack Meta. Hoje usa simulacao controlada e ja expõe readiness para migrar a API real.',
    authProvider: 'oauth-meta',
  },
  facebook: {
    platform: 'facebook',
    name: 'Facebook',
    requiredEnv: ['META_APP_ID', 'META_APP_SECRET'],
    capabilities: ['page_post', 'image_post', 'insights'],
    description: 'Conector backend para paginas do Facebook com fluxo preparado para evoluir para Graph API.',
    authProvider: 'oauth-meta',
  },
}

const oauthStates = new Map()

export function getConnectorCatalog(env = process.env) {
  return Object.values(connectorDefinitions).map((definition) => {
    const missing = definition.requiredEnv.filter((key) => !env[key])
    const ready = missing.length === 0

    return {
      platform: definition.platform,
      name: definition.name,
      mode: ready ? 'env-ready' : 'simulated',
      ready,
      missingEnv: missing,
      capabilities: definition.capabilities,
      description: definition.description,
      authProvider: definition.authProvider,
    }
  })
}

export function getConnectorForPlatform(platform, env = process.env) {
  const definition = connectorDefinitions[platform]
  if (!definition) {
    throw new Error(`Conector nao suportado para a plataforma: ${platform}`)
  }

  const missingEnv = definition.requiredEnv.filter((key) => !env[key])
  const ready = missingEnv.length === 0

  return {
    ...definition,
    mode: ready ? 'env-ready' : 'simulated',
    ready,
    missingEnv,
  }
}

export async function testConnector(platform, env = process.env) {
  const connector = getConnectorForPlatform(platform, env)

  return {
    platform,
    ok: true,
    mode: connector.mode,
    ready: connector.ready,
    message: connector.ready
      ? `${connector.name} pronto para evoluir para o backend real.`
      : `${connector.name} operando em modo simulado. Variaveis ausentes: ${connector.missingEnv.join(', ') || 'nenhuma'}`,
    checkedAt: new Date().toISOString(),
  }
}

export function startConnectorAuth({ platform, userId, env = process.env, origin = 'http://127.0.0.1:8787' }) {
  const connector = getConnectorForPlatform(platform, env)

  if (!userId) {
    throw new Error('Informe o userId para iniciar a conexão do conector.')
  }

  if (!connector.ready) {
    return {
      platform,
      ok: false,
      requiresSetup: true,
      mode: connector.mode,
      missingEnv: connector.missingEnv,
      message: `${connector.name} ainda nao esta pronto para OAuth real.`,
    }
  }

  const state = crypto.randomUUID()
  const redirectUri = buildRedirectUri(platform, origin)
  oauthStates.set(state, {
    userId,
    platform,
    createdAt: Date.now(),
    redirectUri,
  })

  return {
    platform,
    ok: true,
    mode: connector.mode,
    authUrl: buildAuthUrl(platform, state, redirectUri, env),
    state,
    redirectUri,
    message: `Fluxo OAuth de ${connector.name} inicializado.`,
  }
}

export async function handleConnectorCallback({ platform, query, env = process.env, origin = 'http://127.0.0.1:8787' }) {
  const stateEntry = oauthStates.get(query.state)
  if (!stateEntry) {
    throw new Error('State OAuth invalido ou expirado.')
  }

  if (stateEntry.platform !== platform) {
    throw new Error('State OAuth nao corresponde a plataforma recebida.')
  }

  oauthStates.delete(query.state)

  const redirectUri = stateEntry.redirectUri || buildRedirectUri(platform, origin)
  const tokenData = await exchangeCodeForToken({ platform, code: query.code, redirectUri, env })
  const profile = await fetchRemoteProfile({ platform, accessToken: tokenData.accessToken, env })

  return {
    userId: stateEntry.userId,
    platform,
    authProvider: connectorDefinitions[platform].authProvider,
    account: {
      username: profile.username,
      externalAccountId: profile.externalAccountId,
      accessToken: tokenData.accessToken,
      refreshToken: tokenData.refreshToken || null,
      tokenExpiresAt: tokenData.expiresIn
        ? new Date(Date.now() + tokenData.expiresIn * 1000).toISOString()
        : null,
      metadata: {
        displayName: profile.displayName,
        connectorMode: 'oauth',
        connected: true,
        originPlatform: platform,
      },
      connectorStatus: 'connected',
      lastConnectorError: null,
    },
  }
}

export async function publishUsingConnector(row, now, env = process.env) {
  const connector = getConnectorForPlatform(row.platform, env)
  let effectiveAccount = { ...row }
  let tokenExpiresAt = effectiveAccount.token_expires_at ? new Date(effectiveAccount.token_expires_at) : null
  let authUpdate = null

  if ((effectiveAccount.account_metadata || {}).connected === false) {
    throw new Error('Conta marcada como desconectada.')
  }

  if (effectiveAccount.connector_status === 'error') {
    throw new Error(effectiveAccount.last_connector_error || 'Conta marcada com erro operacional.')
  }

  if (tokenExpiresAt && tokenExpiresAt.getTime() <= now.getTime()) {
    const refreshResult = await refreshConnectedAccountToken({ account: effectiveAccount, env, source: 'publish-auto' })
    authUpdate = buildAuthUpdateFromRefresh(refreshResult)
    effectiveAccount = {
      ...effectiveAccount,
      access_token: refreshResult.accessToken,
      refresh_token: refreshResult.refreshToken,
      token_expires_at: refreshResult.tokenExpiresAt,
      connector_status: refreshResult.connectorStatus,
      last_connector_error: null,
    }
    tokenExpiresAt = effectiveAccount.token_expires_at ? new Date(effectiveAccount.token_expires_at) : null
  }

  if (effectiveAccount.auth_provider !== 'manual' && !effectiveAccount.access_token) {
    throw new Error('Conta OAuth sem access token valido.')
  }

  if ((effectiveAccount.platform_specific_data || {}).simulateFailure === true) {
    throw new Error('Falha simulada para testes de retry.')
  }

  const externalBase = `${effectiveAccount.platform.slice(0, 2)}_${effectiveAccount.post_id.slice(0, 8)}_${now.getTime()}`

  if (connector.mode === 'env-ready') {
    return {
      provider: `${effectiveAccount.platform}-backend-ready`,
      connectorMode: connector.mode,
      externalId: externalBase,
      username: effectiveAccount.username,
      targetAssetId: effectiveAccount.platform_specific_data?.targetAssetId || null,
      targetAssetRemoteId: effectiveAccount.platform_specific_data?.targetAssetRemoteId || null,
      targetAssetName: effectiveAccount.platform_specific_data?.targetAssetName || null,
      delivery: 'prepared-real',
      authUpdate,
    }
  }

  return {
    provider: `${effectiveAccount.platform}-simulated`,
    connectorMode: 'simulated',
    externalId: externalBase,
    username: effectiveAccount.username,
    targetAssetId: effectiveAccount.platform_specific_data?.targetAssetId || null,
    targetAssetRemoteId: effectiveAccount.platform_specific_data?.targetAssetRemoteId || null,
    targetAssetName: effectiveAccount.platform_specific_data?.targetAssetName || null,
    delivery: 'simulated',
    authUpdate,
  }
}

export async function syncConnectedAccount({ account, env = process.env }) {
  const connector = getConnectorForPlatform(account.platform, env)
  const nowIso = new Date().toISOString()
  let effectiveAccount = { ...account }
  let authUpdate = null

  if (account.auth_provider === 'manual') {
    const manualAssetType =
      account.platform === 'linkedin'
        ? 'member'
        : account.platform === 'instagram'
          ? 'instagram_business'
          : 'facebook_page'

    return {
      ok: true,
      platform: account.platform,
      accountId: account.id,
      connectorStatus: connector.mode,
      syncMode: 'manual',
      lastSyncAt: nowIso,
      lastConnectorError: null,
      metadataPatch: {
        syncMode: 'manual',
        health: 'manual-local',
        capabilities: connector.capabilities,
      },
      profilePatch: {
        username: account.username,
      },
      summary: {
        remoteProfile: null,
        assets: [
          {
            id: account.external_account_id || `${account.platform}-manual-default`,
            type: manualAssetType,
            name: account.username,
            isDefault: true,
          },
        ],
      },
      message: `${connector.name} sincronizado em modo manual/local.`,
    }
  }

  if (!effectiveAccount.access_token) {
    throw new Error('Conta OAuth sem access token para sincronizacao.')
  }

  if (effectiveAccount.token_expires_at && new Date(effectiveAccount.token_expires_at).getTime() <= Date.now()) {
    const refreshResult = await refreshConnectedAccountToken({ account: effectiveAccount, env, source: 'sync-auto' })
    authUpdate = buildAuthUpdateFromRefresh(refreshResult)
    effectiveAccount = {
      ...effectiveAccount,
      access_token: refreshResult.accessToken,
      refresh_token: refreshResult.refreshToken,
      token_expires_at: refreshResult.tokenExpiresAt,
      connector_status: refreshResult.connectorStatus,
      last_connector_error: null,
    }
  }

  const profile = await fetchRemoteProfile({
    platform: effectiveAccount.platform,
    accessToken: effectiveAccount.access_token,
  })

  const assets = await fetchRemoteAssets({
    platform: effectiveAccount.platform,
    accessToken: effectiveAccount.access_token,
  })

  return {
    ok: true,
    platform: account.platform,
    accountId: account.id,
    connectorStatus: 'connected',
    syncMode: connector.mode === 'env-ready' ? 'remote' : 'simulated',
    lastSyncAt: nowIso,
    lastConnectorError: null,
    metadataPatch: {
      displayName: profile.displayName,
      remoteProfile: profile,
      assets,
      syncMode: connector.mode === 'env-ready' ? 'remote' : 'simulated',
      capabilities: connector.capabilities,
      connected: true,
      ...(authUpdate ? authUpdate.metadataPatch : {}),
    },
    profilePatch: {
      username: profile.username,
      externalAccountId: profile.externalAccountId,
    },
    authPatch: authUpdate,
    summary: {
      remoteProfile: profile,
      assets,
    },
    message: `${connector.name} sincronizado com sucesso.`,
  }
}

export async function refreshConnectedAccountToken({ account, env = process.env, source = 'manual' }) {
  if (!account) {
    throw new Error('Conta ausente para renovacao de token.')
  }

  if (account.auth_provider === 'manual') {
    throw new Error('Conta manual nao suporta renovacao automatica de token.')
  }

  const connector = getConnectorForPlatform(account.platform, env)
  if (!connector.ready) {
    throw new Error(`${connector.name} ainda nao esta pronto para refresh real de token.`)
  }

  const tokenData = await refreshAccessTokenForPlatform({
    platform: account.platform,
    accessToken: account.access_token,
    refreshToken: account.refresh_token,
    env,
  })

  return {
    ok: true,
    platform: account.platform,
    accountId: account.id,
    connectorStatus: 'connected',
    accessToken: tokenData.accessToken,
    refreshToken: tokenData.refreshToken ?? account.refresh_token ?? null,
    tokenExpiresAt: tokenData.expiresIn
      ? new Date(Date.now() + tokenData.expiresIn * 1000).toISOString()
      : account.token_expires_at || null,
    metadataPatch: {
      connected: true,
      lastRefreshAt: new Date().toISOString(),
      lastRefreshMode: connector.authProvider,
      lastRefreshSource: source,
    },
    message: `${connector.name} renovou o token com sucesso.`,
  }
}

function buildAuthUpdateFromRefresh(refreshResult) {
  if (!refreshResult) {
    return null
  }

  return {
    accessToken: refreshResult.accessToken,
    refreshToken: refreshResult.refreshToken,
    tokenExpiresAt: refreshResult.tokenExpiresAt,
    connectorStatus: refreshResult.connectorStatus,
    metadataPatch: refreshResult.metadataPatch || {},
  }
}

function buildRedirectUri(platform, origin) {
  return `${origin}/api/connectors/callback/${platform}`
}

function buildAuthUrl(platform, state, redirectUri, env) {
  if (platform === 'linkedin') {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: env.LINKEDIN_CLIENT_ID,
      redirect_uri: redirectUri,
      state,
      scope: 'openid profile email w_member_social',
    })
    return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`
  }

  const scope =
    platform === 'instagram'
      ? 'instagram_basic,instagram_content_publish,pages_show_list,business_management,instagram_manage_insights'
      : 'pages_show_list,pages_manage_posts,pages_read_engagement'

  const params = new URLSearchParams({
    client_id: env.META_APP_ID,
    redirect_uri: redirectUri,
    state,
    response_type: 'code',
    scope,
  })

  return `https://www.facebook.com/v22.0/dialog/oauth?${params.toString()}`
}

async function exchangeCodeForToken({ platform, code, redirectUri, env }) {
  if (!code) {
    throw new Error('Code OAuth ausente no callback.')
  }

  if (platform === 'linkedin') {
    const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: env.LINKEDIN_CLIENT_ID,
        client_secret: env.LINKEDIN_CLIENT_SECRET,
        redirect_uri: redirectUri,
      }),
    })

    if (!response.ok) {
      throw new Error('Falha ao trocar code por token no LinkedIn.')
    }

    const data = await response.json()
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || null,
      expiresIn: data.expires_in,
    }
  }

  const tokenUrl = new URL('https://graph.facebook.com/v22.0/oauth/access_token')
  tokenUrl.searchParams.set('client_id', env.META_APP_ID)
  tokenUrl.searchParams.set('client_secret', env.META_APP_SECRET)
  tokenUrl.searchParams.set('redirect_uri', redirectUri)
  tokenUrl.searchParams.set('code', code)

  const response = await fetch(tokenUrl)
  if (!response.ok) {
    throw new Error('Falha ao trocar code por token na Meta.')
  }

  const data = await response.json()
  return {
    accessToken: data.access_token,
    refreshToken: null,
    expiresIn: data.expires_in,
  }
}

async function refreshAccessTokenForPlatform({ platform, accessToken, refreshToken, env }) {
  if (platform === 'linkedin') {
    if (!refreshToken) {
      throw new Error('LinkedIn nao retornou refresh token para esta conta. Refaça o OAuth.')
    }

    const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: env.LINKEDIN_CLIENT_ID,
        client_secret: env.LINKEDIN_CLIENT_SECRET,
      }),
    })

    if (!response.ok) {
      throw new Error('Falha ao renovar o token do LinkedIn. Refaça o OAuth.')
    }

    const data = await response.json()
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || refreshToken,
      expiresIn: data.expires_in,
    }
  }

  if (!accessToken) {
    throw new Error('Conta Meta sem access token para renovacao.')
  }

  const tokenUrl = new URL('https://graph.facebook.com/v22.0/oauth/access_token')
  tokenUrl.searchParams.set('grant_type', 'fb_exchange_token')
  tokenUrl.searchParams.set('client_id', env.META_APP_ID)
  tokenUrl.searchParams.set('client_secret', env.META_APP_SECRET)
  tokenUrl.searchParams.set('fb_exchange_token', accessToken)

  const response = await fetch(tokenUrl)
  if (!response.ok) {
    throw new Error('Falha ao renovar o token da Meta. Refaça o OAuth.')
  }

  const data = await response.json()
  return {
    accessToken: data.access_token,
    refreshToken: refreshToken || null,
    expiresIn: data.expires_in,
  }
}

async function fetchRemoteProfile({ platform, accessToken }) {
  if (platform === 'linkedin') {
    const response = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })

    if (!response.ok) {
      throw new Error('Falha ao obter perfil do LinkedIn.')
    }

    const data = await response.json()
    return {
      username: data.name || data.localizedFirstName || 'linkedin-account',
      displayName: data.name || 'LinkedIn Account',
      externalAccountId: data.sub || data.id || crypto.randomUUID(),
    }
  }

  const response = await fetch(`https://graph.facebook.com/me?fields=id,name&access_token=${encodeURIComponent(accessToken)}`)
  if (!response.ok) {
    throw new Error('Falha ao obter perfil da Meta.')
  }

  const data = await response.json()
  return {
    username: data.name || `${platform}-account`,
    displayName: data.name || 'Meta Account',
    externalAccountId: data.id || crypto.randomUUID(),
  }
}

async function fetchRemoteAssets({ platform, accessToken }) {
  if (platform === 'linkedin') {
    return [
      {
        id: 'linkedin-primary',
        type: 'member',
        name: 'Perfil principal do LinkedIn',
        isDefault: true,
      },
    ]
  }

  const response = await fetch(`https://graph.facebook.com/me/accounts?access_token=${encodeURIComponent(accessToken)}`)
  if (!response.ok) {
    return []
  }

  const data = await response.json()
  return Array.isArray(data.data)
    ? data.data.slice(0, 5).map((item) => ({
        id: item.id,
        type: platform === 'instagram' ? 'instagram_business' : 'facebook_page',
        name: item.name,
        isDefault: false,
      }))
    : []
}
