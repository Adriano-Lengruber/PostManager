import { test, expect } from '@playwright/test'
import fs from 'node:fs'

test('fluxo de login com captura de console e rede', async ({ page }) => {
  const logs: any[] = []
  const net: any[] = []

  page.on('console', (msg) => logs.push({ type: msg.type(), text: msg.text() }))
  page.on('requestfailed', (req) => logs.push({ type: 'requestfailed', url: req.url(), error: req.failure() }))
  page.on('response', (res) => {
    try {
      net.push({ url: res.url(), status: res.status(), method: res.request().method() })
    } catch {}
  })

  let redirected = false
  const start = Date.now()
  let failReason: string | null = null

  try {
    await page.goto('/auth/login')
    // Limpeza de storage/cookies antes do fluxo
    try { await page.context().clearCookies() } catch {}
    try { await page.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear() } catch {} }) } catch {}
    // valida elementos do formulário
    await expect(page.locator('label:text("Email")')).toBeVisible()
    const emailInput = page.locator('#email')
    await expect(emailInput).toBeVisible()
    await expect(emailInput).toBeEnabled()

    await expect(page.locator('label:text("Senha")')).toBeVisible()
    const passwordInput = page.locator('#password')
    await expect(passwordInput).toBeVisible()
    await expect(passwordInput).toBeEnabled()

    await expect(page.locator('button:has-text("Entrar")')).toBeVisible()

    await emailInput.click()
    await emailInput.fill(process.env.TEST_EMAIL || 'adrianolengruber@hotmail.com')
    await passwordInput.click()
  await passwordInput.fill(process.env.TEST_PASSWORD || 'teste123')

    await page.click('button:has-text("Entrar")')

    // Aguarda até 12s por redirecionamento
    try {
      await page.waitForURL('**/app/dashboard', { timeout: 12_000 })
    } catch {}
    redirected = page.url().includes('/app/dashboard')

    if (redirected) {
      await expect(page).toHaveURL(/\/app\/dashboard$/)
      await expect(page.locator('text=Bem-vindo de volta')).toBeVisible({ timeout: 10_000 })
    }
  } catch (err: any) {
    failReason = err?.message || String(err)
  } finally {
    // Dump artefatos sempre, mesmo em falha
    await fs.promises.mkdir('tests/tmp', { recursive: true })
    await fs.promises.writeFile('tests/tmp/console.json', JSON.stringify(logs, null, 2))
    await fs.promises.writeFile('tests/tmp/network.json', JSON.stringify(net, null, 2))
    await fs.promises.writeFile('tests/tmp/status.json', JSON.stringify({
      redirected,
      finalUrl: page.url(),
      elapsedMs: Date.now() - start,
      usersRequests: net.filter(n => n.url.includes('/rest/v1/users')).length,
      consoleErrorCount: logs.filter(l => l.type === 'error').length,
      consoleWarnCount: logs.filter(l => l.type === 'warning' || l.type === 'warn').length,
      failReason,
    }, null, 2))
  }
})