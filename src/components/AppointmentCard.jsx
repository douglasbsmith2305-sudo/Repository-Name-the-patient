import { Check, ChevronDown, CirclePlay, Clock3, Eye, LogIn, RotateCcw, Timer, UserX, X } from "lucide-react";
import { useState } from "react";
import { formatLiveTime, formatTime } from "../flowLogic";

const workflowActions = {
  Upcoming: [
    { label: "Mark Arrived", status: "Arrived", icon: LogIn },
    { label: "Start Consult", status: "In Consult", icon: CirclePlay },
    { label: "Cancelled", status: "Cancelled", icon: X },
    { label: "No Show", status: "No Show", icon: UserX },
  ],
  Arrived: [
    { label: "Start Consult", status: "In Consult", icon: CirclePlay },
    { label: "Cancelled", status: "Cancelled", icon: X },
    { label: "No Show", status: "No Show", icon: UserX },
  ],
  "In Consult": [
    { label: "Done", status: "Done", icon: Check },
    { label: "Cancelled", status: "Cancelled", icon: X },
  ],
  Done: [{ label: "Reopen", status: "Upcoming", icon: RotateCcw }],
  Cancelled: [{ label: "Reopen", status: "Upcoming", icon: RotateCcw }],
  "No Show": [{ label: "Reopen", status: "Upcoming", icon: RotateCcw }],
};

const fallbackActions = workflowActions.Upcoming;

function getWorkflowActions(status) {
  return workflowActions[status] || fallbackActions;
}

export default function AppointmentCard({
  appointment,
  doctorName,
  isSelected,
  onSelect,
  onStatusChange,
  onOpenPatient,
}) {
  const [expanded, setExpanded] = useState(false);
  const status = appointment.status || "Unknown";
  const statusClass = appointment.isOverdue ? "overdue" : status.toLowerCase().replaceAll(" ", "-");
  const availableActions = getWorkflowActions(status);
  const showViewDetails = ["Done", "Cancelled", "No Show"].includes(status);
  const estimatedWait =
    status === "Done" || status === "Cancelled" || status === "No Show"
      ? "Closed"
      : status === "In Consult"
        ? "Now"
        : `${appointment.estimatedWaitMinutes} min`;

  return (
    <article className={`appointment-card compact-row ${statusClass} ${isSelected ? "selected" : ""}`} onClick={onSelect}>
      <div className="appointment-row">
        <button
          className={`accordion-toggle ${expanded ? "open" : ""}`}
          type="button"
          aria-label={expanded ? "Hide appointment details" : "Show appointment details"}
          onClick={(event) => {
            event.stopPropagation();
            setExpanded((current) => !current);
          }}
        >
          <ChevronDown size={16} />
        </button>

        <div className="row-patient">
          <strong>{appointment.patientName}</strong>
          {!!appointment.alerts?.length && <span className={`row-alert-dot ${appointment.alerts[0].tone}`} />}
          {appointment.selfCheckInUsed && <span className="self-checkin-chip">Self check-in confirmed</span>}
        </div>

        <span className="row-time">{formatTime(appointment.scheduledStart)}</span>
        <span className={`status-badge ${statusClass}`}>{status}</span>
        <span className={appointment.queuePosition ? "queue-rank" : "queue-rank closed"}>{appointment.queueLabel}</span>
        <span className="row-wait">
          <Clock3 size={14} />
          {estimatedWait}
        </span>

        <div className="action-row row-actions" onClick={(event) => event.stopPropagation()}>
          {availableActions.map(({ label, status: nextStatus, icon: Icon }) => (
            <button
              key={`${status}-${nextStatus}`}
              className="secondary-button compact"
              onClick={() => onStatusChange(appointment.id, nextStatus)}
              disabled={status === nextStatus}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
          {showViewDetails && (
            <button className="secondary-button compact" onClick={() => setExpanded((current) => !current)}>
              <Eye size={14} />
              View Details
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="appointment-accordion">
          <div className="patient-meta">
            <span>ID {appointment.idNumber}</span>
            <span>{appointment.phone}</span>
            <button
              className="text-action"
              onClick={(event) => {
                event.stopPropagation();
                onOpenPatient?.(appointment.idNumber);
              }}
            >
              Open patient profile
            </button>
          </div>

          <div className="appointment-details">
            <span>
              <small>Type</small>
              {appointment.appointmentType}
            </span>
            <span>
              <small>Duration</small>
              {appointment.expectedDuration} min
            </span>
            <span>
              <small>Doctor</small>
              {doctorName}
            </span>
            <span>
              <small>Est. start</small>
              {formatTime(appointment.estimatedStart)}
            </span>
          </div>

          <div className="realtime-row">
            {status === "In Consult" ? (
              <span className="consult-chip">
                <Timer size={15} />
                Currently in consult for {appointment.consultMinutes} minutes
              </span>
            ) : (
              <span>
                <Clock3 size={15} />
                Estimated wait time: {estimatedWait}
              </span>
            )}
            <span>Delay: {appointment.delayMinutes} min</span>
            <span>
              Updated: {appointment.lastActivityTime ? formatLiveTime(new Date(appointment.lastActivityTime)) : "Awaiting action"}
            </span>
          </div>

          {!!appointment.alerts?.length && (
            <div className="card-alert-row">
              {appointment.alerts.map((alert) => (
                <span key={alert.label} className={`card-alert ${alert.tone}`}>
                  {alert.label}
                </span>
              ))}
            </div>
          )}

          <div className="arrival-row">
            <span>Suggested arrival window: {appointment.suggestedArrivalWindow}</span>
            <strong>{appointment.notificationStatus}</strong>
          </div>
        </div>
      )}
    </article>
  );
}
