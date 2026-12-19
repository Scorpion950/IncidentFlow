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
        {/* Opening hero focused on the first 1294 x 640 viewport */}
        <section
          aria-labelledby="hero-heading"
          className="flex min-h-[calc(100dvh-76px)] items-center py-14 sm:py-20"
        >
          <div className="if-container text-center">
            <h1
              id="hero-heading"
              className="if-hero-enter mx-auto max-w-4xl text-[42px] font-medium leading-[1.06] text-[var(--color-plum)] sm:text-[62px] lg:text-[74px]"
            >
              <span className="block">
                Report the issue
                <span className="if-hollow-period" aria-hidden="true" />
              </span>
              <span className="block">
                Follow it to a fix
                <span className="if-hollow-period" aria-hidden="true" />
              </span>
            </h1>

            <p className="if-hero-enter if-hero-enter-delay-1 mx-auto mt-6 max-w-[650px] text-[17px] leading-[1.58] text-[var(--color-plum-soft)] sm:text-[20px]">
              Report issues cleanly in plain language. Coordinators assign
              specialist ownership using live workloads, developers investigate
              with private diagnostics, and reporters follow every public update
              through resolution.
            </p>

            <div className="if-hero-enter if-hero-enter-delay-2 mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/register"
                className="inline-flex h-12 items-center justify-center rounded-md bg-[var(--color-emerald)] px-7 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-white transition-all duration-200 hover:bg-[var(--color-emerald-hover)] active:translate-y-px"
              >
                Get started
              </Link>
              <Link
                to="/login"
                className="inline-flex h-12 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-[var(--color-header)] px-7 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)] transition-all duration-200 hover:bg-[var(--color-peach)]/45 active:translate-y-px"
              >
                Sign in
              </Link>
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
