import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { auth } from './lib/admin';
import { generateTemporaryPassword } from './lib/email';

const schema = z.object({
  uid: z.string().min(1),
  // Optional custom password. When omitted, a random one is generated.
  // Firebase Auth requires a minimum of 6 characters. Accepts null because the
  // callable SDK serializes a missing field to null rather than undefined.
  password: z.string().min(6).nullish(),
});

export const setPatientPassword = onCall({ invoker: 'public', cors: true }, async (request) => {
  if (!request.auth || request.auth.token['role'] !== 'admin') {
    throw new HttpsError('permission-denied', 'Only admins can set patient passwords.');
  }

  const parsed = schema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.message);
  }

  const password = parsed.data.password ?? generateTemporaryPassword();

  try {
    await auth.updateUser(parsed.data.uid, { password });
  } catch (err: unknown) {
    const error = err as Error & { code?: string };
    if (error.code === 'auth/user-not-found') {
      throw new HttpsError('not-found', 'Patient account not found.');
    }
    throw new HttpsError('internal', error.message ?? 'Failed to set password.');
  }

  // Return the password so the admin can deliver it to the patient.
  return { success: true, password };
});
