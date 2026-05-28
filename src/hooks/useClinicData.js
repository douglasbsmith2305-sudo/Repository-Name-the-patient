import { useCallback, useEffect, useMemo, useState } from "react";
import { integrationSeedState } from "../integrationMocks";
import { supabase } from "../lib/supabaseClient";
import {
  mapAppointment,
  mapAppointmentType,
  mapDoctor,
  mapEmergency,
  mapIntegration,
  mapPatient,
  toScheduledAt,
} from "../services/supabaseMappers";

const today = () => new Date().toISOString().slice(0, 10);
const eventLabels = {
  Upcoming: "Appointment reopened",
  Arrived: "Patient arrived",
  "In Consult": "Consult started",
  Done: "Consult completed",
  Cancelled: "Appointment cancelled",
  "No Show": "Patient marked no show",
};

function normalizeIntegrationState(rows) {
  return rows.reduce(
    (state, row) => ({
      ...state,
      [row.provider]: {
        ...state[row.provider],
        ...mapIntegration(row),
      },
    }),
    integrationSeedState
  );
}

function buildSettings(row, doctors) {
  const doctorSchedules =
    row?.doctor_schedules?.length
      ? row.doctor_schedules
      : doctors.map((doctor) => ({
          doctorId: doctor.id,
          days: "Mon-Fri",
          hours: doctor.workingHours || "08:30-16:30",
          room: doctor.room || "Consult room",
        }));

  return {
    operatingHours: row?.operating_hours || "08:00-17:00",
    defaultBufferTime: row?.default_buffer_time || 5,
    delayThreshold: row?.delay_threshold || 15,
    significantDelayThreshold: row?.significant_delay_threshold || 30,
    finalNotificationWindow: row?.final_notification_window || 30,
    notificationRules: row?.notification_rules?.length
      ? row.notification_rules
      : [
          "Only notify patients when delay is 15 minutes or more.",
          "Do not send come-later updates inside final 30 minutes.",
          "Never delay the next 2 patients in the live queue.",
          "Use suggested arrival windows, not exact times.",
        ],
    doctorSchedules,
  };
}

function buildCommunicationHistory(notifications) {
  return notifications.map((item) => ({
    id: item.id,
    patientIdNumber: item.patients?.id_number || "",
    sentAt: item.sent_at
      ? new Date(item.sent_at).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" })
      : "Queued",
    type: item.notification_type,
    status: item.status,
    acknowledged: item.acknowledged,
    message: item.message,
  }));
}

function buildAppointmentHistory(appointments, doctors) {
  return appointments
    .filter((appointment) => appointment.status === "Done" || appointment.status === "Cancelled" || appointment.status === "No Show")
    .map((appointment) => ({
      patientIdNumber: appointment.idNumber,
      date: appointment.appointmentDate,
      doctor: doctors.find((doctor) => doctor.id === appointment.doctorId)?.name || "Doctor",
      appointmentType: appointment.appointmentType,
      duration: appointment.expectedDuration,
      status: appointment.status,
      actualConsultDuration:
        appointment.actualStartTime && appointment.actualEndTime
          ? Math.max(0, Math.round((new Date(appointment.actualEndTime) - new Date(appointment.actualStartTime)) / 60000))
          : 0,
      notificationsSent: appointment.notificationStatus === "Sent",
    }));
}

async function getOrCreateClinicProfile(userId) {
  const { data: profile, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("Failed to load Supabase clinic profile.", error);
    throw error;
  }

  if (profile?.clinic_id) return profile;

  console.info("No public.users profile found for authenticated user. Creating Demo Family Practice clinic_admin profile.");
  const { data: createdProfile, error: createError } = await supabase
    .rpc("ensure_demo_clinic_user_profile")
    .single();

  if (createError) {
    console.error("Failed to create or link public.users profile for authenticated user.", createError);
    throw createError;
  }

  return createdProfile;
}

