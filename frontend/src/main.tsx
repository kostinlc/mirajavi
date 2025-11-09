import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AppShell } from './app/AppShell'
import { QueryProvider } from './providers/QueryProvider'
import { ThemeProvider } from './providers/ThemeProvider'
import { LanguageProvider } from './providers/LanguageProvider'
import { ToastProvider } from './components/ui/use-toast'
import './styles/index.css'

const Root = () => (
  <LanguageProvider>
    <ThemeProvider>
      <QueryProvider>
        <ToastProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </ToastProvider>
      </QueryProvider>
    </ThemeProvider>
  </LanguageProvider>
)

createRoot(document.getElementById('root')!).render(<Root />)
