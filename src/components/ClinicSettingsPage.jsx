export default function ClinicSettingsPage({ managedAppointmentTypes = [], clinicSettings, doctors = [] }) {
  if (!clinicSettings) return null;

  return (
    <section className="os-page">
      <div className="os-page-header">
        <div>
          <span className="tiny-label">Clinic settings</span>
          <h1>Operational configuration</h1>
          <p>Prepared for future backend persistence, authentication, WhatsApp, and calendar sync.</p>
        </div>
      </div>
      <div className="settings-grid">
        <article className="os-card">
          <h2>Operating hours</h2>
          <dl className="profile-facts">
            <div><dt>Hours</dt><dd>{clinicSettings.operatingHours}</dd></div>
            <div><dt>Default buffer</dt><dd>{clinicSettings.defaultBufferTime} min</dd></div>
            <div><dt>Delay threshold</dt><dd>{clinicSettings.delayThreshold} min</dd></div>
            <div><dt>Significant delay</dt><dd>{clinicSettings.significantDelayThreshold} min</dd></div>
          </dl>
        </article>
        <article className="os-card">
          <h2>Doctor schedules</h2>
          {clinicSettings.doctorSchedules.map((schedule) => (
            <div key={schedule.doctorId} className="settings-row">
              <strong>{doctors.find((doctor) => doctor.id === schedule.doctorId)?.name}</strong>
              <span>{schedule.days} · {schedule.hours} · {schedule.room}</span>
            </div>
          ))}
        </article>
      </div>
      <div className="os-card">
        <h2>Appointment type management</h2>
        <div className="type-grid">
          {managedAppointmentTypes.map((type) => (
            <article key={type.id}>
              <strong>{type.name}</strong>
              <span>{type.defaultDuration} min default · {type.buffer} min buffer</span>
            </article>
          ))}
          <article className="create-type-card">
            <strong>Create appointment type</strong>
            <span>Define default duration and buffer time.</span>
          </article>
        </div>
      </div>
      <div className="os-card">
        <h2>Notification rules</h2>
        <ul className="rule-list">
          {clinicSettings.notificationRules.map((rule) => <li key={rule}>{rule}</li>)}
        </ul>
      </div>
    </section>
  );
}
