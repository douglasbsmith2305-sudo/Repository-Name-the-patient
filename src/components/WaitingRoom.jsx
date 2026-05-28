import { Armchair, CirclePlay, Clock3, Timer, UserX, X } from "lucide-react";
import { formatTime } from "../flowLogic";

const waitingActions = [
  { label: "Start Consult", status: "In Consult", icon: CirclePlay },
  { label: "No Show", status: "No Show", icon: UserX },
  { label: "Cancelled", status: "Cancelled", icon: X },
];

export default function WaitingRoom({ appointments, selectedAppointmentId, onSelect, onStatusChange }) {
  const waitingPatients = appointments.filter((appointment) => appointment.status === "Arrived");

  return (
    <section className="waiting-room command-table-section">
      <div className="waiting-room-header">
        <div>
          <span className="tiny-label">Waiting Room</span>
          <strong>{waitingPatients.length} patient{waitingPatients.length === 1 ? "" : "s"} arrived</strong>
        </div>
        <span className="waiting-room-live">
          <Armchair size={15} />
          Live arrivals
        </span>
      </div>

      {waitingPatients.length === 0 ? (
        <div className="empty-waiting-room">No patients currently waiting.</div>
      ) : (
        <div className="waiting-room-table">
          <div className="waiting-room-table-head">
            <span>Patient</span>
            <span>Arrived</span>
            <span>Waiting Time</span>
            <span>Queue Position</span>
            <span>Status</span>
            <span>Actions</span>
          </div>
          {waitingPatients.map((appointment) => {
            const arrivedAt = new Date(appointment.arrivedAt || appointment.statusUpdatedAt || appointment.scheduledStart);

            return (
              <div
                key={appointment.id}
                role="button"
                tabIndex={0}
                className={`waiting-room-table-row urgency-${appointment.urgency} ${
                  selectedAppointmentId === appointment.id ? "selected" : ""
                }`}
                onClick={() => onSelect(appointment.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") onSelect(appointment.id);
                }}
              >
                <strong>{appointment.patientName}</strong>
                <span>{formatTime(arrivedAt)}</span>
                <span className="table-chip">
                  <Timer size={13} />
                  {appointment.waitingRoomMinutes} min
                </span>
                <span>{appointment.queueLabel}</span>
                <span className={`status-badge ${appointment.urgency === "red" ? "overdue" : "arrived"}`}>
                  {appointment.urgency === "red" ? "Needs action" : "Waiting"}
                </span>
                <div className="waiting-room-row-actions" onClick={(event) => event.stopPropagation()}>
                  {waitingActions.map(({ label, status, icon: Icon }) => (
                    <button
                      key={`${appointment.id}-${status}`}
                      className="secondary-button compact"
                      onClick={() => onStatusChange?.(appointment.id, status)}
                    >
                      <Icon size={14} />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
