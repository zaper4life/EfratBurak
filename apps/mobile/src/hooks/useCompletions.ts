import { useEffect } from 'react';
import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { COLLECTIONS, getLast7Days, toDateString } from '@efrat/utils';
import type { CompletionWithId, DailyCompletionSummary } from '@efrat/types';
import { mapQuerySnapshot } from './firestoreSnapshot';

export function useMyCompletions(uid: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!uid) return;
    const unsub = firestore()
      .collection(COLLECTIONS.COMPLETIONS)
      .where('patientId', '==', uid)
      .onSnapshot((snap) => {
        const completions = mapQuerySnapshot(snap, undefined, (d: FirebaseFirestoreTypes.QueryDocumentSnapshot) => ({
          id: d.id,
          ...(d.data() as Omit<CompletionWithId, 'id'>),
        }));
        if (completions !== null) qc.setQueryData(['my_completions', uid], completions);
      }, (error) => {
        mapQuerySnapshot(null, error, () => null);
      });
    return () => unsub();
  }, [uid, qc]);

  return useQuery<CompletionWithId[]>({
    queryKey: ['my_completions', uid],
    queryFn: () => [],
    enabled: !!uid,
    staleTime: Infinity,
  });
}

export function useMarkComplete(uid: string | undefined) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      assignmentId,
      exerciseId,
    }: {
      assignmentId: string;
      exerciseId: string;
    }) => {
      if (!uid) throw new Error('Not authenticated');
      const today = toDateString(new Date());
      return firestore().collection(COLLECTIONS.COMPLETIONS).add({
        patientId: uid,
        assignmentId,
        exerciseId,
        completedAt: firestore.FieldValue.serverTimestamp(),
        date: today,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my_completions', uid] }),
  });
}

export function useMarkAssignmentsComplete(uid: string | undefined) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      assignments,
    }: {
      assignments: { assignmentId: string; exerciseId: string }[];
    }) => {
      if (!uid) throw new Error('Not authenticated');
      if (assignments.length === 0) return 0;

      const today = toDateString(new Date());
      const batch = firestore().batch();
      assignments.forEach(({ assignmentId, exerciseId }) => {
        const ref = firestore().collection(COLLECTIONS.COMPLETIONS).doc();
        batch.set(ref, {
          patientId: uid,
          assignmentId,
          exerciseId,
          completedAt: firestore.FieldValue.serverTimestamp(),
          date: today,
        });
      });
      await batch.commit();
      return assignments.length;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my_completions', uid] }),
  });
}

export function useWeeklyChartData(uid: string | undefined): DailyCompletionSummary[] {
  const { data: completions = [] } = useMyCompletions(uid);
  const last7 = getLast7Days();
  const byDate: Record<string, number> = {};
  completions.forEach((c) => { byDate[c.date] = (byDate[c.date] ?? 0) + 1; });
  return last7.map((date) => ({ date, completed: byDate[date] ?? 0, assigned: 0 }));
}
