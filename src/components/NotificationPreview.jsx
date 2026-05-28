import { BrainCircuit, CheckCircle2, MessageSquareText, Route, XCircle } from "lucide-react";
import { buildNotificationMessage } from "../flowLogic";

export default function NotificationPreview({ appointment, doctorName }) {
  const message = buildNotificationMessage(appointment, doctorName);

  return (
    <aside className="preview-panel">
      <div className="panel-heading">
        <div className="panel-icon">
          <MessageSquareText size={20} />
        </div>
        <div>
          <span>Notification Preview</span>
          <strong>{appointment ? appointment.patientName : "No appointment selected"}</strong>
        </div>
      </div>

      <div className="message-bubble">{message}</div>

      {appointment && (
        <>
          <div className="decision-card">
            <div className="decision-title">
              <BrainCircuit size={17} />
              <span>Operational decision</span>
            </div>
            <p>{appointment.notificationReason}</p>
            <span className={appointment.notificationEligible ? "eligibility-pill eligible" : "eligibility-pill"}>
              {appointment.notificationEligible ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
              {appointment.notificationEligible ? "Eligible to notify" : "Not eligible to notify"}
            </span>
          </div>

          <dl className="preview-facts">
            <div>
              <dt>Status</dt>
              <dd>{appointment.notificationStatus}</dd>
            </div>
            <div>
              <dt>Delay</dt>
              <dd>{appointment.delayMinutes} min</dd>
            </div>
            <div>
              <dt>Appointment in</dt>
              <dd>{Math.max(0, appointment.minutesUntilAppointment)} min</dd>
            </div>
            <div>
              <dt>Window</dt>
              <dd>{appointment.suggestedArrivalWindow}</dd>
            </div>
          </dl>

          <div className="logic-stack">
            <section>
              <h3>
                <Route size={15} />
                Delay calculation
              </h3>
              <p>{appointment.delayExplanation}</p>
            </section>
            <section>
              <h3>
                <MessageSquareText size={15} />
                Estimated arrival logic
              </h3>
              <p>{appointment.arrivalLogicExplanation}</p>
            </section>
          </div>
        </>
      )}
    </aside>
  );
}
