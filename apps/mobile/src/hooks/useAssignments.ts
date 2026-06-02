import { useEffect } from 'react';
import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { COLLECTIONS, toDateString } from '@efrat/utils';
import type { AssignmentWithId } from '@efrat/types';
import { mapQuerySnapshot } from './firestoreSnapshot';

export function useMyAssignments(uid: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!uid) return;
    const unsub = firestore()
      .collection(COLLECTIONS.ASSIGNMENTS)
      .where('patientId', '==', uid)
      .onSnapshot((snap) => {
        const all = mapQuerySnapshot(snap, undefined, (d: FirebaseFirestoreTypes.QueryDocumentSnapshot) => ({
          id: d.id,
          ...(d.data() as Omit<AssignmentWithId, 'id'>),
        }));
        if (all !== null) {
          qc.setQueryData(
            ['my_assignments', uid],
            all.filter((a) => a.isActive !== false)
          );
        }
      }, (error) => {
        mapQuerySnapshot(null, error, () => null);
      });
    return () => unsub();
  }, [uid, qc]);

  return useQuery<AssignmentWithId[]>({
    queryKey: ['my_assignments', uid],
    queryFn: () => [],
    enabled: !!uid,
    staleTime: Infinity,
  });
}

export function useTodayAssignments(uid: string | undefined) {
  const { data: assignments = [] } = useMyAssignments(uid);
  const todayDay = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

  return assignments.filter((a) => {
    if (!a.scheduledDays || a.scheduledDays.length === 0) return true;
    return a.scheduledDays.includes(todayDay as AssignmentWithId['scheduledDays'] extends (infer T)[] | undefined ? T : never);
  });
}
