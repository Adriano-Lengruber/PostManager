import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, PostAnalytics, ScheduledPost, SocialAccount, SocialAccountAsset } from '@/lib/supabase'
import type { Post, User } from '@/types'

type Client = SupabaseClient<Database>
type Platform = 'linkedin' | 'instagram' | 'facebook'

export interface WorkspaceSnapshot {
  profile: User | null
  posts: Post[]
  scheduledPosts: (ScheduledPost & { account?: SocialAccount | null; post?: Post | null })[]
  socialAccounts: SocialAccount[]
  socialAccountAssets: SocialAccountAsset[]
  analytics: PostAnalytics[]
}

export interface CreatePostInput {
  userId: string
  content: string
  imageUrl?: string | null
  hashtags?: string[]
  platform: Platform
  mode: 'draft' | 'published' | 'scheduled'
  scheduleTime?: string
  accountId?: string
  assetId?: string
}

export interface UpsertSocialAccountInput {
  userId: string
  platform: Platform
  username: string
  accessToken?: string
  metadata?: Record<string, unknown>
}

const starterPosts = [
  {
    platform: 'linkedin' as Platform,
    content:
      'IA local nao e so economia. Ela muda a forma como testamos, iteramos e protegemos os dados do nosso processo de conteudo. Hoje estamos consolidando um studio local-first para escrever, agendar e medir melhor.',
    status: 'published' as const,
    hashtags: ['#IALocal', '#Conteudo', '#Produtividade'],
    analytics: { likes: 138, comments: 24, shares: 13, reach: 3240, impressions: 4210, clicks: 47, saves: 16, engagement_rate: 5.4 },
  },
  {
    platform: 'instagram' as Platform,
    content:
      '3 motivos para testar modelos locais no marketing:\n1. Mais privacidade\n2. Custo previsivel\n3. Mais liberdade para experimentar\n\nVoce usaria um setup assim no dia a dia?',
    status: 'scheduled' as const,
    hashtags: ['#MarketingIA', '#Ollama', '#CriacaoDeConteudo'],
    analytics: { likes: 92, comments: 12, shares: 9, reach: 2010, impressions: 2680, clicks: 18, saves: 23, engagement_rate: 6.8 },
  },
  {
    platform: 'facebook' as Platform,
    content:
      'Estamos redesenhando nosso fluxo de criacao para que qualquer pessoa consiga sair do download do modelo ate a publicacao com metricas claras. Menos misterio, mais operacao.',
    status: 'draft' as const,
    hashtags: ['#StudioLocal', '#IAAplicada', '#SocialMedia'],
    analytics: { likes: 48, comments: 7, shares: 5, reach: 1180, impressions: 1640, clicks: 11, saves: 4, engagement_rate: 4.5 },
  },
]

export async function ensureWorkspaceSeeded(client: Client, profile: User) {
  const db = client as any

  const { count, error } = await db
    .from('posts')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', profile.id)

  if (error) throw error
  if ((count || 0) > 0) return

  const { data: accounts, error: accountError } = await db
    .from('social_accounts')
    .insert([
      {
        user_id: profile.id,
        platform: 'linkedin',
        username: profile.email.split('@')[0],
        access_token: 'local-demo-linkedin',
        auth_provider: 'manual',
        connector_status: 'simulated',
        metadata: { mode: 'manual-local', connected: true },
      },
      {
        user_id: profile.id,
        platform: 'instagram',
        username: `${profile.email.split('@')[0]}.studio`,
        access_token: 'local-demo-instagram',
        auth_provider: 'manual',
        connector_status: 'simulated',
        metadata: { mode: 'manual-local', connected: true },
      },
      {
        user_id: profile.id,
        platform: 'facebook',
        username: `${profile.name} Page`,
        access_token: 'local-demo-facebook',
        auth_provider: 'manual',
        connector_status: 'simulated',
        metadata: { mode: 'manual-local', connected: false },
      },
    ])
    .select('*')

  if (accountError) throw accountError
  if (!accounts?.length) return

  const accountMap = new Map(accounts.map((account) => [account.platform, account]))

  const seedAssets = accounts.flatMap((account) => {
    const assetType =
      account.platform === 'linkedin'
        ? 'member'
        : account.platform === 'instagram'
          ? 'instagram_business'
          : 'facebook_page'

    return [
      {
        account_id: account.id,
        platform: account.platform,
        remote_asset_id: `${account.platform}-default`,
        asset_type: assetType,
        name: account.username,
        is_default: true,
        metadata: { source: 'workspace-seed', connected: true },
      },
    ]
  })

  const { error: assetsError } = await db.from('social_account_assets').insert(seedAssets)
  if (assetsError) throw assetsError

  const insertedPosts: Post[] = []
  for (const starter of starterPosts) {
    const { data: post, error: postError } = await db
      .from('posts')
      .insert({
        user_id: profile.id,
        content: starter.content,
        image_url: null,
        hashtags: starter.hashtags,
        status: starter.status,
      })
      .select('*')
      .single()

    if (postError) throw postError
    if (!post) throw new Error('Falha ao criar post inicial.')
    insertedPosts.push(post as Post)

    const { error: analyticsError } = await db
      .from('post_analytics')
      .insert({
        post_id: post.id,
        platform: starter.platform,
        ...starter.analytics,
        raw_data: { source: 'workspace-seed' },
      })

    if (analyticsError) throw analyticsError

    if (starter.status === 'scheduled') {
      const account = accountMap.get(starter.platform) as SocialAccount | undefined
      if (account) {
        const scheduleDate = new Date()
        scheduleDate.setDate(scheduleDate.getDate() + 1)
        scheduleDate.setHours(10, 0, 0, 0)

        const { data: scheduledItem, error: scheduleError } = await db
          .from('scheduled_posts')
          .insert({
            post_id: post.id,
            account_id: account.id,
            schedule_time: scheduleDate.toISOString(),
            status: 'pending',
            platform_specific_data: { seeded: true },
          })
          .select('id')
          .single()

        if (scheduleError) throw scheduleError

        const { error: eventError } = await db.from('publication_events').insert({
          scheduled_post_id: scheduledItem.id,
          post_id: post.id,
          platform: starter.platform,
          event_type: 'queued',
          message: 'Agendamento inicial criado no seed do workspace.',
          payload: { source: 'workspace-seed' },
        })

        if (eventError) throw eventError
      }
    }
  }

  await db
    .from('users')
    .update({ posts_count: insertedPosts.length, updated_at: new Date().toISOString() })
    .eq('id', profile.id)
}

