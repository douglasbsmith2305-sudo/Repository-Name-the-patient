import { Activity, LockKeyhole } from "lucide-react";
import { useState } from "react";

export default function LoginPage({ onSignIn, error }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setLocalError("");
    try {
      await onSignIn(form);
    } catch (signInError) {
      setLocalError(signInError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="landing-shell auth-shell">
      <section className="landing-hero auth-hero">
        <div className="brand-row">
          <div className="brand-mark">
            <Activity size={22} />
          </div>
          <span>The Patient</span>
        </div>
        <form className="modal-card auth-card" onSubmit={submit}>
          <div className="modal-header">
            <div>
              <span className="tiny-label">Secure clinic access</span>
              <h2>Sign in</h2>
            </div>
            <div className="panel-icon">
              <LockKeyhole size={20} />
            </div>
          </div>
          <p className="auth-copy">
            Access live appointment flow, queue intelligence, patient communication, and emergency operations.
          </p>
          {(localError || error) && <div className="auth-error">{localError || error}</div>}
          <label>
            Email
            <input
              required
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </label>
          <label>
            Password
            <input
              required
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
          </label>
          <button className="primary-button" type="submit" disabled={submitting}>
            <LockKeyhole size={17} />
            {submitting ? "Signing in..." : "Sign in to clinic"}
          </button>
        </form>
      </section>
    </main>
  );
}
