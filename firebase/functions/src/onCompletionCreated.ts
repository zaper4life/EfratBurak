import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { db } from './lib/admin';
import { sendNotificationToUser } from './lib/fcm';

export const onCompletionCreated = onDocumentCreated('completions/{completionId}', async (event) => {
  const completion = event.data?.data();
  if (!completion) return;

  const { patientId, exerciseId, assignmentId } = completion;

  try {
    // Fetch exercise name
    const exerciseDoc = await db.collection('exercises').doc(exerciseId).get();
    const exerciseName = exerciseDoc.data()?.name ?? 'Exercise';

    // Fetch patient name
    const patientDoc = await db.collection('patients').doc(patientId).get();
    const patient = patientDoc.data();
    const patientName = patient ? `${patient.firstName} ${patient.lastName}` : 'A patient';

    // Update patient lastActivityAt
    await db.collection('patients').doc(patientId).update({
      lastActivityAt: event.data?.createTime ?? new Date(),
    });

    // Find who assigned this (to notify therapist)
    const assignmentDoc = await db.collection('assignments').doc(assignmentId).get();
    const therapistUid = assignmentDoc.data()?.assignedBy as string | undefined;
    if (!therapistUid) return;

    // Notify therapist
    await sendNotificationToUser({
      recipientId: therapistUid,
      title: 'תרגיל הושלם',
      body: `${patientName} השלים את "${exerciseName}"`,
      type: 'exercise_completed',
      data: { patientId, exerciseId, completionId: event.params.completionId },
    });
  } catch (err) {
    console.error('onCompletionCreated error:', err);
  }
});
