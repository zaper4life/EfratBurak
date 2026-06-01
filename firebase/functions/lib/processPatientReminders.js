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
exports.processPatientReminders = void 0;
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
/** Current clock in Israel, rounded down to the nearest 15-minute slot. */
function getJerusalemTimeSlot() {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Jerusalem',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        weekday: 'long',
    }).formatToParts(new Date());
    const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
    const hour = parseInt(get('hour'), 10);
    const minute = parseInt(get('minute'), 10);
    const slotMinute = Math.floor(minute / 15) * 15;
    const time = `${String(hour).padStart(2, '0')}:${String(slotMinute).padStart(2, '0')}`;
    const dateStr = `${get('year')}-${get('month')}-${get('day')}`;
    const weekday = get('weekday').toLowerCase();
    return { time, dateStr, dayName: weekday };
}
/** Sends FCM + in-app notification for patient-configured daily exercise reminders. */
exports.processPatientReminders = (0, scheduler_1.onSchedule)({ schedule: '*/15 * * * *', timeZone: 'Asia/Jerusalem' }, async () => {
    const { time, dateStr, dayName } = getJerusalemTimeSlot();
    const remindersSnap = await admin_1.db
        .collection('reminders')
        .where('enabled', '==', true)
        .where('time', '==', time)
        .get();
    if (remindersSnap.empty) {
        console.log(`processPatientReminders: no reminders for ${time}`);
        return;
    }
    const sends = [];
    for (const reminderDoc of remindersSnap.docs) {
        const reminder = reminderDoc.data();
        const { patientId, assignmentId, exerciseId, exerciseName, lastSentDate, startDate, repeatDaily = true, } = reminder;
        if (lastSentDate === dateStr)
            continue;
        const effectiveStart = startDate ?? dateStr;
        if (dateStr < effectiveStart)
            continue;
        if (repeatDaily === false && dateStr !== effectiveStart)
            continue;
        const assignmentSnap = await admin_1.db.collection('assignments').doc(assignmentId).get();
        if (!assignmentSnap.exists)
            continue;
        const assignment = assignmentSnap.data();
        if (!assignment.isActive || assignment.patientId !== patientId)
            continue;
        if (assignment.endDate && assignment.endDate < dateStr)
            continue;
        const scheduledDays = assignment.scheduledDays;
        if (scheduledDays?.length && !scheduledDays.includes(dayName))
            continue;
        sends.push(async () => {
            await (0, fcm_1.sendNotificationToUser)({
                recipientId: patientId,
                title: 'תזכורת לתרגיל',
                body: `הגיע הזמן לבצע: ${exerciseName}`,
                type: 'patient_exercise_reminder',
                data: { assignmentId, exerciseId, reminderId: reminderDoc.id },
            });
            await reminderDoc.ref.update({
                lastSentDate: dateStr,
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
        });
    }
    await Promise.all(sends.map((fn) => fn()));
    console.log(`processPatientReminders: processed ${remindersSnap.size} reminders at ${time}`);
});
//# sourceMappingURL=processPatientReminders.js.map