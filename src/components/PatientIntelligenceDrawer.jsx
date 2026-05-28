import { BrainCircuit, MessageSquareText, X } from "lucide-react";
import { buildNotificationMessage, formatTime } from "../flowLogic";

export default function PatientIntelligenceDrawer({
  appointment,
  doctorName,
  communicationHistory = [],
  recommendations = [],
  onClose,
  onOpenPatient,
}) {
  if (!appointment) return null;

  const comms = communicationHistory.filter((item) => item.patientIdNumber === appointment.idNumber).slice(0, 4);
  const message = buildNotificationMessage(appointment, doctorName);

  return (
    <aside className="intelligence-drawer" aria-label="Patient intelligence drawer">
      <div className="drawer-header">
        <div>
          <span className="tiny-label">Patient Intelligence</span>
          <strong>{appointment.patientName}</strong>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Close patient intelligence">
          <X size={18} />
        </button>
      </div>

      <section className="drawer-section">
        <h3>Patient Details</h3>
        <dl className="preview-facts">
          <div><dt>ID</dt><dd>{appointment.idNumber}</dd></div>
          <div><dt>Phone</dt><dd>{appointment.phone}</dd></div>
          <div><dt>Status</dt><dd>{appointment.status}</dd></div>
          <div><dt>Queue</dt><dd>{appointment.queueLabel}</dd></div>
        </dl>
        <button className="text-action" onClick={() => onOpenPatient?.(appointment.idNumber)}>Open full patient record</button>
      </section>

      <section className="drawer-section">
        <h3>Appointment Details</h3>
        <dl className="preview-facts">
          <div><dt>Type</dt><dd>{appointment.appointmentType}</dd></div>
          <div><dt>Time</dt><dd>{formatTime(appointment.scheduledStart)}</dd></div>
          <div><dt>Expected</dt><dd>{appointment.expectedDuration} min</dd></div>
          <div><dt>Window</dt><dd>{appointment.suggestedArrivalWindow}</dd></div>
        </dl>
      </section>

      <section className="drawer-section">
        <h3><BrainCircuit size={15} /> Delay Analysis</h3>
        <p>{appointment.delayExplanation}</p>
        <p>{appointment.arrivalLogicExplanation}</p>
      </section>

      <section className="drawer-section">
        <h3><MessageSquareText size={15} /> Notification Preview</h3>
        <div className="message-bubble compact">{message}</div>
        <p>{appointment.notificationReason}</p>
      </section>

      <section className="drawer-section">
        <h3>Communication History</h3>
        <div className="communication-list compact">
          {comms.length ? comms.map((item) => (
            <article key={item.id}>
              <strong>{item.type} at {item.sentAt}</strong>
              <span>{item.status} · {item.acknowledged ? "Acknowledged" : "No acknowledgement yet"}</span>
            </article>
          )) : <div className="empty-waiting-room">No communication history yet.</div>}
        </div>
      </section>

      <section className="drawer-section">
        <h3>Operational Recommendations</h3>
        <div className="recommendation-list compact">
          {recommendations.slice(0, 3).map((recommendation) => (
            <article key={recommendation.title} className={`recommendation-card urgency-${recommendation.tone}`}>
              <div>
                <strong>{recommendation.title}</strong>
                <p>{recommendation.action}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </aside>
  );
}