export async function getWorkspaceSnapshot(client: Client, userId: string): Promise<WorkspaceSnapshot> {
  const db = client as any

  const [{ data: profile, error: profileError }, { data: posts, error: postsError }, { data: socialAccounts, error: accountsError }, { data: socialAccountAssets, error: assetsError }, { data: scheduledPosts, error: scheduledError }, { data: analytics, error: analyticsError }] =
    await Promise.all([
      db.from('users').select('*').eq('id', userId).maybeSingle(),
      db.from('posts').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      db.from('social_accounts').select('*').eq('user_id', userId).order('connected_at', { ascending: false }),
      db.from('social_account_assets').select('*, account:social_accounts!inner(user_id)').eq('account.user_id', userId).order('is_default', { ascending: false }).order('name', { ascending: true }),
      db
        .from('scheduled_posts')
        .select('*, account:social_accounts(*), post:posts(*)')
        .order('schedule_time', { ascending: true }),
      db
        .from('post_analytics')
        .select('*, post:posts!inner(user_id)')
        .eq('post.user_id', userId)
        .order('collected_at', { ascending: false }),
    ])

  if (profileError) throw profileError
  if (postsError) throw postsError
  if (accountsError) throw accountsError
  if (assetsError) throw assetsError
  if (scheduledError) throw scheduledError
  if (analyticsError) throw analyticsError

  return {
    profile: (profile as User | null) || null,
    posts: (posts as Post[]) || [],
    socialAccounts: (socialAccounts as SocialAccount[]) || [],
    socialAccountAssets: ((socialAccountAssets || []) as Array<SocialAccountAsset & { account?: { user_id: string } }>).map((item) => ({
      id: item.id,
      account_id: item.account_id,
      platform: item.platform,
      remote_asset_id: item.remote_asset_id,
      asset_type: item.asset_type,
      name: item.name,
      is_default: item.is_default,
      metadata: item.metadata ?? null,
      last_synced_at: item.last_synced_at,
      created_at: item.created_at,
      updated_at: item.updated_at,
    })),
    scheduledPosts: ((scheduledPosts || []) as (ScheduledPost & { account?: SocialAccount | null; post?: Post | null })[]).filter(
      (item) => item.post && (item.post as Post).user_id === userId
    ),
    analytics: ((analytics || []) as unknown as Array<PostAnalytics & { post?: { user_id: string } }>).map((item) => ({
      id: item.id,
      post_id: item.post_id,
      platform: item.platform,
      likes: item.likes,
      comments: item.comments,
      shares: item.shares,
      reach: item.reach,
      impressions: item.impressions,
      clicks: item.clicks,
      saves: item.saves,
      engagement_rate: item.engagement_rate,
      collected_at: item.collected_at,
      raw_data: item.raw_data ?? null,
    })),
  }
}

