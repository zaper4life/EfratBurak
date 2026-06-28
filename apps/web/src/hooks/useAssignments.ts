import { useEffect } from 'react';
import {
  collection, doc, addDoc, updateDoc, deleteDoc, query, where, serverTimestamp,
} from 'firebase/firestore';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { db } from '@/firebase';
import { subscribeFirestoreQuery } from '@/lib/firestoreLiveQuery';
import { COLLECTIONS } from '@efrat/utils';
import { useAuthStore } from '@/stores/authStore';
import type { AssignmentWithId, CreateAssignmentInput } from '@efrat/types';

function sortAssignments(items: AssignmentWithId[]): AssignmentWithId[] {
  return [...items].sort((a, b) => {
    const ta = typeof a.assignedAt === 'object' && a.assignedAt && 'seconds' in a.assignedAt
      ? a.assignedAt.seconds
      : 0;
    const tb = typeof b.assignedAt === 'object' && b.assignedAt && 'seconds' in b.assignedAt
      ? b.assignedAt.seconds
      : 0;
    return tb - ta;
  });
}

export function usePatientAssignments(patientId: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!patientId) return;
    // No orderBy — documents with pending serverTimestamp() are excluded from orderBy queries.
    const q = query(
      collection(db, COLLECTIONS.ASSIGNMENTS),
      where('patientId', '==', patientId)
    );
    return subscribeFirestoreQuery(
      q,
      ['assignments', patientId],
      qc,
      (snap) =>
        sortAssignments(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AssignmentWithId, 'id'>),
          }))
        ),
      'assignments'
    );
  }, [patientId, qc]);

  return useQuery<AssignmentWithId[]>({
    queryKey: ['assignments', patientId],
    queryFn: () => [],
    enabled: !!patientId,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });
}

export function useCreateAssignment() {
  const qc = useQueryClient();
  const { user } = useAuthStore();

  return useMutation({
    mutationFn: (data: CreateAssignmentInput) =>
      addDoc(collection(db, COLLECTIONS.ASSIGNMENTS), {
        ...data,
        isActive: true,
        assignedBy: user?.uid ?? '',
        assignedAt: serverTimestamp(),
      }),
    onMutate: async (data) => {
      const key = ['assignments', data.patientId] as const;
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<AssignmentWithId[]>(key) ?? [];
      const optimistic: AssignmentWithId = {
        id: `optimistic_${Date.now()}`,
        ...data,
        isActive: true,
        assignedBy: user?.uid ?? '',
        assignedAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 },
      };
      qc.setQueryData(key, sortAssignments([optimistic, ...previous]));
      return { previous, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) qc.setQueryData(ctx.key, ctx.previous);
    },
  });
}

export function useDeactivateAssignment() {
  return useMutation({
    mutationFn: ({ assignmentId }: { assignmentId: string; patientId: string }) =>
      updateDoc(doc(db, COLLECTIONS.ASSIGNMENTS, assignmentId), { isActive: false }),
  });
}

export function useUpdateAssignment() {
  return useMutation({
    mutationFn: ({
      assignmentId,
      data,
    }: {
      assignmentId: string;
      patientId: string;
      data: Partial<Pick<CreateAssignmentInput, 'customSets' | 'customReps' | 'customDurationSeconds' | 'customRestSeconds' | 'therapistNotes'>>;
    }) =>
      updateDoc(doc(db, COLLECTIONS.ASSIGNMENTS, assignmentId), {
        ...data,
        updatedAt: serverTimestamp(),
      }),
  });
}

export function useDeleteAssignment() {
  return useMutation({
    mutationFn: ({ assignmentId, patientId }: { assignmentId: string; patientId: string }) =>
      Promise.all([
        deleteDoc(doc(db, COLLECTIONS.ASSIGNMENTS, assignmentId)),
        // Reminder doc ID mirrors the assignment; deleteDoc on a missing doc is a no-op.
        deleteDoc(doc(db, COLLECTIONS.REMINDERS, `${patientId}_${assignmentId}`)),
      ]),
  });
}
