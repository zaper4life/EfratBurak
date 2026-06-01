"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setAdminClaim = void 0;
const https_1 = require("firebase-functions/v2/https");
const zod_1 = require("zod");
const admin_1 = require("./lib/admin");
const schema = zod_1.z.object({
    uid: zod_1.z.string().min(1),
    bootstrapSecret: zod_1.z.string().min(1),
});
// One-time bootstrap function to set the admin claim on the physiotherapist account.
// Call once from the Firebase Console "Functions" tab or via the Admin SDK.
// Requires BOOTSTRAP_SECRET env variable set in Firebase Functions config.
exports.setAdminClaim = (0, https_1.onCall)({ invoker: 'public', cors: true }, async (request) => {
    const parsed = schema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', parsed.error.message);
    }
    const expectedSecret = process.env.BOOTSTRAP_SECRET;
    if (!expectedSecret || parsed.data.bootstrapSecret !== expectedSecret) {
        throw new https_1.HttpsError('permission-denied', 'Invalid bootstrap secret.');
    }
    await admin_1.auth.setCustomUserClaims(parsed.data.uid, { role: 'admin' });
    return { success: true };
});
//# sourceMappingURL=setAdminClaim.js.map