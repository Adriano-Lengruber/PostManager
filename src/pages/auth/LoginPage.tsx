import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { loadOrCreateUserProfile } from '@/lib/auth-profile'
import { useAuthStore } from '@/stores'
import { Mail, Lock } from 'lucide-react'
import { debugLogger } from '@/lib/debug'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setUser } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [isMagicSending, setIsMagicSending] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      if (!supabase) {
        debugLogger.error('Supabase client is null. Login real indisponível.')
        toast.error('Supabase não configurado. Verifique as variáveis de ambiente.')
        return
      }

      debugLogger.log('🔑 Iniciando login', { email })

      // PASSO 1: Autenticação com Supabase
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (authError) {
        debugLogger.error('❌ Falha na autenticação', authError)
        
        // Tratamento específico de erros
        if (authError.message.includes('Invalid login credentials')) {
          toast.error('Email ou senha incorretos')
        } else if (authError.message.includes('Email not confirmed')) {
          toast.error('Email não confirmado. Verifique sua caixa de entrada')
        } else {
          toast.error(authError.message || 'Erro ao fazer login')
        }
        return
      }

      if (!authData?.user) {
        toast.error('Usuário não encontrado')
        return
      }

      // PASSO 2: Usuário autenticado com sucesso
      const loggedUser = authData.user
      debugLogger.log('✅ Autenticação bem-sucedida', { 
        userId: loggedUser.id, 
        email: loggedUser.email 
      })

      // PASSO 3: Carrega ou cria perfil do usuário
      try {
        const userData = await loadOrCreateUserProfile(supabase, loggedUser)
        debugLogger.log('✅ Perfil resolvido', userData)
        setUser(userData)

        // PASSO 4: Sucesso! Redireciona para dashboard
        toast.success('Login realizado com sucesso!')
        debugLogger.log('🚀 Redirecionando para dashboard...')
        
        // Usa navigate ao invés de window.location para evitar reload
        navigate('/app/dashboard')

      } catch (profileError) {
        debugLogger.error('❌ Erro no processamento do perfil', profileError)
        toast.error('Erro ao processar perfil do usuário')
      }

    } catch (error: any) {
      debugLogger.error('❌ Erro geral no login', error)
      toast.error('Erro inesperado ao fazer login')
    } finally {
      setIsLoading(false)
    }
  }

  const handleMagicLink = async () => {
    setIsMagicSending(true)
    const guard = setTimeout(() => setIsMagicSending(false), 15000)
    try {
      if (!email) {
        toast.error('Informe seu email para receber o link mágico')
        return
      }
      if (!supabase) {
        toast.error('Supabase não configurado. Verifique as variáveis de ambiente.')
        return
      }
      debugLogger.log('MagicLink: solicitando OTP por email', { email })
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      })
      if (error) throw error
      toast.success('Enviamos um link de acesso para seu email. Abra e confirme.')
    } catch (err: any) {
      debugLogger.error('MagicLink: falha ao enviar', err)
      toast.error(err?.message || 'Falha ao enviar link mágico')
    } finally {
      clearTimeout(guard)
      setIsMagicSending(false)
    }
  }

  const handleResendConfirmation = async () => {
    setIsResending(true)
    try {
      if (!supabase) {
        toast.error('Supabase não configurado. Verifique as variáveis de ambiente.')
        return
      }
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })
      if (error) throw error
      toast.success('Email de confirmação reenviado! Verifique sua caixa de entrada.')
    } catch (err: any) {
      toast.error(err.message || 'Falha ao reenviar confirmação')
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div className="w-full">
      <Card className="border-purple-100">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">AC</span>
            </div>
          </div>
          <CardTitle className="text-2xl">Entrar na AutoCreate AI</CardTitle>
          <CardDescription>
            Digite suas credenciais para acessar sua conta
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="seu@email.com"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Senha
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              isLoading={isLoading}
            >
              Entrar
            </Button>
            {/* Botão de emergência para limpar sessão/caches */}
            <div className="mt-3">
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={async () => {
                  try {
                    await (window as any).__forceCleanSession?.()
                    toast.info('Sessão/cache limpos. Tente novamente.')
                  } catch {
                    toast.error('Falha ao limpar sessão/cache')
                  }
                }}
              >
                Limpar sessão/cache
              </Button>
            </div>
            <div className="mt-3">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleMagicLink}
                isLoading={isMagicSending}
              >
                Entrar com link mágico (email)
              </Button>
            </div>
            <div className="mt-3 text-center">
              <button
                type="button"
                onClick={handleResendConfirmation}
                className="text-sm text-purple-600 hover:text-purple-700"
                disabled={!email || isResending}
              >
                {isResending ? 'Reenviando...' : 'Reenviar email de confirmação'}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Não tem uma conta?{' '}
              <Link to="/auth/register" className="text-purple-600 hover:text-purple-700 font-medium">
                Cadastre-se grátis
              </Link>
            </p>
            <p className="text-sm text-gray-600 mt-2">
              Esqueceu a senha?{' '}
              <Link to="/auth/forgot" className="text-purple-600 hover:text-purple-700 font-medium">
                Recuperar
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
