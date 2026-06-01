"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deletePatient = void 0;
const https_1 = require("firebase-functions/v2/https");
const zod_1 = require("zod");
const admin_1 = require("./lib/admin");
const schema = zod_1.z.object({ uid: zod_1.z.string().min(1) });
exports.deletePatient = (0, https_1.onCall)({ invoker: 'public', cors: true }, async (request) => {
    if (!request.auth || request.auth.token['role'] !== 'admin') {
        throw new https_1.HttpsError('permission-denied', 'Only admins can delete patients.');
    }
    const parsed = schema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', parsed.error.message);
    }
    try {
        await admin_1.auth.deleteUser(parsed.data.uid);
    }
    catch (err) {
        const error = err;
        // Ignore "user not found" — Firestore docs may already be deleted
        if (error.code !== 'auth/user-not-found') {
            throw new https_1.HttpsError('internal', 'Failed to delete user account.');
        }
    }
    return { success: true };
});
//# sourceMappingURL=deletePatient.js.map