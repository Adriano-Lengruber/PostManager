import fs from 'node:fs'
import path from 'node:path'

type TestUserOptions = {
  email?: string
  password?: string
  name?: string
}

function parseEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) {
    return {}
  }

  return fs.readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .reduce<Record<string, string>>((acc, line) => {
      const trimmed = line.trim()

      if (!trimmed || trimmed.startsWith('#')) {
        return acc
      }

      const separatorIndex = trimmed.indexOf('=')
      if (separatorIndex === -1) {
        return acc
      }

      const key = trimmed.slice(0, separatorIndex).trim()
      const rawValue = trimmed.slice(separatorIndex + 1).trim()
      const value = rawValue.replace(/^"(.*)"$/, '$1')
      acc[key] = value
      return acc
    }, {})
}

function readProjectEnv() {
  const rootDir = process.cwd()

  return {
    ...parseEnvFile(path.join(rootDir, '.env')),
    ...parseEnvFile(path.join(rootDir, '.env.local')),
    ...process.env,
  }
}

function getSupabaseAdminConfig() {
  const env = readProjectEnv()
  const supabaseUrl = env.VITE_SUPABASE_URL
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Configuração do Supabase ausente em .env/.env.local para os testes E2E.')
  }

  return { supabaseUrl, serviceRoleKey }
}

export async function createConfirmedTestUser(options: TestUserOptions = {}) {
  const { supabaseUrl, serviceRoleKey } = getSupabaseAdminConfig()
  const email = options.email ?? `playwright.${Date.now()}@autocreate.ai`
  const password = options.password ?? 'SenhaForte123!'
  const name = options.name ?? 'Playwright Test User'

  const response = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
    },
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    }),
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload?.msg || payload?.error || `Falha ao criar usuário de teste (${response.status}).`)
  }

  return {
    email,
    password,
    name,
    id: payload.id ?? payload.user?.id ?? null,
  }
}
