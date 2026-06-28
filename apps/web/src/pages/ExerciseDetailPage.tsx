import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Upload, X, Plus, Trash2 } from 'lucide-react';
import { useExercise, useCreateExercise, useUpdateExercise } from '@/hooks/useExercises';
import {
  BODY_AREAS,
  DIFFICULTY_LEVELS,
  EXERCISE_CATEGORIES,
  createExerciseSchema,
  type CreateExerciseInput,
} from '@efrat/utils';
import type { BodyArea, ExerciseWithId } from '@efrat/types';
import { uploadExerciseMedia } from '@/lib/storage';
import { cn } from '@/lib/utils';

const inputClass = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent';
const labelClass = 'block text-sm font-medium text-gray-700 mb-1';

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

const emptyExerciseValues: CreateExerciseInput = {
  name: '',
  description: '',
  category: 'other',
  difficultyLevel: 'beginner',
  bodyAreas: [],
  requiresEquipment: false,
  videoUrl: '',
  imageUrls: [],
  muscleIllustrationUrl: '',
  audioUrl: '',
  instructions: [''],
  commonMistakes: [],
  faq: [],
  redFlags: [],
  whenToStop: [],
  painDiscomfortLevel: 'No pain expected',
  safetyNotes: '',
  defaultSets: 3,
  defaultReps: 10,
  defaultDurationSeconds: 0,
  defaultRestSeconds: 60,
};

function toExerciseFormValues(exercise: ExerciseWithId): CreateExerciseInput {
  return {
    name: exercise.name,
    description: exercise.description,
    category: exercise.category,
    difficultyLevel: exercise.difficultyLevel,
    bodyAreas: exercise.bodyAreas ?? [],
    requiresEquipment: exercise.requiresEquipment ?? false,
    videoUrl: exercise.videoUrl ?? '',
    imageUrls: exercise.imageUrls ?? [],
    muscleIllustrationUrl: exercise.muscleIllustrationUrl ?? '',
    audioUrl: exercise.audioUrl ?? '',
    instructions: exercise.instructions?.length ? exercise.instructions : [''],
    commonMistakes: exercise.commonMistakes ?? [],
    faq: exercise.faq ?? [],
    redFlags: exercise.redFlags ?? [],
    whenToStop: exercise.whenToStop ?? [],
    painDiscomfortLevel: exercise.painDiscomfortLevel ?? 'No pain expected',
    safetyNotes: exercise.safetyNotes ?? '',
    defaultSets: exercise.defaultSets ?? 3,
    defaultReps: exercise.defaultReps ?? 10,
    defaultDurationSeconds: exercise.defaultDurationSeconds ?? 0,
    defaultRestSeconds: exercise.defaultRestSeconds ?? 60,
  };
}

