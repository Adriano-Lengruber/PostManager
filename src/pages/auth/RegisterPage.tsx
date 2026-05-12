import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { loadOrCreateUserProfile } from '@/lib/auth-profile'
import { useAuthStore } from '@/stores'
import { ArrowRight, CheckCircle2, Mail, Lock, User } from 'lucide-react'

type RegisterPlan = 'starter' | 'professional' | 'private-studio'

const registerPlans: Record<
  RegisterPlan,
  {
    badge: string
    title: string
    description: string
    bullets: string[]
  }
> = {
  starter: {
    badge: 'Entrada recomendada',
    title: 'Comece com criação + calendário + fluxo essencial',
    description: 'Boa opção para sair do improviso e começar a organizar produção e publicação com menos atrito.',
    bullets: ['Começa simples, sem sobrecarga', 'Ideal para creator, freelancer ou profissional solo', 'Ajuda a validar a rotina antes de escalar'],
  },
  professional: {
    badge: 'Melhor equilíbrio',
    title: 'Entre já no fluxo com mais operação e previsibilidade',
    description: 'É o ponto mais forte para quem quer unir criação, publicação, monitoramento e recuperação no mesmo produto.',
    bullets: ['Mais clareza quando algo falha', 'Melhor para multi-conta e operação recorrente', 'Mais alinhado ao valor operacional da plataforma'],
  },
  'private-studio': {
    badge: 'Perfil avançado',
    title: 'Siga para uma jornada de stack própria e operação local-first',
    description: 'Faz sentido para quem enxerga a plataforma como base operacional, com mais governança, privacidade e flexibilidade.',
    bullets: ['Direção local-first e IA híbrida', 'Mais controle sobre stack e operação', 'Conversa ideal para necessidades mais específicas'],
  },
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { setUser } = useAuthStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const selectedPlan = useMemo<RegisterPlan>(() => {
    const plan = searchParams.get('plan')
    return plan === 'starter' || plan === 'professional' || plan === 'private-studio' ? plan : 'professional'
  }, [searchParams])
  const selectedPlanContent = registerPlans[selectedPlan]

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
          <div className="flex justify-center">
            <Badge className="border border-violet-200 bg-violet-50 text-violet-700">
              {selectedPlanContent.badge}
            </Badge>
          </div>
          <CardTitle className="text-2xl">Criar Conta na AutoCreate AI</CardTitle>
          <CardDescription>
            {selectedPlanContent.title}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-6 rounded-2xl border border-violet-100 bg-violet-50/70 p-4">
            <p className="text-sm leading-6 text-slate-700">{selectedPlanContent.description}</p>
            <div className="mt-4 space-y-2">
              {selectedPlanContent.bullets.map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-violet-600" />
                  <p className="text-sm leading-6 text-slate-600">{item}</p>
                </div>
              ))}
            </div>
          </div>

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
              {!isLoading ? <ArrowRight className="ml-2 h-4 w-4" /> : null}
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
