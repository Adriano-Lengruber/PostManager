import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { Suspense, lazy, useEffect, type ReactNode } from 'react'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { buildFallbackUser, loadOrCreateUserProfile } from '@/lib/auth-profile'
import { useAuthStore } from '@/stores'
import { debugLogger } from '@/lib/debug'

const LandingPage = lazy(() => import('@/pages/LandingPage'))
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'))
const EmailCallbackPage = lazy(() => import('@/pages/auth/EmailCallbackPage'))
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'))
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage'))
const DebugPage = lazy(() => import('@/pages/debug/DebugPage'))
const CreateContentPage = lazy(() => import('@/pages/create/CreateContentPage'))
const TrendsPage = lazy(() => import('@/pages/trends/TrendsPage'))
const AccountsPage = lazy(() => import('@/pages/accounts/AccountsPage'))
const CalendarPage = lazy(() => import('@/pages/calendar/CalendarPage'))
const AnalyticsPage = lazy(() => import('@/pages/analytics/AnalyticsPage'))
const ProfilePage = lazy(() => import('@/pages/profile/ProfilePage'))
const PricingPage = lazy(() => import('@/pages/PricingPage'))
const AdminPage = lazy(() => import('@/pages/admin/AdminPage'))
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage'))
const AppLayout = lazy(() => import('@/components/layout/AppLayout'))
const AuthLayout = lazy(() => import('@/components/layout/AuthLayout'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
})

const router = createBrowserRouter([
  {
    path: '/',
    element: withSuspense(<LandingPage />),
  },
  {
    path: '/pricing',
    element: withSuspense(<PricingPage />),
  },
  {
    path: '/auth',
    element: withSuspense(<AuthLayout />),
    children: [
      {
        path: 'login',
        element: withSuspense(<LoginPage />),
      },
      {
        path: 'register',
        element: withSuspense(<RegisterPage />),
      },
      {
        path: 'callback',
        element: withSuspense(<EmailCallbackPage />),
      },
      {
        path: 'forgot',
        element: withSuspense(<ForgotPasswordPage />),
      },
      {
        path: 'reset',
        element: withSuspense(<ResetPasswordPage />),
      },
    ],
  },
  {
    path: '/app',
    element: withSuspense(<AppLayout />),
    children: [
      {
        path: 'dashboard',
        element: withSuspense(<DashboardPage />),
      },
      {
        path: 'debug',
        element: withSuspense(<DebugPage />),
      },
      {
        path: 'create',
        element: withSuspense(<CreateContentPage />),
      },
      {
        path: 'trends',
        element: withSuspense(<TrendsPage />),
      },
      {
        path: 'accounts',
        element: withSuspense(<AccountsPage />),
      },
      {
        path: 'calendar',
        element: withSuspense(<CalendarPage />),
      },
      {
        path: 'analytics',
        element: withSuspense(<AnalyticsPage />),
      },
      {
        path: 'profile',
        element: withSuspense(<ProfilePage />),
      },
      {
        path: 'admin',
        element: withSuspense(<AdminPage />),
      },
      {
        path: 'settings',
        element: withSuspense(<SettingsPage />),
      },
    ],
  },
])

function App() {
  const { setUser, setLoading } = useAuthStore()

  useEffect(() => {
    // If Supabase is not configured, unlock UI in demo mode
    if (!isSupabaseConfigured || !supabase) {
      debugLogger.warn('Supabase not configured, unlocking UI')
      setLoading(false)
      return
    }

    // Fallback para evitar spinner infinito se algo travar
    const fallbackUnlock = setTimeout(() => {
      setLoading(false)
      debugLogger.warn('Auth loading fallback triggered, unlocking UI')
    }, 8000)

    // Check active sessions and set the user
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      try {
        if (session?.user) {
          debugLogger.log('Session found', { userId: session.user.id })
          // Sinaliza autenticado imediatamente com dados mínimos
          setUser(buildFallbackUser(session.user) as any)

          // Se estivermos em rotas de auth, força redirecionamento hard para dashboard
          try {
            const path = window.location.pathname || ''
            if (path.startsWith('/auth')) {
              debugLogger.log('Active session on /auth, hard redirect to /app/dashboard')
              window.location.assign('/app/dashboard')
              return
            }
          } catch {}

          const resolvedUser = await loadOrCreateUserProfile(supabase, session.user)
          debugLogger.log('Profile loaded', resolvedUser)
          setUser(resolvedUser)
        } else {
          // Sem sessão: libera UI e garante que não fica em spinner
          debugLogger.warn('No session found')
          setUser(null)
        }
      } finally {
        clearTimeout(fallbackUnlock)
        setLoading(false)
      }
    })

    // Listen for changes on auth state (logged in, signed out, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      debugLogger.log('🔔 Auth state change', { event, hasSession: !!session })
      
      if (session?.user) {
        // Usuário autenticado - carrega perfil completo
        debugLogger.log('✅ Usuário autenticado detectado', { userId: session.user.id })
        
        try {
          const resolvedUser = await loadOrCreateUserProfile(supabase, session.user)
          debugLogger.log('✅ Perfil resolvido no auth state change', resolvedUser)
          setUser(resolvedUser)
        } catch (error) {
          debugLogger.error('❌ Erro ao processar perfil no auth state change', error)
          setUser(buildFallbackUser(session.user) as any)
        }
      } else {
        // Sem sessão - limpa usuário
        debugLogger.log('🚫 Nenhuma sessão ativa')
        setUser(null)
      }
      
      // Marca que a verificação de auth foi concluída
      setLoading(false)
    })

    return () => {
      clearTimeout(fallbackUnlock)
      subscription.unsubscribe()
    }
  }, [setUser, setLoading])

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster
        position="top-right"
        expand={false}
        richColors
        closeButton
        duration={4000}
      />
    </QueryClientProvider>
  )
}

export default App

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<RouteLoading />}>{node}</Suspense>
}

function RouteLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(139,92,246,0.14),_transparent_28%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)]">
      <div className="rounded-3xl border border-slate-200 bg-white/90 px-6 py-5 shadow-sm">
        <p className="text-sm font-medium text-slate-700">Carregando modulo...</p>
      </div>
    </div>
  )
}
