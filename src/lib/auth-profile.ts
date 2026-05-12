import type { SupabaseClient, User as SupabaseAuthUser } from '@supabase/supabase-js'
import type { User } from '@/types'

const MISSING_PROFILE_TABLE_CODES = new Set(['42P01', 'PGRST205'])

export const isMissingUsersTableError = (error: unknown) => {
  const code = String((error as any)?.code || '')
  const message = String((error as any)?.message || '')

  if (MISSING_PROFILE_TABLE_CODES.has(code)) {
    return true
  }

  return /could not find the table .*users/i.test(message)
    || /relation .*users.* does not exist/i.test(message)
}

export const buildFallbackUser = (authUser: SupabaseAuthUser): User => {
  const now = new Date().toISOString()
  const metadataName = (authUser.user_metadata as Record<string, unknown> | null)?.name

  return {
    id: authUser.id,
    email: authUser.email || '',
    name: typeof metadataName === 'string' && metadataName.trim()
      ? metadataName
      : (authUser.email?.split('@')[0] || 'Usuario'),
    plan: 'free',
    posts_count: 0,
    role: 'user',
    is_admin: false,
    created_at: now,
    updated_at: now,
  }
}

export const loadOrCreateUserProfile = async (
  client: SupabaseClient,
  authUser: SupabaseAuthUser
): Promise<User> => {
  const fallbackUser = buildFallbackUser(authUser)

  const { data: existingUser, error: selectError } = await client
    .from('users')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle()

  if (selectError && !isMissingUsersTableError(selectError)) {
    throw selectError
  }

  if (existingUser) {
    return existingUser as User
  }

  if (selectError && isMissingUsersTableError(selectError)) {
    return fallbackUser
  }

  const { data: createdUser, error: insertError } = await client
    .from('users')
    .insert(fallbackUser)
    .select()
    .single()

  if (insertError) {
    if (isMissingUsersTableError(insertError)) {
      return fallbackUser
    }

    throw insertError
  }

  return createdUser as User
}
