import { useEffect } from 'react';
import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { COLLECTIONS, reminderDocId } from '@efrat/utils';
import type { ExerciseReminderWithId, UpsertExerciseReminderInput } from '@efrat/types';
import { mapQuerySnapshot } from './firestoreSnapshot';
import { useQuery } from '@tanstack/react-query';

function toReminder(doc: FirebaseFirestoreTypes.DocumentSnapshot): ExerciseReminderWithId | null {
  if (!doc.exists) return null;
  return { id: doc.id, ...(doc.data() as Omit<ExerciseReminderWithId, 'id'>) };
}

export function useExerciseReminder(
  patientId: string | undefined,
  assignmentId: string | undefined
) {
  const qc = useQueryClient();
  const docId = patientId && assignmentId ? reminderDocId(patientId, assignmentId) : undefined;

  useEffect(() => {
    if (!docId) return;
    const unsub = firestore()
      .collection(COLLECTIONS.REMINDERS)
      .doc(docId)
      .onSnapshot((snap, error) => {
        if (error) {
          console.warn('[Firestore reminder]', error.message);
          return;
        }
        if (!snap) return;
        qc.setQueryData(['reminder', docId], toReminder(snap));
      });
    return unsub;
  }, [docId, qc]);

  return useQuery<ExerciseReminderWithId | null>({
    queryKey: ['reminder', docId],
    queryFn: () => null,
    enabled: !!docId,
    staleTime: Infinity,
  });
}

export function useUpsertExerciseReminder() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpsertExerciseReminderInput) => {
      const id = reminderDocId(input.patientId, input.assignmentId);
      const ref = firestore().collection(COLLECTIONS.REMINDERS).doc(id);
      // Avoid ref.get() — read rules fail on non-existent docs (resource is null).
      const cached = qc.getQueryData<ExerciseReminderWithId | null>(['reminder', id]);

      await ref.set(
        {
          patientId: input.patientId,
          assignmentId: input.assignmentId,
          exerciseId: input.exerciseId,
          exerciseName: input.exerciseName,
          startDate: input.startDate,
          time: input.time,
          repeatDaily: input.repeatDaily ?? true,
          enabled: input.enabled,
          updatedAt: firestore.FieldValue.serverTimestamp(),
          ...(cached == null ? { createdAt: firestore.FieldValue.serverTimestamp() } : {}),
        },
        { merge: true }
      );
    },
    onSuccess: (_r, input) => {
      const docId = reminderDocId(input.patientId, input.assignmentId);
      qc.invalidateQueries({ queryKey: ['reminder', docId], refetchType: 'none' });
    },
  });
}

export function useDeleteExerciseReminder() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      patientId,
      assignmentId,
    }: {
      patientId: string;
      assignmentId: string;
    }) => {
      const id = reminderDocId(patientId, assignmentId);
      await firestore().collection(COLLECTIONS.REMINDERS).doc(id).delete();
    },
    onSuccess: (_r, { patientId, assignmentId }) => {
      const docId = reminderDocId(patientId, assignmentId);
      qc.setQueryData(['reminder', docId], null);
    },
  });
}
