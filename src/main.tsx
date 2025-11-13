import React from 'react'
import ReactDOM from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { router } from './router'
import { I18nProvider } from '@lib/i18n'
import '@unocss/reset/tailwind.css'
import 'virtual:uno.css'
import '@styles/base.css'
import '@styles/a11y.css'

// Import all templates to register them
import '@lib/templates/xyLissajous'
import '@lib/templates/ring'
import '@lib/templates/bars'
import '@lib/templates/spectrum'
import '@lib/templates/particles'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Failed to find root element')
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>
  </React.StrictMode>
)

