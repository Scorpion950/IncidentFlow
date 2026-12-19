import { Link } from 'react-router-dom'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/useAuth'

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth()

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-cream)] text-[var(--color-plum)]">
      <Navbar />

      <main className="if-container flex flex-1 items-center justify-center py-16">
        <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-header)] p-8 text-center shadow-xs">
          <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
            404 • PAGE NOT FOUND
          </p>
          <h1 className="mt-2 text-[36px] font-medium text-[var(--color-plum)]">
            Route not found
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--color-plum-soft)]">
            The page you requested does not exist in IncidentFlow.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              to={isAuthenticated ? '/app' : '/'}
              className="inline-flex h-11 items-center justify-center rounded-md bg-[var(--color-emerald)] px-6 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
            >
              {isAuthenticated ? 'Go to workspace' : 'Back to home'}
            </Link>
          </div>
        </div>
      </main>

      {!isAuthenticated && <Footer />}
    </div>
  )
}
