import { create } from 'zustand'

type UIState = {
  theme: 'light' | 'dark'
  toggleTheme: () => void
}

export const useUIStore = create<UIState>((set, get) => ({
  theme:
    (typeof window !== 'undefined' && localStorage.getItem('mindlytics_theme')) === 'dark'
      ? 'dark'
      : (typeof window !== 'undefined' && localStorage.getItem('mindlytics_theme')) === 'light'
        ? 'light'
        : typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light',
  toggleTheme: () => {
    const next = get().theme === 'light' ? 'dark' : 'light'
    try {
      if (typeof window !== 'undefined') localStorage.setItem('mindlytics_theme', next)
    } catch {}
    set({ theme: next })
  },
}))