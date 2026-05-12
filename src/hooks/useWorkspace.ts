import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { publishScheduledPostNow } from '@/lib/ops-api'
import { supabase } from '@/lib/supabase'
import {
  createPostWithWorkflow,
  disconnectSocialAccount,
  ensureWorkspaceSeeded,
  getWorkspaceSnapshot,
  upsertSocialAccount,
  type CreatePostInput,
  type UpsertSocialAccountInput,
} from '@/lib/workspace'
import { useAuthStore } from '@/stores'

const workspaceKey = (userId?: string) => ['workspace-snapshot', userId]

export function useWorkspaceSnapshot() {
  const user = useAuthStore((state) => state.user)

  return useQuery({
    queryKey: workspaceKey(user?.id),
    enabled: !!supabase && !!user?.id,
    queryFn: async () => {
      if (!supabase || !user) {
        throw new Error('Supabase ou usuario indisponivel.')
      }

      await ensureWorkspaceSeeded(supabase, user)
      return getWorkspaceSnapshot(supabase, user.id)
    },
  })
}

export function useCreatePostWorkflow() {
  const user = useAuthStore((state) => state.user)
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: Omit<CreatePostInput, 'userId'>) => {
      if (!supabase || !user) {
        throw new Error('Sessao indisponivel.')
      }

      return createPostWithWorkflow(supabase, {
        ...input,
        userId: user.id,
      })
    },
    onSuccess: async (result, variables) => {
      let handledWarning = false

      if (variables.mode === 'published' && result.publishNowQueued && result.scheduledPostId) {
        try {
          const publishResult = await publishScheduledPostNow(result.scheduledPostId)
          const postedNow = publishResult.processedCount > 0
          const failedNow = publishResult.failedCount > 0

          if (postedNow) {
            toast.success('Publicação concluída pelo backend operacional.')
          } else if (failedNow) {
            const failure = publishResult.failed[0]
            if (failure?.retryable && failure.nextRetryAt) {
              toast.warning(
                `A publicação entrou na fila operacional e aguarda retry automático em ${formatRetryEta(
                  failure.nextRetryAt
                )}.`
              )
            } else {
              const failureMessage =
                failure?.error || 'A publicação entrou na fila operacional, mas falhou no processamento imediato.'
              toast.error(failureMessage)
            }
          } else {
            toast.success('Publicação enfileirada no backend operacional.')
          }
        } catch (error: any) {
          toast.warning(
            error?.message
              ? `${error.message} O post permanece salvo na fila operacional para processamento posterior.`
              : 'Falha ao acionar o processamento imediato no backend operacional. O post permanece salvo na fila operacional para processamento posterior.'
          )
        }
      }

      await queryClient.invalidateQueries({ queryKey: workspaceKey(user?.id) })
      await queryClient.invalidateQueries({ queryKey: ['ops-summary'] })
      if (variables.mode === 'scheduled') {
        toast.success('Post agendado com sucesso.')
      } else if (variables.mode === 'published') {
        if (result.savedAsDraft) {
          toast.warning('Post salvo como rascunho até que a conta da plataforma seja conectada.')
          handledWarning = true
        }
      } else {
        toast.success('Rascunho salvo com sucesso.')
      }

      if (result.warning && !handledWarning) {
        toast.warning(result.warning)
      }
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Falha ao salvar o post.')
    },
  })
}

function formatRetryEta(iso: string) {
  const retryAt = new Date(iso)
  const diffMs = retryAt.getTime() - Date.now()
  if (diffMs <= 0) {
    return 'instantes'
  }

  const totalMinutes = Math.ceil(diffMs / 60000)
  if (totalMinutes < 60) {
    return `${retryAt.toLocaleString('pt-BR')} (${totalMinutes} min)`
  }

  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${retryAt.toLocaleString('pt-BR')} (${hours}h${minutes ? ` ${minutes}min` : ''})`
}

export function useUpsertSocialAccount() {
  const user = useAuthStore((state) => state.user)
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: Omit<UpsertSocialAccountInput, 'userId'>) => {
      if (!supabase || !user) {
        throw new Error('Sessao indisponivel.')
      }

      return upsertSocialAccount(supabase, { ...input, userId: user.id })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: workspaceKey(user?.id) })
      toast.success('Conta social atualizada.')
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Falha ao salvar a conta social.')
    },
  })
}

export function useDisconnectSocialAccount() {
  const user = useAuthStore((state) => state.user)
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (accountId: string) => {
      if (!supabase) {
        throw new Error('Supabase indisponivel.')
      }

      return disconnectSocialAccount(supabase, accountId)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: workspaceKey(user?.id) })
      toast.success('Conta desconectada.')
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Falha ao desconectar a conta.')
    },
  })
}
