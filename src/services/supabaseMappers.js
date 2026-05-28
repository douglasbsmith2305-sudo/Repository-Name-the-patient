export function mapDoctor(row) {
  return {
    id: row.id,
    name: row.name,
    specialty: row.specialty || "Clinic",
    displayKey: row.display_key,
    room: row.room,
    workingHours: row.working_hours,
  };
}

export function mapPatient(row) {
  return {
    id: row.id,
    idNumber: row.id_number,
    fullName: row.full_name,
    phone: row.phone,
    email: row.email || "",
    preferredNotificationMethod: row.preferred_notification_method || "WhatsApp",
    noShowCount: row.no_show_count || 0,
    cancellationCount: row.cancellation_count || 0,
    averageArrivalTiming: row.average_arrival_timing || "Unknown",
  };
}

export function mapAppointmentType(row) {
  return {
    id: row.id,
    name: row.name,
    defaultDuration: row.default_duration_minutes,
    buffer: row.buffer_minutes,
  };
}

export function mapAppointment(row) {
  const scheduledAt = new Date(row.scheduled_at);
  const patient = row.patients || {};
  const type = row.appointment_types || {};

  return {
    id: row.id,
    patientId: row.patient_id,
    patientName: patient.full_name || "Unknown patient",
    idNumber: patient.id_number || "",
    phone: patient.phone || "",
    doctorId: row.doctor_id,
    appointmentTypeId: row.appointment_type_id,
    appointmentDate: scheduledAt.toISOString().slice(0, 10),
    appointmentTime: scheduledAt.toLocaleTimeString("en-ZA", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }),
    appointmentType: type.name || row.metadata?.appointmentType || "General Consultation",
    expectedDuration: row.expected_duration_minutes,
    status: row.status,
    consent: row.consent,
    arrivedAt: row.arrived_at,
    actualStartTime: row.actual_start_time,
    actualEndTime: row.actual_end_time,
    statusUpdatedAt: row.status_updated_at,
    notificationStatus: row.notification_status,
    selfCheckInUsed: row.self_check_in_used,
    source: row.source,
  };
}

export function mapEmergency(row) {
  return {
    id: row.id,
    doctorId: row.doctor_id,
    applyTo: row.apply_to,
    reason: row.reason,
    durationMinutes: row.duration_minutes,
    startTime: row.start_time,
    estimatedReturnTime: row.estimated_return_time,
    endTime: row.end_time,
    affectedAppointmentIds: row.affected_appointment_ids || [],
    notifyAffected: row.notify_affected,
  };
}

export function mapIntegration(row) {
  return {
    connected: row.connected,
    selectedCalendar: row.selected_calendar || "",
    autoSync: row.auto_sync,
    lastSyncTime: row.last_sync_time
      ? new Date(row.last_sync_time).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" })
      : "Not synced",
    importedCount: row.imported_count || 0,
    errors: row.errors_count || 0,
    duplicates: row.duplicates_count || 0,
    duplicateHandling: row.duplicate_handling || "Skip exact match",
    health: row.health || "Idle",
    mapping: row.mapping || {},
  };
}

export function toScheduledAt(appointmentDate, appointmentTime) {
  return new Date(`${appointmentDate}T${appointmentTime}:00`).toISOString();
}
