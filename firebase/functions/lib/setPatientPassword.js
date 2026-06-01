"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setPatientPassword = void 0;
const https_1 = require("firebase-functions/v2/https");
const zod_1 = require("zod");
const admin_1 = require("./lib/admin");
const email_1 = require("./lib/email");
const schema = zod_1.z.object({
    uid: zod_1.z.string().min(1),
    // Optional custom password. When omitted, a random one is generated.
    // Firebase Auth requires a minimum of 6 characters. Accepts null because the
    // callable SDK serializes a missing field to null rather than undefined.
    password: zod_1.z.string().min(6).nullish(),
});
exports.setPatientPassword = (0, https_1.onCall)({ invoker: 'public', cors: true }, async (request) => {
    if (!request.auth || request.auth.token['role'] !== 'admin') {
        throw new https_1.HttpsError('permission-denied', 'Only admins can set patient passwords.');
    }
    const parsed = schema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', parsed.error.message);
    }
    const password = parsed.data.password ?? (0, email_1.generateTemporaryPassword)();
    try {
        await admin_1.auth.updateUser(parsed.data.uid, { password });
    }
    catch (err) {
        const error = err;
        if (error.code === 'auth/user-not-found') {
            throw new https_1.HttpsError('not-found', 'Patient account not found.');
        }
        throw new https_1.HttpsError('internal', error.message ?? 'Failed to set password.');
    }
    // Return the password so the admin can deliver it to the patient.
    return { success: true, password };
});
//# sourceMappingURL=setPatientPassword.js.map