import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Plus, Send, Trash2, KeyRound, Bell, Search, Save } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { usePatient, useUpdatePatient, useSetPatientPassword } from '@/hooks/usePatients';
import { usePatientAssignments, useCreateAssignment, useUpdateAssignment, useDeleteAssignment } from '@/hooks/useAssignments';
import { usePatientCompletions } from '@/hooks/useCompletions';
import { useConversation, useSendMessage } from '@/hooks/useMessages';
import { useExercises } from '@/hooks/useExercises';
import { usePatientReminders } from '@/hooks/useReminders';
import { formatDate, formatDateTime, cn } from '@/lib/utils';
import { ASSIGNMENT_DAYS, BODY_AREAS, DIFFICULTY_LEVELS, getLast7Days, todayString } from '@efrat/utils';
import {
  exerciseMatchesFilters,
  exerciseRequiresEquipment,
  getExerciseBodyAreas,
  type BodyAreaFilter,
  type DifficultyFilter,
  type EquipmentFilter,
} from '@/lib/exerciseFilters';
import type { AssignmentDay, AssignmentWithId, CreateAssignmentInput } from '@efrat/types';

type Tab = 'info' | 'assignments' | 'progress' | 'messages';
type SetsRepsDraft = { sets: string; reps: string };

function getAssignmentDay(assignment: AssignmentWithId): AssignmentDay {
  return assignment.assignmentDay ?? 'A';
}

function getAllowedAssignmentDays(assignments: AssignmentWithId[]): AssignmentDay[] {
  const existing = new Set(assignments.map(getAssignmentDay));
  const allowed: AssignmentDay[] = ['A'];

  for (let i = 1; i < ASSIGNMENT_DAYS.length; i += 1) {
    const previousDay = ASSIGNMENT_DAYS[i - 1];
    const currentDay = ASSIGNMENT_DAYS[i];
    if (!existing.has(previousDay)) break;
    allowed.push(currentDay);
  }

  return allowed;
}

