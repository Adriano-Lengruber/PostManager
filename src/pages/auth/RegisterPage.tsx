import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { loadOrCreateUserProfile } from '@/lib/auth-profile'
import { useAuthStore } from '@/stores'
import { Mail, Lock, User } from 'lucide-react'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { setUser } = useAuthStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const tryLocalAdminRegister = async () => {
    const response = await fetch('/api/dev-auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password }),
    })

    if (response.status === 404) {
      return false
    }

    const payload = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(payload?.error || 'Falha ao criar conta pelo endpoint local.')
    }

    return true
  }

  const getRegisterErrorMessage = (error: any) => {
    const message = String(error?.message || '')
    const code = String(error?.code || '')

    if (code === 'over_email_send_rate_limit' || /email rate limit exceeded/i.test(message)) {
      return 'O Supabase bloqueou novos emails por limite de envio. Aguarde alguns minutos ou ajuste o limite/configuracao de email no painel do Supabase.'
    }

    if (/user already registered/i.test(message)) {
      return 'Este email ja esta cadastrado. Tente fazer login.'
    }

    if (/password/i.test(message) && /6/i.test(message)) {
      return 'A senha precisa ter pelo menos 6 caracteres.'
    }

    return message || 'Erro ao criar conta'
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      if (!supabase) {
        toast.error('Supabase não configurado. Verifique as variáveis de ambiente.')
        return
      }

      let authData
      let authError

      try {
        const usedLocalEndpoint = await tryLocalAdminRegister()

        if (usedLocalEndpoint) {
          const loginResult = await supabase.auth.signInWithPassword({ email, password })
          authData = loginResult.data
          authError = loginResult.error
        } else {
          const signUpResult = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { name },
              emailRedirectTo: `${window.location.origin}/auth/callback`,
            },
          })
          authData = signUpResult.data
          authError = signUpResult.error
        }
      } catch (localRegisterError: any) {
        const signUpResult = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        })

        authData = signUpResult.data
        authError = signUpResult.error || localRegisterError
      }

      if (authError) throw authError

      if (authData.user) {
        // If confirmation is enabled, session may be null
        if (!authData.session) {
          toast.success('Conta criada! Confirme seu email para entrar.')
          return
        }

        const userData = await loadOrCreateUserProfile(supabase, authData.user)
        setUser(userData)
        toast.success('Conta criada com sucesso!')
        navigate('/app/dashboard')
      }
    } catch (error: any) {
      toast.error(getRegisterErrorMessage(error))
    } finally {
      setIsLoading(false)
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
          <CardTitle className="text-2xl">Criar Conta na AutoCreate AI</CardTitle>
          <CardDescription>
            Comece a criar conteúdo incrível hoje mesmo
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Nome Completo
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Seu nome"
                  required
                />
              </div>
            </div>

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
                  minLength={6}
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              isLoading={isLoading}
            >
              Criar Conta
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Já tem uma conta?{' '}
              <Link to="/auth/login" className="text-purple-600 hover:text-purple-700 font-medium">
                Faça login
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
