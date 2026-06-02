import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import auth from '@react-native-firebase/auth';
import { AppNavigator } from './src/navigation/AppNavigator';
import { useAuthStore } from './src/stores/authStore';
import { queryClient } from './src/lib/queryClient';
import { setupBackgroundHandler } from './src/lib/notifications';
import i18n from './src/lib/i18n';
import './src/lib/i18n';

setupBackgroundHandler();

function AuthGate() {
  const { setUser, setLoading } = useAuthStore();

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    try {
      const unsubscribe = auth().onAuthStateChanged((user) => {
        void (async () => {
          try {
            if (user) {
              // Force token refresh for custom claims when available, but do not block app startup.
              await user.getIdToken(true);
            }
          } catch (err) {
            console.warn('Auth token refresh failed during startup:', err);
          } finally {
            if (isMounted) {
              setUser(user);
            }
          }
        })();
      });

      return () => {
        isMounted = false;
        unsubscribe();
      };
    } catch (err) {
      console.warn('Auth initialization failed:', err);
      setUser(null);
      return () => {
        isMounted = false;
      };
    }
  }, []);

  return null;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <AuthGate />
          <NavigationContainer>
            <AppNavigator />
          </NavigationContainer>
        </QueryClientProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}
