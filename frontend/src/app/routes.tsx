import React from 'react'
import { LoginPage } from '../pages/login/LoginPage'
import { AuthCallbackPage } from '../pages/login/AuthCallbackPage'
import { AuthWindowPage } from '../pages/login/AuthWindowPage'
import { SignUpPage } from '../pages/login/SignUpPage'
import { DashboardPage } from '../pages/dashboard/DashboardPage'
import { ChatPage } from '../pages/chat/ChatPage'
import { CalendarPage } from '../pages/signals/CalendarPage'
import { DrivePage } from '../pages/signals/DrivePage'
import { GmailPage } from '../pages/signals/GmailPage'
import { ProjectPage } from '../pages/crm/ProjectPage'
import { TasksPage } from '../pages/crm/TasksPage'
import { SettingsPage } from '../pages/settings/SettingsPage'
import { AccountPage } from '../pages/account/AccountPage'
import { LeadsPage } from '../pages/Leads'
import DevHubspot from '../pages/dev-hubspot'

const Signup: React.FC = () => <SignUpPage />

export const PublicRoutes = {
  Login: LoginPage,
  Signup,
  AuthCallback: AuthCallbackPage,
  AuthWindow: AuthWindowPage,
  Leads: LeadsPage,
  DevHubspot,
}

export const ProtectedRoutes = {
  Dashboard: DashboardPage,
  Chat: ChatPage,
  Signals: {
    Calendar: CalendarPage,
    Drive: DrivePage,
    Gmail: GmailPage,
  },
  CRM: {
    Project: ProjectPage,
    Tasks: TasksPage,
  },
  Settings: SettingsPage,
  Account: AccountPage,
}
