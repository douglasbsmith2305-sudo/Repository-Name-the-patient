import { CalendarPlus, X } from "lucide-react";
import { useState } from "react";

const today = new Date().toISOString().slice(0, 10);

export default function BookingModal({ isOpen, onClose, onSave, selectedDoctorId, doctors = [], appointmentTypes = {} }) {
  const defaultType = Object.keys(appointmentTypes)[0] || "General Consultation";
  const [form, setForm] = useState({
    idNumber: "",
    patientName: "",
    phone: "",
    doctorId: selectedDoctorId,
    appointmentDate: today,
    appointmentTime: "10:30",
    appointmentType: defaultType,
    expectedDuration: appointmentTypes[defaultType] || 15,
    consent: true,
  });

  if (!isOpen) return null;

  const updateField = (field, value) => {
    setForm((current) => {
      if (field === "appointmentType") {
        return {
          ...current,
          appointmentType: value,
          expectedDuration: appointmentTypes[value],
        };
      }
      return { ...current, [field]: value };
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave({
      ...form,
      id: `apt-${Date.now()}`,
      expectedDuration: Number(form.expectedDuration),
      status: "Upcoming",
      notificationStatus: "Not needed",
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <form className="modal-card booking-modal" onSubmit={handleSubmit}>
        <div className="modal-header">
          <div>
            <span className="tiny-label">Reception desk</span>
            <h2>New booking</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close booking modal">
            <X size={18} />
          </button>
        </div>

        <div className="form-grid">
          <label>
            Patient ID number
            <input required value={form.idNumber} onChange={(event) => updateField("idNumber", event.target.value)} />
          </label>
          <label>
            Patient name
            <input required value={form.patientName} onChange={(event) => updateField("patientName", event.target.value)} />
          </label>
          <label>
            Phone number
            <input required value={form.phone} onChange={(event) => updateField("phone", event.target.value)} />
          </label>
          <label>
            Doctor
            <select value={form.doctorId} onChange={(event) => updateField("doctorId", event.target.value)}>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Appointment date
            <input
              required
              type="date"
              value={form.appointmentDate}
              onChange={(event) => updateField("appointmentDate", event.target.value)}
            />
          </label>
          <label>
            Appointment time
            <input
              required
              type="time"
              value={form.appointmentTime}
              onChange={(event) => updateField("appointmentTime", event.target.value)}
            />
          </label>
          <label>
            Appointment type
            <select value={form.appointmentType} onChange={(event) => updateField("appointmentType", event.target.value)}>
              {Object.keys(appointmentTypes).map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
          <label>
            Expected duration
            <input
              required
              min="5"
              step="5"
              type="number"
              value={form.expectedDuration}
              onChange={(event) => updateField("expectedDuration", event.target.value)}
            />
          </label>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.consent}
            onChange={(event) => updateField("consent", event.target.checked)}
          />
          Patient agrees to receive appointment-related WhatsApp/SMS updates.
        </label>

        <div className="modal-actions">
          <button className="secondary-button" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary-button" type="submit">
            <CalendarPlus size={17} />
            Save booking
          </button>
        </div>
      </form>
    </div>
  );
}
