import { Outlet, Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, CalendarClock, Gauge, Lock, ShieldCheck } from 'lucide-react'

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(168,85,247,0.18),transparent_34%),radial-gradient(circle_at_80%_20%,rgba(34,211,238,0.10),transparent_22%)]" />
      <div className="relative mx-auto flex min-h-screen max-w-7xl items-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid w-full gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <section className="hidden lg:block">
            <Badge className="border border-violet-400/30 bg-violet-500/10 text-violet-100">
              Entrada para a plataforma operacional de conteúdo
            </Badge>
            <h1 className="mt-6 max-w-3xl text-5xl font-semibold tracking-tight text-white">
              Entre para criar, publicar, monitorar e recuperar a operação no mesmo fluxo.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              O cadastro não leva para uma ferramenta genérica de posts. Ele abre a porta para uma plataforma que está sendo construída para unir IA, publicação backend-first e recuperação operacional.
            </p>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {[
                {
                  title: 'Fila com contexto',
                  description: 'Publicação, cooldown, retry e DLQ deixam a operação mais explicável.',
                  icon: Gauge,
                },
                {
                  title: 'Recuperação guiada',
                  description: 'A plataforma aponta o próximo passo quando conta, token ou conector saem do ideal.',
                  icon: ShieldCheck,
                },
                {
                  title: 'Calendário operacional',
                  description: 'Criação, agenda e leitura do que precisa de atenção convivem no mesmo produto.',
                  icon: CalendarClock,
                },
                {
                  title: 'Direção local-first',
                  description: 'Mais controle sobre dados, stack e modelos quando privacidade importa.',
                  icon: Lock,
                },
              ].map((item) => (
                <div key={item.title} className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                  <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-200">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <p className="text-base font-medium text-white">{item.title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{item.description}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex items-center gap-4 text-sm text-slate-300">
              <Link to="/" className="inline-flex items-center gap-2 text-violet-200 hover:text-white">
                Revisitar a landing
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/pricing" className="inline-flex items-center gap-2 text-cyan-200 hover:text-white">
                Ver pricing
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>

          <div className="w-full max-w-md justify-self-center lg:justify-self-end">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  )
}
