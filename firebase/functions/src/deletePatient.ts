import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { auth } from './lib/admin';

const schema = z.object({ uid: z.string().min(1) });

export const deletePatient = onCall({ invoker: 'public', cors: true }, async (request) => {
  if (!request.auth || request.auth.token['role'] !== 'admin') {
    throw new HttpsError('permission-denied', 'Only admins can delete patients.');
  }

  const parsed = schema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.message);
  }

  try {
    await auth.deleteUser(parsed.data.uid);
  } catch (err: unknown) {
    const error = err as { code?: string };
    // Ignore "user not found" — Firestore docs may already be deleted
    if (error.code !== 'auth/user-not-found') {
      throw new HttpsError('internal', 'Failed to delete user account.');
    }
  }

  return { success: true };
});
