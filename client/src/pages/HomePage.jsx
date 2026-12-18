import { Link } from 'react-router-dom'
import FaqAndRegisterBand from '../components/FaqAndRegisterBand'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import PeachIncidentShowcase from '../components/PeachIncidentShowcase'
import WorkflowAndRoles from '../components/WorkflowAndRoles'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--color-cream)] text-[var(--color-plum)]">
      <Navbar />

      <main>
        {/* Opening hero focused on the first 1294 x 640 view */}
        <section
          aria-labelledby="hero-heading"
          className="flex min-h-[calc(100dvh-76px)] items-center py-14 sm:py-20"
        >
          <div className="if-container text-center">
            <h1
              id="hero-heading"
              className="mx-auto max-w-4xl text-[46px] font-medium leading-[1.06] text-[var(--color-plum)] sm:text-[62px] lg:text-[74px]"
            >
              <span className="block">
                Report the issue
                <span className="if-hollow-period">.</span>
              </span>
              <span className="block">
                Follow it to a fix
                <span className="if-hollow-period">.</span>
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-[660px] text-[17px] leading-[1.55] text-[var(--color-plum-soft)] sm:text-[20px]">
              Submit incidents clearly. Administrators assign the right active
              developer, specialists investigate behind the scenes, and you
              follow public status updates through resolution.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/register"
                className="inline-flex h-12 items-center justify-center rounded-md bg-[var(--color-emerald)] px-7 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
              >
                Get started
              </Link>
              <a
                href="/#how-it-works"
                className="inline-flex h-12 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-[var(--color-header)] px-7 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/45"
              >
                How it works
              </a>
            </div>
          </div>
        </section>

        <PeachIncidentShowcase />
        <WorkflowAndRoles />
        <FaqAndRegisterBand />
      </main>

      <Footer />
    </div>
  )
}
