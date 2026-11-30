
import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/tokens.css'
import './index.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('NIORYX could not find the root element.')
}

// /dev/ui shows the design system. It exists only in development:
// in a production build import.meta.env.DEV is false, so this code
// (and the page's chunk) is removed entirely.
const DevUiPage = import.meta.env.DEV
  ? lazy(() => import('./dev/DevUiPage'))
  : null
const showDevUi = DevUiPage !== null && window.location.pathname === '/dev/ui'

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    {showDevUi && DevUiPage ? (
      <Suspense fallback={null}>
        <DevUiPage />
      </Suspense>
    ) : (
      <App />
    )}
  </React.StrictMode>
)
