import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/firebase';
import { useAuthStore } from '@/stores/authStore';

export function useAuthListener() {
  const { setUser, setLoading } = useAuthStore();

  useEffect(() => {
    setLoading(true);
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Force token refresh to get latest custom claims
        const tokenResult = await user.getIdTokenResult(true);
        const isAdmin = tokenResult.claims['role'] === 'admin';
        setUser(user, isAdmin);
      } else {
        setUser(null, false);
      }
    });
    return unsubscribe;
  }, [setUser, setLoading]);
}
