import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../lib/queryKeys'
import { useToast } from '../../components/ui/use-toast'
import { getMe } from '../auth/api'
import {
  updateMe,
  getMyPreferences,
  updateMyPreferences,
  getSessions,
  revokeOtherSessions,
  changePassword,
  disconnectGoogleAccount,
  logout,
  deleteMyAccount,
  type MyPreferences,
  type ChangePasswordInput,
} from './api'

export function useMyProfile() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: getMe,
    staleTime: 60_000,
  })
}

export function useUpdateMyProfile() {
  const qc = useQueryClient()
  const { toast } = useToast()
  return useMutation<{ ok: boolean }, Error, { full_name?: string; picture_url?: string}>({
    mutationFn: (data) => updateMe(data),
    onSuccess: async () => {
      toast({ title: 'Perfil actualizado', description: 'Se guardaron los cambios', variant: 'success' })
      await qc.invalidateQueries({ queryKey: queryKeys.me })
    },
    onError: (error) => {
      const msg = error instanceof Error ? error.message : 'Error al guardar perfil'
      toast({ title: 'Error', description: msg, variant: 'error' })
    },
  })
}

export function useMyPreferences() {
  return useQuery<MyPreferences, Error>({
    queryKey: [...queryKeys.account.preferences],
    queryFn: getMyPreferences,
    staleTime: 60_000,
  })
}

export function useUpdateMyPreferences() {
  const qc = useQueryClient()
  const { toast } = useToast()
  return useMutation<{ ok: boolean }, Error, MyPreferences>({
    mutationFn: updateMyPreferences,
    onSuccess: async () => {
      toast({ title: 'Preferencias guardadas', description: 'Se actualizaron tus preferencias', variant: 'success' })
      await qc.invalidateQueries({ queryKey: queryKeys.account.preferences })
    },
    onError: (error) => {
      const msg = error instanceof Error ? error.message : 'Error al guardar preferencias'
      toast({ title: 'Error', description: msg, variant: 'error' })
    },
  })
}

export function useSessions() {
  return useQuery({
    queryKey: [...queryKeys.account.sessions],
    queryFn: getSessions,
    staleTime: 30_000,
  })
}

export function useRevokeOtherSessions() {
  const qc = useQueryClient()
  const { toast } = useToast()
  return useMutation<{ ok: boolean }, Error, void>({
    mutationFn: revokeOtherSessions,
    onSuccess: async () => {
      toast({ title: 'Sesiones cerradas', description: 'Se cerraron otras sesiones', variant: 'success' })
      await qc.invalidateQueries({ queryKey: queryKeys.account.sessions })
    },
    onError: (error) => {
      const msg = error instanceof Error ? error.message : 'Error al cerrar otras sesiones'
      toast({ title: 'Error', description: msg, variant: 'error' })
    },
  })
}

export function useChangePassword() {
  const { toast } = useToast()
  return useMutation<{ ok: boolean }, Error, ChangePasswordInput>({
    mutationFn: changePassword,
    onSuccess: () => {
      toast({ title: 'Contraseña cambiada', description: 'Tu contraseña fue actualizada', variant: 'success' })
    },
    onError: (error) => {
      const msg = error instanceof Error ? error.message : 'Error al cambiar la contraseña'
      toast({ title: 'Error', description: msg, variant: 'error' })
    },
  })
}

export function useDisconnectGoogleAccount() {
  const { toast } = useToast()
  return useMutation<{ ok: boolean }, Error, void>({
    mutationFn: disconnectGoogleAccount,
    onSuccess: () => {
      toast({ title: 'Google desconectado', description: 'Se desvinculó tu cuenta Google', variant: 'success' })
    },
    onError: (error) => {
      const msg = error instanceof Error ? error.message : 'Error al desconectar Google'
      toast({ title: 'Error', description: msg, variant: 'error' })
    },
  })
}

export function useLogout() {
  const { toast } = useToast()
  return useMutation<{ ok: boolean }, Error, void>({
    mutationFn: logout,
    onSuccess: () => {
      toast({ title: 'Sesión cerrada', description: 'Hasta pronto', variant: 'success' })
      window.location.href = '/login'
    },
    onError: (error) => {
      const msg = error instanceof Error ? error.message : 'Error al cerrar sesión'
      toast({ title: 'Error', description: msg, variant: 'error' })
    },
  })
}

export function useDeleteMyAccount() {
  const { toast } = useToast()
  return useMutation<{ ok: boolean }, Error, void>({
    mutationFn: deleteMyAccount,
    onSuccess: () => {
      toast({ title: 'Cuenta eliminada', description: 'Tu cuenta ha sido marcada para eliminación', variant: 'success' })
      window.location.href = '/login'
    },
    onError: (error) => {
      const msg = error instanceof Error ? error.message : 'Error al eliminar la cuenta'
      toast({ title: 'Error', description: msg, variant: 'error' })
    },
  })
}