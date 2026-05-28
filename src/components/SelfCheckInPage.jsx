import { CheckCircle2, QrCode, Smartphone } from "lucide-react";
import { formatDate } from "../flowLogic";

export default function SelfCheckInPage({ appointments, onSelfCheckIn }) {
  const nextPatient = appointments.find((appointment) => appointment.status === "Upcoming") || appointments[0];

  return (
    <section className="os-page">
      <div className="os-page-header">
        <div>
          <span className="tiny-label">Patient Self Check-In</span>
          <h1>QR arrival confirmation</h1>
          <p>Patients scan at reception, confirm identity, and the system marks them as arrived.</p>
        </div>
      </div>

      <div className="checkin-layout">
        <article className="qr-card">
          <div className="qr-placeholder"><QrCode size={118} /></div>
          <strong>Clinic check-in QR</strong>
          <span>Demo Family Practice · {formatDate(new Date())}</span>
        </article>

        <article className="mobile-mock">
          <div className="phone-frame">
            <div className="phone-header"><Smartphone size={17} /> The Patient</div>
            <h2>Confirm arrival</h2>
            <p>{nextPatient?.patientName || "No upcoming patient"}</p>
            <span>{nextPatient ? `ID ending ${nextPatient.idNumber.slice(-4)}` : "Waiting for today's schedule"}</span>
            <button className="primary-button" onClick={() => nextPatient && onSelfCheckIn(nextPatient.id)} disabled={!nextPatient}>
              <CheckCircle2 size={17} />
              Confirm I am here
            </button>
            <small>Receptionist receives visual confirmation immediately.</small>
          </div>
        </article>
      </div>
    </section>
  );
}
