import { useEffect } from 'react';
import {
  collection, onSnapshot, doc, updateDoc, deleteDoc, query, orderBy,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { db, functions } from '@/firebase';
import { subscribeFirestoreQuery } from '@/lib/firestoreLiveQuery';
import { COLLECTIONS } from '@efrat/utils';
import type { PatientWithId, CreatePatientInput, UpdatePatientInput } from '@efrat/types';

export function usePatients() {
  const qc = useQueryClient();

  useEffect(() => {
    const q = query(collection(db, COLLECTIONS.PATIENTS), orderBy('createdAt', 'desc'));
    return subscribeFirestoreQuery(
      q,
      ['patients'],
      qc,
      (snap) =>
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PatientWithId, 'id'>),
        })),
      'patients'
    );
  }, [qc]);

  return useQuery<PatientWithId[]>({
    queryKey: ['patients'],
    queryFn: () => [],
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });
}

export function usePatient(patientId: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!patientId) return;
    const unsub = onSnapshot(doc(db, COLLECTIONS.PATIENTS, patientId), (snap) => {
      if (snap.exists()) {
        qc.setQueryData(['patients', patientId], { id: snap.id, ...snap.data() } as PatientWithId);
      }
    });
    return unsub;
  }, [patientId, qc]);

  return useQuery<PatientWithId | undefined>({
    queryKey: ['patients', patientId],
    queryFn: () => undefined,
    enabled: !!patientId,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });
}

export interface CreatePatientResult {
  uid: string;
  success: boolean;
  emailSent: boolean;
  temporaryPassword?: string;
}

// The onSnapshot listeners in usePatients/usePatient keep the cache live, so the
// mutations below do not invalidate (which would re-run queryFn and wipe data).
export function useCreatePatient() {
  const fn = httpsCallable<CreatePatientInput, CreatePatientResult>(functions, 'createPatient');

  return useMutation({
    mutationFn: async (data: CreatePatientInput) => {
      const res = await fn(data);
      return res.data;
    },
  });
}

export function useUpdatePatient() {
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePatientInput }) =>
      updateDoc(doc(db, COLLECTIONS.PATIENTS, id), data as Record<string, unknown>),
  });
}

export function useSetPatientPassword() {
  const fn = httpsCallable<{ uid: string; password?: string }, { success: boolean; password: string }>(
    functions,
    'setPatientPassword'
  );

  return useMutation({
    mutationFn: async ({ uid, password }: { uid: string; password?: string }) => {
      const res = await fn(password ? { uid, password } : { uid });
      return res.data;
    },
  });
}

export function useDeletePatient() {
  const fn = httpsCallable<{ uid: string }, { success: boolean }>(functions, 'deletePatient');

  return useMutation({
    mutationFn: async (id: string) => {
      // Delete Firestore documents (client-side, within admin permissions)
      await Promise.all([
        deleteDoc(doc(db, COLLECTIONS.PATIENTS, id)),
        deleteDoc(doc(db, COLLECTIONS.USERS, id)),
      ]);
      // Delete the Firebase Auth account via Cloud Function
      await fn({ uid: id });
    },
  });
}
