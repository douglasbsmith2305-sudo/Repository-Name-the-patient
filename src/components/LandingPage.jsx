import { Activity, ArrowRight, BellRing } from "lucide-react";

export default function LandingPage({ onOpenDashboard }) {
  return (
    <main className="landing-shell">
      <section className="landing-hero">
        <nav className="brand-row">
          <div className="brand-mark">
            <Activity size={22} />
          </div>
          <span>The Patient</span>
        </nav>

        <div className="hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Clinic flow intelligence</p>
            <h1>The Patient</h1>
            <p className="tagline">Real-time appointment flow for modern clinics.</p>
            <p className="hero-text">
              Reduce waiting-room frustration with live appointment updates and smart delay communication.
            </p>
            <a className="primary-button" href="#dashboard" onClick={onOpenDashboard}>
              Open Clinic Dashboard
              <ArrowRight size={18} />
            </a>
          </div>

          <div className="hero-dashboard" aria-label="Appointment flow preview">
            <div className="preview-header">
              <div>
                <span className="tiny-label">Demo Family Practice</span>
                <strong>Today&apos;s queue</strong>
              </div>
              <span className="live-pill">Live</span>
            </div>
            <div className="preview-metric">
              <BellRing size={20} />
              <div>
                <span>Delay communication</span>
                <strong>22 min behind</strong>
              </div>
            </div>
            <div className="preview-list">
              <span className="preview-line complete" />
              <span className="preview-line active" />
              <span className="preview-line waiting" />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
