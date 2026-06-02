import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/stores/authStore';
import { setLanguage, getCurrentLanguage } from '@/lib/i18n';
import { Globe } from 'lucide-react';

interface Props {
  title: string;
}

export function TopBar({ title }: Props) {
  const { user } = useAuthStore();
  const { t } = useTranslation();
  const currentLang = getCurrentLanguage();

  function toggleLanguage() {
    setLanguage(currentLang === 'he' ? 'en' : 'he');
    // Reload to apply RTL/LTR change globally
    window.location.reload();
  }

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6">
      <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
      <div className="flex items-center gap-4">
        <button
          onClick={toggleLanguage}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
          title={currentLang === 'he' ? 'Switch to English' : 'החלף לעברית'}
        >
          <Globe className="w-4 h-4" />
          {currentLang === 'he' ? 'EN' : 'HE'}
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
            {user?.displayName?.charAt(0) ?? 'A'}
          </div>
          <span className="text-sm text-gray-700">{user?.displayName ?? user?.email}</span>
        </div>
      </div>
    </header>
  );
}
