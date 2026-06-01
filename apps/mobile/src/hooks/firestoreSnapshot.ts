import type { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';

/** RNFirebase calls onSnapshot(snapshot, error) — snapshot is null when the query fails. */
export function mapQuerySnapshot<T>(
  snap: FirebaseFirestoreTypes.QuerySnapshot | null,
  error: Error | undefined,
  mapDoc: (doc: FirebaseFirestoreTypes.QueryDocumentSnapshot) => T
): T[] | null {
  if (error) {
    console.warn('[Firestore]', error.message);
    return null;
  }
  if (!snap) return null;
  return snap.docs.map(mapDoc);
}
