import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getMe, signIn, signUp, type SignInInput, type SignUpInput, type MeResponse } from './api'
import { useSessionStore } from '../../store/session'
import { queryKeys } from '../../lib/queryKeys'
import { useToast } from '../../components/ui/use-toast'

export function useSignIn() {
  const login = useSessionStore((s) => s.login)
  const { toast } = useToast()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: SignInInput) => signIn(data),
    onSuccess: async (res) => {
      login(res.access_token)
      toast({ title: 'Bienvenido', description: 'Sesión iniciada', variant: 'success' })
      // Prefetch /me y redirigir
      try {
        await qc.prefetchQuery({ queryKey: queryKeys.me, queryFn: getMe })
      } catch {}
      window.location.href = '/dashboard'
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : 'Error al iniciar sesión'
      toast({ title: 'Error al iniciar sesión', description: msg, variant: 'error' })
    },
  })
}

export function useSignUp() {
  const login = useSessionStore((s) => s.login)
  const { toast } = useToast()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: SignUpInput) => signUp(data),
    onSuccess: async (res) => {
      login(res.access_token)
      toast({ title: 'Cuenta creada', description: 'Sesión iniciada', variant: 'success' })
      // Prefetch /me y redirigir
      try {
        await qc.prefetchQuery({ queryKey: queryKeys.me, queryFn: getMe })
      } catch {}
      window.location.href = '/dashboard'
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : 'Error al registrar'
      toast({ title: 'Error al registrar', description: msg, variant: 'error' })
    },
  })
}

export function useMe() {
  const token = useSessionStore((s) => s.token)
  const { toast } = useToast()
  const query = useQuery<MeResponse, Error>({
    queryKey: queryKeys.me,
    queryFn: getMe,
    enabled: !!token,
    staleTime: 1000 * 60,
  })

  // Hidratar usuario en el store cuando haya datos
  useEffect(() => {
    if (query.data) {
      useSessionStore.setState({ user: query.data })
    }
  }, [query.data])

  // Notificar errores
  useEffect(() => {
    if (query.error) {
      const msg = query.error instanceof Error ? query.error.message : 'No se pudo obtener el usuario'
      toast({ title: 'Error de sesión', description: msg, variant: 'error' })
    }
  }, [query.error, toast])

  return query
}