import { BellRing, Clock3, Hourglass, ListChecks } from "lucide-react";

const cards = [
  { key: "delay", label: "Current delay", icon: Hourglass },
  { key: "notified", label: "Patients notified today", icon: BellRing },
  { key: "saved", label: "Avg waiting time saved", icon: Clock3 },
  { key: "queue", label: "Queue status", icon: ListChecks },
];

export default function StatsCards({ stats }) {
  const values = {
    delay: stats.currentDelay >= 15 ? `${stats.currentDelay} min late` : `${stats.currentDelay} min`,
    notified: stats.patientsNotified,
    saved: `${stats.averageWaitingSaved} min`,
    queue: stats.queueStatus,
  };

  return (
    <section className="stats-grid">
      {cards.map(({ key, label, icon: Icon }) => (
        <article key={key} className={key === "delay" && stats.isDelayed ? "stat-card delayed" : "stat-card"}>
          <div className="stat-icon">
            <Icon size={20} />
          </div>
          <span>{label}</span>
          <strong>{values[key]}</strong>
        </article>
      ))}
    </section>
  );
}
