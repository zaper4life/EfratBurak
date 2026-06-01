import { messaging, db } from './admin';
import * as admin from 'firebase-admin';

export interface SendNotificationParams {
  recipientId: string;
  title: string;
  body: string;
  type: string;
  data?: Record<string, string>;
}

export async function sendNotificationToUser(params: SendNotificationParams): Promise<void> {
  const { recipientId, title, body, type, data = {} } = params;

  // Fetch FCM token from user document
  const userDoc = await db.collection('users').doc(recipientId).get();
  if (!userDoc.exists) return;

  const fcmToken = userDoc.data()?.fcmToken as string | undefined;

  // Always create a notification document regardless of FCM token
  await db.collection('notifications').add({
    recipientId,
    title,
    body,
    type,
    data,
    isRead: false,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  if (!fcmToken) return;

  try {
    await messaging.send({
      token: fcmToken,
      notification: { title, body },
      data: { type, ...data },
      android: { priority: 'high' },
      apns: { payload: { aps: { sound: 'default', badge: 1 } } },
    });
  } catch (err: unknown) {
    // Stale token — clear it
    const error = err as { code?: string };
    if (error.code === 'messaging/registration-token-not-registered') {
      await db.collection('users').doc(recipientId).update({ fcmToken: admin.firestore.FieldValue.delete() });
    }
  }
}
