import { CalendarPlus, FileUp } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { calculateDoctorFlow, formatDate, formatLiveTime } from "../flowLogic";
import AppointmentCard from "./AppointmentCard";
import BookingModal from "./BookingModal";
import CurrentConsultationPanel from "./CurrentConsultationPanel";
import CSVImportModal from "./CSVImportModal";
import DoctorSelector from "./DoctorSelector";
import EmergencyBanner from "./EmergencyBanner";
import EmergencyCallOutModal from "./EmergencyCallOutModal";
import OperationalAlerts from "./OperationalAlerts";
import PatientIntelligenceDrawer from "./PatientIntelligenceDrawer";
import QueueTimeline from "./QueueTimeline";
import WaitingRoom from "./WaitingRoom";

export default function Dashboard({
  appointments,
  setAppointments,
  selectedDoctorId = "smith",
  onDoctorChange,
  onOpenPatient,
  emergencyEvents = [],
  doctors = [],
  clinicName = "Clinic",
  appointmentTypes = {},
  communicationHistory = [],
  onSaveBooking,
  onActivateEmergency,
  onDoctorReturned,
  onEmergencyConsultAction,
}) {
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const selectedDoctor = doctors.find((doctor) => doctor.id === selectedDoctorId) || doctors[0];
  const flow = useMemo(
    () => calculateDoctorFlow(appointments, selectedDoctorId, now, emergencyEvents),
    [appointments, selectedDoctorId, now, emergencyEvents]
  );
  const selectedAppointment =
    flow.appointments.find((appointment) => appointment.id === selectedAppointmentId) || flow.appointments[0];
  const currentConsultation = flow.appointments.find((appointment) => appointment.status === "In Consult");
  const activeEmergency = flow.activeEmergency;
  const actionAlerts = flow.operationalAlerts.filter((alert) => ["warning", "critical"].includes(alert.tone));
  const liveQueueAppointments = flow.appointments.filter(
    (appointment) => !["Arrived", "Done", "Cancelled", "No Show"].includes(appointment.status)
  );

  const updateStatus = (appointmentId, status) => {
    setAppointments(appointmentId, status);
  };

  const selectForIntelligence = (appointmentId) => {
    setSelectedAppointmentId(appointmentId);
    setDrawerOpen(true);
  };

  const saveBooking = async (booking) => {
    const appointmentId = await onSaveBooking(booking);
    onDoctorChange?.(booking.doctorId);
    setSelectedAppointmentId(appointmentId);
  };

  const activateEmergency = (payload) => {
    onActivateEmergency?.(payload, appointments);
  };

  const markDoctorReturned = (eventId) => {
    onDoctorReturned?.(eventId);
  };

  const handleEmergencyConsultAction = (appointmentId, action) => {
    onEmergencyConsultAction?.(appointmentId, action);
  };

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">The Patient</p>
          <h1>Clinic Dashboard</h1>
          <span className="date-line">{formatDate(now)}</span>
        </div>
        <div className="live-clock" aria-label="Live timestamp">
          <span className="live-dot" />
          <div>
            <span>Live now</span>
            <strong>{formatLiveTime(now)}</strong>
          </div>
        </div>
        <div className="header-actions">
          <button className="secondary-button" onClick={() => setImportOpen(true)}>
            <FileUp size={17} />
            Import Patient CSV
          </button>
          <button className="primary-button" onClick={() => setBookingOpen(true)}>
            <CalendarPlus size={17} />
            New booking
          </button>
        </div>
      </header>

      <section className="clinic-strip">
        <div>
          <span className="tiny-label">Clinic</span>
          <strong>{clinicName}</strong>
        </div>
        <DoctorSelector doctors={doctors} selectedDoctorId={selectedDoctorId} onChange={onDoctorChange || (() => {})} />
      </section>

      <EmergencyBanner event={activeEmergency} onReturn={markDoctorReturned} />

      <CurrentConsultationPanel
        appointment={currentConsultation}
        doctorName={selectedDoctor?.name}
        emergencyActive={!!activeEmergency}
        onSelect={selectForIntelligence}
        onComplete={(appointmentId) => updateStatus(appointmentId, "Done")}
        onAddDelay={selectForIntelligence}
        onEmergencyCallOut={() => setEmergencyOpen(true)}
        onEmergencyConsultAction={handleEmergencyConsultAction}
      />

      <section className="command-center-grid">
        <div className="queue-column">
          <div className="section-heading">
            <div>
              <span className="tiny-label">Live queue</span>
              <h2>{selectedDoctor?.name}</h2>
            </div>
            <span className={`delay-pill urgency-${flow.doctorUrgency}`}>
              {flow.doctorUrgency === "red"
                ? `${flow.currentDelay} min significant issue`
                : flow.doctorUrgency === "amber"
                  ? `${flow.currentDelay} min minor risk`
                  : "Healthy flow"}
            </span>
          </div>

          <QueueTimeline
            appointments={flow.appointments}
            selectedAppointmentId={selectedAppointment?.id}
            onSelect={selectForIntelligence}
          />

          <WaitingRoom
            appointments={flow.appointments}
            selectedAppointmentId={selectedAppointment?.id}
            onSelect={selectForIntelligence}
            onStatusChange={updateStatus}
          />

          <OperationalAlerts alerts={actionAlerts} />

          <div className="section-heading compact-heading">
            <div>
              <span className="tiny-label">Today</span>
              <h2>Active appointments</h2>
            </div>
          </div>

          <div className="appointment-list">
            {liveQueueAppointments.map((appointment) => (
              <AppointmentCard
                key={appointment.id}
                appointment={appointment}
                doctorName={selectedDoctor?.name}
                isSelected={appointment.id === selectedAppointment?.id}
                onSelect={() => selectForIntelligence(appointment.id)}
                onStatusChange={updateStatus}
                onOpenPatient={onOpenPatient}
              />
            ))}
          </div>
        </div>
      </section>

      {drawerOpen && (
        <PatientIntelligenceDrawer
          appointment={selectedAppointment}
          doctorName={selectedDoctor?.name}
          communicationHistory={communicationHistory}
          recommendations={flow.smartRecommendations}
          onClose={() => setDrawerOpen(false)}
          onOpenPatient={onOpenPatient}
        />
      )}

      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        onSave={saveBooking}
        selectedDoctorId={selectedDoctorId}
        doctors={doctors}
        appointmentTypes={appointmentTypes}
      />
      <CSVImportModal isOpen={importOpen} onClose={() => setImportOpen(false)} />
      <EmergencyCallOutModal
        isOpen={emergencyOpen}
        selectedDoctorId={selectedDoctorId}
        onClose={() => setEmergencyOpen(false)}
        onActivate={activateEmergency}
        doctors={doctors}
      />
    </main>
  );
}
