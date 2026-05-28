const inactiveStatuses = ["Done", "Cancelled", "No Show"];

export const statusOrder = {
  "In Consult": 0,
  Arrived: 1,
  Upcoming: 2,
  Done: 3,
  Cancelled: 4,
  "No Show": 5,
};

export function appointmentDateTime(appointment) {
  return new Date(`${appointment.appointmentDate}T${appointment.appointmentTime}:00`);
}

export function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60000);
}

export function minutesBetween(start, end) {
  return Math.round((end.getTime() - start.getTime()) / 60000);
}

export function secondsBetween(start, end) {
  return Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));
}

export function formatTime(date) {
  return new Intl.DateTimeFormat("en-ZA", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatDate(date) {
  return new Intl.DateTimeFormat("en-ZA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatLiveTime(date) {
  return new Intl.DateTimeFormat("en-ZA", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

function buildNotificationReason(appointment, delayMinutes, minutesUntilAppointment, delayableIds, activeEmergency) {
  if (activeEmergency && appointment.emergencyAffected && appointment.emergencyNotificationEligible) {
    return "Patient eligible because the doctor emergency call-out creates a material delay outside the cutoff window.";
  }

  if (activeEmergency && appointment.emergencyAffected && !appointment.emergencyNotificationEligible) {
    return "Emergency delay detected, but patient is excluded by arrival, next-queue, consent, or cutoff-window rules.";
  }

  if (appointment.status === "Arrived" || appointment.status === "In Consult") {
    return "Patient excluded because they are already at the practice.";
  }

  if (appointment.status === "Done") {
    return "Appointment is complete; no arrival-time notification is needed.";
  }

  if (appointment.status === "Cancelled" || appointment.status === "No Show") {
    return "Appointment is closed, so patient messaging is paused.";
  }

  if (!appointment.consent) {
    return "Patient has not consented to WhatsApp/SMS appointment updates.";
  }

  if (delayMinutes < 15) {
    return "Notification not needed because the doctor is less than 15 minutes behind.";
  }

  if (!delayableIds.has(appointment.id)) {
    return "Patient not delayed because they are within the next 2 patients in the live queue.";
  }

  if (minutesUntilAppointment < 30) {
    return "Patient excluded because the appointment is inside the final 30-minute arrival window.";
  }

  return "Patient notified because current delay exceeds 15 minutes and appointment is more than 30 minutes away.";
}

function ordinal(number) {
  const suffixes = ["th", "st", "nd", "rd"];
  const value = number % 100;
  return `${number}${suffixes[(value - 20) % 10] || suffixes[value] || suffixes[0]}`;
}

function buildAppointmentAlerts(appointment) {
  const alerts = [];

  if (appointment.status === "Arrived" && appointment.waitingRoomMinutes >= 30) {
    alerts.push({
      tone: "warning",
      label: `Patient arrived ${appointment.waitingRoomMinutes} min ago`,
    });
  }

  if (
    appointment.status === "In Consult" &&
    appointment.consultMinutes !== null &&
    appointment.consultMinutes > appointment.expectedDuration
  ) {
    alerts.push({
      tone: "critical",
      label: `Consult exceeding expected duration by ${appointment.consultMinutes - appointment.expectedDuration} min`,
    });
  }

  if (appointment.delayMinutes >= 30 && appointment.status !== "Done") {
    alerts.push({
      tone: "critical",
      label: `${appointment.delayMinutes} min behind schedule`,
    });
  } else if (appointment.delayMinutes >= 15 && appointment.status !== "Done") {
    alerts.push({
      tone: "warning",
      label: `${appointment.delayMinutes} min delay risk`,
    });
  }

  return alerts;
}

function getAppointmentUrgency(appointment) {
  if (
    appointment.delayMinutes >= 30 ||
    appointment.waitingRoomMinutes >= 45 ||
    (appointment.status === "In Consult" &&
      appointment.consultMinutes !== null &&
      appointment.consultMinutes - appointment.expectedDuration >= 10)
  ) {
    return "red";
  }

  if (
    appointment.delayMinutes >= 15 ||
    appointment.waitingRoomMinutes >= 30 ||
    (appointment.status === "In Consult" &&
      appointment.consultMinutes !== null &&
      appointment.consultMinutes > appointment.expectedDuration)
  ) {
    return "amber";
  }

  return "healthy";
}

function buildSmartRecommendations({
  appointments,
  currentDelay,
  queueOverrunMinutes,
  currentConsult,
  durationTrends,
  activeEmergency,
}) {
  const notifyCandidates = appointments.filter(
    (appointment) => appointment.notificationEligible && appointment.notificationStatus !== "Sent"
  );
  const waitingPatients = appointments.filter((appointment) => appointment.status === "Arrived");
  const longWaitingPatients = waitingPatients.filter((appointment) => appointment.waitingRoomMinutes >= 30);
  const delayedUpcoming = appointments.filter(
    (appointment) => appointment.status === "Upcoming" && appointment.delayMinutes >= 15
  );

  const recommendations = [];

  if (activeEmergency) {
    const affected = appointments.filter((appointment) => appointment.emergencyAffected);
    const notify = appointments.filter((appointment) => appointment.emergencyNotificationEligible);
    recommendations.push({
      tone: activeEmergency.durationMinutes >= 45 ? "red" : "amber",
      title: "Notify affected patients",
      action: `${notify.length} of ${affected.length} affected patients are eligible for emergency delay messaging.`,
      detail: "Reception should manage waiting-room expectations and avoid exact arrival promises.",
    });

    if (activeEmergency.durationMinutes >= 45 || queueOverrunMinutes >= 25) {
      recommendations.push({
        tone: "red",
        title: "Consider rescheduling later appointments",
        action: "Doctor emergency call-out is likely to push late queue slots beyond normal flow.",
        detail: "Review patients later in the queue first; do not send come-later messages to arrived patients.",
      });
    }
  }

  if (notifyCandidates.length > 0) {
    recommendations.push({
      tone: notifyCandidates.some((appointment) => appointment.urgency === "red") ? "red" : "amber",
      title: "Notify delayed patients",
      action: `Prepare delay messages for ${notifyCandidates.length} patient${
        notifyCandidates.length === 1 ? "" : "s"
      } outside the final 30-minute window.`,
      detail: "Use suggested arrival windows rather than exact times.",
    });
  }

  if (queueOverrunMinutes >= 25) {
    recommendations.push({
      tone: "red",
      title: "Risk of end-of-day overrun",
      action: `Review queue capacity now; projected flow is ${queueOverrunMinutes} min beyond schedule.`,
      detail: "Consider notifying later patients or adding buffer between longer appointments.",
    });
  } else if (queueOverrunMinutes >= 15) {
    recommendations.push({
      tone: "amber",
      title: "Queue overrun risk building",
      action: `Monitor the next 2 appointments; projected overrun is ${queueOverrunMinutes} min.`,
      detail: "Delay communication may be needed if the current consult runs longer.",
    });
  }

  if (
    currentConsult &&
    currentConsult.consultMinutes !== null &&
    currentConsult.consultMinutes - currentConsult.expectedDuration >= 10
  ) {
    recommendations.push({
      tone: "red",
      title: "Current consult significantly exceeding expected duration",
      action: `${currentConsult.patientName} is ${
        currentConsult.consultMinutes - currentConsult.expectedDuration
      } min over expected duration.`,
      detail: "Recheck downstream arrival windows and notify eligible delayed patients.",
    });
  } else if (
    currentConsult &&
    currentConsult.consultMinutes !== null &&
    currentConsult.consultMinutes > currentConsult.expectedDuration
  ) {
    recommendations.push({
      tone: "amber",
      title: "Current consult starting to overrun",
      action: `${currentConsult.patientName} is slightly over the expected consult duration.`,
      detail: "Watch the next queue movement before sending broader updates.",
    });
  }

  if (longWaitingPatients.length >= 2) {
    recommendations.push({
      tone: "red",
      title: "Waiting room congestion increasing",
      action: `${longWaitingPatients.length} arrived patients have waited 30+ minutes.`,
      detail: "Prioritize in-room triage and avoid sending later patients in too early.",
    });
  } else if (waitingPatients.length >= 3) {
    recommendations.push({
      tone: "amber",
      title: "Waiting room load rising",
      action: `${waitingPatients.length} patients are currently marked arrived.`,
      detail: "Keep arrival windows conservative for upcoming patients.",
    });
  }

  const underestimatedType = durationTrends.find((trend) => trend.status === "underestimated");
  if (underestimatedType) {
    recommendations.push({
      tone: underestimatedType.averageOverrun >= 10 ? "red" : "amber",
      title: "Doctor recovery trend needs buffer",
      action: `${underestimatedType.appointmentType} is averaging ${underestimatedType.averageActualDuration} min vs ${underestimatedType.expectedDuration} min expected.`,
      detail: "Consider increasing the default duration or adding buffer time for future bookings.",
    });
  }

  if (recommendations.length === 0 && currentDelay < 15 && queueOverrunMinutes < 15 && delayedUpcoming.length === 0) {
    recommendations.push({
      tone: "healthy",
      title: "Queue stabilizing",
      action: "No immediate delay communication needed.",
      detail: "Continue updating arrivals and consult completion times to keep estimates accurate.",
    });
  }

  return recommendations.slice(0, 4);
}

function calculateDurationTrends(appointments) {
  const completed = appointments.filter(
    (appointment) => appointment.status === "Done" && appointment.actualStartTime && appointment.actualEndTime
  );
  const byType = completed.reduce((groups, appointment) => {
    const actualDuration = Math.max(
      0,
      minutesBetween(new Date(appointment.actualStartTime), new Date(appointment.actualEndTime))
    );
    const current = groups[appointment.appointmentType] || {
      appointmentType: appointment.appointmentType,
      expectedDuration: appointment.expectedDuration,
      count: 0,
      actualTotal: 0,
      overrunTotal: 0,
    };

    current.count += 1;
    current.actualTotal += actualDuration;
    current.overrunTotal += actualDuration - appointment.expectedDuration;
    groups[appointment.appointmentType] = current;
    return groups;
  }, {});

  return Object.values(byType).map((trend) => {
    const averageActualDuration = Math.round(trend.actualTotal / trend.count);
    const averageOverrun = Math.round(trend.overrunTotal / trend.count);
    return {
      ...trend,
      averageActualDuration,
      averageOverrun,
      status: averageOverrun >= 5 ? "underestimated" : averageOverrun <= -5 ? "recovering" : "stable",
    };
  });
}

export function calculateDoctorFlow(appointments, doctorId, now = new Date(), emergencyEvents = []) {
  const activeEmergency = emergencyEvents.find(
    (event) => !event.endTime && (event.applyTo === "all" || event.doctorId === doctorId)
  );
  const emergencyReturnTime = activeEmergency ? new Date(activeEmergency.estimatedReturnTime) : null;
  const doctorAppointments = appointments
    .filter((appointment) => appointment.doctorId === doctorId)
    .sort((a, b) => appointmentDateTime(a) - appointmentDateTime(b));

  let cursor = null;
  const activeQueue = doctorAppointments.filter(
    (appointment) => !inactiveStatuses.includes(appointment.status)
  );
  const protectedCount = activeEmergency?.durationMinutes > 30 ? 0 : 2;
  const delayableIds = new Set(activeQueue.slice(protectedCount).map((appointment) => appointment.id));

  const projected = doctorAppointments.map((appointment) => {
    const scheduledStart = appointmentDateTime(appointment);
    const scheduledEnd = addMinutes(scheduledStart, appointment.expectedDuration);
    let estimatedStart = scheduledStart;
    let estimatedEnd = scheduledEnd;

    if (appointment.status === "Cancelled" || appointment.status === "No Show") {
      const closedAppointment = {
        ...appointment,
        scheduledStart,
        scheduledEnd,
        estimatedStart,
        estimatedEnd,
        delayMinutes: 0,
        estimatedWaitMinutes: 0,
        consultMinutes: null,
        minutesUntilAppointment: minutesBetween(now, scheduledStart),
        waitingRoomMinutes:
          appointment.status === "Arrived" && appointment.arrivedAt
            ? Math.max(0, minutesBetween(new Date(appointment.arrivedAt), now))
            : null,
        lastActivityTime:
          appointment.statusUpdatedAt ||
          appointment.actualEndTime ||
          appointment.actualStartTime ||
          appointment.arrivedAt ||
          null,
        suggestedArrivalWindow: `${formatTime(scheduledStart)}-${formatTime(addMinutes(scheduledStart, 10))}`,
        notificationStatus: "Not needed",
        emergencyAffected: false,
        emergencyNotificationEligible: false,
        notificationReason: buildNotificationReason(appointment, 0, minutesBetween(now, scheduledStart), delayableIds, activeEmergency),
        notificationEligible: false,
        delayExplanation: "Closed appointments do not affect future queue notifications.",
        arrivalLogicExplanation: "No adjusted arrival window is calculated for closed appointments.",
        isOverdue: false,
      };

      return {
        ...closedAppointment,
        alerts: buildAppointmentAlerts(closedAppointment),
        urgency: getAppointmentUrgency(closedAppointment),
      };
    }

    if (appointment.status === "Done" && appointment.actualEndTime) {
      estimatedStart = appointment.actualStartTime ? new Date(appointment.actualStartTime) : scheduledStart;
      estimatedEnd = new Date(appointment.actualEndTime);
      cursor = cursor ? new Date(Math.max(cursor.getTime(), estimatedEnd.getTime())) : estimatedEnd;
    } else if (appointment.status === "In Consult") {
      estimatedStart = appointment.actualStartTime ? new Date(appointment.actualStartTime) : now;
      const elapsedMinutes = Math.max(0, minutesBetween(estimatedStart, now));
      const remainingExpectedMinutes = appointment.expectedDuration - elapsedMinutes;
      const projectedRemainingMinutes =
        remainingExpectedMinutes > 0
          ? remainingExpectedMinutes
          : Math.min(12, Math.max(3, Math.ceil(Math.abs(remainingExpectedMinutes) / 2)));
      estimatedEnd = addMinutes(now, projectedRemainingMinutes);
      if (activeEmergency && emergencyReturnTime > estimatedEnd) estimatedEnd = emergencyReturnTime;
      cursor = cursor ? new Date(Math.max(cursor.getTime(), estimatedEnd.getTime())) : estimatedEnd;
    } else {
      if (activeEmergency && (!cursor || cursor < emergencyReturnTime)) cursor = emergencyReturnTime;
      if (cursor && cursor > scheduledStart) estimatedStart = cursor;
      estimatedEnd = addMinutes(estimatedStart, appointment.expectedDuration);
      cursor = estimatedEnd;
    }

    const delayMinutes = Math.max(0, minutesBetween(scheduledStart, estimatedStart));
    const activePositionEstimate = Math.max(
      1,
      activeQueue.findIndex((activeAppointment) => activeAppointment.id === appointment.id) + 1
    );
    const arrivalLeadMinutes = activePositionEstimate >= 5 ? 8 : 5;
    const dynamicArrivalStart = addMinutes(estimatedStart, delayMinutes >= 15 ? -arrivalLeadMinutes : 0);
    const arrivalStart = new Date(Math.max(scheduledStart.getTime(), dynamicArrivalStart.getTime()));
    const arrivalEnd = addMinutes(arrivalStart, 10);
    const minutesUntilAppointment = minutesBetween(now, scheduledStart);
    const emergencyAffected =
      !!activeEmergency &&
      !inactiveStatuses.includes(appointment.status) &&
      appointment.status !== "Done" &&
      estimatedStart >= emergencyReturnTime;
    const emergencyDelayMinutes = emergencyAffected ? activeEmergency.durationMinutes : 0;
    const emergencyNotificationEligible =
      emergencyAffected &&
      appointment.consent &&
      appointment.status === "Upcoming" &&
      delayableIds.has(appointment.id) &&
      minutesUntilAppointment >= 30;
    let notificationStatus = "Not needed";

    if (appointment.status === "Arrived" || appointment.status === "In Consult" || appointment.status === "Done") {
      notificationStatus = appointment.status === "Done" ? "Sent" : "Excluded - already arrived";
    } else if (activeEmergency && emergencyAffected && emergencyNotificationEligible) {
      notificationStatus = activeEmergency.notifyAffected ? "Pending" : "Not needed";
    } else if (!appointment.consent || delayMinutes < 15 || !delayableIds.has(appointment.id)) {
      notificationStatus = "Not needed";
    } else if (minutesUntilAppointment < 30) {
      notificationStatus = "Excluded - too close to appointment";
    } else {
      notificationStatus = minutesUntilAppointment <= 45 ? "Sent" : "Pending";
    }

    const projectedAppointment = {
      ...appointment,
      scheduledStart,
      scheduledEnd,
      estimatedStart,
      estimatedEnd,
      delayMinutes,
      estimatedWaitMinutes: Math.max(0, minutesBetween(now, estimatedStart)),
      minutesUntilAppointment,
      consultMinutes:
        appointment.status === "In Consult" && appointment.actualStartTime
          ? Math.max(0, minutesBetween(new Date(appointment.actualStartTime), now))
          : null,
      consultElapsedSeconds:
        appointment.status === "In Consult" && appointment.actualStartTime
          ? secondsBetween(new Date(appointment.actualStartTime), now)
          : null,
      projectedRemainingMinutes:
        appointment.status === "In Consult" ? Math.max(0, minutesBetween(now, estimatedEnd)) : null,
      waitingRoomMinutes:
        appointment.status === "Arrived"
          ? Math.max(0, minutesBetween(new Date(appointment.arrivedAt || appointment.statusUpdatedAt || scheduledStart), now))
          : null,
      lastActivityTime:
        appointment.statusUpdatedAt ||
        appointment.actualEndTime ||
        appointment.actualStartTime ||
        appointment.arrivedAt ||
        null,
      suggestedArrivalWindow: `${formatTime(arrivalStart)}-${formatTime(arrivalEnd)}`,
      notificationStatus,
      emergencyAffected,
      emergencyDelayMinutes,
      emergencyNotificationEligible,
      notificationReason: buildNotificationReason(appointment, delayMinutes, minutesUntilAppointment, delayableIds, activeEmergency),
      notificationEligible:
        emergencyNotificationEligible ||
        (appointment.consent &&
          delayMinutes >= 15 &&
          delayableIds.has(appointment.id) &&
          minutesUntilAppointment >= 30 &&
          appointment.status === "Upcoming"),
      delayExplanation: `Estimated start is ${formatTime(estimatedStart)} vs scheduled ${formatTime(
        scheduledStart
      )}, creating a ${delayMinutes} minute operational delay.`,
      arrivalLogicExplanation:
        delayMinutes >= 15
          ? `Suggested arrival window shifts to ${formatTime(arrivalStart)}-${formatTime(
              arrivalEnd
            )}, using queue position ${activePositionEstimate} and a ${arrivalLeadMinutes}-minute operational lead before estimated consult start.`
          : `Suggested arrival window remains ${formatTime(arrivalStart)}-${formatTime(
              arrivalEnd
            )} because the delay is below the 15-minute notification threshold.`,
      isOverdue:
        !inactiveStatuses.includes(appointment.status) &&
        appointment.status !== "In Consult" &&
        delayMinutes >= 15,
    };

    return {
      ...projectedAppointment,
      alerts: buildAppointmentAlerts(projectedAppointment),
      urgency: getAppointmentUrgency(projectedAppointment),
    };
  });

  const nextActive = projected.find((appointment) => !inactiveStatuses.includes(appointment.status));
  const currentDelay = activeEmergency
    ? Math.max(0, ...projected.filter((appointment) => !inactiveStatuses.includes(appointment.status)).map((appointment) => appointment.delayMinutes))
    : nextActive ? nextActive.delayMinutes : 0;

  const sortedAppointments = projected.sort((a, b) => {
      const aActive = !inactiveStatuses.includes(a.status);
      const bActive = !inactiveStatuses.includes(b.status);
      if (aActive !== bActive) return aActive ? -1 : 1;

      const statusDiff = statusOrder[a.status] - statusOrder[b.status];
      if (aActive && bActive && statusDiff !== 0) return statusDiff;

      return a.estimatedStart - b.estimatedStart;
    });

  let activePosition = 0;
  const appointmentsWithQueue = sortedAppointments.map((appointment) => {
    if (inactiveStatuses.includes(appointment.status)) {
      return { ...appointment, queuePosition: null, queueLabel: "Closed" };
    }

    activePosition += 1;
    return {
      ...appointment,
      queuePosition: activePosition,
      queueLabel: `${ordinal(activePosition)} in queue`,
    };
  });

  const activeProjected = projected.filter((appointment) => !inactiveStatuses.includes(appointment.status));
  const finalActiveAppointment = activeProjected.at(-1);
  const queueOverrunMinutes = finalActiveAppointment
    ? Math.max(0, minutesBetween(finalActiveAppointment.scheduledEnd, finalActiveAppointment.estimatedEnd))
    : 0;
  const operationalAlerts = [
    ...(activeEmergency
      ? [
          {
            tone: "critical",
            label: "Doctor unavailable - emergency",
            detail: `Queue paused until approximately ${formatTime(emergencyReturnTime)}.`,
          },
        ]
      : []),
    ...(currentDelay >= 30
      ? [
          {
            tone: "critical",
            label: "Doctor running significantly behind",
            detail: `${currentDelay} min delay against the live queue.`,
          },
        ]
      : currentDelay >= 15
        ? [
            {
              tone: "warning",
              label: "Doctor delay threshold reached",
              detail: `${currentDelay} min delay may require patient communication.`,
            },
          ]
        : []),
    ...(queueOverrunMinutes >= 25
      ? [
          {
            tone: "critical",
            label: "Queue overrun risk",
            detail: `Projected queue finish is ${queueOverrunMinutes} min beyond scheduled flow.`,
          },
        ]
      : queueOverrunMinutes >= 15
        ? [
            {
              tone: "warning",
              label: "Queue overrun building",
              detail: `Projected queue finish is ${queueOverrunMinutes} min beyond schedule.`,
            },
          ]
        : []),
    ...appointmentsWithQueue
      .filter((appointment) => appointment.alerts?.length)
      .slice(0, 3)
      .map((appointment) => ({
        tone: appointment.alerts.some((alert) => alert.tone === "critical") ? "critical" : "warning",
        label: appointment.alerts[0].label,
        detail: appointment.patientName,
      })),
  ];
  const currentConsult = appointmentsWithQueue.find((appointment) => appointment.status === "In Consult");
  const durationTrends = calculateDurationTrends(doctorAppointments);
  const smartRecommendations = buildSmartRecommendations({
    appointments: appointmentsWithQueue,
    currentDelay,
    queueOverrunMinutes,
    currentConsult,
    durationTrends,
    activeEmergency,
  });

  return {
    appointments: appointmentsWithQueue,
    operationalAlerts,
    smartRecommendations,
    activeEmergency,
    queueOverrunMinutes,
    durationTrends,
    currentDelay,
    isDelayed: currentDelay >= 15,
    doctorUrgency: activeEmergency || currentDelay >= 30 || queueOverrunMinutes >= 25 ? "red" : currentDelay >= 15 || queueOverrunMinutes >= 15 ? "amber" : "healthy",
    patientsNotified: projected.filter((appointment) => appointment.notificationStatus === "Sent").length,
    averageWaitingSaved: Math.round(
      projected
        .filter((appointment) => appointment.notificationStatus === "Sent" && appointment.delayMinutes >= 15)
        .reduce((sum, appointment) => sum + Math.max(0, appointment.delayMinutes - 5), 0) /
        Math.max(1, projected.filter((appointment) => appointment.notificationStatus === "Sent").length)
    ),
    queueStatus: `${projected.filter((appointment) => !inactiveStatuses.includes(appointment.status)).length} active appointments`,
  };
}

export function buildNotificationMessage(appointment, doctorName) {
  if (!appointment) {
    return "Select an appointment to preview the patient-facing message.";
  }

  if (appointment.emergencyNotificationEligible) {
    return `Hi ${appointment.patientName}, ${doctorName} has been called away for an urgent matter. Your appointment may be delayed by approximately ${appointment.emergencyDelayMinutes} minutes. Suggested arrival window: ${appointment.suggestedArrivalWindow}. Please remain available as clinic flow may change.`;
  }

  if (appointment.notificationStatus === "Excluded - too close to appointment") {
    return `Hi ${appointment.patientName}, ${doctorName} is currently running behind schedule. Please continue to the practice as planned, but expect a possible delay.`;
  }

  if (appointment.delayMinutes >= 15) {
    return `Hi ${appointment.patientName}, ${doctorName} is currently running approximately ${appointment.delayMinutes} minutes behind. Suggested arrival window: ${appointment.suggestedArrivalWindow}. Please remain available near your appointment time as consultation flow may change.`;
  }

  return `Hi ${appointment.patientName}, your appointment with ${doctorName} is currently running close to schedule. Please arrive as planned.`;
}
