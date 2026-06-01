"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPatient = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = __importStar(require("firebase-admin"));
const zod_1 = require("zod");
const admin_1 = require("./lib/admin");
const email_1 = require("./lib/email");
const createPatientSchema = zod_1.z.object({
    firstName: zod_1.z.string().min(2),
    lastName: zod_1.z.string().min(2),
    email: zod_1.z.string().email(),
    dateOfBirth: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    phone: zod_1.z.string().optional(),
    address: zod_1.z.string().optional(),
    city: zod_1.z.string().optional(),
    injuryNotes: zod_1.z.string().optional(),
});
exports.createPatient = (0, https_1.onCall)({ secrets: [email_1.sendgridApiKey, email_1.senderEmail], invoker: 'public', cors: true }, async (request) => {
    // Only admins can create patients
    if (!request.auth || request.auth.token['role'] !== 'admin') {
        throw new https_1.HttpsError('permission-denied', 'Only admins can create patients.');
    }
    const parsed = createPatientSchema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', parsed.error.message);
    }
    const { firstName, lastName, email, dateOfBirth, phone, address, city, injuryNotes } = parsed.data;
    const displayName = `${firstName} ${lastName}`;
    const temporaryPassword = (0, email_1.generateTemporaryPassword)();
    const therapistUid = request.auth.uid;
    let newUid = null;
    // Phase 1: create the account + records. A failure here must leave nothing behind.
    try {
        // 1. Create Firebase Auth user
        const userRecord = await admin_1.auth.createUser({
            email,
            password: temporaryPassword,
            displayName,
            emailVerified: false,
        });
        newUid = userRecord.uid;
        // 2. Set custom claim: role = 'patient'
        await admin_1.auth.setCustomUserClaims(newUid, { role: 'patient' });
        // 3. Write users/{uid} document
        await admin_1.db.collection('users').doc(newUid).set({
            role: 'patient',
            email,
            displayName,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        // 4. Write patients/{uid} document
        await admin_1.db.collection('patients').doc(newUid).set({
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
    }
    catch (err) {
        // Full rollback: remove the Auth user AND any Firestore docs created so far,
        // so a failed create never leaves an orphaned (duplicate) patient behind.
        if (newUid) {
            await Promise.allSettled([
                admin_1.auth.deleteUser(newUid),
                admin_1.db.collection('users').doc(newUid).delete(),
                admin_1.db.collection('patients').doc(newUid).delete(),
            ]);
        }
        const error = err;
        if (error.code === 'auth/email-already-exists') {
            throw new https_1.HttpsError('already-exists', 'A user with this email already exists.');
        }
        throw new https_1.HttpsError('internal', error.message ?? 'Failed to create patient.');
    }
    // Phase 2: send the invite email. The patient already exists, so an email
    // failure (e.g. SendGrid 403) must NOT roll back or duplicate the patient.
    // Surface emailSent so the admin can deliver the temporary password manually.
    let emailSent = false;
    try {
        await (0, email_1.sendInviteEmail)({ toEmail: email, patientName: displayName, temporaryPassword });
        emailSent = true;
    }
    catch (err) {
        const error = err;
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
});
//# sourceMappingURL=createPatient.js.map