import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'
import { debugLogger } from '@/lib/debug'

export default function EmailCallbackPage() {
  const navigate = useNavigate()
  const [hashError, setHashError] = useState<string | null>(null)
  const [hashErrorCode, setHashErrorCode] = useState<string | null>(null)
  const [hashErrorDescription, setHashErrorDescription] = useState<string | null>(null)

  useEffect(() => {
    const processCallback = async () => {
      try {
        // Analisa erros presentes no hash
        const hash = window.location.hash || ''
        const params = new URLSearchParams(hash.replace(/^#/, ''))
        const err = params.get('error')
        const code = params.get('error_code')
        const desc = params.get('error_description')
        if (err) {
          setHashError(err)
          setHashErrorCode(code)
          setHashErrorDescription(desc)
          debugLogger.warn('EmailCallback: hash error detectado', { err, code, desc })
        }

        // First, attempt to recover session via hash parameters handled by Supabase
        const { data, error } = await supabase.auth.getSession()
        if (error) throw error

        // If session exists, go to dashboard
        if (data.session) {
          navigate('/app/dashboard', { replace: true })
          return
        }

        // If session is missing, prompt login with option to resend
        toast.error((hashErrorDescription || 'Link inválido ou expirado. Faça login e reenvie a confirmação.').replace(/\+/g, ' '))
        navigate('/auth/login', { replace: true })
      } catch (err: any) {
        debugLogger.error('EmailCallback: falha ao verificar', err)
        toast.error(err.message || 'Falha ao verificar confirmação')
        navigate('/auth/login', { replace: true })
      }
    }

    processCallback()
  }, [navigate])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <p className="text-lg text-gray-700">Verificando confirmação de email...</p>
        {hashError && (
          <div className="mt-3 text-sm text-amber-800 bg-amber-50 border border-amber-300 rounded p-3">
            <p className="font-semibold">Erro: {hashErrorCode || hashError}</p>
            {hashErrorDescription && (
              <p className="mt-1">{hashErrorDescription.replace(/\+/g, ' ')}</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}