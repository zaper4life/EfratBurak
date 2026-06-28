import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { sendNotificationToUser } from './lib/fcm';

const schema = z.object({
  recipientId: z.string().min(1),
  title: z.string().min(1),
  body: z.string().min(1),
  type: z.string().min(1),
  data: z.record(z.string()).optional(),
});

export const sendFCMNotification = onCall({ invoker: 'public', cors: true }, async (request) => {
  if (!request.auth || request.auth.token['role'] !== 'admin') {
    throw new HttpsError('permission-denied', 'Only admins can send notifications.');
  }

  const parsed = schema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.message);
  }

  const { recipientId, title, body, type, data } = parsed.data;
  await sendNotificationToUser({ recipientId, title, body, type, data });
  return { success: true };
});
