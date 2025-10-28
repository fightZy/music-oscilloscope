import { Outlet } from 'react-router-dom'
import { useI18n } from '@lib/i18n'

function App() {
  const { t } = useI18n()

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <header className="h-16 px-6 flex-between bg-background-secondary shadow-lg">
        <h1 className="text-heading">
          {t('app.title')}
        </h1>
        <nav className="flex gap-4">
          {/* Future: Settings, Language selector, etc. */}
        </nav>
      </header>
      
      <main className="container mx-auto px-4 py-6">
        <Outlet />
      </main>
      
      <footer className="h-12 flex-center bg-background-secondary text-text-muted text-caption">
        <p>{t('app.footer')}</p>
      </footer>
    </div>
  )
}

export default App

