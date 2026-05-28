import { Monitor } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const closedStatuses = ["Done", "Cancelled", "No Show"];

export default function WaitingRoomDisplayMode({
  flow,
  doctorId,
  doctors = [],
  clinicName = "Clinic",
  realtimeStatus = "connecting",
}) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const doctor = doctors.find((item) => item.id === doctorId);
  const current = flow.appointments.find((appointment) => appointment.status === "In Consult");
  const active = flow.appointments.filter((appointment) => !closedStatuses.includes(appointment.status));
  const upcomingQueue = active.filter((appointment) => appointment.status !== "In Consult");
  const activeEmergency = flow.activeEmergency;
  const nextAppointment = upcomingQueue[0];
  const nextStart = nextAppointment?.estimatedStart || nextAppointment?.scheduledStart;
  const nextWithinFiveMinutes = nextStart
    ? Math.abs(Math.round((new Date(nextStart).getTime() - now.getTime()) / 60000)) <= 5
    : false;
  const displayStatus = useMemo(() => {
    if (activeEmergency) return "Doctor temporarily unavailable";
    if (current) return "Consultation in progress";
    if (nextWithinFiveMinutes) return "Preparing next patient";
    return "Queue active";
  }, [activeEmergency, current, nextWithinFiveMinutes]);
  const connectionLabel = realtimeStatus === "connected" ? "Realtime connected" : "Realtime connecting";

  return (
    <section className={`display-mode tv-mode ${activeEmergency ? "emergency-active" : ""}`}>
      <div className="display-header">
        <Monitor size={30} />
        <div>
          <h1>{clinicName}</h1>
          <p>
            {doctor?.name} -{" "}
            {activeEmergency
              ? "Queue paused"
              : flow.doctorUrgency === "healthy"
                ? "Running close to schedule"
                : `${flow.currentDelay} min estimated delay`}
          </p>
        </div>
        <span className={`display-live-status ${realtimeStatus === "connected" ? "connected" : "connecting"}`}>
          <span className="live-dot" />
          {connectionLabel}
        </span>
      </div>

      <div className="now-serving">
        <span>{activeEmergency ? "Emergency mode" : current ? "Now serving" : "Live queue"}</span>
        <strong>{displayStatus}</strong>
        <div className="display-metrics">
          <div>
            <small>Active queue</small>
            <b>{active.length}</b>
          </div>
          <div>
            <small>Current position</small>
            <b>{current ? "Current" : nextAppointment ? nextAppointment.queueLabel : "Clear"}</b>
          </div>
          <div>
            <small>Delay</small>
            <b>{activeEmergency ? "Paused" : `${flow.currentDelay || 0} min`}</b>
          </div>
        </div>
        <p>No patient names are shown on public display.</p>
      </div>

      <div className="display-progress">
        {active.slice(0, 6).map((appointment, index) => (
          <span
            key={appointment.id}
            className={`display-step urgency-${activeEmergency ? "amber" : appointment.urgency} ${
              appointment.status === "In Consult" || (!current && index === 0) ? "display-step-current" : ""
            }`}
          >
            {appointment.status === "In Consult" ? "Current consult" : `Queue ${index + 1}`}
          </span>
        ))}
      </div>

      <p className="display-footer">Please remain nearby. Reception will call you when your appointment is ready.</p>
    </section>
  );
}
