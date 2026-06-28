import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';
import { db } from './lib/admin';
import { sendNotificationToUser } from './lib/fcm';

const DAYS_OF_WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;

function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Current clock in Israel, rounded down to the nearest 15-minute slot. */
function getJerusalemTimeSlot(): { time: string; dateStr: string; dayName: (typeof DAYS_OF_WEEK)[number] } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jerusalem',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    weekday: 'long',
  }).formatToParts(new Date());

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';

  const hour = parseInt(get('hour'), 10);
  const minute = parseInt(get('minute'), 10);
  const slotMinute = Math.floor(minute / 15) * 15;
  const time = `${String(hour).padStart(2, '0')}:${String(slotMinute).padStart(2, '0')}`;
  const dateStr = `${get('year')}-${get('month')}-${get('day')}`;
  const weekday = get('weekday').toLowerCase() as (typeof DAYS_OF_WEEK)[number];

  return { time, dateStr, dayName: weekday };
}

/** Sends FCM + in-app notification for patient-configured daily exercise reminders. */
export const processPatientReminders = onSchedule(
  { schedule: '*/15 * * * *', timeZone: 'Asia/Jerusalem' },
  async () => {
    const { time, dateStr, dayName } = getJerusalemTimeSlot();

    const remindersSnap = await db
      .collection('reminders')
      .where('enabled', '==', true)
      .where('time', '==', time)
      .get();

    if (remindersSnap.empty) {
      console.log(`processPatientReminders: no reminders for ${time}`);
      return;
    }

    const sends: Array<() => Promise<void>> = [];

    for (const reminderDoc of remindersSnap.docs) {
      const reminder = reminderDoc.data();
      const {
        patientId,
        assignmentId,
        exerciseId,
        exerciseName,
        kind = 'exercise',
        lastSentDate,
        startDate,
        repeatDaily = true,
      } = reminder;

      if (lastSentDate === dateStr) continue;

      const effectiveStart = (startDate as string | undefined) ?? dateStr;
      if (dateStr < effectiveStart) continue;
      if (repeatDaily === false && dateStr !== effectiveStart) continue;

      if (kind === 'workout') {
        const assignmentsSnap = await db
          .collection('assignments')
          .where('patientId', '==', patientId)
          .get();

        const hasWorkoutToday = assignmentsSnap.docs.some((doc) => {
          const assignment = doc.data();
          if (!assignment.isActive) return false;
          if (assignment.endDate && assignment.endDate < dateStr) return false;
          const scheduledDays = assignment.scheduledDays as string[] | undefined;
          return !scheduledDays?.length || scheduledDays.includes(dayName);
        });

        if (!hasWorkoutToday) continue;

        sends.push(async () => {
          await sendNotificationToUser({
            recipientId: patientId,
            title: 'תזכורת לאימון',
            body: 'הגיע הזמן לבצע את האימון שלך',
            type: 'patient_workout_reminder',
            data: { reminderId: reminderDoc.id },
          });
          await reminderDoc.ref.update({
            lastSentDate: dateStr,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
        });
        continue;
      }

      const assignmentSnap = await db.collection('assignments').doc(assignmentId).get();
      if (!assignmentSnap.exists) continue;

      const assignment = assignmentSnap.data()!;
      if (!assignment.isActive || assignment.patientId !== patientId) continue;
      if (assignment.endDate && assignment.endDate < dateStr) continue;

      const scheduledDays = assignment.scheduledDays as string[] | undefined;
      if (scheduledDays?.length && !scheduledDays.includes(dayName)) continue;

      sends.push(async () => {
        await sendNotificationToUser({
          recipientId: patientId,
          title: 'תזכורת לתרגיל',
          body: `הגיע הזמן לבצע: ${exerciseName}`,
          type: 'patient_exercise_reminder',
          data: { assignmentId, exerciseId, reminderId: reminderDoc.id },
        });
        await reminderDoc.ref.update({
          lastSentDate: dateStr,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      });
    }

    await Promise.all(sends.map((fn) => fn()));
    console.log(`processPatientReminders: processed ${remindersSnap.size} reminders at ${time}`);
  }
);
