const today = new Date().toISOString().slice(0, 10);

export const integrationSeedState = {
  google: {
    connected: false,
    selectedCalendar: "dr-smith-primary",
    autoSync: false,
    lastSyncTime: "Not synced",
    importedCount: 0,
    health: "Idle",
  },
  outlook: {
    connected: false,
    selectedCalendar: "adams-dental",
    autoSync: false,
    lastSyncTime: "Not synced",
    importedCount: 0,
    health: "Idle",
  },
  csv: {
    templateUploaded: false,
    mappingSaved: true,
    autoImport: false,
    lastImportTime: "Yesterday 07:05",
    importedCount: 8,
    errors: 2,
    duplicates: 1,
    duplicateHandling: "Skip exact match",
    health: "Needs review",
    mapping: {
      patientName: "Full Name",
      phone: "Mobile",
      idNumber: "Patient ID",
      appointmentTime: "Start Time",
      doctor: "Provider",
      appointmentType: "Visit Type",
    },
  },
};

export const doctorCalendarOptions = {
  google: [
    { id: "dr-smith-primary", label: "Dr Smith - Main clinic calendar", doctorId: "smith" },
    { id: "dr-adams-shared", label: "Dr Adams - Shared dental schedule", doctorId: "adams" },
  ],
  outlook: [
    { id: "adams-dental", label: "Dr Adams Outlook Calendar", doctorId: "adams" },
    { id: "family-practice-frontdesk", label: "Front desk shared calendar", doctorId: "smith" },
  ],
};

export const csvMappingColumns = [
  "Full Name",
  "Mobile",
  "Patient ID",
  "Start Time",
  "Provider",
  "Visit Type",
  "Email",
  "Notes",
];

export const importReviewRows = [
  {
    id: "row-1",
    patientName: "Nomsa Zulu",
    phone: "+27 82 555 0220",
    idNumber: "8704020445081",
    appointmentTime: "10:45",
    doctor: "Dr Smith",
    appointmentType: "Follow-up",
    status: "Valid",
  },
  {
    id: "row-2",
    patientName: "Grace van Wyk",
    phone: "+27 78 555 0199",
    idNumber: "9204300440083",
    appointmentTime: "11:15",
    doctor: "Dr Adams",
    appointmentType: "Follow-up",
    status: "Duplicate appointment",
  },
  {
    id: "row-3",
    patientName: "Kabelo Dube",
    phone: "",
    idNumber: "8810105019082",
    appointmentTime: "12:00",
    doctor: "Dr Smith",
    appointmentType: "General Consultation",
    status: "Missing phone number",
  },
  {
    id: "row-4",
    patientName: "Megan Clark",
    phone: "+27 72 555 0288",
    idNumber: "9005050267083",
    appointmentTime: "13h30",
    doctor: "Dr Adams",
    appointmentType: "Dental Cleaning",
    status: "Formatting issue",
  },
];

const sourceAppointments = {
  google: [
    {
      id: "gcal-3001",
      patientName: "Nomsa Zulu",
      idNumber: "8704020445081",
      phone: "+27 82 555 0220",
      doctorId: "smith",
      appointmentDate: today,
      appointmentTime: "10:45",
      appointmentType: "Follow-up",
      expectedDuration: 10,
      status: "Upcoming",
      consent: true,
      notificationStatus: "Not needed",
      source: "Google Calendar",
    },
    {
      id: "gcal-3002",
      patientName: "Ethan Meyer",
      idNumber: "7809195031082",
      phone: "+27 83 555 0242",
      doctorId: "smith",
      appointmentDate: today,
      appointmentTime: "12:15",
      appointmentType: "General Consultation",
      expectedDuration: 15,
      status: "Upcoming",
      consent: true,
      notificationStatus: "Not needed",
      source: "Google Calendar",
    },
  ],
  outlook: [
    {
      id: "outlook-4001",
      patientName: "Kabelo Dube",
      idNumber: "8810105019082",
      phone: "+27 71 555 0266",
      doctorId: "adams",
      appointmentDate: today,
      appointmentTime: "12:00",
      appointmentType: "Extraction",
      expectedDuration: 45,
      status: "Upcoming",
      consent: true,
      notificationStatus: "Not needed",
      source: "Outlook Calendar",
    },
  ],
  csv: [
    {
      id: "csv-5001",
      patientName: "Megan Clark",
      idNumber: "9005050267083",
      phone: "+27 72 555 0288",
      doctorId: "adams",
      appointmentDate: today,
      appointmentTime: "13:30",
      appointmentType: "Dental Cleaning",
      expectedDuration: 30,
      status: "Upcoming",
      consent: true,
      notificationStatus: "Not needed",
      source: "Daily CSV Import",
    },
  ],
};

export function detectDuplicateAppointments(existingAppointments, incomingAppointments) {
  return incomingAppointments.map((incoming) => {
    const duplicate = existingAppointments.some(
      (appointment) =>
        appointment.idNumber === incoming.idNumber &&
        appointment.appointmentDate === incoming.appointmentDate &&
        appointment.appointmentTime === incoming.appointmentTime &&
        appointment.doctorId === incoming.doctorId
    );

    return { ...incoming, duplicate };
  });
}

export function getMockSourceAppointments(source) {
  return sourceAppointments[source] || [];
}

export function importWithoutDuplicates(existingAppointments, incomingAppointments) {
  const reviewed = detectDuplicateAppointments(existingAppointments, incomingAppointments);
  return {
    imported: reviewed.filter((appointment) => !appointment.duplicate),
    duplicates: reviewed.filter((appointment) => appointment.duplicate),
  };
}
