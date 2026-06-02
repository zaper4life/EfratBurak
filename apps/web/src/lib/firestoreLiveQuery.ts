import type { FirestoreError, Query, QuerySnapshot } from 'firebase/firestore';
import { onSnapshot } from 'firebase/firestore';
import type { QueryClient } from '@tanstack/react-query';

/** Subscribe to Firestore and keep a React Query cache key in sync. Logs index/permission errors. */
export function subscribeFirestoreQuery<T>(
  q: Query,
  queryKey: unknown[],
  qc: QueryClient,
  mapSnapshot: (snap: QuerySnapshot) => T,
  label?: string
): () => void {
  return onSnapshot(
    q,
    (snap) => qc.setQueryData(queryKey, mapSnapshot(snap)),
    (err: FirestoreError) => {
      console.error(`[Firestore${label ? ` ${label}` : ''}]`, err.code, err.message);
    }
  );
}
