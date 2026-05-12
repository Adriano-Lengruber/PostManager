import { test, expect } from '@playwright/test'
import fs from 'node:fs'

// 🧪 **TESTES DE DIAGNÓSTICO RÁPIDO - EXECUTAR PRIMEIRO**
// Estes testes vão identificar rapidamente onde estão os problemas

test.describe('🚀 Diagnóstico Rápido - 5 minutos', () => {
  test.beforeEach(async ({ page }) => {
    try { await page.context().clearCookies() } catch {}
    try { await page.addInitScript(() => { try { localStorage.clear(); sessionStorage.clear() } catch {} }) } catch {}
  })
  
  test('🔍 Verificar se aplicação está rodando', async ({ page }) => {
    console.log('🧪 Teste 1: Verificando se aplicação está acessível...')
    
    try {
      await page.goto('/', { timeout: 10000 })
      console.log('✅ Aplicação está rodando')
      
      // Verifica se tem algum erro crítico na página inicial
      const errors: string[] = []
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          errors.push(msg.text())
        }
      })
      
      await page.waitForTimeout(2000)
      
      if (errors.length > 0) {
        console.log('🚨 Erros encontrados na página inicial:', errors)
      } else {
        console.log('✅ Sem erros críticos na página inicial')
      }
      
    } catch (error) {
      console.log('❌ Aplicação NÃO está acessível:', error)
      throw error
    }
  })

  test('🔑 Verificar conexão com Supabase', async ({ page }) => {
    console.log('🧪 Teste 2: Verificando conexão com Supabase...')
    
    await page.goto('/auth/login')
    
    const supabaseCheck = await page.evaluate(() => {
      const env = (window as any).__supabaseEnv || {}
      return {
        hasSupabaseUrl: !!env.url,
        hasSupabaseKey: !!env.anonKeyPreview,
        supabaseUrl: env.url || '',
        supabaseKey: env.anonKeyPreview || '',
      }
    })
    
    console.log('📊 Configuração Supabase:', supabaseCheck)
    
    if (!supabaseCheck.hasSupabaseUrl || !supabaseCheck.hasSupabaseKey) {
      console.log('❌ SUPABASE NÃO ESTÁ CONFIGURADO CORRETAMENTE!')
      console.log('📝 Verifique as variáveis de ambiente:')
      console.log('   - VITE_SUPABASE_URL')
      console.log('   - VITE_SUPABASE_ANON_KEY')
    } else {
      console.log('✅ Supabase está configurado')
    }
  })

  test('📧 Verificar email de teste', async ({ page }) => {
    console.log('🧪 Teste 3: Verificando credenciais de teste...')
    
    const testEmail = process.env.TEST_EMAIL || 'adrianolengruber@hotmail.com'
const testPassword = process.env.TEST_PASSWORD || 'teste123'
    
    console.log('📧 Email de teste:', testEmail)
    console.log('🔑 Senha de teste:', testPassword.replace(/./g, '*'))
    
    // Tenta login para ver se credenciais estão válidas
    await page.goto('/auth/login')
    
    const logs: any[] = []
    page.on('console', (msg) => logs.push({ type: msg.type(), text: msg.text() }))
    
    await page.locator('#email').fill(testEmail)
    await page.locator('#password').fill(testPassword)
    await page.getByRole('button', { name: /^Entrar$/ }).click()
    
    await page.waitForTimeout(3000) // Aguarda resposta
    
    const currentUrl = page.url()
    const errorLogs = logs.filter(l => l.type === 'error')
    
    console.log('📍 URL após tentativa:', currentUrl)
    console.log('📝 Logs de erro:', errorLogs)
    
    if (currentUrl.includes('/app/dashboard')) {
      console.log('✅ LOGIN FUNCIONOU! Credenciais estão válidas.')
    } else if (errorLogs.some(log => log.text.includes('Invalid login credentials'))) {
      console.log('❌ CREDENCIAIS INVÁLIDAS! O email/senha estão incorretos.')
      console.log('📝 Solução: Use credenciais que você SABE que funcionam, ou crie novo usuário.')
    } else {
      console.log('⚠️ Login falhou por outro motivo - verifique logs acima')
    }
  })

  test('🔄 Verificar reset de senha', async ({ page }) => {
    console.log('🧪 Teste 4: Verificando funcionalidade de reset de senha...')
    
    await page.goto('/auth/forgot')
    
    const testEmail = process.env.TEST_EMAIL || 'adrianolengruber@hotmail.com'
    
    // Preenche email para reset
    await page.locator('input[type="email"]').fill(testEmail)
    
    const logs: any[] = []
    page.on('console', (msg) => logs.push({ type: msg.type(), text: msg.text() }))
    
    await page.locator('button:has-text("Enviar")').click()
    await page.waitForTimeout(5000) // Aguarda processamento
    
    const errorLogs = logs.filter(l => l.type === 'error')
    const successIndicators = await page.getByText(/enviado|sucesso|verifique/i).count()
    
    console.log('📝 Logs de erro no reset:', errorLogs)
    console.log('✅ Indicadores de sucesso encontrados:', successIndicators)
    
    if (successIndicators > 0) {
      console.log('✅ Reset de senha está funcionando (pelo menos o envio)')
    } else if (errorLogs.length > 0) {
      console.log('❌ Reset de senha falhou - ver logs acima')
    } else {
      console.log('⚠️ Resultado do reset não foi claro')
    }
  })

  test('📊 Relatório final rápido', async ({ page }) => {
    console.log('🧪 Teste 5: Gerando relatório final...')
    
    await page.goto('/auth/login')

    // Coleta informações gerais sem depender de serialização do contexto do browser
    const info = {
      url: page.url(),
      timestamp: new Date().toISOString(),
      testEmailConfigured: !!process.env.TEST_EMAIL,
      testPasswordConfigured: !!process.env.TEST_PASSWORD,
    }
    
    console.log('📊 INFORMAÇÕES DO SISTEMA:', info)
    
    // Salva relatório
    const report = {
      timestamp: new Date().toISOString(),
      tests: 'Diagnóstico rápido concluído',
      recommendation: 'Execute os testes completos para mais detalhes',
      nextSteps: [
        'Verifique as credenciais no arquivo .env',
        'Confirme se Supabase está configurado',
        'Teste manualmente no navegador',
        'Execute testes completos se necessário'
      ]
    }
    
    await fs.promises.mkdir('tests/tmp', { recursive: true })
    await fs.promises.writeFile('tests/tmp/diagnostico-rapido.json', JSON.stringify(report, null, 2))
    
    console.log('✅ Diagnóstico rápido concluído!')
    console.log('📁 Relatório salvo em: tests/tmp/diagnostico-rapido.json')
  })
})
