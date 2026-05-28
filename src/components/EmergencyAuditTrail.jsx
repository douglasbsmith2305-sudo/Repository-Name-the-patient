import { FileClock } from "lucide-react";
import { doctors } from "../data";
import { formatLiveTime } from "../flowLogic";

export default function EmergencyAuditTrail({ events }) {
  if (!events.length) return null;

  return (
    <section className="emergency-audit">
      <div className="learning-header">
        <div>
          <span className="tiny-label">Emergency audit trail</span>
          <strong>Operational history</strong>
        </div>
        <span className="learning-chip">
          <FileClock size={14} />
          {events.length} event{events.length === 1 ? "" : "s"}
        </span>
      </div>
      <div className="audit-list">
        {events.slice(0, 4).map((event) => {
          const doctor = doctors.find((item) => item.id === event.doctorId);
          return (
            <article key={event.id}>
              <strong>{event.applyTo === "all" ? "All doctors" : doctor?.name} · {event.reason}</strong>
              <span>
                Started {formatLiveTime(new Date(event.startTime))}
                {event.endTime ? ` · Ended ${formatLiveTime(new Date(event.endTime))}` : " · Active"}
              </span>
              <p>
                {event.durationMinutes} min planned · {event.affectedAppointmentIds.length} affected ·
                {event.notifyAffected ? " notifications enabled" : " notifications disabled"}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
