import { formatTime } from "../flowLogic";

export default function CalendarView({ appointments, doctors = [] }) {
  return (
    <section className="os-page">
      <div className="os-page-header">
        <div>
          <span className="tiny-label">Calendar view</span>
          <h1>Daily doctor timeline</h1>
          <p>Drag-and-drop movement is mocked for now and ready for calendar sync later.</p>
        </div>
      </div>
      <div className="calendar-board">
        {doctors.map((doctor) => (
          <section key={doctor.id} className="calendar-lane">
            <h2>{doctor.name}</h2>
            {appointments.filter((appointment) => appointment.doctorId === doctor.id).map((appointment) => (
              <article key={appointment.id} className={`calendar-block ${appointment.status.toLowerCase().replaceAll(" ", "-")}`}>
                <strong>{formatTime(new Date(`${appointment.appointmentDate}T${appointment.appointmentTime}:00`))} · {appointment.patientName}</strong>
                <span>{appointment.appointmentType} · {appointment.expectedDuration} min · Drag handle placeholder</span>
              </article>
            ))}
          </section>
        ))}
      </div>
    </section>
  );
}
