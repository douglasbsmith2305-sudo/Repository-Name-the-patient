import { AlertTriangle } from "lucide-react";

export default function OperationalAlerts({ alerts }) {
  if (!alerts.length) {
    return (
      <section className="operational-alerts calm">
        <div className="alert-icon">
          <AlertTriangle size={16} />
        </div>
        <div>
          <strong>No active operational alerts</strong>
          <span>Queue risk is currently within expected range.</span>
        </div>
      </section>
    );
  }

  return (
    <section className="operational-alerts" aria-label="Operational alerts">
      <div className="alert-icon">
        <AlertTriangle size={16} />
      </div>
      <div className="alert-list">
        {alerts.map((alert, index) => (
          <article key={`${alert.label}-${index}`} className={`alert-item ${alert.tone}`}>
            <strong>{alert.label}</strong>
            <span>{alert.detail}</span>
          </article>
        ))}
      </div>
    </section>
  );
}
