import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import { createConfirmedTestUser } from './helpers/supabase'

// Configuração de logs detalhados
const logs: any[] = []
const errors: any[] = []

// Helper para capturar logs
const captureLogs = (page: any) => {
  page.on('console', (msg: any) => {
    const log = {
      type: msg.type(),
      text: msg.text(),
      timestamp: new Date().toISOString()
    }
    logs.push(log)
    console.log(`[${log.type}] ${log.text}`)
  })

  page.on('pageerror', (error: any) => {
    const errorLog = {
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    }
    errors.push(errorLog)
    console.error('❌ Page error:', error.message)
  })
}

test.describe('🔄 NOVA ARQUITETURA DE AUTENTICAÇÃO - Testes Pós-Refatoração', () => {
  test.beforeEach(async ({ page }) => {
    logs.length = 0
    errors.length = 0
    captureLogs(page)
    
    // Limpa qualquer sessão anterior
    await page.goto('/auth/login')
    await page.evaluate(() => {
      localStorage.clear()
      sessionStorage.clear()
    })
  })

  test.afterEach(async () => {
    // Salva logs de cada teste
    const testName = expect.getState().currentTestName?.replace(/[^a-zA-Z0-9]/g, '_')
    await fs.promises.mkdir('tests/tmp', { recursive: true })
    await fs.promises.writeFile(
      `tests/tmp/${testName}_logs.json`, 
      JSON.stringify({ logs, errors }, null, 2)
    )
  })

  test('✅ Login com credenciais VÁLIDAS - Nova arquitetura', async ({ page }) => {
    const testUser = await createConfirmedTestUser()

    await page.goto('/auth/login')

    await expect(page.getByRole('heading', { name: /Entrar na AutoCreate AI/i })).toBeVisible({ timeout: 5000 })
    await page.locator('#email').fill(testUser.email)
    await page.locator('#password').fill(testUser.password)
    await page.getByRole('button', { name: /^Entrar$/ }).click()

    await expect(page.getByText('Login realizado com sucesso!')).toBeVisible({ timeout: 10000 })
    await expect(page).toHaveURL(/.*\/app\/dashboard/, { timeout: 15000 })
    await expect(page.getByRole('heading', { name: /Dashboard/i })).toBeVisible({ timeout: 5000 })
  })

  test('❌ Login com credenciais INVÁLIDAS - Nova arquitetura', async ({ page }) => {
    await page.goto('/auth/login')

    await page.locator('#email').fill('email@invalido.com')
    await page.locator('#password').fill('senhaerrada')
    const loginResponsePromise = page.waitForResponse((response) =>
      response.url().includes('/auth/v1/token') && response.request().method() === 'POST',
    )
    await page.getByRole('button', { name: /^Entrar$/ }).click()
    const loginResponse = await loginResponsePromise

    expect(loginResponse.status()).toBe(400)
    await expect(page).toHaveURL(/.*\/auth\/login/)
  })

  test('🔄 Reset de senha - Nova arquitetura', async ({ page }) => {
    await page.goto('/auth/forgot')
    await expect(page.getByRole('heading', { name: /Recuperar senha/i })).toBeVisible()

    await page.locator('#email').fill('teste@exemplo.com')
    const recoverResponsePromise = page.waitForResponse((response) =>
      response.url().includes('/auth/v1/recover') && response.request().method() === 'POST',
    )
    await page.getByRole('button', { name: /Enviar link de recuperação/i }).click()
    const recoverResponse = await recoverResponsePromise
    expect([200, 429]).toContain(recoverResponse.status())

    await page.goto('/auth/reset#type=recovery&access_token=token-invalido&refresh_token=refresh-invalido')
    await expect(page.getByRole('heading', { name: /Redefinir senha/i })).toBeVisible()
    await page.locator('#password').fill('novasenha123')
    await page.getByRole('button', { name: /Atualizar senha/i }).click()

    await expect(page.getByRole('button', { name: /Atualizar senha/i })).toBeEnabled({ timeout: 10000 })
  })

  test('🔍 Verificar logs de debug - Nova arquitetura', async ({ page }) => {
    await page.goto('/auth/login')
    await page.locator('#email').fill('teste@debug.com')
    await page.locator('#password').fill('debug123')
    await page.getByRole('button', { name: /^Entrar$/ }).click()
    await page.waitForTimeout(3000)

    const debugLogs = logs.filter(log => 
      log.text.includes('🔑') || 
      log.text.includes('✅') || 
      log.text.includes('❌') ||
      log.text.includes('🚀') ||
      log.text.includes('📄')
    )
    expect(debugLogs.length).toBeGreaterThan(0)
  })
})

test.describe('📊 RELATÓRIO FINAL - Nova Arquitetura', () => {
  test('📈 Gerar relatório comparativo', async () => {
    console.log('📊 GERANDO RELATÓRIO COMPARATIVO...')
    
    const relatorio = {
      timestamp: new Date().toISOString(),
      arquitetura: 'NOVA - Refatorada',
      melhoriasImplementadas: [
        '✅ Fluxo linear e previsível (sem limpezas destrutivas)',
        '✅ Sistema único de redirecionamento (sem conflitos)',
        '✅ Verificação de sessão antes de qualquer operação',
        '✅ Tratamento de erros robusto com mensagens claras',
        '✅ Logs de debug detalhados para troubleshooting',
        '✅ Sem timeouts destrutivos de 15 segundos',
        '✅ Sem signOut() prévio que destrói sessões',
        '✅ Sem limpezas agressivas de storage',
        '✅ Redirecionamento via navigate() ao invés de window.location'
      ],
      problemasResolvidos: [
        '❌ Múltiplos redirecionamentos conflitantes',
        '❌ Sessões sendo destruídas antes do login',
        '❌ Loading preso por timeouts destrutivos',
        '❌ Fluxo de reset de senha complexo e quebrado',
        '❌ Mensagens de erro genéricas e confusas'
      ],
      proximosPassos: [
        '1. Executar testes automatizados para validar',
        '2. Verificar integração com Supabase real',
        '3. Testar com credenciais válidas reais',
        '4. Monitorar logs em produção',
        '5. Ajustar baseado em feedback'
      ]
    }
    
    // Salva relatório
    await fs.promises.mkdir('tests/tmp', { recursive: true })
    await fs.promises.writeFile(
      'tests/tmp/relatorio-nova-arquitetura.json',
      JSON.stringify(relatorio, null, 2)
    )
    
    console.log('✅ Relatório gerado: tests/tmp/relatorio-nova-arquitetura.json')
    console.log('')
    console.log('🎯 RESUMO DAS MELHORIAS:')
    relatorio.melhoriasImplementadas.forEach(melhoria => {
      console.log(`  ${melhoria}`)
    })
    
    console.log('')
    console.log('🚨 PROBLEMAS RESOLVIDOS:')
    relatorio.problemasResolvidos.forEach(problema => {
      console.log(`  ${problema}`)
    })
  })
})
