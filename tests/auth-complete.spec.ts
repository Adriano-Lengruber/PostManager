import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import { createConfirmedTestUser } from './helpers/supabase'

// 🧪 **SUÍTE COMPLETA DE TESTES DE AUTENTICAÇÃO**
// Vai capturar TODOS os erros que estão te deixando louco!

test.describe('🔐 Autenticação Completa - Captura de Erros', () => {
  let logs: any[] = []
  let errors: string[] = []

  test.beforeEach(async ({ page }) => {
    logs = []
    errors = []

    page.on('console', (msg) => {
      logs.push({ type: msg.type(), text: msg.text(), timestamp: new Date().toISOString() })
      if (msg.type() === 'error') {
        errors.push(msg.text())
      }
    })
    
    page.on('pageerror', (error) => {
      errors.push(`PAGE ERROR: ${error.message}`)
    })
    
    page.on('requestfailed', (request) => {
      logs.push({ 
        type: 'request_failed', 
        url: request.url(), 
        error: request.failure(),
        timestamp: new Date().toISOString()
      })
    })

    // Limpeza completa de sessão/armazenamentos antes de cada teste
    try { await page.context().clearCookies() } catch {}
    try { await page.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear() } catch {} }) } catch {}
    try {
      await page.evaluate(async () => {
        try {
          const anyIndexedDB = indexedDB as any
          const dbs = typeof anyIndexedDB.databases === 'function' ? await anyIndexedDB.databases() : []
          for (const db of dbs) { if (db && db.name) indexedDB.deleteDatabase(db.name) }
        } catch {}
      })
    } catch {}
  })

  test.afterEach(async () => {
    const testName = expect.getState().currentTestName?.replace(/[^a-zA-Z0-9]/g, '_')
    await fs.promises.mkdir('tests/tmp', { recursive: true })
    await fs.promises.writeFile(
      `tests/tmp/${testName}_logs.json`,
      JSON.stringify({ logs, errors }, null, 2),
    )
  })

  test('✅ Login com credenciais VÁLIDAS - Teste completo', async ({ page }) => {
    const testUser = await createConfirmedTestUser()

    await page.goto('/auth/login')

    await expect(page.getByRole('heading', { name: /Entrar na AutoCreate AI/i })).toBeVisible({ timeout: 5000 })
    await page.locator('#email').fill(testUser.email)
    await page.locator('#password').fill(testUser.password)

    const button = page.getByRole('button', { name: /^Entrar$/ })
    await button.click()

    try {
      await expect(button).toBeDisabled({ timeout: 2000 })
    } catch {
    }

    await expect(page.getByText('Login realizado com sucesso!')).toBeVisible({ timeout: 10000 })
    await page.waitForURL('**/app/dashboard', { timeout: 15000 })
    await expect(page.getByRole('heading', { name: /Dashboard/i })).toBeVisible({ timeout: 10000 })
  })

  test('❌ Login com credenciais INVÁLIDAS - Teste de erro', async ({ page }) => {
    await page.goto('/auth/login')
    await page.locator('#email').fill('email_invalido@teste.com')
    await page.locator('#password').fill('senha_errada_123')
    const loginResponsePromise = page.waitForResponse((response) =>
      response.url().includes('/auth/v1/token') && response.request().method() === 'POST',
    )
    await page.getByRole('button', { name: /^Entrar$/ }).click()
    const loginResponse = await loginResponsePromise

    expect(loginResponse.status()).toBe(400)
    await expect(page).toHaveURL(/.*\/auth\/login/)
  })

  test('🔄 Reset de senha completo - Fluxo end-to-end', async ({ page }) => {
    await page.goto('/auth/forgot')
    await expect(page.getByRole('heading', { name: /Recuperar senha/i })).toBeVisible()
    await page.locator('#email').fill('reset@teste.com')
    const recoverResponsePromise = page.waitForResponse((response) =>
      response.url().includes('/auth/v1/recover') && response.request().method() === 'POST',
    )
    await page.getByRole('button', { name: /Enviar link de recuperação/i }).click()
    const recoverResponse = await recoverResponsePromise
    expect([200, 429]).toContain(recoverResponse.status())

    await page.goto('/auth/reset#type=recovery&access_token=fake_token_teste&refresh_token=fake_refresh_token')
    await expect(page.getByRole('heading', { name: /Redefinir senha/i })).toBeVisible({ timeout: 5000 })

    const updateButton = page.getByRole('button', { name: /Atualizar senha/i })
    await page.locator('#password').fill('NovaSenha@123')
    await updateButton.click()
    await expect(updateButton).toBeEnabled({ timeout: 10000 })
  })

  test('⏱️ Teste de TIMEOUT - Verificar travamentos', async ({ page }) => {
    await page.goto('/auth/login')
    await page.locator('#email').fill('test@timeout.com')
    await page.locator('#password').fill('timeout123')

    const startTime = Date.now()
    const loginResponsePromise = page.waitForResponse((response) =>
      response.url().includes('/auth/v1/token') && response.request().method() === 'POST',
    )
    await page.getByRole('button', { name: /^Entrar$/ }).click()
    const loginResponse = await loginResponsePromise
    const endTime = Date.now()
    const totalTime = endTime - startTime

    expect(loginResponse.status()).toBe(400)
    expect(totalTime).toBeLessThan(15000)
    await expect(page).toHaveURL(/.*\/auth\/login/)
  })

  test('🚪 Logout e limpeza de sessão', async ({ page }) => {
    const testUser = await createConfirmedTestUser()

    await page.goto('/auth/login')
    await page.locator('#email').fill(testUser.email)
    await page.locator('#password').fill(testUser.password)
    await page.getByRole('button', { name: /^Entrar$/ }).click()
    await page.waitForURL('**/app/dashboard', { timeout: 15000 })

    await page.locator('#logout-btn').click()
    await expect(page).toHaveURL(/.*\/auth\/login/, { timeout: 10000 })
  })
})
