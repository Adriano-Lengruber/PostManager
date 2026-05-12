import { Link, useLocation } from 'react-router-dom'
import { BarChart3, Calendar, Home, PlusCircle, Settings, User, Shield, Flame, Link2, SlidersHorizontal } from 'lucide-react'
import { cn } from '@/utils'
import { useAuthStore } from '@/stores'

const sidebarItems = [
  {
    title: 'Dashboard',
    href: '/app/dashboard',
    icon: Home,
  },
  {
    title: 'Trend Catcher',
    href: '/app/trends',
    icon: Flame,
  },
  {
    title: 'Criar Conteúdo',
    href: '/app/create',
    icon: PlusCircle,
  },
  {
    title: 'Calendário',
    href: '/app/calendar',
    icon: Calendar,
  },
  {
    title: 'Contas',
    href: '/app/accounts',
    icon: Link2,
  },
  {
    title: 'Analytics',
    href: '/app/analytics',
    icon: BarChart3,
  },
  {
    title: 'Perfil',
    href: '/app/profile',
    icon: User,
  },
  {
    title: 'Configurações',
    href: '/app/settings',
    icon: SlidersHorizontal,
  },
  {
    title: 'Debug',
    href: '/app/debug',
    icon: Settings,
  },
]

export default function Sidebar() {
  const location = useLocation()
  const { user } = useAuthStore()

  return (
    <aside className="hidden w-72 shrink-0 border-r border-slate-200/80 bg-white/85 backdrop-blur-xl xl:flex xl:flex-col">
      <div className="border-b border-slate-200/80 px-6 py-6">
        <Link to="/" className="flex items-center space-x-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-indigo-600 to-sky-500 shadow-lg shadow-violet-200">
            <span className="text-white font-bold text-sm">AC</span>
          </div>
          <span className="text-xl font-semibold bg-gradient-to-r from-slate-950 to-slate-500 bg-clip-text text-transparent">
            AutoCreate AI
          </span>
        </Link>
        <p className="mt-4 text-sm leading-6 text-slate-500">
          Studio local-first para criacao, agendamento, observabilidade e operacao de conteudo com IA.
        </p>
      </div>

      <nav className="flex-1 px-4 py-6">
        <ul className="space-y-1">
          {sidebarItems.map((item) => (
            <li key={item.href}>
              <Link
                to={item.href}
                className={cn(
                  'flex items-center space-x-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-200',
                  location.pathname === item.href
                    ? 'bg-slate-950 text-white shadow-lg shadow-slate-200'
                    : 'text-slate-500 hover:bg-slate-100/80 hover:text-slate-900'
                )}
              >
                <item.icon className={cn(
                  "h-5 w-5",
                  location.pathname === item.href ? "text-white" : "text-slate-400"
                )} />
                <span>{item.title}</span>
              </Link>
            </li>
          ))}
          {user?.is_admin && (
            <li className="mt-4 border-t border-slate-200 pt-4">
              <Link
                to="/app/admin"
                className={cn(
                  'flex items-center space-x-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-200',
                  location.pathname === '/app/admin'
                    ? 'bg-slate-950 text-white shadow-lg shadow-slate-200'
                    : 'text-slate-500 hover:bg-slate-100/80 hover:text-slate-900'
                )}
              >
                <Shield className={cn(
                  "h-5 w-5",
                  location.pathname === '/app/admin' ? "text-white" : "text-slate-400"
                )} />
                <span>Admin</span>
              </Link>
            </li>
          )}
        </ul>
      </nav>
      <div className="m-4 rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
        <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Modo atual</p>
        <p className="mt-2 text-sm font-medium text-slate-900">Local-first studio</p>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Prioriza Supabase local, modelos locais e fallback externo controlado.
        </p>
      </div>
    </aside>
  )
}