export function useClinicData(session) {
  const [state, setState] = useState({
    loading: true,
    error: "",
    realtimeStatus: "connecting",
    clinic: null,
    profile: null,
    doctors: [],
    patientProfiles: [],
    appointments: [],
    appointmentHistory: [],
    communicationHistory: [],
    appointmentTypes: {},
    managedAppointmentTypes: [],
    clinicSettings: null,
    integrationState: integrationSeedState,
    emergencyEvents: [],
  });

  const loadClinicData = useCallback(async () => {
    if (!session?.user?.id) return;

    setState((current) => ({ ...current, loading: !current.clinic, error: "" }));

    let profile;
    try {
      profile = await getOrCreateClinicProfile(session.user.id);
    } catch (profileError) {
      setState((current) => ({
        ...current,
        loading: false,
        realtimeStatus: "error",
        error: `Your Supabase account is authenticated, but The Patient could not create your clinic profile automatically. ${profileError.message}`,
      }));
      return;
    }

    if (!profile?.clinic_id) {
      console.error("Supabase profile bootstrap returned without a clinic_id.", profile);
      setState((current) => ({
        ...current,
        loading: false,
        realtimeStatus: "error",
        error: "Your Supabase account is authenticated, but the clinic profile is missing a clinic link.",
      }));
      return;
    }

    const clinicId = profile.clinic_id;
    const [
      clinicResult,
      doctorsResult,
      patientsResult,
      typesResult,
      appointmentsResult,
      historyAppointmentsResult,
      notificationsResult,
      settingsResult,
      integrationsResult,
      emergenciesResult,
    ] = await Promise.all([
      supabase.from("clinics").select("*").eq("id", clinicId).single(),
      supabase.from("doctors").select("*").eq("clinic_id", clinicId).eq("active", true).order("name"),
      supabase.from("patients").select("*").eq("clinic_id", clinicId).order("full_name"),
      supabase.from("appointment_types").select("*").eq("clinic_id", clinicId).eq("active", true).order("name"),
      supabase
        .from("appointments")
        .select("*, patients(*), appointment_types(*)")
        .eq("clinic_id", clinicId)
        .gte("scheduled_at", `${today()}T00:00:00`)
        .lt("scheduled_at", `${today()}T23:59:59`)
        .order("scheduled_at"),
      supabase
        .from("appointments")
        .select("*, patients(*), appointment_types(*)")
        .eq("clinic_id", clinicId)
        .order("scheduled_at", { ascending: false }),
      supabase.from("notifications").select("*, patients(*)").eq("clinic_id", clinicId).order("created_at", { ascending: false }),
      supabase.from("settings").select("*").eq("clinic_id", clinicId).maybeSingle(),
      supabase.from("integrations").select("*").eq("clinic_id", clinicId),
      supabase.from("emergency_callouts").select("*").eq("clinic_id", clinicId).order("start_time", { ascending: false }),
    ]);

    const firstError = [
      clinicResult,
      doctorsResult,
      patientsResult,
      typesResult,
      appointmentsResult,
      historyAppointmentsResult,
      notificationsResult,
      settingsResult,
      integrationsResult,
      emergenciesResult,
    ].find((result) => result.error)?.error;

    if (firstError) {
      setState((current) => ({ ...current, loading: false, realtimeStatus: "error", error: firstError.message }));
      return;
    }

    const doctors = doctorsResult.data.map(mapDoctor);
    const appointments = appointmentsResult.data.map(mapAppointment);
    const historyAppointments = historyAppointmentsResult.data.map(mapAppointment);
    const managedAppointmentTypes = typesResult.data.map(mapAppointmentType);

    setState((current) => ({
      loading: false,
      error: "",
      realtimeStatus: current.realtimeStatus,
      clinic: clinicResult.data,
      profile: {
        id: profile.id,
        clinicId,
        fullName: profile.full_name,
        role: profile.role,
      },
      doctors,
      patientProfiles: patientsResult.data.map(mapPatient),
      appointments,
      appointmentHistory: buildAppointmentHistory(historyAppointments, doctors),
      communicationHistory: buildCommunicationHistory(notificationsResult.data || []),
      appointmentTypes: managedAppointmentTypes.reduce(
        (types, type) => ({ ...types, [type.name]: type.defaultDuration }),
        {}
      ),
      managedAppointmentTypes,
      clinicSettings: buildSettings(settingsResult.data, doctors),
      integrationState: normalizeIntegrationState(integrationsResult.data || []),
      emergencyEvents: emergenciesResult.data.map(mapEmergency),
    }));
  }, [session?.user?.id]);

  useEffect(() => {
    loadClinicData();
  }, [loadClinicData]);

  useEffect(() => {
    const clinicId = state.profile?.clinicId;
    if (!clinicId) return undefined;

    const channel = supabase
      .channel(`clinic-operations-${clinicId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments", filter: `clinic_id=eq.${clinicId}` }, loadClinicData)
      .on("postgres_changes", { event: "*", schema: "public", table: "waiting_room", filter: `clinic_id=eq.${clinicId}` }, loadClinicData)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `clinic_id=eq.${clinicId}` }, loadClinicData)
      .on("postgres_changes", { event: "*", schema: "public", table: "operational_events", filter: `clinic_id=eq.${clinicId}` }, loadClinicData)
      .on("postgres_changes", { event: "*", schema: "public", table: "emergency_callouts", filter: `clinic_id=eq.${clinicId}` }, loadClinicData)
      .on("postgres_changes", { event: "*", schema: "public", table: "integrations", filter: `clinic_id=eq.${clinicId}` }, loadClinicData)
      .subscribe((status) => {
        setState((current) => ({
          ...current,
          realtimeStatus: status === "SUBSCRIBED" ? "connected" : status.toLowerCase(),
        }));
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadClinicData, state.profile?.clinicId]);

  const logEvent = useCallback(
    async ({ appointmentId, doctorId, patientId, eventType, severity = "info", message, payload = {} }) => {
      if (!state.profile?.clinicId) return;
      await supabase.from("operational_events").insert({
        clinic_id: state.profile.clinicId,
        appointment_id: appointmentId,
        doctor_id: doctorId,
        patient_id: patientId,
        event_type: eventType,
        severity,
        message,
        payload,
        created_by: session.user.id,
      });
    },
    [session?.user?.id, state.profile?.clinicId]
  );

  const ensurePatient = useCallback(
    async (booking) => {
      const existing = state.patientProfiles.find((patient) => patient.idNumber === booking.idNumber);
      if (existing) return existing.id;

      const { data, error } = await supabase
        .from("patients")
        .insert({
          clinic_id: state.profile.clinicId,
          id_number: booking.idNumber,
          full_name: booking.patientName,
          phone: booking.phone,
          email: booking.email || null,
          preferred_notification_method: "WhatsApp",
        })
        .select("id")
        .single();

      if (error) throw error;
      return data.id;
    },
    [state.patientProfiles, state.profile?.clinicId]
  );

  const saveBooking = useCallback(
    async (booking) => {
      const patientId = await ensurePatient(booking);
      const appointmentType = state.managedAppointmentTypes.find((type) => type.name === booking.appointmentType);
      const { data, error } = await supabase
        .from("appointments")
        .insert({
          clinic_id: state.profile.clinicId,
          patient_id: patientId,
          doctor_id: booking.doctorId,
          appointment_type_id: appointmentType?.id || null,
          scheduled_at: toScheduledAt(booking.appointmentDate, booking.appointmentTime),
          expected_duration_minutes: Number(booking.expectedDuration),
          status: "Upcoming",
          consent: booking.consent,
          notification_status: "Not needed",
          source: booking.source || "Manual",
          metadata: { appointmentType: booking.appointmentType },
        })
        .select("id")
        .single();

      if (error) throw error;
      await logEvent({
        appointmentId: data.id,
        doctorId: booking.doctorId,
        patientId,
        eventType: "appointment_created",
        message: `${booking.patientName} booked for ${booking.appointmentTime}.`,
      });
      await loadClinicData();
      return data.id;
    },
    [ensurePatient, loadClinicData, logEvent, state.managedAppointmentTypes, state.profile?.clinicId]
  );

  const updateAppointmentStatus = useCallback(
    async (appointmentId, status, patch = {}) => {
      const appointment = state.appointments.find((item) => item.id === appointmentId);
      const timestamp = new Date().toISOString();
      const updates = { status, status_updated_at: timestamp, ...patch };

      if (status === "Arrived" && !appointment?.arrivedAt) updates.arrived_at = timestamp;
      if (status === "In Consult" && !appointment?.actualStartTime) updates.actual_start_time = timestamp;
      if (status === "Done") {
        updates.actual_start_time = appointment?.actualStartTime || timestamp;
        updates.actual_end_time = timestamp;
      }
      if (status === "Upcoming") {
        updates.arrived_at = null;
        updates.actual_start_time = null;
        updates.actual_end_time = null;
        updates.self_check_in_used = false;
        updates.notification_status = "Not needed";
      }
      if (status === "Arrived") updates.notification_status = "Excluded - already arrived";

      const { error } = await supabase.from("appointments").update(updates).eq("id", appointmentId);
      if (error) throw error;

      if (status === "Arrived" && appointment) {
        await supabase.from("waiting_room").upsert({
          clinic_id: state.profile.clinicId,
          appointment_id: appointmentId,
          patient_id: appointment.patientId,
          doctor_id: appointment.doctorId,
          arrived_at: updates.arrived_at || timestamp,
          self_check_in_used: patch.self_check_in_used || appointment.selfCheckInUsed || false,
          status: "waiting",
        });
      }

      if (["In Consult", "Done", "Cancelled", "No Show"].includes(status)) {
        await supabase.from("waiting_room").update({ status: status === "In Consult" ? "in_consult" : "completed" }).eq("appointment_id", appointmentId);
      }

      if (status === "Upcoming") {
        await supabase.from("waiting_room").update({ status: "left" }).eq("appointment_id", appointmentId);
      }

      await logEvent({
        appointmentId,
        doctorId: appointment?.doctorId,
        patientId: appointment?.patientId,
        eventType: status.toLowerCase().replaceAll(" ", "_"),
        message: `${eventLabels[status] || "Appointment updated"}: ${appointment?.patientName || "patient"}.`,
      });
      await loadClinicData();
    },
    [loadClinicData, logEvent, state.appointments, state.profile?.clinicId]
  );

  const updateIntegration = useCallback(
    async (source, patch) => {
      const existing = state.integrationState[source] || {};
      const next = { ...existing, ...patch };
      const { error } = await supabase.from("integrations").upsert(
        {
          clinic_id: state.profile.clinicId,
          provider: source,
          connected: next.connected,
          selected_calendar: next.selectedCalendar,
          auto_sync: next.autoSync,
          last_sync_time: next.lastSyncTime && next.lastSyncTime !== "Not synced" ? new Date().toISOString() : null,
          imported_count: next.importedCount || 0,
          errors_count: next.errors || 0,
          duplicates_count: next.duplicates || 0,
          duplicate_handling: next.duplicateHandling,
          health: next.health || "Idle",
          mapping: next.mapping || {},
        },
        { onConflict: "clinic_id,provider" }
      );

      if (error) throw error;
      await loadClinicData();
    },
    [loadClinicData, state.integrationState, state.profile?.clinicId]
  );

  const importAppointments = useCallback(
    async (_source, incomingAppointments) => {
      const doctorsByLegacyId = new Map(state.doctors.map((doctor) => [doctor.displayKey || doctor.id, doctor.id]));
      const imported = [];
      const duplicates = [];

      for (const incoming of incomingAppointments) {
        const doctorId = doctorsByLegacyId.get(incoming.doctorId) || state.doctors[0]?.id;
        const duplicate = state.appointments.some(
          (appointment) =>
            appointment.idNumber === incoming.idNumber &&
            appointment.appointmentDate === incoming.appointmentDate &&
            appointment.appointmentTime === incoming.appointmentTime &&
            appointment.doctorId === doctorId
        );

        if (duplicate) {
          duplicates.push(incoming);
          continue;
        }

        await saveBooking({ ...incoming, doctorId });
        imported.push(incoming);
      }

      return { imported, duplicates };
    },
    [saveBooking, state.appointments, state.doctors]
  );

  const activateEmergency = useCallback(
    async (payload, appointments) => {
      const start = new Date();
      const affectedAppointmentIds = appointments
        .filter(
          (appointment) =>
            (payload.applyTo === "all" || appointment.doctorId === payload.doctorId) &&
            !["Done", "Cancelled", "No Show"].includes(appointment.status)
        )
        .map((appointment) => appointment.id);

      const { error } = await supabase.from("emergency_callouts").insert({
        clinic_id: state.profile.clinicId,
        doctor_id: payload.doctorId,
        apply_to: payload.applyTo,
        reason: payload.reason,
        duration_minutes: payload.durationMinutes,
        start_time: start.toISOString(),
        estimated_return_time: new Date(start.getTime() + payload.durationMinutes * 60000).toISOString(),
        notify_affected: payload.notifyAffected,
        affected_appointment_ids: affectedAppointmentIds,
        created_by: session.user.id,
      });

      if (error) throw error;
      await logEvent({
        doctorId: payload.doctorId,
        eventType: "emergency_callout",
        severity: "critical",
        message: `Emergency call-out activated for ${payload.durationMinutes} minutes.`,
        payload: { ...payload, affectedAppointmentIds },
      });
      await loadClinicData();
    },
    [loadClinicData, logEvent, session?.user?.id, state.profile?.clinicId]
  );

  const markDoctorReturned = useCallback(
    async (eventId) => {
      const { error } = await supabase.from("emergency_callouts").update({ end_time: new Date().toISOString() }).eq("id", eventId);
      if (error) throw error;
      await logEvent({ eventType: "doctor_returned", message: "Doctor returned and queue resumed." });
      await loadClinicData();
    },
    [loadClinicData, logEvent]
  );

  const derived = useMemo(
    () => ({
      ...state,
      refresh: loadClinicData,
      saveBooking,
      updateAppointmentStatus,
      updateIntegration,
      importAppointments,
      activateEmergency,
      markDoctorReturned,
    }),
    [activateEmergency, importAppointments, loadClinicData, markDoctorReturned, saveBooking, state, updateAppointmentStatus, updateIntegration]
  );

  return derived;
}
