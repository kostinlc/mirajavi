import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getGeneralSettings,
  updateGeneralSettings,
  getGoogleStatus,
  connectGoogle,
  disconnectGoogle,
  getCrmSettings,
  updateCrmSettings,
  getAiSettings,
  updateAiSettings,
  getBudgets,
  getNotificationsSettings,
  updateNotificationsSettings,
  getSecuritySettings,
  updateSecuritySettings,
  requestDataExport,
  deleteOrganization,
  type GeneralSettings,
  type GoogleStatus,
  type CrmSettings,
  type AiSettings,
  type Budgets,
  type NotificationsSettings,
  type SecuritySettings,
} from './api'
import { queryKeys } from '../../lib/queryKeys'
import { useSessionStore } from '../../store/session'

export function useGeneralSettings() {
  const token = useSessionStore((s) => s.token)
  return useQuery<GeneralSettings, Error>({
    queryKey: [...queryKeys.settings.general],
    queryFn: getGeneralSettings,
    staleTime: 60_000,
    enabled: !!token,
  })
}

export function useUpdateGeneralSettings() {
  const qc = useQueryClient()
  return useMutation<{ ok: boolean }, Error, GeneralSettings>({
    mutationFn: updateGeneralSettings,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.settings.general })
    },
  })
}

export function useGoogleStatus() {
  const token = useSessionStore((s) => s.token)
  return useQuery<GoogleStatus, Error>({
    queryKey: [...queryKeys.integrations.google.status],
    queryFn: getGoogleStatus,
    staleTime: 60_000,
    enabled: !!token,
  })
}

export function useConnectGoogle() {
  const qc = useQueryClient()
  return useMutation<{ ok: boolean }, Error, void>({
    mutationFn: connectGoogle,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.integrations.google.status })
    },
  })
}

export function useDisconnectGoogle() {
  const qc = useQueryClient()
  return useMutation<{ ok: boolean }, Error, void>({
    mutationFn: disconnectGoogle,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.integrations.google.status })
    },
  })
}

export function useCrmSettings() {
  const token = useSessionStore((s) => s.token)
  return useQuery<CrmSettings, Error>({
    queryKey: [...queryKeys.settings.crm],
    queryFn: getCrmSettings,
    staleTime: 60_000,
    enabled: !!token,
  })
}

export function useUpdateCrmSettings() {
  const qc = useQueryClient()
  return useMutation<{ ok: boolean }, Error, CrmSettings>({
    mutationFn: updateCrmSettings,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.settings.crm })
    },
  })
}

export function useAiSettings() {
  const token = useSessionStore((s) => s.token)
  return useQuery<AiSettings, Error>({
    queryKey: [...queryKeys.settings.ai],
    queryFn: getAiSettings,
    staleTime: 60_000,
    enabled: !!token,
  })
}

export function useUpdateAiSettings() {
  const qc = useQueryClient()
  return useMutation<{ ok: boolean }, Error, AiSettings>({
    mutationFn: updateAiSettings,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.settings.ai })
    },
  })
}

export function useBudgets() {
  const token = useSessionStore((s) => s.token)
  return useQuery<Budgets, Error>({
    queryKey: [...queryKeys.limits.budgets],
    queryFn: getBudgets,
    staleTime: 60_000,
    enabled: !!token,
  })
}

export function useNotificationsSettings() {
  const token = useSessionStore((s) => s.token)
  return useQuery<NotificationsSettings, Error>({
    queryKey: [...queryKeys.settings.notifications],
    queryFn: getNotificationsSettings,
    staleTime: 60_000,
    enabled: !!token,
  })
}

export function useUpdateNotificationsSettings() {
  const qc = useQueryClient()
  return useMutation<{ ok: boolean }, Error, NotificationsSettings>({
    mutationFn: updateNotificationsSettings,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.settings.notifications })
    },
  })
}

export function useSecuritySettings() {
  const token = useSessionStore((s) => s.token)
  return useQuery<SecuritySettings, Error>({
    queryKey: [...queryKeys.settings.security],
    queryFn: getSecuritySettings,
    staleTime: 60_000,
    enabled: !!token,
  })
}

export function useUpdateSecuritySettings() {
  const qc = useQueryClient()
  return useMutation<{ ok: boolean }, Error, SecuritySettings>({
    mutationFn: updateSecuritySettings,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.settings.security })
    },
  })
}

export function useRequestDataExport() {
  return useMutation<{ status: 'requested' }, Error, void>({ mutationFn: requestDataExport })
}

export function useDeleteOrganization() {
  return useMutation<{ ok: boolean }, Error, void>({ mutationFn: deleteOrganization })
}