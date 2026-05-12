import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { Lock, Mail } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { debugLogger } from '@/lib/debug'

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [hashError, setHashError] = useState<string | null>(null)
  const [hashErrorCode, setHashErrorCode] = useState<string | null>(null)
  const [hashErrorDescription, setHashErrorDescription] = useState<string | null>(null)
  const [resendEmail, setResendEmail] = useState('')
  const [isResending, setIsResending] = useState(false)
  const [recoveryActive, setRecoveryActive] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const init = async () => {
      try {
        if (!supabase) {
          debugLogger.warn('ResetPassword: Supabase não configurado')
          toast.error('Supabase não configurado. Verifique VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY')
          return
        }
        // Analisa erros no hash da URL (ex.: #error=access_denied&error_code=otp_expired&error_description=...)
        try {
          const hash = window.location.hash || ''
          const params = new URLSearchParams(hash.replace(/^#/, ''))
          const err = params.get('error')
          const code = params.get('error_code')
          const desc = params.get('error_description')
          const type = params.get('type')
          const access_token = params.get('access_token')
          const refresh_token = params.get('refresh_token')

          if (err) {
            setHashError(err)
            setHashErrorCode(code)
            setHashErrorDescription(desc)
            debugLogger.warn('ResetPassword: hash error detectado', { err, code, desc })
            if (desc) toast.error(desc.replace(/\+/g, ' '))
          }

          // Ativa sessão de recuperação manualmente se tokens estiverem presentes
          if (type === 'recovery' && access_token && refresh_token) {
            debugLogger.log('ResetPassword: tokens de recuperação detectados no hash, tentando setSession')
            try {
              const { data, error } = await supabase.auth.setSession({
                access_token,
                refresh_token,
              })
              if (error) {
                debugLogger.error('ResetPassword: setSession falhou', error)
              } else {
                debugLogger.log('ResetPassword: sessão de recuperação ativada', { hasSession: !!data.session })
                setRecoveryActive(!!data.session)
              }
            } catch (sessErr: any) {
              debugLogger.error('ResetPassword: exceção em setSession', sessErr)
            }
          }
        } catch (parseErr) {
          debugLogger.warn('ResetPassword: falha ao analisar hash', parseErr as any)
        }
        const { data, error } = await supabase.auth.getSession()
        if (error) {
          debugLogger.error('ResetPassword: getSession error', error)
          toast.error(error.message)
        }
        if (!data.session) {
          debugLogger.warn('ResetPassword: sem sessão de recuperação ativa')
          // Supabase cria uma recovery session após abrir o link de redefinição enviado por email
          toast.info('Abra o link de recuperação enviado ao seu email para redefinir a senha.')
        }
      } catch (err: any) {
        debugLogger.error('ResetPassword: init falhou', err)
      }
    }
    init()
  }, [])

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validação simples
    if (!password || password.length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres')
      return
    }
    
    setIsLoading(true)
    
    // Fallback para garantir que o loading não fique preso
    const loadingGuard = setTimeout(() => {
      debugLogger.warn('ResetPassword: loading guard acionado, liberando botão')
      setIsLoading(false)
    }, 15000)
    
    try {
      if (!supabase) {
        toast.error('Supabase não configurado. Verifique as variáveis de ambiente.')
        return
      }

      debugLogger.log('🔄 Atualizando senha...')
      
      // Atualiza a senha do usuário
      const { error } = await supabase.auth.updateUser({ password })
      
      if (error) {
        debugLogger.error('❌ Falha ao atualizar senha', error)
        toast.error(error.message || 'Erro ao atualizar senha')
        return
      }

      debugLogger.log('✅ Senha atualizada com sucesso')
      toast.success('Senha atualizada com sucesso!')
      
      // Redireciona para login após sucesso
      debugLogger.log('🚀 Redirecionando para login...')
      setTimeout(() => {
        navigate('/auth/login')
      }, 1500)
      
    } catch (error: any) {
      debugLogger.error('❌ Erro geral ao atualizar senha', error)
      toast.error('Erro inesperado ao atualizar senha')
    } finally {
      clearTimeout(loadingGuard)
      setIsLoading(false)
    }
  }

  const handleResendReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsResending(true)
    try {
      if (!supabase) {
        toast.error('Supabase não configurado. Verifique as variáveis de ambiente.')
        return
      }
      if (!resendEmail) {
        toast.error('Informe seu email para reenviar o link.')
        return
      }
      debugLogger.log('ResetPassword: reenviando link de recuperação', { resendEmail })
      const { error } = await supabase.auth.resetPasswordForEmail(resendEmail, {
        redirectTo: `${window.location.origin}/auth/reset`,
      })
      if (error) throw error
      toast.success('Link de recuperação reenviado! Verifique sua caixa de entrada.')
    } catch (err: any) {
      debugLogger.error('ResetPassword: falha ao reenviar link', err)
      toast.error(err?.message || 'Falha ao reenviar link de recuperação')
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
          <CardTitle className="text-2xl">Redefinir senha</CardTitle>
          <CardDescription>
            Defina uma nova senha para sua conta
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            {hashError && (
              <div className="p-3 border border-amber-300 bg-amber-50 text-amber-800 rounded">
                <p className="font-semibold">Link inválido ou expirado {hashErrorCode ? `(${hashErrorCode})` : ''}</p>
                {hashErrorDescription && (
                  <p className="text-sm mt-1">{hashErrorDescription.replace(/\+/g, ' ')}</p>
                )}
                <p className="text-sm mt-2">Você pode solicitar um novo email abaixo.</p>
              </div>
            )}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Nova senha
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
                  minLength={6}
                />
              </div>
            </div>

            <Button type="submit" className="w-full" isLoading={isLoading}>
              Atualizar senha
            </Button>
          </form>

          <div className="mt-6">
            <p className="text-sm text-gray-600 mb-2">Reenviar link de recuperação</p>
            <form onSubmit={handleResendReset} className="space-y-3">
              <div>
                <label htmlFor="resend-email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <input
                    id="resend-email"
                    type="email"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="seu@email.com"
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" isLoading={isResending}>
                Reenviar link
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
