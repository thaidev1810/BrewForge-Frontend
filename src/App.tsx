import { Provider } from 'react-redux'
import { Suspense } from 'react'
import { RouterProvider } from 'react-router-dom'
import { LanguageProvider } from './i18n/LanguageContext'
import { store } from './app/store'
import { router } from './app/router'

export default function App() {
  return (
    <Provider store={store}>
      <LanguageProvider>
        <Suspense fallback={<p role="status" className="p-8">Loading workspace…</p>}>
          <RouterProvider router={router} />
        </Suspense>
      </LanguageProvider>
    </Provider>
  )
}
