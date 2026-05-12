import { LogOut, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores'
import { Link, useNavigate } from 'react-router-dom'
import { debugLogger } from '@/lib/debug'
import { toast } from 'sonner'

export default function Header() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = async () => {
    console.log('Logout: clique detectado, iniciando handleLogout')
    toast.info('Saindo da conta...')
    try {
      if (!supabase) {
        debugLogger.warn('Logout: supabase NULL, limpando estado e navegando')
      } else {
        const { error } = await supabase.auth.signOut()
        if (error) {
          debugLogger.error('Logout: signOut retornou erro', error)
          toast.error('Erro ao sair, limpando sessão local...')
        } else {
          debugLogger.log('Logout: signOut concluído com sucesso')
        }
      }
    } catch (err: any) {
      debugLogger.error('Logout: exceção durante signOut', err)
      toast.error('Erro ao sair, limpando sessão local...')
    } finally {
      try { logout() } catch {}
      const state = (useAuthStore as any).getState ? (useAuthStore as any).getState() : null
      if (state) {
        debugLogger.log('Logout: store após cleanup', { isAuthenticated: state.isAuthenticated, hasUser: !!state.user })
      }
      // Remove possíveis tokens do Supabase no localStorage (força sign-out client-side)
      try {
        const keys = Object.keys(localStorage)
        const removed: string[] = []
        keys.forEach((k) => {
          if (k.includes('auth-token') || k.startsWith('sb-')) {
            localStorage.removeItem(k)
            removed.push(k)
          }
        })
        debugLogger.warn('Logout: tokens removidos do localStorage', removed)
      } catch (e) {
        debugLogger.error('Logout: erro ao limpar localStorage', e as any)
      }
      try {
        navigate('/auth/login', { replace: true })
      } catch {
        window.location.href = '/auth/login'
      }
      // Fallback: se ainda estiver em /app após 1s, força redirect hard
      setTimeout(() => {
        try {
          if (window.location.pathname.startsWith('/app')) {
            debugLogger.warn('Logout: ainda em /app após redirect, forçando assign')
            window.location.assign('/auth/login')
          }
        } catch (e) {
          debugLogger.error('Logout: erro no fallback de redirect', e as any)
        }
      }, 1000)
    }
  }

  return (
    <header className="relative z-30 border-b border-slate-200/80 bg-white/75 px-4 py-5 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="bg-gradient-to-r from-slate-950 to-slate-500 bg-clip-text text-2xl font-semibold tracking-tight text-transparent">
            Bem-vindo de volta, {user?.name}!
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            {user?.plan === 'pro' ? (
              <span className="flex items-center text-violet-600">
                <span className="mr-2 h-2 w-2 rounded-full bg-violet-500"></span>
                Plano Premium
              </span>
            ) : (
              <span className="flex items-center text-slate-500">
                <span className="mr-2 h-2 w-2 rounded-full bg-slate-400"></span>
                Plano Gratuito
              </span>
            )}
          </p>
        </div>

        <div className="relative z-50 flex items-center space-x-3 pointer-events-auto">
          <Link to="/app/settings">
            <Button variant="outline" size="icon" className="rounded-full border-slate-200 bg-white">
              <Settings className="h-5 w-5 text-slate-600" />
            </Button>
          </Link>
          <div className="mx-2 h-6 w-px bg-slate-200"></div>
          <Button
            id="logout-btn"
            type="button"
            variant="outline"
            size="icon"
            className="rounded-full border-slate-200 bg-white hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            onMouseDown={() => console.log('Logout: mousedown no botão')}
            onClickCapture={() => console.log('Logout: click capture no botão')}
            onClick={handleLogout}
            title="Sair"
            aria-label="Sair"
          >
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  )
}
