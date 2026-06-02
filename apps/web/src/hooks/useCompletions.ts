import { useEffect } from 'react';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { db } from '@/firebase';
import { subscribeFirestoreQuery } from '@/lib/firestoreLiveQuery';
import { COLLECTIONS, getWeekRange, getMonthRange } from '@efrat/utils';
import type { CompletionWithId, DailyCompletionSummary } from '@efrat/types';

export function usePatientCompletions(patientId: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!patientId) return;
    const q = query(
      collection(db, COLLECTIONS.COMPLETIONS),
      where('patientId', '==', patientId),
      orderBy('completedAt', 'desc')
    );
    return subscribeFirestoreQuery(
      q,
      ['completions', patientId],
      qc,
      (snap) =>
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CompletionWithId, 'id'>),
        })),
      'completions'
    );
  }, [patientId, qc]);

  return useQuery<CompletionWithId[]>({
    queryKey: ['completions', patientId],
    queryFn: () => [],
    enabled: !!patientId,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });
}

export function useTodayCompletionCount() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    const q = query(
      collection(db, COLLECTIONS.COMPLETIONS),
      where('date', '==', today)
    );
    const unsub = onSnapshot(q, (snap) => {
      qc.setQueryData(['completions_today_count'], snap.size);
    });
    return unsub;
  }, [qc, today]);

  return useQuery<number>({
    queryKey: ['completions_today_count'],
    queryFn: () => 0,
    staleTime: Infinity,
  });
}

export function useWeekCompletionCount() {
  const qc = useQueryClient();
  const { start, end } = getWeekRange();

  useEffect(() => {
    const q = query(
      collection(db, COLLECTIONS.COMPLETIONS),
      where('date', '>=', start),
      where('date', '<=', end)
    );
    const unsub = onSnapshot(q, (snap) => {
      qc.setQueryData(['completions_week_count'], snap.size);
    });
    return unsub;
  }, [qc, start, end]);

  return useQuery<number>({
    queryKey: ['completions_week_count'],
    queryFn: () => 0,
    staleTime: Infinity,
  });
}

export function useWeeklyChartData() {
  const qc = useQueryClient();
  const { start, end } = getWeekRange();

  useEffect(() => {
    const q = query(
      collection(db, COLLECTIONS.COMPLETIONS),
      where('date', '>=', start),
      where('date', '<=', end)
    );
    const unsub = onSnapshot(q, (snap) => {
      const counts: Record<string, number> = {};
      snap.docs.forEach((d) => {
        const date = d.data().date as string;
        counts[date] = (counts[date] ?? 0) + 1;
      });
      const data: DailyCompletionSummary[] = [];
      const cur = new Date(start);
      const endDate = new Date(end);
      while (cur <= endDate) {
        const dateStr = cur.toISOString().slice(0, 10);
        data.push({ date: dateStr, completed: counts[dateStr] ?? 0, assigned: 0 });
        cur.setDate(cur.getDate() + 1);
      }
      qc.setQueryData(['chart_weekly'], data);
    });
    return unsub;
  }, [qc, start, end]);

  return useQuery<DailyCompletionSummary[]>({
    queryKey: ['chart_weekly'],
    queryFn: () => [],
    staleTime: Infinity,
  });
}
