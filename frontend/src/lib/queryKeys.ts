export const queryKeys = {
  me: ['me'] as const,
  projects: ['projects'] as const,
  account: {
    profile: ['account', 'profile'] as const, // alias for me
    preferences: ['account', 'preferences'] as const,
    sessions: ['account', 'sessions'] as const,
  },
  ai: {
    metrics: ['ai', 'metrics'] as const,
  },
  settings: {
    general: ['settings', 'general'] as const,
    crm: ['settings', 'crm'] as const,
    ai: ['settings', 'ai'] as const,
    notifications: ['settings', 'notifications'] as const,
    security: ['settings', 'security'] as const,
    privacy: ['settings', 'privacy'] as const,
  },
  limits: {
    budgets: ['limits', 'budgets'] as const,
  },
  signals: {
    calendar: {
      today: ['signals', 'calendar', 'today'] as const,
      range: ['signals', 'calendar', 'range'] as const,
    },
    drive: {
      recent: ['signals', 'drive', 'recent'] as const,
    },
    gmail: {
      threads: {
        recent: ['signals', 'gmail', 'threads', 'recent'] as const,
      },
    },
  },
  integrations: {
    google: {
      status: ['integrations', 'google', 'status'] as const,
    },
  },
}
