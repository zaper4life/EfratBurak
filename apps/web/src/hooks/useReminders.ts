import { useEffect } from 'react';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { db } from '@/firebase';
import { subscribeFirestoreQuery } from '@/lib/firestoreLiveQuery';
import { COLLECTIONS } from '@efrat/utils';
import type { ExerciseReminderWithId } from '@efrat/types';

export function usePatientReminders(patientId: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!patientId) return;
    const q = query(
      collection(db, COLLECTIONS.REMINDERS),
      where('patientId', '==', patientId),
      orderBy('time', 'asc')
    );
    return subscribeFirestoreQuery(
      q,
      ['reminders', patientId],
      qc,
      (snap) =>
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ExerciseReminderWithId, 'id'>),
        })),
      'reminders'
    );
  }, [patientId, qc]);

  return useQuery<ExerciseReminderWithId[]>({
    queryKey: ['reminders', patientId],
    queryFn: () => [],
    enabled: !!patientId,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });
}
