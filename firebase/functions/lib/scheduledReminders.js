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
exports.scheduledReminders = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = __importStar(require("firebase-admin"));
const admin_1 = require("./lib/admin");
const fcm_1 = require("./lib/fcm");
const DAYS_OF_WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
function toDateString(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}
exports.scheduledReminders = (0, scheduler_1.onSchedule)({ schedule: '0 8 * * *', timeZone: 'Asia/Jerusalem' }, async () => {
    const today = new Date();
    const todayStr = toDateString(today);
    const todayDayName = DAYS_OF_WEEK[today.getDay()];
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayStr = toDateString(yesterday);
    const yesterdayDayName = DAYS_OF_WEEK[yesterday.getDay()];
    // Fetch all active assignments that haven't ended
    const assignmentsSnap = await admin_1.db
        .collection('assignments')
        .where('isActive', '==', true)
        .get();
    const batch = admin_1.db.batch();
    const notifications = [];
    for (const assignmentDoc of assignmentsSnap.docs) {
        const assignment = assignmentDoc.data();
        const { patientId, scheduledDays, endDate, exerciseId } = assignment;
        if (endDate && endDate < todayStr)
            continue;
        const isScheduledToday = !scheduledDays || scheduledDays.includes(todayDayName);
        const wasScheduledYesterday = !scheduledDays || scheduledDays.includes(yesterdayDayName);
        // Send today's reminder
        if (isScheduledToday) {
            notifications.push(() => (0, fcm_1.sendNotificationToUser)({
                recipientId: patientId,
                title: 'תזכורת לתרגיל',
                body: 'הגיע הזמן לעשות את התרגילים שלך היום!',
                type: 'exercise_reminder',
                data: { assignmentId: assignmentDoc.id, exerciseId: exerciseId ?? '' },
            }));
        }
        // Check if yesterday's assignment was missed
        if (wasScheduledYesterday) {
            const completionsSnap = await admin_1.db
                .collection('completions')
                .where('patientId', '==', patientId)
                .where('assignmentId', '==', assignmentDoc.id)
                .where('date', '==', yesterdayStr)
                .limit(1)
                .get();
            if (completionsSnap.empty) {
                // Mark as missed in a notification doc
                const notifRef = admin_1.db.collection('notifications').doc();
                batch.set(notifRef, {
                    recipientId: patientId,
                    title: 'תרגיל לא בוצע',
                    body: 'שכחת לבצע את תרגיל האתמול. המשך לעשות את מיטב יכולתך!',
                    type: 'exercises_missed',
                    data: { assignmentId: assignmentDoc.id, date: yesterdayStr },
                    isRead: false,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                });
            }
        }
    }
    // Commit batch notifications and send FCM concurrently
    await Promise.all([batch.commit(), ...notifications.map((fn) => fn())]);
    console.log(`scheduledReminders: processed ${assignmentsSnap.size} assignments for ${todayStr}`);
});
//# sourceMappingURL=scheduledReminders.js.map