import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { auth } from './lib/admin';

const schema = z.object({
  uid: z.string().min(1),
  bootstrapSecret: z.string().min(1),
});

// One-time bootstrap function to set the admin claim on the physiotherapist account.
// Call once from the Firebase Console "Functions" tab or via the Admin SDK.
// Requires BOOTSTRAP_SECRET env variable set in Firebase Functions config.
export const setAdminClaim = onCall({ invoker: 'public', cors: true }, async (request) => {
  const parsed = schema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.message);
  }

  const expectedSecret = process.env.BOOTSTRAP_SECRET;
  if (!expectedSecret || parsed.data.bootstrapSecret !== expectedSecret) {
    throw new HttpsError('permission-denied', 'Invalid bootstrap secret.');
  }

  await auth.setCustomUserClaims(parsed.data.uid, { role: 'admin' });
  return { success: true };
});
