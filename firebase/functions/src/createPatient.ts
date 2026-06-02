import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { z } from 'zod';
import { auth, db } from './lib/admin';
import { sendInviteEmail, generateTemporaryPassword, sendgridApiKey, senderEmail } from './lib/email';

const createPatientSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  injuryNotes: z.string().optional(),
});

export const createPatient = onCall(
  { secrets: [sendgridApiKey, senderEmail], invoker: 'public', cors: true },
  async (request) => {
    // Only admins can create patients
    if (!request.auth || request.auth.token['role'] !== 'admin') {
      throw new HttpsError('permission-denied', 'Only admins can create patients.');
    }

    const parsed = createPatientSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError('invalid-argument', parsed.error.message);
    }

    const { firstName, lastName, email, dateOfBirth, phone, address, city, injuryNotes } = parsed.data;
    const displayName = `${firstName} ${lastName}`;
    const temporaryPassword = generateTemporaryPassword();
    const therapistUid = request.auth.uid;

    let newUid: string | null = null;

    // Phase 1: create the account + records. A failure here must leave nothing behind.
    try {
      // 1. Create Firebase Auth user
      const userRecord = await auth.createUser({
        email,
        password: temporaryPassword,
        displayName,
        emailVerified: false,
      });
      newUid = userRecord.uid;

      // 2. Set custom claim: role = 'patient'
      await auth.setCustomUserClaims(newUid, { role: 'patient' });

      // 3. Write users/{uid} document
      await db.collection('users').doc(newUid).set({
        role: 'patient',
        email,
        displayName,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // 4. Write patients/{uid} document
      await db.collection('patients').doc(newUid).set({
        firstName,
        lastName,
        dateOfBirth,
        email,
        phone: phone ?? null,
        address: address ?? null,
        city: city ?? null,
        injuryNotes: injuryNotes ?? null,
        isActive: true,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        lastActivityAt: null,
        createdBy: therapistUid,
      });
    } catch (err: unknown) {
      // Full rollback: remove the Auth user AND any Firestore docs created so far,
      // so a failed create never leaves an orphaned (duplicate) patient behind.
      if (newUid) {
        await Promise.allSettled([
          auth.deleteUser(newUid),
          db.collection('users').doc(newUid).delete(),
          db.collection('patients').doc(newUid).delete(),
        ]);
      }
      const error = err as Error & { code?: string };
      if (error.code === 'auth/email-already-exists') {
        throw new HttpsError('already-exists', 'A user with this email already exists.');
      }
      throw new HttpsError('internal', error.message ?? 'Failed to create patient.');
    }

    // Phase 2: send the invite email. The patient already exists, so an email
    // failure (e.g. SendGrid 403) must NOT roll back or duplicate the patient.
    // Surface emailSent so the admin can deliver the temporary password manually.
    let emailSent = false;
    try {
      await sendInviteEmail({ toEmail: email, patientName: displayName, temporaryPassword });
      emailSent = true;
    } catch (err: unknown) {
      const error = err as Error;
      console.error(`Invite email failed for ${email}:`, error?.message ?? error);
    }

    return {
      uid: newUid,
      success: true,
      emailSent,
      // Only returned when the email could not be delivered, so the admin can
      // share credentials by hand. Omitted on success to avoid leaking it.
      temporaryPassword: emailSent ? undefined : temporaryPassword,
    };
  }
);
