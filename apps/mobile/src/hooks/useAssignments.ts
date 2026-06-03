import { useEffect } from 'react';
import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ASSIGNMENT_DAYS, COLLECTIONS } from '@efrat/utils';
import type { AssignmentDay, AssignmentWithId, CompletionWithId } from '@efrat/types';
import { mapQuerySnapshot } from './firestoreSnapshot';

export function getAssignmentDay(assignment: AssignmentWithId): AssignmentDay {
  return assignment.assignmentDay ?? 'A';
}

function getScheduledAssignments(assignments: AssignmentWithId[]): AssignmentWithId[] {
  const todayDay = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

  return assignments.filter((a) => {
    if (!a.scheduledDays || a.scheduledDays.length === 0) return true;
    return a.scheduledDays.includes(todayDay as AssignmentWithId['scheduledDays'] extends (infer T)[] | undefined ? T : never);
  });
}

function timestampToMs(ts: CompletionWithId['completedAt']): number {
  if (!ts) return 0;
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts === 'object' && 'seconds' in ts) return ts.seconds * 1000;
  return 0;
}

function getCompletionMs(completion: CompletionWithId): number {
  const timestampMs = timestampToMs(completion.completedAt);
  if (timestampMs > 0) return timestampMs;
  const dateMs = Date.parse(`${completion.date}T12:00:00`);
  return Number.isNaN(dateMs) ? 0 : dateMs;
}

function getCompletedIdsSince(completions: CompletionWithId[], cycleStartMs: number): Set<string> {
  return new Set(
    completions
      .filter((completion) => getCompletionMs(completion) > cycleStartMs)
      .map((completion) => completion.assignmentId)
  );
}

export function getAssignmentDayProgress(
  assignments: AssignmentWithId[],
  completions: CompletionWithId[]
): {
  visibleAssignments: AssignmentWithId[];
  completedAssignmentIds: Set<string>;
  currentDay: AssignmentDay | null;
} {
  const scheduledAssignments = getScheduledAssignments(assignments);
  const groups = ASSIGNMENT_DAYS.map((day) => ({
    day,
    assignments: scheduledAssignments.filter((a) => getAssignmentDay(a) === day),
  })).filter((group) => group.assignments.length > 0);

  if (groups.length === 0) {
    return { visibleAssignments: [], completedAssignmentIds: new Set(), currentDay: null };
  }

  let cycleStartMs = 0;

  for (let cycle = 0; cycle < 20; cycle += 1) {
    const completedAssignmentIds = getCompletedIdsSince(completions, cycleStartMs);

    for (const group of groups) {
      const dayIsComplete = group.assignments.every((a) => completedAssignmentIds.has(a.id));
      if (!dayIsComplete) {
        return {
          visibleAssignments: group.assignments,
          completedAssignmentIds,
          currentDay: group.day,
        };
      }
    }

    const latestCompletionMs = Math.max(
      ...groups
        .flatMap((group) => group.assignments)
        .map((assignment) =>
          Math.max(
            0,
            ...completions
              .filter((completion) => completion.assignmentId === assignment.id)
              .map(getCompletionMs)
          )
        )
    );

    if (latestCompletionMs <= cycleStartMs) break;
    cycleStartMs = latestCompletionMs;
  }

  return {
    visibleAssignments: groups[0].assignments,
    completedAssignmentIds: new Set(),
    currentDay: groups[0].day,
  };
}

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
  return getScheduledAssignments(assignments);
}
