import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus, Search, ChevronRight, Trash2 } from 'lucide-react';
import { usePatients, useCreatePatient, useUpdatePatient, useDeletePatient } from '@/hooks/usePatients';
import { createPatientSchema, type CreatePatientInput } from '@efrat/utils';
import { cn, formatDate, getInitials } from '@/lib/utils';
import type { PatientWithId } from '@efrat/types';

type Filter = 'all' | 'active' | 'inactive';

function CreatePatientModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { mutateAsync: createPatient } = useCreatePatient();
  const [manualCredentials, setManualCredentials] = useState<{ email: string; password: string } | null>(null);
  const {
    register, handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreatePatientInput>({ resolver: zodResolver(createPatientSchema) });

  async function onSubmit(data: CreatePatientInput) {
    try {
      const result = await createPatient(data);
      // Patient was created. If the invite email could not be sent, show the
      // temporary password so the admin can deliver the credentials manually.
      if (!result.emailSent && result.temporaryPassword) {
        setManualCredentials({ email: data.email, password: result.temporaryPassword });
        return;
      }
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('errors.unknownError');
      setError('root', { message: msg });
    }
  }

  if (manualCredentials) {
    return (
      <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-1">המטופל נוצר בהצלחה</h2>
          <p className="text-sm text-gray-500 mb-4">
            שליחת אימייל ההזמנה נכשלה. מסור למטופל את פרטי הכניסה הבאים באופן ידני:
          </p>
          <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm" dir="ltr">
            <p><strong>Email:</strong> {manualCredentials.email}</p>
            <p><strong>Password:</strong> <span className="font-mono">{manualCredentials.password}</span></p>
          </div>
          <p className="text-xs text-amber-600 mt-3">
            סיסמה זו מוצגת פעם אחת בלבד. העתק אותה לפני הסגירה.
          </p>
          <button
            onClick={onClose}
            className="mt-5 w-full px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            {t('common.close', 'סגור')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">{t('patients.createPatient')}</h2>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('patients.firstName')} error={errors.firstName?.message}>
              <input {...register('firstName')} className={inputClass} />
            </Field>
            <Field label={t('patients.lastName')} error={errors.lastName?.message}>
              <input {...register('lastName')} className={inputClass} />
            </Field>
          </div>
          <Field label={t('auth.email')} error={errors.email?.message}>
            <input {...register('email')} type="email" className={inputClass} dir="ltr" />
          </Field>
          <Field label={t('patients.dateOfBirth')} error={errors.dateOfBirth?.message}>
            <input {...register('dateOfBirth')} type="date" className={inputClass} dir="ltr" />
          </Field>
          <Field label={t('patients.phone')} error={errors.phone?.message}>
            <input {...register('phone')} type="tel" className={inputClass} dir="ltr" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('patients.address')} error={errors.address?.message}>
              <input {...register('address')} className={inputClass} />
            </Field>
            <Field label={t('patients.city')} error={errors.city?.message}>
              <input {...register('city')} className={inputClass} />
            </Field>
          </div>
          <Field label={t('patients.injuryNotes')} error={errors.injuryNotes?.message}>
            <textarea {...register('injuryNotes')} rows={3} className={inputClass} />
          </Field>
          {errors.root && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
              {errors.root.message}
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
              {t('common.cancel')}
            </button>
            <button type="submit" disabled={isSubmitting} className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg text-sm font-medium transition-colors">
              {isSubmitting ? t('common.loading') : t('patients.createPatient')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const inputClass = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent';

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function PatientsPage() {
  const { t } = useTranslation();
  const { data: patients = [], isLoading } = usePatients();
  const { mutate: updatePatient } = useUpdatePatient();
  const { mutate: deletePatient, isPending: isDeleting } = useDeletePatient();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PatientWithId | null>(null);

  const filtered = patients.filter((p) => {
    const matchesSearch =
      `${p.firstName} ${p.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      filter === 'all' ||
      (filter === 'active' && p.isActive) ||
      (filter === 'inactive' && !p.isActive);
    return matchesSearch && matchesFilter;
  });

  function toggleActive(patient: PatientWithId) {
    updatePatient({ id: patient.id, data: { isActive: !patient.isActive } });
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">{t('patients.title')}</h2>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          {t('patients.newPatient')}
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('patients.searchPlaceholder')}
            className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex rounded-lg border border-gray-300 overflow-hidden">
          {(['all', 'active', 'inactive'] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'px-4 py-2 text-sm font-medium transition-colors',
                filter === f ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'
              )}
            >
              {t(`patients.filter${f.charAt(0).toUpperCase() + f.slice(1)}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-500">{t('patients.noPatients')}</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">{t('patients.name')}</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">{t('patients.email')}</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">{t('patients.phone')}</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">{t('patients.status')}</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">{t('patients.lastActivity')}</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((patient) => (
                <tr key={patient.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 text-sm font-semibold flex-shrink-0">
                        {getInitials(patient.firstName, patient.lastName)}
                      </div>
                      <span className="text-sm font-medium text-gray-900">
                        {patient.firstName} {patient.lastName}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600" dir="ltr">{patient.email}</td>
                  <td className="px-6 py-4 text-sm text-gray-600" dir="ltr">{patient.phone ?? '—'}</td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => toggleActive(patient)}
                      className={cn(
                        'px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors cursor-pointer',
                        patient.isActive
                          ? 'bg-green-100 text-green-800 hover:bg-green-200'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      )}
                    >
                      {patient.isActive ? t('common.active') : t('common.inactive')}
                    </button>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {patient.lastActivityAt ? formatDate(patient.lastActivityAt) : '—'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Link
                        to={`/patients/${patient.id}`}
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        פרטים
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => setDeleteTarget(patient)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="מחק מטופל"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showCreate && <CreatePatientModal onClose={() => setShowCreate(false)} />}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-full mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-red-600" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 text-center mb-1">מחיקת מטופל</h2>
            <p className="text-sm text-gray-500 text-center mb-6">
              האם אתה בטוח שברצונך למחוק את{' '}
              <strong>{deleteTarget.firstName} {deleteTarget.lastName}</strong>?
              <br />
              פעולה זו אינה ניתנת לביטול.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                ביטול
              </button>
              <button
                onClick={() => {
                  deletePatient(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
                }}
                disabled={isDeleting}
                className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg text-sm font-medium transition-colors"
              >
                {isDeleting ? 'מוחק...' : 'מחק'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
