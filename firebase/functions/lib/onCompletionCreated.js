"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onCompletionCreated = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const admin_1 = require("./lib/admin");
const fcm_1 = require("./lib/fcm");
exports.onCompletionCreated = (0, firestore_1.onDocumentCreated)('completions/{completionId}', async (event) => {
    const completion = event.data?.data();
    if (!completion)
        return;
    const { patientId, exerciseId, assignmentId } = completion;
    try {
        // Fetch exercise name
        const exerciseDoc = await admin_1.db.collection('exercises').doc(exerciseId).get();
        const exerciseName = exerciseDoc.data()?.name ?? 'Exercise';
        // Fetch patient name
        const patientDoc = await admin_1.db.collection('patients').doc(patientId).get();
        const patient = patientDoc.data();
        const patientName = patient ? `${patient.firstName} ${patient.lastName}` : 'A patient';
        // Update patient lastActivityAt
        await admin_1.db.collection('patients').doc(patientId).update({
            lastActivityAt: event.data?.createTime ?? new Date(),
        });
        // Find who assigned this (to notify therapist)
        const assignmentDoc = await admin_1.db.collection('assignments').doc(assignmentId).get();
        const therapistUid = assignmentDoc.data()?.assignedBy;
        if (!therapistUid)
            return;
        // Notify therapist
        await (0, fcm_1.sendNotificationToUser)({
            recipientId: therapistUid,
            title: 'תרגיל הושלם',
            body: `${patientName} השלים את "${exerciseName}"`,
            type: 'exercise_completed',
            data: { patientId, exerciseId, completionId: event.params.completionId },
        });
    }
    catch (err) {
        console.error('onCompletionCreated error:', err);
    }
});
//# sourceMappingURL=onCompletionCreated.js.map