export function PatientDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<Tab>('info');
  const [messageText, setMessageText] = useState('');
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [assignmentDay, setAssignmentDay] = useState<AssignmentDay>('A');
  const [assignSearch, setAssignSearch] = useState('');
  const [assignDifficultyFilter, setAssignDifficultyFilter] = useState<DifficultyFilter>('all');
  const [assignBodyAreaFilter, setAssignBodyAreaFilter] = useState<BodyAreaFilter>('all');
  const [assignEquipmentFilter, setAssignEquipmentFilter] = useState<EquipmentFilter>('all');
  const [assignDrafts, setAssignDrafts] = useState<Record<string, SetsRepsDraft>>({});
  const [assignmentDrafts, setAssignmentDrafts] = useState<Record<string, SetsRepsDraft>>({});

  const { data: patient } = usePatient(id);
  const { data: assignments = [] } = usePatientAssignments(id);
  const { data: completions = [] } = usePatientCompletions(id);
  const { data: messages = [] } = useConversation(id);
  const { data: exercises = [] } = useExercises();
  const { data: reminders = [] } = usePatientReminders(id);
  const { mutate: sendMessage, isPending: isSending } = useSendMessage();
  const { mutate: createAssignment } = useCreateAssignment();
  const { mutate: updateAssignment, isPending: isUpdatingAssignment } = useUpdateAssignment();
  const { mutate: deleteAssignment, isPending: isDeletingAssignment } = useDeleteAssignment();
  const allowedAssignmentDays = getAllowedAssignmentDays(assignments);

  useEffect(() => {
    if (!allowedAssignmentDays.includes(assignmentDay)) {
      setAssignmentDay(allowedAssignmentDays[0]);
    }
  }, [allowedAssignmentDays.join(','), assignmentDay]);

  useEffect(() => {
    const next: Record<string, SetsRepsDraft> = {};
    assignments.forEach((assignment) => {
      const exercise = exercises.find((e) => e.id === assignment.exerciseId);
      next[assignment.id] = {
        sets: String(assignment.customSets ?? exercise?.defaultSets ?? 3),
        reps: String(assignment.customReps ?? exercise?.defaultReps ?? 10),
      };
    });
    setAssignmentDrafts(next);
  }, [assignments, exercises]);

  // Reminder display logic
  const today = todayString();
  const completedTodaySet = new Set(
    completions.filter((c) => c.date === today).map((c) => c.assignmentId)
  );
  const completedEverSet = new Set(completions.map((c) => c.assignmentId));
  const nowIsrael = new Date().toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Jerusalem',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).slice(0, 5);
  // One-time reminders disappear once exercise done at any time; daily ones disappear only if done today.
  const visibleReminders = reminders.filter((r) =>
    r.repeatDaily === false
      ? !completedEverSet.has(r.assignmentId)
      : !completedTodaySet.has(r.assignmentId)
  );

  // Weekly chart data
  const last7 = getLast7Days();
  const completionsByDate: Record<string, number> = {};
  completions.forEach((c) => { completionsByDate[c.date] = (completionsByDate[c.date] ?? 0) + 1; });
  const weeklyData = last7.map((date) => ({
    day: new Date(date + 'T00:00:00').toLocaleDateString('he-IL', { weekday: 'short' }),
    completed: completionsByDate[date] ?? 0,
  }));
  const filteredAssignExercises = exercises.filter((exercise) =>
    exerciseMatchesFilters(exercise, {
      search: assignSearch,
      difficulty: assignDifficultyFilter,
      bodyArea: assignBodyAreaFilter,
      equipment: assignEquipmentFilter,
    })
  );

  function positiveInt(value: string | undefined, fallback: number): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
  }

  function getAssignDraft(exerciseId: string): SetsRepsDraft {
    const exercise = exercises.find((e) => e.id === exerciseId);
    return assignDrafts[exerciseId] ?? {
      sets: String(exercise?.defaultSets ?? 3),
      reps: String(exercise?.defaultReps ?? 10),
    };
  }

  function updateAssignDraft(exerciseId: string, patch: Partial<SetsRepsDraft>) {
    const exercise = exercises.find((e) => e.id === exerciseId);
    setAssignDrafts((prev) => ({
      ...prev,
      [exerciseId]: {
        ...(prev[exerciseId] ?? {
          sets: String(exercise?.defaultSets ?? 3),
          reps: String(exercise?.defaultReps ?? 10),
        }),
        ...patch,
      },
    }));
  }

  function updateAssignmentDraft(assignmentId: string, patch: Partial<SetsRepsDraft>) {
    setAssignmentDrafts((prev) => ({
      ...prev,
      [assignmentId]: {
        ...(prev[assignmentId] ?? { sets: '3', reps: '10' }),
        ...patch,
      },
    }));
  }

  function handleSendMessage() {
    if (!id || !messageText.trim()) return;
    sendMessage({ receiverId: id, text: messageText.trim() });
    setMessageText('');
  }

  function handleAssignExercise(exerciseId: string) {
    if (!id) return;
    const exercise = exercises.find((e) => e.id === exerciseId);
    const draft = getAssignDraft(exerciseId);
    const customSets = positiveInt(draft.sets, exercise?.defaultSets ?? 3);
    const customReps = positiveInt(draft.reps, exercise?.defaultReps ?? 10);
    const day = allowedAssignmentDays.includes(assignmentDay) ? assignmentDay : allowedAssignmentDays[0];
    const input: CreateAssignmentInput = {
      patientId: id,
      type: 'exercise',
      exerciseId,
      customSets,
      customReps,
      assignmentDay: day,
      startDate: todayString(),
    };
    createAssignment(input);
    setShowAssignModal(false);
  }

  function handleUpdateAssignmentSettings(assignment: AssignmentWithId) {
    if (!id) return;
    const exercise = exercises.find((e) => e.id === assignment.exerciseId);
    const draft = assignmentDrafts[assignment.id];
    const customSets = positiveInt(draft?.sets, exercise?.defaultSets ?? 3);
    const customReps = positiveInt(draft?.reps, exercise?.defaultReps ?? 10);

    updateAssignment(
      {
        assignmentId: assignment.id,
        patientId: id,
        data: { customSets, customReps },
      },
      {
        onError: () => window.alert(t('errors.unknownError')),
      }
    );
  }

  function handleDeleteAssignment(assignmentId: string) {
    if (!id) return;
    if (!window.confirm(t('assignments.confirmDelete', 'להסיר את התרגיל מהמטופל?'))) return;
    deleteAssignment({ assignmentId, patientId: id });
  }

  if (!patient) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'info', label: t('patients.personalInfo') },
    { key: 'assignments', label: t('patients.assignments') },
    { key: 'progress', label: t('progress.title') },
    { key: 'messages', label: t('messages.title') },
  ];

  return (
    <div className="space-y-5">
      {/* Back + Header */}
      <div className="flex items-center gap-3">
        <Link to="/patients" className="flex items-center gap-1 text-gray-500 hover:text-gray-700 text-sm">
          <ArrowRight className="w-4 h-4" />
          {t('nav.patients')}
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-gray-900 font-medium">{patient.firstName} {patient.lastName}</span>
      </div>

      {/* Patient header card */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex items-center gap-4">
        <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 text-xl font-bold">
          {patient.firstName.charAt(0)}{patient.lastName.charAt(0)}
        </div>
        <div>
          <h2 className="text-xl font-semibold text-gray-900">{patient.firstName} {patient.lastName}</h2>
          <p className="text-gray-500 text-sm" dir="ltr">{patient.email}</p>
        </div>
        <div className="mr-auto flex items-center gap-3">
          <button
            onClick={() => setShowPasswordModal(true)}
            className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-blue-600 border border-gray-200 hover:border-blue-300 rounded-lg px-3 py-1.5 transition-colors"
          >
            <KeyRound className="w-4 h-4" />
            {t('patients.setPassword', 'הגדר סיסמה')}
          </button>
          <span className={cn(
            'px-3 py-1 rounded-full text-sm font-medium',
            patient.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
          )}>
            {patient.isActive ? t('common.active') : t('common.inactive')}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        {tabs.map((t_) => (
          <button
            key={t_.key}
            onClick={() => setTab(t_.key)}
            className={cn(
              'px-6 py-3 text-sm font-medium border-b-2 transition-colors',
              tab === t_.key
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            )}
          >
            {t_.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div>
        {tab === 'info' && (
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 grid grid-cols-2 gap-6">
            {[
              { label: t('patients.firstName'), value: patient.firstName },
              { label: t('patients.lastName'), value: patient.lastName },
              { label: t('auth.email'), value: patient.email, dir: 'ltr' as const },
              { label: t('patients.phone'), value: patient.phone ?? '—', dir: 'ltr' as const },
              { label: t('patients.dateOfBirth'), value: formatDate(patient.dateOfBirth) },
              { label: t('patients.city'), value: patient.city ?? '—' },
              { label: t('patients.address'), value: patient.address ?? '—' },
              { label: 'נוצר', value: formatDate(patient.createdAt) },
            ].map(({ label, value, dir }) => (
              <div key={label}>
                <p className="text-xs text-gray-500 mb-1">{label}</p>
                <p className="text-sm font-medium text-gray-900" dir={dir}>{value}</p>
              </div>
            ))}
            {patient.injuryNotes && (
              <div className="col-span-2">
                <p className="text-xs text-gray-500 mb-1">{t('patients.injuryNotes')}</p>
                <p className="text-sm text-gray-900 bg-yellow-50 border border-yellow-100 rounded-lg p-3">
                  {patient.injuryNotes}
                </p>
              </div>
            )}
          </div>
        )}

        {tab === 'assignments' && (
          <div className="space-y-3">
            {visibleReminders.length > 0 && (
              <div className="bg-white rounded-xl p-4 border border-amber-100 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Bell className="w-5 h-5 text-amber-600" />
                  <h3 className="font-semibold text-gray-900">תזכורות מהמטופל</h3>
                </div>
                <div className="space-y-2">
                  {visibleReminders.map((r) => {
                    const isMissed = r.enabled && (r.startDate ?? '') <= today && r.time <= nowIsrael;
                    return (
                      <div
                        key={r.id}
                        className={cn(
                          'flex items-center justify-between rounded-lg px-3 py-2 text-sm',
                          !r.enabled
                            ? 'bg-gray-50 text-gray-500'
                            : isMissed
                              ? 'bg-red-50 text-red-900 border border-red-200'
                              : 'bg-amber-50 text-amber-900'
                        )}
                      >
                        <span className="font-medium flex items-center gap-2">
                          {r.exerciseName}
                          {isMissed && (
                            <span className="text-xs font-normal text-red-600">לא בוצע</span>
                          )}
                        </span>
                        <span dir="ltr">
                          {r.enabled
                            ? r.repeatDaily === false
                              ? `${r.startDate ?? ''} ${r.time}`
                              : `יומי מ-${r.startDate ?? '—'} ${r.time}`
                            : 'מושבת'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="flex justify-end">
              <button
                onClick={() => setShowAssignModal(true)}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                {t('assignments.assign')}
              </button>
            </div>
            {assignments.length === 0 ? (
              <div className="text-center py-12 text-gray-500 bg-white rounded-xl border border-gray-100">
                {t('assignments.noAssignments')}
              </div>
            ) : (
              <div className="space-y-2">
                {assignments.map((a) => {
                  const exercise = exercises.find((e) => e.id === a.exerciseId);
                  const day = getAssignmentDay(a);
                  const draft = assignmentDrafts[a.id] ?? {
                    sets: String(a.customSets ?? exercise?.defaultSets ?? 3),
                    reps: String(a.customReps ?? exercise?.defaultReps ?? 10),
                  };
                  return (
                    <div key={a.id} className="bg-white rounded-xl p-4 border border-gray-100 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold" dir="ltr">
                            Day {day}
                          </span>
                          <p className="font-medium text-gray-900">{exercise?.name ?? a.exerciseId}</p>
                        </div>
                        <p className="text-xs text-gray-500">
                          {a.customSets ?? exercise?.defaultSets} סטים × {a.customReps ?? exercise?.defaultReps} חזרות
                          {a.therapistNotes && ` · ${a.therapistNotes}`}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <label className="flex items-center gap-1.5 text-xs text-gray-500">
                            סטים
                            <input
                              type="number"
                              min={1}
                              value={draft.sets}
                              onChange={(e) => updateAssignmentDraft(a.id, { sets: e.target.value })}
                              className="w-16 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                              dir="ltr"
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-xs text-gray-500">
                            חזרות בכל סט
                            <input
                              type="number"
                              min={1}
                              value={draft.reps}
                              onChange={(e) => updateAssignmentDraft(a.id, { reps: e.target.value })}
                              className="w-16 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                              dir="ltr"
                            />
                          </label>
                          <button
                            onClick={() => handleUpdateAssignmentSettings(a)}
                            disabled={isUpdatingAssignment}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-medium hover:bg-blue-100 disabled:opacity-50"
                          >
                            <Save className="w-3.5 h-3.5" />
                            עדכן
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={cn(
                          'px-2.5 py-0.5 rounded-full text-xs font-medium',
                          a.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                        )}>
                          {a.isActive ? t('common.active') : t('common.inactive')}
                        </span>
                        <button
                          onClick={() => handleDeleteAssignment(a.id)}
                          disabled={isDeletingAssignment}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          title={t('assignments.remove', 'הסר תרגיל')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'progress' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">{t('progress.weekly')}</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={weeklyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip formatter={(v) => [`${v} השלמות`, '']} />
                  <Bar dataKey="completed" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">{t('patients.completionHistory')}</h3>
              {completions.length === 0 ? (
                <p className="text-center text-gray-500 py-6">{t('completions.noCompletions')}</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {completions.slice(0, 30).map((c) => (
                    <div key={c.id} className="flex items-center justify-between text-sm py-2 border-b border-gray-50 last:border-0">
                      <span className="text-gray-700">
                        {exercises.find((e) => e.id === c.exerciseId)?.name ?? c.exerciseId}
                      </span>
                      <span className="text-gray-500 text-xs">{formatDateTime(c.completedAt)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'messages' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-[500px]">
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-500 text-sm">
                  {t('messages.noMessages')}
                </div>
              ) : (
                messages.map((msg) => {
                  const isTherapist = msg.senderRole === 'admin';
                  return (
                    <div key={msg.id} className={cn('flex', isTherapist ? 'justify-start' : 'justify-end')}>
                      <div className={cn(
                        'max-w-[70%] rounded-2xl px-4 py-2.5 text-sm',
                        isTherapist ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'
                      )}>
                        <p>{msg.text}</p>
                        <p className={cn('text-xs mt-1', isTherapist ? 'text-blue-200' : 'text-gray-400')}>
                          {formatDateTime(msg.sentAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <div className="border-t border-gray-100 p-4 flex gap-3">
              <input
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                placeholder={t('messages.placeholder')}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={handleSendMessage}
                disabled={isSending || !messageText.trim()}
                className="p-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl transition-colors"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Assign exercise modal */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">{t('assignments.assign')}</h2>
              <button onClick={() => setShowAssignModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="p-4 space-y-3">
              <div className="mb-3">
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  {t('assignments.day')}
                </label>
                <select
                  value={assignmentDay}
                  onChange={(e) => setAssignmentDay(e.target.value as AssignmentDay)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  dir="ltr"
                >
                  {ASSIGNMENT_DAYS.map((day) => (
                    <option key={day} value={day} disabled={!allowedAssignmentDays.includes(day)}>
                      Day {day}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  {t('assignments.dayRule')}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="relative sm:col-span-2">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    value={assignSearch}
                    onChange={(e) => setAssignSearch(e.target.value)}
                    placeholder={t('assignments.searchExercise')}
                    className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <select
                  value={assignDifficultyFilter}
                  onChange={(e) => setAssignDifficultyFilter(e.target.value as DifficultyFilter)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">{t('exercises.difficulty')}</option>
                  {DIFFICULTY_LEVELS.map((difficulty) => (
                    <option key={difficulty} value={difficulty}>{t(`exercises.difficulties.${difficulty}`)}</option>
                  ))}
                </select>
                <select
                  value={assignBodyAreaFilter}
                  onChange={(e) => setAssignBodyAreaFilter(e.target.value as BodyAreaFilter)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">{t('exercises.bodyArea')}</option>
                  {BODY_AREAS.map((area) => (
                    <option key={area} value={area}>{t(`exercises.bodyAreaOptions.${area}`)}</option>
                  ))}
                </select>
                <select
                  value={assignEquipmentFilter}
                  onChange={(e) => setAssignEquipmentFilter(e.target.value as EquipmentFilter)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 sm:col-span-2"
                >
                  <option value="all">{t('exercises.equipment')}</option>
                  <option value="with">{t('exercises.withEquipment')}</option>
                  <option value="without">{t('exercises.withoutEquipment')}</option>
                </select>
              </div>
              <p className="text-xs text-gray-400">{filteredAssignExercises.length} {t('assignments.matchingExercises')}</p>
              {filteredAssignExercises.length === 0 ? (
                <div className="text-center py-8 text-sm text-gray-500 border border-dashed border-gray-200 rounded-xl">
                  {t('assignments.noMatchingExercises')}
                </div>
              ) : (
                filteredAssignExercises.map((ex) => {
                  const bodyAreas = getExerciseBodyAreas(ex);
                  const draft = getAssignDraft(ex.id);
                  return (
                    <div
                      key={ex.id}
                      className="w-full text-right px-4 py-3 rounded-lg border border-gray-100 transition-colors"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 text-sm">{ex.name}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {t(`exercises.categories.${ex.category}`)} · {t(`exercises.difficulties.${ex.difficultyLevel}`)} · {exerciseRequiresEquipment(ex) ? t('exercises.withEquipment') : t('exercises.withoutEquipment')}
                          </p>
                          {bodyAreas.length > 0 && (
                            <p className="text-xs text-gray-400 mt-1">
                              {bodyAreas.map((area) => t(`exercises.bodyAreaOptions.${area}`)).join(' · ')}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="flex items-center gap-1.5 text-xs text-gray-500">
                            סטים
                            <input
                              type="number"
                              min={1}
                              value={draft.sets}
                              onChange={(e) => updateAssignDraft(ex.id, { sets: e.target.value })}
                              className="w-16 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                              dir="ltr"
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-xs text-gray-500">
                            חזרות
                            <input
                              type="number"
                              min={1}
                              value={draft.reps}
                              onChange={(e) => updateAssignDraft(ex.id, { reps: e.target.value })}
                              className="w-16 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                              dir="ltr"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => handleAssignExercise(ex.id)}
                            className="px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
                          >
                            שייך
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Set password modal */}
      {showPasswordModal && id && (
        <SetPasswordModal uid={id} onClose={() => setShowPasswordModal(false)} />
      )}
    </div>
  );
}

function SetPasswordModal({ uid, onClose }: { uid: string; onClose: () => void }) {
  const { t } = useTranslation();
  const { mutateAsync: setPassword, isPending } = useSetPatientPassword();
  const [customPassword, setCustomPassword] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(useCustom: boolean) {
    setError(null);
    try {
      const payload = useCustom ? { uid, password: customPassword } : { uid };
      const res = await setPassword(payload);
      setResult(res.password);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('errors.unknownError'));
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-1">{t('patients.setPassword', 'הגדר סיסמה')}</h2>

        {result ? (
          <>
            <p className="text-sm text-gray-500 mb-4">הסיסמה עודכנה. מסור אותה למטופל:</p>
            <div className="bg-gray-50 rounded-lg p-4 text-sm" dir="ltr">
              <span className="font-mono break-all">{result}</span>
            </div>
            <p className="text-xs text-amber-600 mt-3">העתק את הסיסמה לפני הסגירה.</p>
            <button
              onClick={onClose}
              className="mt-5 w-full px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
            >
              {t('common.close', 'סגור')}
            </button>
          </>
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-4">
              הזן סיסמה חדשה (לפחות 6 תווים) או צור סיסמה אקראית.
            </p>
            <input
              type="text"
              dir="ltr"
              value={customPassword}
              onChange={(e) => setCustomPassword(e.target.value)}
              placeholder="סיסמה מותאמת אישית"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {error && (
              <div className="mt-3 bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => handleSubmit(false)}
                disabled={isPending}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                {isPending ? t('common.loading') : 'צור אקראית'}
              </button>
              <button
                onClick={() => handleSubmit(true)}
                disabled={isPending || customPassword.length < 6}
                className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-lg text-sm font-medium transition-colors"
              >
                {t('common.save')}
              </button>
            </div>
            <button onClick={onClose} className="mt-3 w-full text-sm text-gray-500 hover:text-gray-700">
              {t('common.cancel')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