export function ExerciseDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = id === 'new';
  const tempId = useRef(`new_${Date.now()}`);

  const { data: exercise } = useExercise(isNew ? undefined : id);
  const { mutateAsync: createExercise } = useCreateExercise();
  const { mutateAsync: updateExercise } = useUpdateExercise();

  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const [imageProgress, setImageProgress] = useState<number | null>(null);

  const {
    register, handleSubmit, control, setValue, watch,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<CreateExerciseInput>({
    resolver: zodResolver(createExerciseSchema),
    defaultValues: emptyExerciseValues,
  });

  const { fields: instructionFields, append: addInstruction, remove: removeInstruction } = useFieldArray({ control, name: 'instructions' as never });
  const { fields: faqFields, append: addFaq, remove: removeFaq } = useFieldArray({ control, name: 'faq' as never });
  const { fields: redFlagFields, append: addRedFlag, remove: removeRedFlag } = useFieldArray({ control, name: 'redFlags' as never });
  const { fields: mistakeFields, append: addMistake, remove: removeMistake } = useFieldArray({ control, name: 'commonMistakes' as never });

  const exerciseId = isNew ? tempId.current : (id ?? '');

  useEffect(() => {
    if (isNew) {
      reset(emptyExerciseValues);
      return;
    }

    if (exercise) {
      reset(toExerciseFormValues(exercise));
    }
  }, [exercise, isNew, reset]);

  async function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadExerciseMedia(exerciseId, file, 'video', setVideoProgress);
    setValue('videoUrl', url);
    setVideoProgress(null);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;
    const currentUrls = watch('imageUrls') ?? [];
    for (const file of Array.from(files)) {
      const url = await uploadExerciseMedia(exerciseId, file, 'image', setImageProgress);
      setValue('imageUrls', [...currentUrls, url]);
    }
    setImageProgress(null);
  }

  async function onSubmit(data: CreateExerciseInput) {
    if (isNew) {
      await createExercise(data);
    } else {
      await updateExercise({ id: id!, data });
    }
    navigate('/exercises');
  }

  function toggleBodyArea(area: BodyArea) {
    const current = watch('bodyAreas') ?? [];
    setValue(
      'bodyAreas',
      current.includes(area) ? current.filter((item) => item !== area) : [...current, area],
      { shouldDirty: true, shouldValidate: true }
    );
  }

  const videoUrl = watch('videoUrl');
  const imageUrls = watch('imageUrls') ?? [];
  const selectedBodyAreas = watch('bodyAreas') ?? [];

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/exercises')} className="flex items-center gap-1 text-gray-500 hover:text-gray-700 text-sm">
          <ArrowRight className="w-4 h-4" />
          {t('exercises.title')}
        </button>
        <span className="text-gray-300">/</span>
        <span className="text-gray-900 font-medium">{isNew ? t('exercises.newExercise') : exercise?.name}</span>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic info */}
        <section className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h3 className="font-semibold text-gray-900">{t('exercises.name')}</h3>
          <Field label={t('exercises.name')} error={errors.name?.message}>
            <input {...register('name')} className={inputClass} />
          </Field>
          <Field label={t('exercises.description')} error={errors.description?.message}>
            <textarea {...register('description')} rows={3} className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('exercises.category')} error={errors.category?.message}>
              <select {...register('category')} className={inputClass}>
                {EXERCISE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{t(`exercises.categories.${c}`)}</option>
                ))}
              </select>
            </Field>
            <Field label={t('exercises.difficulty')} error={errors.difficultyLevel?.message}>
              <select {...register('difficultyLevel')} className={inputClass}>
                {DIFFICULTY_LEVELS.map((d) => (
                  <option key={d} value={d}>{t(`exercises.difficulties.${d}`)}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="space-y-3">
            <label className="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                {...register('requiresEquipment')}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>{t('exercises.requiresEquipment')}</span>
            </label>
            <Field label={t('exercises.bodyAreas')}>
              <div className="flex flex-wrap gap-2">
                {BODY_AREAS.map((area) => {
                  const selected = selectedBodyAreas.includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => toggleBodyArea(area)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors',
                        selected
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-gray-200 text-gray-600 hover:border-blue-300 hover:bg-blue-50'
                      )}
                    >
                      {t(`exercises.bodyAreaOptions.${area}`)}
                    </button>
                  );
                })}
              </div>
            </Field>
          </div>
          <div className="grid grid-cols-4 gap-4">
            <Field label={t('exercises.sets')} error={errors.defaultSets?.message}>
              <input {...register('defaultSets', { valueAsNumber: true })} type="number" min={1} className={inputClass} dir="ltr" />
            </Field>
            <Field label={t('exercises.reps')} error={errors.defaultReps?.message}>
              <input {...register('defaultReps', { valueAsNumber: true })} type="number" min={1} className={inputClass} dir="ltr" />
            </Field>
            <Field label={t('exercises.duration')} error={errors.defaultDurationSeconds?.message}>
              <input {...register('defaultDurationSeconds', { valueAsNumber: true })} type="number" min={0} className={inputClass} dir="ltr" />
            </Field>
            <Field label={t('exercises.rest')} error={errors.defaultRestSeconds?.message}>
              <input {...register('defaultRestSeconds', { valueAsNumber: true })} type="number" min={0} className={inputClass} dir="ltr" />
            </Field>
          </div>
        </section>

        {/* Media */}
        <section className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h3 className="font-semibold text-gray-900">מדיה</h3>
          <div>
            <label className={labelClass}>{t('exercises.video')}</label>
            {videoUrl ? (
              <div className="flex items-center gap-2">
                <video src={videoUrl} controls className="h-24 rounded-lg" />
                <button type="button" onClick={() => setValue('videoUrl', '')} className="p-1 text-red-500 hover:bg-red-50 rounded">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className={cn('flex flex-col items-center gap-2 border-2 border-dashed border-gray-300 rounded-xl p-6 cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors')}>
                <Upload className="w-6 h-6 text-gray-400" />
                <span className="text-sm text-gray-500">{t('exercises.uploadVideo')}</span>
                {videoProgress !== null && (
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${videoProgress}%` }} />
                  </div>
                )}
                <input type="file" accept="video/*" className="hidden" onChange={handleVideoUpload} />
              </label>
            )}
          </div>
          <div>
            <label className={labelClass}>{t('exercises.images')}</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {imageUrls.map((url, i) => (
                <div key={i} className="relative">
                  <img src={url} className="w-20 h-20 object-cover rounded-lg" />
                  <button
                    type="button"
                    onClick={() => setValue('imageUrls', imageUrls.filter((_, idx) => idx !== i))}
                    className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              <label className="w-20 h-20 flex items-center justify-center border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-400 transition-colors">
                <Plus className="w-5 h-5 text-gray-400" />
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />
              </label>
            </div>
            {imageProgress !== null && (
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${imageProgress}%` }} />
              </div>
            )}
          </div>
        </section>

        {/* Instructions */}
        <section className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h3 className="font-semibold text-gray-900">{t('exercises.instructions')}</h3>
          {instructionFields.map((field, i) => (
            <div key={field.id} className="flex items-center gap-2">
              <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0">{i + 1}</span>
              <input {...register(`instructions.${i}`)} className={cn(inputClass, 'flex-1')} placeholder={`שלב ${i + 1}`} />
              {instructionFields.length > 1 && (
                <button type="button" onClick={() => removeInstruction(i)} className="p-1.5 text-red-500 hover:bg-red-50 rounded">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
          <button type="button" onClick={() => addInstruction('')} className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800">
            <Plus className="w-4 h-4" /> הוסף שלב
          </button>
        </section>

        {/* Safety */}
        <section className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h3 className="font-semibold text-gray-900">בטיחות</h3>
          <Field label={t('exercises.painLevel')} error={errors.painDiscomfortLevel?.message}>
            <input {...register('painDiscomfortLevel')} className={inputClass} />
          </Field>
          <Field label={t('exercises.safetyNotes')} error={errors.safetyNotes?.message}>
            <textarea {...register('safetyNotes')} rows={2} className={inputClass} />
          </Field>
          <div>
            <label className={labelClass}>{t('exercises.redFlags')}</label>
            {redFlagFields.map((field, i) => (
              <div key={field.id} className="flex items-center gap-2 mb-2">
                <input {...register(`redFlags.${i}`)} className={cn(inputClass, 'flex-1')} placeholder="סימן אזהרה..." />
                <button type="button" onClick={() => removeRedFlag(i)} className="p-1.5 text-red-500 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
            <button type="button" onClick={() => addRedFlag('')} className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800">
              <Plus className="w-4 h-4" /> הוסף סימן אזהרה
            </button>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h3 className="font-semibold text-gray-900">{t('exercises.faq')}</h3>
          {faqFields.map((field, i) => (
            <div key={field.id} className="space-y-2 p-4 bg-gray-50 rounded-lg">
              <input {...register(`faq.${i}.question`)} className={inputClass} placeholder={t('exercises.question')} />
              <input {...register(`faq.${i}.answer`)} className={inputClass} placeholder={t('exercises.answer')} />
              <button type="button" onClick={() => removeFaq(i)} className="text-sm text-red-500 hover:text-red-700">הסר</button>
            </div>
          ))}
          <button type="button" onClick={() => addFaq({ question: '', answer: '' })} className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800">
            <Plus className="w-4 h-4" /> הוסף שאלה
          </button>
        </section>

        <div className="flex gap-3">
          <button type="button" onClick={() => navigate('/exercises')} className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
            {t('common.cancel')}
          </button>
          <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg text-sm font-medium transition-colors">
            {isSubmitting ? t('common.loading') : t('common.save')}
          </button>
        </div>
      </form>
    </div>
  );
}
