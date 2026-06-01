import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { Globe, Lock, CheckCircle } from 'lucide-react';
import { auth } from '@/firebase';
import { useAuthStore } from '@/stores/authStore';
import { setLanguage, getCurrentLanguage } from '@/lib/i18n';
import { changePasswordSchema, type ChangePasswordInput } from '@efrat/utils';

const inputClass = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent';

export function SettingsPage() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const currentLang = getCurrentLanguage();
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');

  const {
    register, handleSubmit,
    formState: { errors, isSubmitting },
    setError, reset,
  } = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema) });

  async function onChangePassword(data: ChangePasswordInput) {
    if (!user || !user.email) return;
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, data.newPassword);
      setPasswordSuccess(true);
      reset();
      setCurrentPassword('');
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch {
      setError('root', { message: 'הסיסמה הנוכחית שגויה' });
    }
  }

  function handleLanguageChange(lang: 'he' | 'en') {
    setLanguage(lang);
    window.location.reload();
  }

  return (
    <div className="max-w-lg space-y-6">
      {/* Language */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-4">
          <Globe className="w-5 h-5 text-blue-600" />
          <h2 className="font-semibold text-gray-900">{t('settings.language')}</h2>
        </div>
        <div className="flex gap-3">
          {(['he', 'en'] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => handleLanguageChange(lang)}
              className={`flex-1 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                currentLang === lang
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {lang === 'he' ? t('settings.hebrew') : t('settings.english')}
            </button>
          ))}
        </div>
      </div>

      {/* Change password */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-4">
          <Lock className="w-5 h-5 text-blue-600" />
          <h2 className="font-semibold text-gray-900">{t('auth.changePassword')}</h2>
        </div>

        {passwordSuccess && (
          <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-4 py-3 mb-4">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <p className="text-sm text-green-700">{t('auth.passwordChanged')}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onChangePassword)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">סיסמה נוכחית</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputClass}
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('auth.newPassword')}</label>
            <input {...register('newPassword')} type="password" className={inputClass} dir="ltr" />
            {errors.newPassword && <p className="mt-1 text-xs text-red-600">{errors.newPassword.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('auth.confirmPassword')}</label>
            <input {...register('confirmPassword')} type="password" className={inputClass} dir="ltr" />
            {errors.confirmPassword && <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>}
          </div>
          {errors.root && <p className="text-sm text-red-600">{errors.root.message}</p>}
          <button
            type="submit"
            disabled={isSubmitting || !currentPassword}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg text-sm font-medium transition-colors"
          >
            {isSubmitting ? t('common.loading') : t('common.save')}
          </button>
        </form>
      </div>
    </div>
  );
}
