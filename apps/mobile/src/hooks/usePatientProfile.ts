import firestore from '@react-native-firebase/firestore';
import { useQuery } from '@tanstack/react-query';
import { COLLECTIONS } from '@efrat/utils';
import type { PatientWithId } from '@efrat/types';

/** Loads the logged-in patient's profile (includes createdBy = therapist uid). */
export function usePatientProfile(uid: string | undefined) {
  return useQuery<PatientWithId | null>({
    queryKey: ['patient_profile', uid],
    queryFn: async () => {
      if (!uid) return null;
      const doc = await firestore().collection(COLLECTIONS.PATIENTS).doc(uid).get();
      if (!doc.exists) return null;
      return { id: doc.id, ...(doc.data() as Omit<PatientWithId, 'id'>) };
    },
    enabled: !!uid,
    staleTime: 1000 * 60 * 30,
  });
}