export async function createPostWithWorkflow(client: Client, input: CreatePostInput) {
  const db = client as any

  const accountQuery = db
    .from('social_accounts')
    .select('*')
    .eq('user_id', input.userId)
    .eq('platform', input.platform)

  const { data: account, error: accountError } = await (input.accountId
    ? accountQuery.eq('id', input.accountId).maybeSingle()
    : accountQuery.order('connected_at', { ascending: false }).limit(1).maybeSingle())

  if (accountError) throw accountError

  let selectedAsset: SocialAccountAsset | null = null
  if (account) {
    const assetQuery = db
      .from('social_account_assets')
      .select('*')
      .eq('account_id', account.id)

    const { data: assetData, error: assetError } = await (input.assetId
      ? assetQuery.eq('id', input.assetId).maybeSingle()
      : assetQuery.order('is_default', { ascending: false }).order('name', { ascending: true }).limit(1).maybeSingle())

    if (assetError) throw assetError
    selectedAsset = (assetData as SocialAccountAsset | null) || null
  }

  const shouldQueuePost = (input.mode === 'scheduled' || input.mode === 'published') && !!account
  const fallbackToDraft = input.mode === 'published' && !account
  const nextPostStatus: Post['status'] = input.mode === 'draft' || fallbackToDraft ? 'draft' : 'scheduled'

  const { data: post, error: postError } = await db
    .from('posts')
    .insert({
      user_id: input.userId,
      content: input.content,
      image_url: input.imageUrl || null,
      hashtags: input.hashtags || [],
      status: nextPostStatus,
    })
    .select('*')
    .single()

  if (postError) throw postError
  if (!post) throw new Error('Falha ao persistir o post.')

  let scheduledPostId: string | null = null

  if (input.mode === 'scheduled' && !account) {
    await refreshUserPostCount(client, input.userId)
    return { post, warning: 'Conecte uma conta desta plataforma para concluir o agendamento.' }
  }

  if (shouldQueuePost) {
    const scheduleTime =
      input.mode === 'published'
        ? new Date().toISOString()
        : input.scheduleTime || new Date(Date.now() + 3600_000).toISOString()

    const { data: scheduledItem, error: scheduleError } = await db
      .from('scheduled_posts')
      .insert({
        post_id: post.id,
        account_id: account.id,
        schedule_time: scheduleTime,
        status: 'pending',
        platform_specific_data: {
          createdFrom: 'content-studio',
          targetAssetId: selectedAsset?.id || null,
          targetAssetRemoteId: selectedAsset?.remote_asset_id || null,
          targetAssetName: selectedAsset?.name || null,
          targetAssetType: selectedAsset?.asset_type || null,
          publishMode: input.mode,
        },
      })
      .select('id')
      .single()

    if (scheduleError) throw scheduleError
    scheduledPostId = scheduledItem.id

    const { error: eventError } = await db.from('publication_events').insert({
      scheduled_post_id: scheduledItem.id,
      post_id: post.id,
      platform: input.platform,
      event_type: 'queued',
      message: input.mode === 'published' ? 'Publicacao imediata enfileirada no content studio.' : 'Agendamento criado no content studio.',
      payload: { source: 'content-studio', publishMode: input.mode },
    })

    if (eventError) throw eventError
  }

  await refreshUserPostCount(client, input.userId)
  return {
    post,
    scheduledPostId,
    publishNowQueued: input.mode === 'published' && !!scheduledPostId,
    savedAsDraft: fallbackToDraft,
    warning: !account && input.mode !== 'draft'
      ? input.mode === 'published'
        ? 'Conta da plataforma ainda nao conectada. O post foi salvo como rascunho.'
        : 'Conta da plataforma ainda nao conectada.'
      : !selectedAsset && account && input.mode !== 'draft'
        ? 'Conta encontrada, mas ainda sem asset sincronizado. O fluxo usara o destino padrao quando possivel.'
        : null,
  }
}

export async function upsertSocialAccount(client: Client, input: UpsertSocialAccountInput) {
  const db = client as any

  const { data: existing, error: existingError } = await db
    .from('social_accounts')
    .select('*')
    .eq('user_id', input.userId)
    .eq('platform', input.platform)
    .maybeSingle()

  if (existingError) throw existingError

  if (existing) {
    const { error } = await db
      .from('social_accounts')
      .update({
        username: input.username,
        access_token: input.accessToken || existing.access_token || '',
        auth_provider: existing.auth_provider || 'manual',
        connector_status: existing.connector_status || 'simulated',
        metadata: { ...(existing.metadata as Record<string, unknown> | null), ...(input.metadata || {}), connected: true },
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)

    if (error) throw error
    return
  }

  const { error } = await db.from('social_accounts').insert({
    user_id: input.userId,
    platform: input.platform,
    username: input.username,
    access_token: input.accessToken || '',
    auth_provider: 'manual',
    connector_status: 'simulated',
    metadata: { ...(input.metadata || {}), connected: true },
  })

  if (error) throw error
}

export async function disconnectSocialAccount(client: Client, accountId: string) {
  const db = client as any
  const { error } = await db.from('social_accounts').delete().eq('id', accountId)
  if (error) throw error
}

async function refreshUserPostCount(client: Client, userId: string) {
  const db = client as any
  const { count } = await db.from('posts').select('id', { count: 'exact', head: true }).eq('user_id', userId)
  await db.from('users').update({ posts_count: count || 0, updated_at: new Date().toISOString() }).eq('id', userId)
}
