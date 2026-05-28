import { Clock3 } from "lucide-react";
import { formatTime, minutesBetween } from "../flowLogic";

function timelineClass(appointment) {
  if (appointment.status === "Done") return "completed";
  if (appointment.status === "Cancelled" || appointment.status === "No Show") return "closed";
  return appointment.urgency || "healthy";
}

export default function QueueTimeline({ appointments, selectedAppointmentId, onSelect }) {
  const visibleAppointments = appointments.filter(
    (appointment) => appointment.status !== "Cancelled" && appointment.status !== "No Show"
  );

  if (!visibleAppointments.length) return null;

  const totalMinutes = visibleAppointments.reduce(
    (sum, appointment) =>
      sum + Math.max(appointment.expectedDuration, minutesBetween(appointment.estimatedStart, appointment.estimatedEnd), 8),
    0
  );

  return (
    <section className="queue-timeline" aria-label="Live queue timeline">
      <div className="timeline-header">
        <div>
          <span className="tiny-label">Queue timeline</span>
          <strong>Estimated appointment flow</strong>
        </div>
        <div className="timeline-legend">
          <span><i className="legend-dot healthy" />Healthy</span>
          <span><i className="legend-dot amber" />Minor risk</span>
          <span><i className="legend-dot red" />Significant issue</span>
          <span><i className="legend-dot current" />Current</span>
        </div>
      </div>

      <div className="timeline-scroll">
        <div className="timeline-track">
          {visibleAppointments.map((appointment) => {
            const blockMinutes = Math.max(
              appointment.expectedDuration,
              minutesBetween(appointment.estimatedStart, appointment.estimatedEnd),
              8
            );
            const width = `${Math.max(9, (blockMinutes / totalMinutes) * 100)}%`;
            const className = timelineClass(appointment);

            return (
              <button
                key={appointment.id}
                className={`timeline-block ${className} ${
                  selectedAppointmentId === appointment.id ? "selected" : ""
                }`}
                style={{ flexBasis: width }}
                onClick={() => onSelect(appointment.id)}
                title={`${appointment.patientName}: ${formatTime(appointment.estimatedStart)}-${formatTime(
                  appointment.estimatedEnd
                )}`}
              >
                <span className="timeline-time">
                  {formatTime(appointment.estimatedStart)}
                  <Clock3 size={12} />
                  {formatTime(appointment.estimatedEnd)}
                </span>
                <strong>{appointment.patientName.split(" ")[0]}</strong>
                <small>{appointment.status}</small>
                {appointment.delayMinutes >= 15 && (
                  <em>+{appointment.delayMinutes}m</em>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
