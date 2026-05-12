import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  quarantineScheduledPost,
  fetchConnectors,
  fetchOpsSummary,
  refreshConnectorAccountToken,
  requeueScheduledPost,
  runScheduledPostNow,
  runScheduler,
  startConnectorAuth,
  syncConnectorAccount,
  testConnector,
  type ConnectorStatus,
} from '@/lib/ops-api'

const opsSummaryKey = ['ops-summary']
const connectorsKey = ['ops-connectors']

export function useOpsSummary() {
  return useQuery({
    queryKey: opsSummaryKey,
    queryFn: fetchOpsSummary,
    refetchInterval: 15000,
  })
}

export function useRunScheduler() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: runScheduler,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: opsSummaryKey })
      await queryClient.invalidateQueries({ queryKey: ['workspace-snapshot'] })
      toast.success(
        result.processedCount
          ? `${result.processedCount} agendamento(s) processado(s) pelo scheduler.`
          : 'Nenhum agendamento pendente para processar agora.'
      )
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Falha ao executar o scheduler local.')
    },
  })
}

export function useConnectors() {
  return useQuery({
    queryKey: connectorsKey,
    queryFn: fetchConnectors,
    refetchInterval: 30000,
  })
}

export function useTestConnector() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (platform: ConnectorStatus['platform']) => testConnector(platform),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: connectorsKey })
      await queryClient.invalidateQueries({ queryKey: opsSummaryKey })
      toast.success(result.message)
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Falha ao testar o conector.')
    },
  })
}

export function useStartConnectorAuth() {
  return useMutation({
    mutationFn: startConnectorAuth,
    onSuccess: (result) => {
      if (result.authUrl) {
        window.open(result.authUrl, '_blank', 'noopener,noreferrer')
        toast.success('Fluxo OAuth iniciado em uma nova janela.')
        return
      }

      toast.warning(result.message)
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Falha ao iniciar o OAuth do conector.')
    },
  })
}

export function useSyncConnectorAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: syncConnectorAccount,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: connectorsKey })
      await queryClient.invalidateQueries({ queryKey: opsSummaryKey })
      await queryClient.invalidateQueries({ queryKey: ['workspace-snapshot'] })
      toast.success(result.message)
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Falha ao sincronizar a conta.')
    },
  })
}

export function useRefreshConnectorAccountToken() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: refreshConnectorAccountToken,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: connectorsKey })
      await queryClient.invalidateQueries({ queryKey: opsSummaryKey })
      await queryClient.invalidateQueries({ queryKey: ['workspace-snapshot'] })
      toast.success(result.message)
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Falha ao renovar o token da conta.')
    },
  })
}

export function useRunScheduledPostNow() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: runScheduledPostNow,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: opsSummaryKey })
      await queryClient.invalidateQueries({ queryKey: ['workspace-snapshot'] })
      toast.success(
        result.processedCount
          ? 'Item processado pelo backend operacional.'
          : 'Nenhum item foi processado nesta tentativa.'
      )
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Falha ao processar o item da fila.')
    },
  })
}

export function useRequeueScheduledPost() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: requeueScheduledPost,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: opsSummaryKey })
      await queryClient.invalidateQueries({ queryKey: ['workspace-snapshot'] })
      if (result.schedulerResult?.processedCount) {
        toast.success(
          result.requeuedCount && result.requeuedCount > 1
            ? `${result.requeuedCount} item(ns) recolocado(s) na fila e processado(s) pelo backend operacional.`
            : 'Falha recolocada na fila e processada pelo backend operacional.'
        )
      } else if (result.schedulerResult?.failedCount) {
        toast.error(result.schedulerResult.failed[0]?.error || 'O item foi recolocado na fila, mas voltou a falhar.')
      } else {
        toast.success(result.message)
      }
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Falha ao recolocar o item na fila.')
    },
  })
}

export function useQuarantineScheduledPost() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: quarantineScheduledPost,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: opsSummaryKey })
      await queryClient.invalidateQueries({ queryKey: ['workspace-snapshot'] })
      toast.success(result.message)
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Falha ao mover o item para quarentena.')
    },
  })
}
