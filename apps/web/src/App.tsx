import { RouterProvider } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Suspense, useEffect } from 'react';
import '@/lib/i18n';
import { router } from '@/router';
import { queryClient } from '@/lib/queryClient';
import { useAuthListener } from '@/hooks/useAuth';
import { getCurrentLanguage } from '@/lib/i18n';

function AuthInitializer() {
  useAuthListener();
  return null;
}

function LanguageInitializer() {
  useEffect(() => {
    const lang = getCurrentLanguage();
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
  }, []);
  return null;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthInitializer />
      <LanguageInitializer />
      <Suspense fallback={null}>
        <RouterProvider router={router} />
      </Suspense>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
