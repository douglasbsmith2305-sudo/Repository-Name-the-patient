export default function DoctorSelector({ doctors, selectedDoctorId, onChange }) {
  return (
    <div className="doctor-selector" aria-label="Doctor selector">
      {doctors.map((doctor) => (
        <button
          key={doctor.id}
          className={doctor.id === selectedDoctorId ? "doctor-tab active" : "doctor-tab"}
          onClick={() => onChange(doctor.id)}
        >
          <span>{doctor.name}</span>
          <small>{doctor.specialty}</small>
        </button>
      ))}
    </div>
  );
}
