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

export const scheduledReminders = onSchedule(
  { schedule: '0 8 * * *', timeZone: 'Asia/Jerusalem' },
  async () => {
    const today = new Date();
    const todayStr = toDateString(today);
    const todayDayName = DAYS_OF_WEEK[today.getDay()];

    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayStr = toDateString(yesterday);
    const yesterdayDayName = DAYS_OF_WEEK[yesterday.getDay()];

    // Fetch all active assignments that haven't ended
    const assignmentsSnap = await db
      .collection('assignments')
      .where('isActive', '==', true)
      .get();

    const batch = db.batch();
    const notifications: Array<() => Promise<void>> = [];

    for (const assignmentDoc of assignmentsSnap.docs) {
      const assignment = assignmentDoc.data();
      const { patientId, scheduledDays, endDate, exerciseId } = assignment;

      if (endDate && endDate < todayStr) continue;

      const isScheduledToday = !scheduledDays || scheduledDays.includes(todayDayName);
      const wasScheduledYesterday = !scheduledDays || scheduledDays.includes(yesterdayDayName);

      // Send today's reminder
      if (isScheduledToday) {
        notifications.push(() =>
          sendNotificationToUser({
            recipientId: patientId,
            title: 'תזכורת לתרגיל',
            body: 'הגיע הזמן לעשות את התרגילים שלך היום!',
            type: 'exercise_reminder',
            data: { assignmentId: assignmentDoc.id, exerciseId: exerciseId ?? '' },
          })
        );
      }

      // Check if yesterday's assignment was missed
      if (wasScheduledYesterday) {
        const completionsSnap = await db
          .collection('completions')
          .where('patientId', '==', patientId)
          .where('assignmentId', '==', assignmentDoc.id)
          .where('date', '==', yesterdayStr)
          .limit(1)
          .get();

        if (completionsSnap.empty) {
          // Mark as missed in a notification doc
          const notifRef = db.collection('notifications').doc();
          batch.set(notifRef, {
            recipientId: patientId,
            title: 'תרגיל לא בוצע',
            body: 'שכחת לבצע את תרגיל האתמול. המשך לעשות את מיטב יכולתך!',
            type: 'exercises_missed',
            data: { assignmentId: assignmentDoc.id, date: yesterdayStr },
            isRead: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          });
        }
      }
    }

    // Commit batch notifications and send FCM concurrently
    await Promise.all([batch.commit(), ...notifications.map((fn) => fn())]);
    console.log(`scheduledReminders: processed ${assignmentsSnap.size} assignments for ${todayStr}`);
  }
);
