import React, { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AppRouter } from './router'
import { Button } from '../components/ui/Button'
import { useUIStore } from '../store/ui'
import { Toaster } from '../components/ui/Toaster'
import { useSessionStore } from '../store/session'
import { useToast } from '../components/ui/use-toast'
import { useMe } from '../features/auth/hooks'
import { Sidebar } from '../components/app/Sidebar'
import { LogOut, Sun, Moon, Globe, Bot, X, ExternalLink } from 'lucide-react'
import { ChatWidget } from '../features/ai/ChatWidget'
import { useLanguage } from '../providers/LanguageProvider'

export const AppShell: React.FC = () => {
  const { pathname } = useLocation()
  const theme = useUIStore((s) => s.theme)
  const toggleTheme = useUIStore((s) => s.toggleTheme)
  const token = useSessionStore((s) => s.token)
  const logout = useSessionStore((s) => s.logout)
  const { toast } = useToast()
  // Hidratar usuario (hook maneja enabled según token)
  useMe()
  const user = useSessionStore((s) => s.user)
  const { lang, setLang, t } = useLanguage()
  const [showAccountModal, setShowAccountModal] = useState(false)
  const [showLangMenu, setShowLangMenu] = useState(false)
  // Chat global: burbuja con mini chat
  const [showChat, setShowChat] = useState(false)
  const [miniMsg, setMiniMsg] = useState('')

  // Mejora UX: cerrar con Escape cuando el mini chat está abierto
  useEffect(() => {
    if (!showChat) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowChat(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showChat])

  const onLogout = () => {
    logout()
    toast({ title: 'Sesión cerrada', description: 'Has salido de tu cuenta', variant: 'success' })
    window.location.href = '/login'
  }

  // En rutas públicas (login/signup/auth), renderizamos sólo el contenido
  const isPublicRoute =
    pathname.startsWith('/login') ||
    pathname.startsWith('/signup') ||
    pathname.startsWith('/auth/window') ||
    pathname.startsWith('/auth/callback')

  if (isPublicRoute) {
    return (
      <div className="min-h-screen">
        <AppRouter />
        <Toaster />
      </div>
    )
  }

  return (
    <div className="h-full flex">
      <Sidebar variant="mini" />
      <div className="flex-1 flex flex-col">
        <header className="border-b border-gray-200 dark:border-gray-800 p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link to="/dashboard" className="font-semibold">{t('dashboard')}</Link>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAccountModal(true)}
              className="h-8 w-8 rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-center"
              aria-label="Cuenta"
              title={user?.name ?? user?.email ?? 'Cuenta'}
            >
              <span className="text-xs font-semibold">
                {(user?.name ?? user?.email ?? 'U')
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
            </button>
            <Button
              variant="secondary"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? t('theme_dark') : t('theme_light')}
              title={theme === 'light' ? t('theme_dark') : t('theme_light')}
              className="inline-flex items-center justify-center"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </Button>
            {/* Language selector */}
            <div className="relative">
              <Button
                variant="secondary"
                onClick={() => setShowLangMenu((s) => !s)}
                aria-haspopup="menu"
                aria-expanded={showLangMenu}
                title={t('language')}
                className="inline-flex items-center justify-center gap-1"
              >
                <Globe className="h-4 w-4" />
                <span className="text-xs uppercase">{lang}</span>
              </Button>
              {showLangMenu && (
                <div role="menu" className="absolute right-0 mt-1 w-36 rounded-md border bg-white dark:bg-gray-900 shadow-lg z-10">
                  <button
                    role="menuitem"
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={() => { setLang('es'); setShowLangMenu(false) }}
                  >{t('spanish')} (ES)</button>
                  <button
                    role="menuitem"
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={() => { setLang('en'); setShowLangMenu(false) }}
                  >{t('english')} (EN)</button>
                  <button
                    role="menuitem"
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={() => { setLang('pt'); setShowLangMenu(false) }}
                  >{t('portuguese')} (PT)</button>
                </div>
              )}
            </div>
            {!token ? (
              <Link to="/login">
                <Button>{t('login')}</Button>
              </Link>
            ) : null}
          </div>
        </header>
        <main className="p-4 flex-1 overflow-auto">
          <AppRouter />
        </main>
      </div>
      <Toaster />

      {/* Burbuja de chat de IA y panel mini chat */}
      <button
        onClick={() => setShowChat((s) => !s)}
        aria-label={showChat ? t('close_chat') : t('open_chat')}
        title={showChat ? t('close_chat') : t('open_chat')}
        className="fixed bottom-6 right-6 h-12 w-12 rounded-full bg-richblack text-white shadow-lg flex items-center justify-center hover:bg-richblack/90"
      >
        <Bot className="h-6 w-6" />
      </button>

      {showChat && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mini-chat-title"
          className="fixed bottom-20 right-6 w-[400px] md:w-[420px] max-w-[92vw] h-[60vh] md:h-[60vh] bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border border-intergalactic/30 dark:border-intergalactic/40 rounded-2xl shadow-2xl flex flex-col"
          style={{ resize: 'both' }}
        >
          <div className="p-2 border-b border-intergalactic/30 dark:border-intergalactic/40 flex items-center justify-between bg-gradient-to-r from-columbia to-cloud dark:from-gray-800 dark:to-gray-900">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-richblack dark:text-cloud" />
              <h1 id="mini-chat-title" className="text-base md:text-lg font-bold text-richblack dark:text-cloud">MindLy</h1>
            </div>
            <div className="flex items-center gap-1">
              <a
                href="/chat"
                aria-label={t('go_to_chat')}
                title={t('go_to_chat')}
                className="h-8 w-8 rounded-md border border-gray-300 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 flex items-center justify-center hover:bg-white"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
              <button
                className="h-8 w-8 rounded-md border border-gray-300 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 flex items-center justify-center hover:bg-white"
                aria-label={t('close')}
                title={t('close')}
                onClick={() => setShowChat(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 p-2 text-sm transition-all duration-200 ease-out overflow-auto">
            <ChatWidget compact />
          </div>
          {/* Fallback: input propio para enviar rápidamente al chat completo si el widget compacto no muestra entrada */}
          <div className="border-t border-intergalactic/30 dark:border-intergalactic/40 p-2 flex items-center gap-2 bg-white/80 dark:bg-gray-900/80">
            <input
              className="flex h-10 w-full rounded-md border border-richblack/30 px-3 py-2 placeholder:text-richblack/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-columbia disabled:cursor-not-allowed disabled:opacity-50 dark:border-columbia/40 dark:text-cloud text-sm bg-white dark:bg-gray-800"
              placeholder="Escribe tu mensaje"
              aria-label="Mensaje"
              value={miniMsg}
              onChange={(e) => setMiniMsg(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && miniMsg.trim()) {
                  window.location.href = `/chat?q=${encodeURIComponent(miniMsg.trim())}`
                  setShowChat(false)
                  setMiniMsg('')
                }
              }}
            />
            <Button
              aria-label="Enviar"
              className="h-8 px-3"
              onClick={() => {
                if (!miniMsg.trim()) return
                window.location.href = `/chat?q=${encodeURIComponent(miniMsg.trim())}`
                setShowChat(false)
                setMiniMsg('')
              }}
            >
              Enviar
            </Button>
          </div>
        </div>
      )}

      {/* Modal de Cuenta: información de usuario, ajustes, cuenta */}
      {showAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-[95vw] max-w-2xl rounded-lg border bg-white p-4 dark:bg-gray-900">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-center">
                  <span className="text-xs font-semibold">
                    {(user?.name ?? user?.email ?? 'U').split(' ').map((p) => p[0]).join('').slice(0,2).toUpperCase()}
                  </span>
                </div>
                <div className="text-sm font-medium">Cuenta</div>
              </div>
              <button
                className="rounded-md border px-2 py-1 text-xs"
                onClick={() => setShowAccountModal(false)}
                aria-label="Cerrar"
                title="Cerrar"
              >
                ×
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-md border p-3">
                <div className="text-sm font-semibold mb-2">Información de usuario</div>
                <div className="text-xs">Nombre: {user?.name ?? '—'}</div>
                <div className="text-xs">Email: {user?.email ?? '—'}</div>
                <div className="text-xs">ID: {user?.id ?? '—'}</div>
                <div className="text-xs">Estado: {token ? 'Autenticado' : 'Invitado'}</div>
              </div>
              <div className="rounded-md border p-3">
                <div className="text-sm font-semibold mb-2">Ajustes</div>
                <div className="text-xs">Tema actual: {theme}</div>
                <div className="mt-2">
                  <Button variant="secondary" onClick={toggleTheme} size="sm">Alternar tema</Button>
                </div>
              </div>
              <div className="rounded-md border p-3">
                <div className="text-sm font-semibold mb-2">Cuenta</div>
                {token ? (
                  <Button onClick={onLogout} variant="secondary" className="inline-flex items-center gap-2" size="sm">
                    <LogOut className="h-4 w-4" /> Cerrar sesión
                  </Button>
                ) : (
                  <Link to="/login" className="inline-block">
                    <Button size="sm">Login</Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
