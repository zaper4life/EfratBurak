import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Search, Pencil, Trash2, Play, X, Image as ImageIcon } from 'lucide-react';
import { useExercises, useDeleteExercise } from '@/hooks/useExercises';
import { cn } from '@/lib/utils';
import type { ExerciseWithId } from '@efrat/types';

const CATEGORY_COLORS: Record<string, string> = {
  strength: 'bg-red-100 text-red-700',
  flexibility: 'bg-green-100 text-green-700',
  balance: 'bg-yellow-100 text-yellow-700',
  cardio: 'bg-orange-100 text-orange-700',
  rehabilitation: 'bg-blue-100 text-blue-700',
  posture: 'bg-purple-100 text-purple-700',
  breathing: 'bg-teal-100 text-teal-700',
  other: 'bg-gray-100 text-gray-700',
};

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: 'bg-green-100 text-green-800',
  intermediate: 'bg-yellow-100 text-yellow-800',
  advanced: 'bg-red-100 text-red-800',
};

function ExerciseCard({ exercise, onDelete, onPlay }: { exercise: ExerciseWithId; onDelete: () => void; onPlay: (url: string) => void }) {
  const { t } = useTranslation();
  const imageUrl = exercise.imageUrls?.find(Boolean);

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
      {/* Thumbnail / placeholder */}
      <div className="h-36 bg-gray-100 flex items-center justify-center relative overflow-hidden">
        {exercise.videoUrl ? (
          <>
            <video
              src={exercise.videoUrl}
              preload="metadata"
              muted
              playsInline
              className="absolute inset-0 h-full w-full object-cover bg-gray-900"
            />
            <div className="absolute inset-0 bg-black/10" />
            <button
              type="button"
              onClick={() => onPlay(exercise.videoUrl!)}
              className="group absolute inset-0 flex items-center justify-center"
              title={t('exercises.video')}
            >
              <span className="w-14 h-14 rounded-full bg-white/90 group-hover:bg-white shadow-md flex items-center justify-center transition-colors">
                <Play className="w-7 h-7 text-blue-600 fill-blue-600" />
              </span>
            </button>
          </>
        ) : imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-slate-50 to-teal-50 flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-white/80 shadow-sm flex items-center justify-center">
              <ImageIcon className="w-7 h-7 text-blue-300" />
            </div>
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-gray-900 text-sm leading-tight">{exercise.name}</h3>
          <div className="flex gap-1 flex-shrink-0">
            <Link
              to={`/exercises/${exercise.id}`}
              className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
            </Link>
            <button
              onClick={onDelete}
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-500 line-clamp-2 mb-3">{exercise.description}</p>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', CATEGORY_COLORS[exercise.category] ?? 'bg-gray-100 text-gray-600')}>
            {t(`exercises.categories.${exercise.category}`)}
          </span>
          <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', DIFFICULTY_COLORS[exercise.difficultyLevel] ?? 'bg-gray-100 text-gray-600')}>
            {t(`exercises.difficulties.${exercise.difficultyLevel}`)}
          </span>
        </div>
        <div className="mt-3 pt-3 border-t border-gray-50 flex items-center gap-4 text-xs text-gray-500">
          <span>{exercise.defaultSets} סטים</span>
          <span>{exercise.defaultReps} חזרות</span>
          {exercise.defaultDurationSeconds > 0 && <span>{exercise.defaultDurationSeconds}″</span>}
        </div>
      </div>
    </div>
  );
}

export function ExercisesPage() {
  const { t } = useTranslation();
  const { data: exercises = [], isLoading } = useExercises();
  const { mutate: deleteExercise } = useDeleteExercise();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const filtered = exercises.filter((ex) => {
    const matchesSearch = ex.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || ex.category === categoryFilter;
    const matchesDifficulty = difficultyFilter === 'all' || ex.difficultyLevel === difficultyFilter;
    return matchesSearch && matchesCategory && matchesDifficulty;
  });

  function handleDelete(exercise: ExerciseWithId) {
    if (window.confirm(t('exercises.deleteConfirm'))) {
      deleteExercise(exercise.id);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">{t('exercises.title')}</h2>
        <Link
          to="/exercises/new"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          {t('exercises.newExercise')}
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('exercises.searchPlaceholder')}
            className="pr-10 pl-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-56"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">{t('common.filter')}: {t('exercises.category')}</option>
          {['strength','flexibility','balance','cardio','rehabilitation','posture','breathing','other'].map((c) => (
            <option key={c} value={c}>{t(`exercises.categories.${c}`)}</option>
          ))}
        </select>
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">{t('exercises.difficulty')}</option>
          {['beginner','intermediate','advanced'].map((d) => (
            <option key={d} value={d}>{t(`exercises.difficulties.${d}`)}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-gray-500">{t('exercises.noExercises')}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((ex) => (
            <ExerciseCard key={ex.id} exercise={ex} onDelete={() => handleDelete(ex)} onPlay={setVideoUrl} />
          ))}
        </div>
      )}

      {/* Video player modal */}
      {videoUrl && (
        <div
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
          onClick={() => setVideoUrl(null)}
        >
          <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setVideoUrl(null)}
              className="absolute -top-10 right-0 text-white/80 hover:text-white"
              title={t('common.close', 'סגור')}
            >
              <X className="w-7 h-7" />
            </button>
            <video src={videoUrl} controls autoPlay className="w-full rounded-xl bg-black max-h-[80vh]" />
          </div>
        </div>
      )}
    </div>
  );
}
