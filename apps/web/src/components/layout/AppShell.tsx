import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

const PAGE_TITLES: Record<string, string> = {
  '/': 'nav.dashboard',
  '/patients': 'nav.patients',
  '/exercises': 'nav.exercises',
  '/messages': 'nav.messages',
  '/settings': 'nav.settings',
};

export function AppShell() {
  const location = useLocation();
  const { t } = useTranslation();

  const titleKey =
    Object.entries(PAGE_TITLES).find(([path]) => {
      if (path === '/') return location.pathname === '/';
      return location.pathname.startsWith(path);
    })?.[1] ?? 'nav.dashboard';

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar title={t(titleKey)} />
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
