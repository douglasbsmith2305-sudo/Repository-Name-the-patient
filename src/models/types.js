/**
 * @typedef {"clinic_admin" | "receptionist" | "doctor"} UserRole
 * @typedef {"Upcoming" | "Arrived" | "In Consult" | "Done" | "Cancelled" | "No Show"} AppointmentStatus
 *
 * @typedef {Object} ClinicUser
 * @property {string} id
 * @property {string} clinicId
 * @property {string} fullName
 * @property {UserRole} role
 *
 * @typedef {Object} Doctor
 * @property {string} id
 * @property {string} name
 * @property {string} specialty
 *
 * @typedef {Object} PatientProfile
 * @property {string} id
 * @property {string} idNumber
 * @property {string} fullName
 * @property {string} phone
 * @property {string} email
 * @property {string} preferredNotificationMethod
 * @property {number} noShowCount
 * @property {number} cancellationCount
 * @property {string} averageArrivalTiming
 *
 * @typedef {Object} Appointment
 * @property {string} id
 * @property {string} patientId
 * @property {string} patientName
 * @property {string} idNumber
 * @property {string} phone
 * @property {string} doctorId
 * @property {string} appointmentDate
 * @property {string} appointmentTime
 * @property {string} appointmentType
 * @property {number} expectedDuration
 * @property {AppointmentStatus} status
 * @property {boolean} consent
 */

export {};
