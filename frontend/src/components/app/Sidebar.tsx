import React, { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useLanguage } from '../../providers/LanguageProvider'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { LayoutDashboard, CalendarDays, MessageSquare, FolderOpen, Settings as SettingsIcon, ChevronDown, ChevronRight, FolderCog, Mail, HardDrive, User, ChevronLeft, ChevronRight as ChevronRightIcon, LogOut } from 'lucide-react'
import { useSessionStore } from '../../store/session'

type NavItem = {
  label: string
  to: string
  icon?: React.ReactNode
}

type SidebarProps = {
  variant?: 'full' | 'mini'
}

export const Sidebar: React.FC<SidebarProps> = ({ variant = 'full' }) => {
  const { pathname } = useLocation()
  const [openSignals, setOpenSignals] = useState(true)
  const [openCRM, setOpenCRM] = useState(true)
  const user = useSessionStore((s) => s.user)
  const [isMini, setIsMini] = useState(variant === 'mini')
  const { t } = useLanguage()

  const isActive = (to: string) => pathname === to

  const topItems: NavItem[] = useMemo(
    () => [
      { label: t('dashboard'), to: '/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
      { label: t('calendar'), to: '/signals/calendar', icon: <CalendarDays className="h-4 w-4" /> },
      { label: t('chat'), to: '/chat', icon: <MessageSquare className="h-4 w-4" /> },
    ],
    [t]
  )

  if (isMini) {
    return (
      <aside className="w-16 p-3 space-y-3 border-r border-columbia dark:border-richblack bg-columbia/40 dark:bg-richblack/60 pb-8 relative">
        {/* Brand */}
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-richblack" />
          <button
            onClick={() => setIsMini(false)}
            aria-label={t('expand')}
            className="p-1 rounded-md hover:bg-magicmint/50 dark:hover:bg-richblack/30"
            title={t('expand')}
          >
            <ChevronRightIcon className="h-4 w-4" />
          </button>
          {/* User indicator */}
          {user ? (
            <div className="text-[10px] text-richblack/70 dark:text-cloud/70 text-center truncate w-full" title={user.name ?? user.email}>
              {user.name ?? user.email}
            </div>
          ) : null}
        </div>

        {/* Icons only navigation */}
        <nav className="flex flex-col items-center gap-2" aria-label="Mini sidebar">
          {[
            { to: '/dashboard', icon: <LayoutDashboard className="h-5 w-5" />, label: t('dashboard') },
            { to: '/signals/calendar', icon: <CalendarDays className="h-5 w-5" />, label: t('calendar') },
            { to: '/signals/drive', icon: <HardDrive className="h-5 w-5" />, label: t('drive') },
            { to: '/signals/gmail', icon: <Mail className="h-5 w-5" />, label: t('gmail') },
            { to: '/crm/projects', icon: <FolderOpen className="h-5 w-5" />, label: t('project') },
            { to: '/crm/tasks', icon: <FolderCog className="h-5 w-5" />, label: t('tasks') },
            { to: '/chat', icon: <MessageSquare className="h-5 w-5" />, label: t('chat') },
            { to: '/settings', icon: <SettingsIcon className="h-5 w-5" />, label: t('settings') },
            { to: '/account', icon: <User className="h-5 w-5" />, label: t('account') },
          ].map((it) => (
            <Link key={`${it.to}-${it.label}`} to={it.to} aria-label={it.label} title={it.label} className="block">
              <div
                className={
                  'flex items-center justify-center rounded-md p-2 transition-colors text-richblack dark:text-cloud ' +
                  (isActive(it.to)
                    ? 'border-l-4 border-richblack bg-transparent'
                    : 'hover:bg-magicmint/40 dark:hover:bg-richblack/20')
                }
              >
              {it.icon}
            </div>
          </Link>
        ))}
      </nav>
        {/* Sign out al fondo */}
        {user ? (
          <button
            onClick={() => useSessionStore.getState().logout()}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 p-2 rounded-md hover:bg-magicmint/50 dark:hover:bg-richblack/30"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <LogOut className="h-5 w-5" />
          </button>
        ) : null}
      </aside>
    )
  }

  return (
    <aside className="w-64 p-3 space-y-3 border-r border-columbia dark:border-richblack bg-columbia/40 dark:bg-richblack/60 pb-8">
      {/* Brand */}
      <div className="px-2">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-full bg-richblack" />
          <div className="font-semibold">MindLytics</div>
          <button
            onClick={() => setIsMini(true)}
            aria-label={t('collapse')}
            className="ml-auto p-1 rounded-md hover:bg-magicmint/50 dark:hover:bg-richblack/30"
            title={t('collapse')}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
        {user ? (
          <div className="text-[11px] text-richblack/70 dark:text-cloud/70 mt-1 truncate" title={user.name ?? user.email}>
            {user.name ?? user.email}
          </div>
        ) : null}
      </div>

      {/* Search */}
      <div className="px-2">
        <Input placeholder={t('search')} aria-label={t('search')} />
      </div>

      {/* Primary items */}
      <nav className="text-sm">
        {topItems.map((it) => (
          <Link key={it.to} to={it.to} className="block">
            <div
              className={
                'flex items-center gap-2 px-2 py-2 rounded-md transition-colors text-richblack dark:text-cloud ' +
                (isActive(it.to)
                  ? 'border-l-4 border-richblack bg-transparent'
                  : 'hover:bg-magicmint/40 dark:hover:bg-richblack/20')
              }
            >
              {it.icon}
              <span>{it.label}</span>
            </div>
          </Link>
        ))}

        {/* Signals group */}
        <div className="mt-2">
          <button
            className="w-full flex items-center justify-between px-2 py-2 rounded-md text-richblack dark:text-cloud hover:bg-magicmint/40 dark:hover:bg-richblack/20"
            onClick={() => setOpenSignals((o) => !o)}
            aria-expanded={openSignals}
          >
            <div className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4" />
              <span>{t('signals')}</span>
            </div>
            {openSignals ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
          {openSignals && (
            <div className="ml-6 mt-1 space-y-1">
              <Link to="/signals/calendar" className="block">
                <div className={
                  'flex items-center gap-2 px-2 py-2 rounded-md text-richblack dark:text-cloud ' +
                  (isActive('/signals/calendar') ? 'border-l-4 border-richblack bg-transparent' : 'hover:bg-magicmint/40 dark:hover:bg-richblack/20')
                }>
                  <CalendarDays className="h-4 w-4" />
                  <span>{t('calendar')}</span>
                </div>
              </Link>
              <Link to="/signals/drive" className="block">
                <div className={
                  'flex items-center gap-2 px-2 py-2 rounded-md text-richblack dark:text-cloud ' +
                  (isActive('/signals/drive') ? 'border-l-4 border-richblack bg-transparent' : 'hover:bg-magicmint/40 dark:hover:bg-richblack/20')
                }>
                  <HardDrive className="h-4 w-4" />
                  <span>{t('drive')}</span>
                </div>
              </Link>
              <Link to="/signals/gmail" className="block">
                <div className={
                  'flex items-center gap-2 px-2 py-2 rounded-md text-richblack dark:text-cloud ' +
                  (isActive('/signals/gmail') ? 'border-l-4 border-richblack bg-transparent' : 'hover:bg-magicmint/40 dark:hover:bg-richblack/20')
                }>
                  <Mail className="h-4 w-4" />
                  <span>{t('gmail')}</span>
                </div>
              </Link>
            </div>
          )}
        </div>

        {/* CRM group */}
        <div className="mt-2">
          <button
            className="w-full flex items-center justify-between px-2 py-2 rounded-md text-richblack dark:text-cloud hover:bg-magicmint/40 dark:hover:bg-richblack/20"
            onClick={() => setOpenCRM((o) => !o)}
            aria-expanded={openCRM}
          >
            <div className="flex items-center gap-2">
              <FolderCog className="h-4 w-4" />
              <span>{t('crm')}</span>
            </div>
            {openCRM ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
          {openCRM && (
            <div className="ml-6 mt-1 space-y-1">
              <Link to="/crm/project" className="block">
                <div className={
                  'flex items-center gap-2 px-2 py-2 rounded-md text-richblack dark:text-cloud ' +
                  (isActive('/crm/project') ? 'border-l-4 border-richblack bg-transparent' : 'hover:bg-magicmint/40 dark:hover:bg-richblack/20')
                }>
                  <FolderOpen className="h-4 w-4" />
                  <span>{t('project')}</span>
                </div>
              </Link>
              <Link to="/crm/tasks" className="block">
                <div className={
                  'flex items-center gap-2 px-2 py-2 rounded-md text-richblack dark:text-cloud ' +
                  (isActive('/crm/tasks') ? 'border-l-4 border-richblack bg-transparent' : 'hover:bg-magicmint/40 dark:hover:bg-richblack/20')
                }>
                  <FolderOpen className="h-4 w-4" />
                  <span>{t('tasks')}</span>
                </div>
              </Link>
            </div>
          )}
        </div>

        {/* Settings */}
        <Link to="/settings" className="block mt-2">
          <div className={
            'flex items-center gap-2 px-2 py-2 rounded-md transition-colors text-richblack dark:text-cloud ' +
                  (isActive('/settings') ? 'border-l-4 border-richblack bg-transparent' : 'hover:bg-magicmint/40 dark:hover:bg-richblack/20')
                }>
            <SettingsIcon className="h-4 w-4" />
            <span>{t('settings')}</span>
          </div>
        </Link>

        {/* Account */}
        <Link to="/account" className="block mt-1">
          <div className={
            'flex items-center gap-2 px-2 py-2 rounded-md transition-colors text-richblack dark:text-cloud ' +
                  (isActive('/account') ? 'border-l-4 border-richblack bg-transparent' : 'hover:bg-magicmint/40 dark:hover:bg-richblack/20')
                }>
            <User className="h-4 w-4" />
            <span>{t('account')}</span>
          </div>
        </Link>
      </nav>

      {/* Sign out al final del sidebar */}
      {user ? (
        <div className="mt-auto p-3">
          <Button
            variant="secondary"
            className="w-full inline-flex items-center justify-center gap-2"
            onClick={() => {
              useSessionStore.getState().logout()
              window.location.href = '/login'
            }}
          >
            <LogOut className="h-4 w-4" /> {t('logout')}
          </Button>
        </div>
      ) : null}
    </aside>
  )
}
