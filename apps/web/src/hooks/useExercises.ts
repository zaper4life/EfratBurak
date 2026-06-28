import { useEffect } from 'react';
import {
  collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc, query, orderBy,
  serverTimestamp, getDocs, where,
} from 'firebase/firestore';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { db } from '@/firebase';
import { subscribeFirestoreQuery } from '@/lib/firestoreLiveQuery';
import { COLLECTIONS } from '@efrat/utils';
import { useAuthStore } from '@/stores/authStore';
import type { ExerciseWithId, CreateExerciseInput } from '@efrat/types';

export function useExercises() {
  const qc = useQueryClient();

  useEffect(() => {
    const q = query(collection(db, COLLECTIONS.EXERCISES), orderBy('createdAt', 'desc'));
    return subscribeFirestoreQuery(
      q,
      ['exercises'],
      qc,
      (snap) =>
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ExerciseWithId, 'id'>),
        })),
      'exercises'
    );
  }, [qc]);

  return useQuery<ExerciseWithId[]>({
    queryKey: ['exercises'],
    queryFn: () => [],
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });
}

export function useExercise(exerciseId: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!exerciseId) return;
    const unsub = onSnapshot(doc(db, COLLECTIONS.EXERCISES, exerciseId), (snap) => {
      if (snap.exists()) {
        qc.setQueryData(['exercises', exerciseId], { id: snap.id, ...snap.data() } as ExerciseWithId);
      }
    });
    return unsub;
  }, [exerciseId, qc]);

  return useQuery<ExerciseWithId | undefined>({
    queryKey: ['exercises', exerciseId],
    queryFn: () => undefined,
    enabled: !!exerciseId,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });
}

// NOTE: The onSnapshot listeners in useExercises/useExercise are the single
// source of truth and keep the cache live. Calling invalidateQueries here would
// re-run queryFn (() => [] / () => undefined) and wipe the live data, so the
// mutations below intentionally do not invalidate.
export function useCreateExercise() {
  const { user } = useAuthStore();

  return useMutation({
    mutationFn: (data: CreateExerciseInput) =>
      addDoc(collection(db, COLLECTIONS.EXERCISES), {
        ...data,
        bodyAreas: data.bodyAreas ?? [],
        requiresEquipment: data.requiresEquipment ?? false,
        imageUrls: data.imageUrls ?? [],
        commonMistakes: data.commonMistakes ?? [],
        faq: data.faq ?? [],
        redFlags: data.redFlags ?? [],
        whenToStop: data.whenToStop ?? [],
        defaultSets: data.defaultSets ?? 3,
        defaultReps: data.defaultReps ?? 10,
        defaultDurationSeconds: data.defaultDurationSeconds ?? 0,
        defaultRestSeconds: data.defaultRestSeconds ?? 60,
        createdBy: user?.uid ?? '',
        createdAt: serverTimestamp(),
      }),
  });
}

export function useUpdateExercise() {
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreateExerciseInput> }) =>
      updateDoc(doc(db, COLLECTIONS.EXERCISES, id), { ...data, updatedAt: serverTimestamp() }),
  });
}

export function useDeleteExercise() {
  return useMutation({
    mutationFn: async (exerciseId: string) => {
      const [assignmentsSnap, remindersSnap] = await Promise.all([
        getDocs(query(collection(db, COLLECTIONS.ASSIGNMENTS), where('exerciseId', '==', exerciseId))),
        getDocs(query(collection(db, COLLECTIONS.REMINDERS), where('exerciseId', '==', exerciseId))),
      ]);
      await Promise.all([
        ...assignmentsSnap.docs.map((d) => deleteDoc(d.ref)),
        ...remindersSnap.docs.map((d) => deleteDoc(d.ref)),
      ]);
      await deleteDoc(doc(db, COLLECTIONS.EXERCISES, exerciseId));
    },
  });
}
