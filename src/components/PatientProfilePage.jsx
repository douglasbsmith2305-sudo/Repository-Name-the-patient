import { MessageSquareText, Search, UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export default function PatientProfilePage({
  patient,
  patientProfiles = [],
  appointments,
  appointmentHistory = [],
  communicationHistory = [],
  doctors = [],
}) {
  const [search, setSearch] = useState("");
  const [selectedIdNumber, setSelectedIdNumber] = useState(patient?.idNumber || patientProfiles[0]?.idNumber || "");

  useEffect(() => {
    if (patient?.idNumber) setSelectedIdNumber(patient.idNumber);
  }, [patient?.idNumber]);

  const filteredPatients = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return patientProfiles;
    return patientProfiles.filter((item) =>
      [item.fullName, item.idNumber, item.phone].some((value) => value?.toLowerCase().includes(query))
    );
  }, [patientProfiles, search]);

  const selectedPatient =
    patientProfiles.find((item) => item.idNumber === selectedIdNumber) || filteredPatients[0] || patient;

  if (!selectedPatient) return null;

  const todayAppointment = appointments.find((appointment) => appointment.idNumber === selectedPatient.idNumber);
  const history = appointmentHistory.filter((item) => item.patientIdNumber === selectedPatient.idNumber);
  const comms = communicationHistory.filter((item) => item.patientIdNumber === selectedPatient.idNumber);
  const noShowHistory = history.filter((item) => item.status === "No Show").length;
  const cancellationHistory = history.filter((item) => item.status === "Cancelled").length;

  return (
    <section className="os-page">
      <div className="os-page-header">
        <div>
          <span className="tiny-label">Patients</span>
          <h1>Patient management</h1>
          <p>Find patients, review appointment history, and manage operational communication context.</p>
        </div>
        <div className="profile-avatar">
          <UserRound size={28} />
        </div>
      </div>

      <div className="patient-management-layout">
        <aside className="patient-list-panel">
          <div className="patient-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, ID, or phone"
              aria-label="Search patients"
            />
          </div>
          <div className="patient-list">
            {filteredPatients.map((item) => (
              <button
                key={item.idNumber}
                className={item.idNumber === selectedPatient.idNumber ? "active" : ""}
                onClick={() => setSelectedIdNumber(item.idNumber)}
              >
                <strong>{item.fullName}</strong>
                <span>{item.idNumber} · {item.phone}</span>
              </button>
            ))}
          </div>
        </aside>

        <div className="patient-detail-panel">
          <div className="profile-grid">
            <article className="os-card">
              <h2>{selectedPatient.fullName}</h2>
              <dl className="profile-facts">
                <div><dt>ID number</dt><dd>{selectedPatient.idNumber}</dd></div>
                <div><dt>Phone</dt><dd>{selectedPatient.phone}</dd></div>
                <div><dt>Email</dt><dd>{selectedPatient.email}</dd></div>
                <div><dt>Preferred method</dt><dd>{selectedPatient.preferredNotificationMethod}</dd></div>
                <div><dt>No-shows</dt><dd>{selectedPatient.noShowCount + noShowHistory}</dd></div>
                <div><dt>Cancellations</dt><dd>{selectedPatient.cancellationCount + cancellationHistory}</dd></div>
                <div><dt>Average arrival</dt><dd>{selectedPatient.averageArrivalTiming}</dd></div>
                <div>
                  <dt>Today</dt>
                  <dd>
                    {todayAppointment
                      ? `${todayAppointment.appointmentTime} with ${doctors.find((doctor) => doctor.id === todayAppointment.doctorId)?.name}`
                      : "No booking today"}
                  </dd>
                </div>
              </dl>
            </article>

            <article className="os-card placeholder-card">
              <h2>Medical notes integration coming later</h2>
              <p>This area remains focused on operational patient context. Clinical records stay outside this MVP.</p>
            </article>
          </div>

          <div className="os-card">
            <h2>Appointment history</h2>
            <div className="os-table">
              <div className="os-table-head">
                <span>Date</span><span>Doctor</span><span>Type</span><span>Duration</span><span>Status</span><span>Actual consult</span><span>Notifications</span>
              </div>
              {history.length ? history.map((item) => (
                <div key={`${item.date}-${item.appointmentType}`} className="os-table-row">
                  <span>{item.date}</span><span>{item.doctor}</span><span>{item.appointmentType}</span><span>{item.duration} min</span><span>{item.status}</span><span>{item.actualConsultDuration} min</span><span>{item.notificationsSent ? "Sent" : "None"}</span>
                </div>
              )) : <div className="empty-waiting-room">No historical appointments yet.</div>}
            </div>
          </div>

          <div className="os-card">
            <h2><MessageSquareText size={18} /> Communication history</h2>
            <div className="communication-list">
              {comms.length ? comms.map((item) => (
                <article key={item.id}>
                  <strong>{item.type} at {item.sentAt}</strong>
                  <span>{item.status} · {item.acknowledged ? "Acknowledged" : "No acknowledgement yet"}</span>
                  <p>{item.message}</p>
                </article>
              )) : <div className="empty-waiting-room">No communication history yet.</div>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
