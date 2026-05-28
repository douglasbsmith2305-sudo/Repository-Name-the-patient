import { Activity, AlertTriangle, Check, Clock3, Plus } from "lucide-react";
import { formatTime } from "../flowLogic";

function formatElapsed(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

export default function CurrentConsultationPanel({
  appointment,
  doctorName,
  emergencyActive,
  onSelect,
  onComplete,
  onAddDelay,
  onEmergencyCallOut,
}) {
  if (!appointment) {
    return (
      <section className="command-consult-panel idle">
        <div className="consult-live-mark idle">
          <Activity size={20} />
        </div>
        <div className="consult-summary">
          <span className="tiny-label">NOW CONSULTING</span>
          <strong>Preparing next patient</strong>
          <p>Start a consult from the waiting room or active queue.</p>
        </div>
        <button className="danger-button" onClick={onEmergencyCallOut}>
          <AlertTriangle size={17} />
          Emergency Call Out
        </button>
      </section>
    );
  }

  const startTime = new Date(appointment.actualStartTime || appointment.estimatedStart);
  const elapsed = formatElapsed(appointment.consultElapsedSeconds || appointment.consultMinutes * 60);

  return (
    <section className="command-consult-panel" onClick={() => onSelect?.(appointment.id)}>
      <div className="consult-live-mark">
        <Activity size={20} />
      </div>
      <div className="consult-summary">
        <span className="tiny-label">NOW CONSULTING</span>
        <strong>{appointment.patientName}</strong>
        <p>{doctorName} · Started {formatTime(startTime)}</p>
        {emergencyActive && <span className="interrupted-chip">Consult interrupted by emergency</span>}
      </div>
      <div className="consult-timer-card">
        <span>Elapsed time</span>
        <strong>{elapsed}</strong>
        <small>{appointment.expectedDuration} min expected</small>
      </div>
      <div className="consult-command-actions" onClick={(event) => event.stopPropagation()}>
        <button className="primary-button" onClick={() => onComplete?.(appointment.id)}>
          <Check size={17} />
          Complete Consult
        </button>
        <button className="secondary-button" onClick={() => onAddDelay?.(appointment.id)}>
          <Plus size={17} />
          Add Delay
        </button>
        <button className="danger-button" onClick={onEmergencyCallOut}>
          <AlertTriangle size={17} />
          Emergency Call Out
        </button>
      </div>
      <div className="consult-impact urgency-amber">
        <Clock3 size={17} />
        <div>
          <span>Queue impact</span>
          <strong>{appointment.delayMinutes > 0 ? `+${appointment.delayMinutes} min` : "On track"}</strong>
        </div>
      </div>
    </section>
  );
}
