export default function AnalyticsPage({ flow, appointments }) {
  const done = appointments.filter((appointment) => appointment.status === "Done");
  const noShows = appointments.filter((appointment) => appointment.status === "No Show").length;
  const avgConsult = Math.round(
    done.reduce((sum, appointment) => {
      if (!appointment.actualStartTime || !appointment.actualEndTime) return sum;
      return sum + Math.round((new Date(appointment.actualEndTime) - new Date(appointment.actualStartTime)) / 60000);
    }, 0) / Math.max(1, done.length)
  );

  const cards = [
    ["Average waiting time", `${Math.round(flow.appointments.reduce((sum, appointment) => sum + (appointment.estimatedWaitMinutes || 0), 0) / Math.max(1, flow.appointments.length))} min`],
    ["Total delays today", `${flow.appointments.filter((appointment) => appointment.delayMinutes >= 15).length}`],
    ["Busiest time slot", "09:00-10:00"],
    ["Average consult duration", `${avgConsult} min`],
    ["No-show rate", `${Math.round((noShows / Math.max(1, appointments.length)) * 100)}%`],
  ];

  return (
    <section className="os-page">
      <div className="os-page-header">
        <div>
          <span className="tiny-label">Waiting room analytics</span>
          <h1>Lightweight operational insights</h1>
          <p>Daily metrics for flow, delays, consult duration, and attendance quality.</p>
        </div>
      </div>
      <div className="analytics-grid">
        {cards.map(([label, value]) => (
          <article key={label} className="stat-card analytics-card">
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
    </section>
  );
}
