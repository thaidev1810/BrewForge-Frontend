import { Provider } from 'react-redux'
import { Suspense } from 'react'
import { RouterProvider } from 'react-router-dom'
import { LanguageProvider } from './i18n/LanguageContext'
import { ThemeProvider } from './theme/ThemeContext'
import { Toaster } from './components/feedback/Toaster'
import { store } from './app/store'
import { router } from './app/router'

function BootScreen() {
  return (
    <div role="status" className="boot-screen">
      <img src="/brewforge-icon.png" alt="" className="boot-mark" />
      <span className="sr-only">Loading BrewForge…</span>
    </div>
  )
}

export default function App() {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <LanguageProvider>
          <Suspense fallback={<BootScreen />}>
            <RouterProvider router={router} />
          </Suspense>
          <Toaster />
        </LanguageProvider>
      </ThemeProvider>
    </Provider>
  )
}
