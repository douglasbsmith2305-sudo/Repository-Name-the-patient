import { AlertTriangle, X } from "lucide-react";
import { useState } from "react";

const reasons = ["Emergency", "Hospital call", "Urgent procedure", "Personal emergency", "Other"];
const durations = [15, 30, 45, 60, "Custom"];

export default function EmergencyCallOutModal({ isOpen, selectedDoctorId, onClose, onActivate, doctors = [] }) {
  const [form, setForm] = useState({
    doctorId: selectedDoctorId,
    reason: "Emergency",
    duration: 30,
    customDuration: 75,
    applyTo: "selected",
    notifyAffected: true,
  });

  if (!isOpen) return null;

  const durationMinutes = form.duration === "Custom" ? Number(form.customDuration) : Number(form.duration);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <form
        className="modal-card emergency-modal"
        onSubmit={(event) => {
          event.preventDefault();
          onActivate({ ...form, durationMinutes });
          onClose();
        }}
      >
        <div className="modal-header">
          <div>
            <span className="tiny-label">Emergency operations</span>
            <h2>Doctor Emergency Call-Out</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close emergency modal">
            <X size={18} />
          </button>
        </div>

        <div className="form-grid">
          <label>
            Doctor
            <select value={form.doctorId} onChange={(event) => setForm({ ...form, doctorId: event.target.value })}>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>{doctor.name}</option>
              ))}
            </select>
          </label>
          <label>
            Reason
            <select value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })}>
              {reasons.map((reason) => <option key={reason}>{reason}</option>)}
            </select>
          </label>
          <label>
            Estimated time away
            <select value={form.duration} onChange={(event) => setForm({ ...form, duration: event.target.value })}>
              {durations.map((duration) => (
                <option key={duration} value={duration}>{duration === "Custom" ? "Custom" : `${duration} min`}</option>
              ))}
            </select>
          </label>
          {form.duration === "Custom" && (
            <label>
              Custom minutes
              <input
                type="number"
                min="5"
                step="5"
                value={form.customDuration}
                onChange={(event) => setForm({ ...form, customDuration: event.target.value })}
              />
            </label>
          )}
          <label>
            Apply to
            <select value={form.applyTo} onChange={(event) => setForm({ ...form, applyTo: event.target.value })}>
              <option value="selected">Selected doctor only</option>
              <option value="all">All doctors</option>
            </select>
          </label>
          <label>
            Notify affected patients?
            <select
              value={form.notifyAffected ? "yes" : "no"}
              onChange={(event) => setForm({ ...form, notifyAffected: event.target.value === "yes" })}
            >
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
        </div>

        <div className="emergency-modal-note">
          <AlertTriangle size={17} />
          Queue estimates will pause immediately and patient notification eligibility will be recalculated.
        </div>

        <div className="modal-actions">
          <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
          <button className="danger-button" type="submit">
            <AlertTriangle size={17} />
            Activate call-out
          </button>
        </div>
      </form>
    </div>
  );
}
