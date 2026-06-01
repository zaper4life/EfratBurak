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
exports.sendNotificationToUser = sendNotificationToUser;
const admin_1 = require("./admin");
const admin = __importStar(require("firebase-admin"));
async function sendNotificationToUser(params) {
    const { recipientId, title, body, type, data = {} } = params;
    // Fetch FCM token from user document
    const userDoc = await admin_1.db.collection('users').doc(recipientId).get();
    if (!userDoc.exists)
        return;
    const fcmToken = userDoc.data()?.fcmToken;
    // Always create a notification document regardless of FCM token
    await admin_1.db.collection('notifications').add({
        recipientId,
        title,
        body,
        type,
        data,
        isRead: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    if (!fcmToken)
        return;
    try {
        await admin_1.messaging.send({
            token: fcmToken,
            notification: { title, body },
            data: { type, ...data },
            android: { priority: 'high' },
            apns: { payload: { aps: { sound: 'default', badge: 1 } } },
        });
    }
    catch (err) {
        // Stale token — clear it
        const error = err;
        if (error.code === 'messaging/registration-token-not-registered') {
            await admin_1.db.collection('users').doc(recipientId).update({ fcmToken: admin.firestore.FieldValue.delete() });
        }
    }
}
//# sourceMappingURL=fcm.js.map