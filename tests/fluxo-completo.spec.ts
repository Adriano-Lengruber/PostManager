import { expect, test } from '@playwright/test'

test.describe.serial('E2E - Fluxo Completo da Aplicação', () => {
  const testUser = {
    name: 'Usuário Teste E2E',
    email: `teste.e2e.${Date.now()}@autocreate.ai`,
    password: 'SenhaForte123!',
  }

  test('renderiza páginas públicas de autenticação', async ({ page }) => {
    await page.goto('/auth/login')
    await expect(page.getByRole('heading', { name: /Entrar na AutoCreate AI/i })).toBeVisible()
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()

    await page.goto('/auth/register')
    await expect(page.getByRole('heading', { name: /Criar Conta na AutoCreate AI/i })).toBeVisible()
    await expect(page.locator('#name')).toBeVisible()
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
  })

  test('cadastro real no Supabase e navegação autenticada quando permitido', async ({ page }) => {
    await page.goto('/auth/register')

    await page.locator('#name').fill(testUser.name)
    await page.locator('#email').fill(testUser.email)
    await page.locator('#password').fill(testUser.password)

    const registerResponsePromise = page.waitForResponse((response) => {
      const isSignupRequest = response.url().includes('/auth/v1/signup') && response.request().method() === 'POST'
      const isLocalAdminRequest = response.url().includes('/api/dev-auth/register') && response.request().method() === 'POST'
      return isSignupRequest || isLocalAdminRequest
    })

    await page.getByRole('button', { name: /Criar Conta/i }).click()

    const registerResponse = await registerResponsePromise
    const registerPayload = await registerResponse.json().catch(() => ({}))

    expect(registerResponse.ok(), JSON.stringify(registerPayload)).toBeTruthy()

    if (registerResponse.url().includes('/auth/v1/signup')) {
      expect(registerPayload.user?.email).toBe(testUser.email)

      if (!registerPayload.session) {
        await expect(page).toHaveURL(/\/auth\/register/)
        return
      }
    }

    await expect(page).toHaveURL(/\/app\/dashboard/, { timeout: 10000 })
    await expect(page.getByText(/Total de Posts/i)).toBeVisible()

    const pages = [
      { menu: 'Analytics', heading: 'Analytics', url: /\/app\/analytics/ },
      { menu: 'Criar Conteúdo', heading: 'Criar Conteúdo', url: /\/app\/create/ },
      { menu: 'Calendário', heading: 'Calendário', url: /\/app\/calendar/ },
      { menu: 'Contas', heading: 'Integrações de Contas', url: /\/app\/accounts/ },
      { menu: 'Perfil', heading: 'Perfil', url: /\/app\/profile/ },
    ]

    for (const item of pages) {
      await page.getByRole('navigation').getByRole('link', { name: item.menu }).click()
      await expect(page).toHaveURL(item.url)
      await expect(page.getByRole('heading', { name: new RegExp(item.heading, 'i') })).toBeVisible()
    }
  })
})
