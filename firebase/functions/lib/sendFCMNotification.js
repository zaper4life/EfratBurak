"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendFCMNotification = void 0;
const https_1 = require("firebase-functions/v2/https");
const zod_1 = require("zod");
const fcm_1 = require("./lib/fcm");
const schema = zod_1.z.object({
    recipientId: zod_1.z.string().min(1),
    title: zod_1.z.string().min(1),
    body: zod_1.z.string().min(1),
    type: zod_1.z.string().min(1),
    data: zod_1.z.record(zod_1.z.string()).optional(),
});
exports.sendFCMNotification = (0, https_1.onCall)({ invoker: 'public', cors: true }, async (request) => {
    if (!request.auth || request.auth.token['role'] !== 'admin') {
        throw new https_1.HttpsError('permission-denied', 'Only admins can send notifications.');
    }
    const parsed = schema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', parsed.error.message);
    }
    await (0, fcm_1.sendNotificationToUser)(parsed.data);
    return { success: true };
});
//# sourceMappingURL=sendFCMNotification.js.map