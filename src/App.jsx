import { useEffect, useState } from "react";
import AnalyticsPage from "./components/AnalyticsPage";
import AppShell from "./components/AppShell";
import ClinicSettingsPage from "./components/ClinicSettingsPage";
import CommunicationsPage from "./components/CommunicationsPage";
import Dashboard from "./components/Dashboard";
import LandingPage from "./components/LandingPage";
import LoginPage from "./components/LoginPage";
import PatientProfilePage from "./components/PatientProfilePage";
import { calculateDoctorFlow } from "./flowLogic";
import { useAuth } from "./hooks/useAuth";
import { useClinicData } from "./hooks/useClinicData";

export default function App() {
  const auth = useAuth();
  const clinicData = useClinicData(auth.session);
  const [screen, setScreen] = useState(() =>
    window.location.hash === "#dashboard" ? "dashboard" : "landing"
  );
  const [activeView, setActiveView] = useState("dashboard");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");

  useEffect(() => {
    const handleHashChange = () => {
      setScreen(window.location.hash ? "dashboard" : "landing");
    };

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => {
    if (auth.session && screen === "landing") {
      window.location.hash = "dashboard";
      setScreen("dashboard");
    }
  }, [auth.session, screen]);

  useEffect(() => {
    if (!selectedDoctorId && clinicData.doctors[0]?.id) {
      setSelectedDoctorId(clinicData.doctors[0].id);
    }
  }, [clinicData.doctors, selectedDoctorId]);

  useEffect(() => {
    if (!selectedPatientId && clinicData.patientProfiles[0]?.idNumber) {
      setSelectedPatientId(clinicData.patientProfiles[0].idNumber);
    }
  }, [clinicData.patientProfiles, selectedPatientId]);

  const openDashboard = () => {
    window.location.hash = "dashboard";
    setScreen("dashboard");
  };

  if (screen === "landing") {
    return <LandingPage onOpenDashboard={openDashboard} />;
  }

  if (auth.loading) {
    return <LoginPage onSignIn={auth.signIn} error="" />;
  }

  if (!auth.session) {
    return <LoginPage onSignIn={auth.signIn} error="" />;
  }

  if (clinicData.loading) {
    return (
      <main className="dashboard-shell">
        <div className="dashboard-header">
          <div>
            <p className="eyebrow">The Patient</p>
            <h1>Loading clinic operations...</h1>
            <span className="date-line">Connecting securely to Supabase.</span>
          </div>
        </div>
      </main>
    );
  }

  if (clinicData.error) {
    return <LoginPage onSignIn={auth.signIn} error={clinicData.error} />;
  }

  const allowedViews = {
    clinic_admin: ["dashboard", "patient", "analytics", "communications", "settings"],
    receptionist: ["dashboard", "patient", "analytics", "communications"],
    doctor: ["dashboard", "patient"],
  };
  const visibleView = (allowedViews[clinicData.profile?.role] || allowedViews.receptionist).includes(activeView)
    ? activeView
    : "dashboard";
  const doctorId = selectedDoctorId || clinicData.doctors[0]?.id;
  const flow = calculateDoctorFlow(clinicData.appointments, doctorId, new Date(), clinicData.emergencyEvents);
  const selectedPatient =
    clinicData.patientProfiles.find((patient) => patient.idNumber === selectedPatientId) || clinicData.patientProfiles[0];

  const content = {
    dashboard: (
      <Dashboard
        appointments={clinicData.appointments}
        setAppointments={clinicData.updateAppointmentStatus}
        selectedDoctorId={doctorId}
        onDoctorChange={setSelectedDoctorId}
        emergencyEvents={clinicData.emergencyEvents}
        doctors={clinicData.doctors}
        clinicName={clinicData.clinic?.name || "Clinic"}
        appointmentTypes={clinicData.appointmentTypes}
        communicationHistory={clinicData.communicationHistory}
        onSaveBooking={clinicData.saveBooking}
        onActivateEmergency={clinicData.activateEmergency}
        onDoctorReturned={clinicData.markDoctorReturned}
        onEmergencyConsultAction={(appointmentId, action) =>
          clinicData.updateAppointmentStatus(appointmentId, action === "done" ? "Done" : "Arrived", {
            metadata: { emergencyInterrupted: true },
          })
        }
        onOpenPatient={(idNumber) => {
          setSelectedPatientId(idNumber);
          setActiveView("patient");
        }}
      />
    ),
    patient: (
      <PatientProfilePage
        patient={selectedPatient}
        patientProfiles={clinicData.patientProfiles}
        appointments={clinicData.appointments}
        appointmentHistory={clinicData.appointmentHistory}
        communicationHistory={clinicData.communicationHistory}
        doctors={clinicData.doctors}
      />
    ),
    analytics: <AnalyticsPage flow={flow} appointments={clinicData.appointments} />,
    communications: <CommunicationsPage communicationHistory={clinicData.communicationHistory} />,
    settings: (
      <ClinicSettingsPage
        managedAppointmentTypes={clinicData.managedAppointmentTypes}
        clinicSettings={clinicData.clinicSettings}
        doctors={clinicData.doctors}
      />
    ),
  }[visibleView];

  return (
    <AppShell activeView={visibleView} onChangeView={setActiveView} user={clinicData.profile} onSignOut={auth.signOut}>
      {content}
    </AppShell>
  );
}
