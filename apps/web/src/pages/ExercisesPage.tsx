import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Plus, Search, Pencil, Trash2, Play, X, Image as ImageIcon,
  LayoutGrid, List, SortAsc,
} from 'lucide-react';
import { useExercises, useDeleteExercise } from '@/hooks/useExercises';
import { cn } from '@/lib/utils';
import {
  exerciseMatchesFilters,
  exerciseRequiresEquipment,
  getExerciseBodyAreas,
  type BodyAreaFilter,
  type CategoryFilter,
  type DifficultyFilter,
  type EquipmentFilter,
} from '@/lib/exerciseFilters';
import { BODY_AREAS, DIFFICULTY_LEVELS, EXERCISE_CATEGORIES } from '@efrat/utils';
import type { ExerciseWithId } from '@efrat/types';

type ThumbnailSize = 'sm' | 'md' | 'lg';
type ViewMode = 'grid' | 'list';
type SortKey = 'date-desc' | 'date-asc' | 'name-asc' | 'name-desc' | 'category';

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

const THUMBNAIL_HEIGHT: Record<ThumbnailSize, string> = {
  sm: 'h-20',
  md: 'h-28',
  lg: 'h-36',
};

function ExerciseMetaBadges({ exercise, className }: { exercise: ExerciseWithId; className?: string }) {
  const { t } = useTranslation();
  const bodyAreas = getExerciseBodyAreas(exercise);
  const requiresEquipment = exerciseRequiresEquipment(exercise);
  const visibleBodyAreas = bodyAreas.slice(0, 2);

  return (
    <div className={cn('flex items-center gap-1.5 flex-wrap', className)}>
      <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', CATEGORY_COLORS[exercise.category] ?? 'bg-gray-100 text-gray-600')}>
        {t(`exercises.categories.${exercise.category}`)}
      </span>
      <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', DIFFICULTY_COLORS[exercise.difficultyLevel] ?? 'bg-gray-100 text-gray-600')}>
        {t(`exercises.difficulties.${exercise.difficultyLevel}`)}
      </span>
      <span className={cn(
        'px-2 py-0.5 rounded-full text-xs font-medium',
        requiresEquipment ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-600'
      )}>
        {requiresEquipment ? t('exercises.withEquipment') : t('exercises.withoutEquipment')}
      </span>
      {visibleBodyAreas.map((area) => (
        <span key={area} className="px-2 py-0.5 rounded-full text-xs font-medium bg-cyan-50 text-cyan-700">
          {t(`exercises.bodyAreaOptions.${area}`)}
        </span>
      ))}
      {bodyAreas.length > visibleBodyAreas.length && (
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
          +{bodyAreas.length - visibleBodyAreas.length}
        </span>
      )}
    </div>
  );
}

function ExerciseCard({
  exercise, onDelete, onPlay, thumbnailSize, isDeleting,
}: {
  exercise: ExerciseWithId;
  onDelete: () => void;
  onPlay: (url: string) => void;
  thumbnailSize: ThumbnailSize;
  isDeleting?: boolean;
}) {
  const { t } = useTranslation();
  const imageUrl = exercise.imageUrls?.find(Boolean);
  const thumbH = THUMBNAIL_HEIGHT[thumbnailSize];

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
      <div className={cn('bg-gray-100 flex items-center justify-center relative overflow-hidden', thumbH)}>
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
              <span className="w-10 h-10 rounded-full bg-white/90 group-hover:bg-white shadow-md flex items-center justify-center transition-colors">
                <Play className="w-5 h-5 text-blue-600 fill-blue-600" />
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
            <div className="w-10 h-10 rounded-full bg-white/80 shadow-sm flex items-center justify-center">
              <ImageIcon className="w-5 h-5 text-blue-300" />
            </div>
          </div>
        )}
      </div>
      <div className="p-3">
        <div className="flex items-start justify-between gap-2 mb-1.5">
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
              disabled={isDeleting}
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-500 line-clamp-2 mb-2">{exercise.description}</p>
        <ExerciseMetaBadges exercise={exercise} />
        <div className="mt-2 pt-2 border-t border-gray-50 flex items-center gap-3 text-xs text-gray-500">
          <span>{exercise.defaultSets} סטים</span>
          <span>{exercise.defaultReps} חזרות</span>
          {exercise.defaultDurationSeconds > 0 && <span>{exercise.defaultDurationSeconds}″</span>}
        </div>
      </div>
    </div>
  );
}

function ExerciseListItem({
  exercise, onDelete, onPlay, isDeleting,
}: {
  exercise: ExerciseWithId;
  onDelete: () => void;
  onPlay: (url: string) => void;
  isDeleting?: boolean;
}) {
  const { t } = useTranslation();
  const imageUrl = exercise.imageUrls?.find(Boolean);

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3 flex items-center gap-4 hover:shadow-md transition-shadow">
      {/* Small thumbnail */}
      <div className="w-14 h-14 flex-shrink-0 rounded-lg bg-gray-100 relative overflow-hidden">
        {exercise.videoUrl ? (
          <>
            <video
              src={exercise.videoUrl}
              preload="metadata"
              muted
              playsInline
              className="absolute inset-0 h-full w-full object-cover bg-gray-900"
            />
            <button
              type="button"
              onClick={() => onPlay(exercise.videoUrl!)}
              className="absolute inset-0 flex items-center justify-center"
              title={t('exercises.video')}
            >
              <Play className="w-4 h-4 text-white fill-white drop-shadow" />
            </button>
          </>
        ) : imageUrl ? (
          <img src={imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-teal-50 flex items-center justify-center">
            <ImageIcon className="w-5 h-5 text-blue-300" />
          </div>
        )}
      </div>

      {/* Name + description */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 text-sm truncate">{exercise.name}</p>
        <p className="text-xs text-gray-500 truncate mt-0.5">{exercise.description}</p>
      </div>

      {/* Badges */}
      <div className="hidden sm:block flex-shrink-0 max-w-sm">
        <ExerciseMetaBadges exercise={exercise} />
      </div>

      {/* Sets × reps */}
      <div className="hidden md:block text-xs text-gray-500 flex-shrink-0 w-24 text-left">
        {exercise.defaultSets} × {exercise.defaultReps}
        {exercise.defaultDurationSeconds > 0 && ` · ${exercise.defaultDurationSeconds}″`}
      </div>

      {/* Actions */}
      <div className="flex gap-1 flex-shrink-0">
        <Link
          to={`/exercises/${exercise.id}`}
          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
        >
          <Pencil className="w-3.5 h-3.5" />
        </Link>
        <button
          onClick={onDelete}
          disabled={isDeleting}
          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function getTimestampSeconds(ex: ExerciseWithId): number {
  const ts = ex.createdAt as unknown as { seconds?: number } | Date | undefined;
  if (!ts) return 0;
  if (ts instanceof Date) return ts.getTime() / 1000;
  if (typeof ts === 'object' && 'seconds' in ts && ts.seconds != null) return ts.seconds;
  return 0;
}

const SORT_LABELS: Record<SortKey, string> = {
  'date-desc': 'חדש ראשון',
  'date-asc': 'ישן ראשון',
  'name-asc': 'שם א-ת',
  'name-desc': 'שם ת-א',
  category: 'לפי קטגוריה',
};

export function ExercisesPage() {
  const { t } = useTranslation();
  const { data: exercises = [], isLoading } = useExercises();
  const { mutate: deleteExercise, isPending: isDeletingExercise } = useDeleteExercise();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [bodyAreaFilter, setBodyAreaFilter] = useState<BodyAreaFilter>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentFilter>('all');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [thumbnailSize, setThumbnailSize] = useState<ThumbnailSize>('md');
  const [sortBy, setSortBy] = useState<SortKey>('date-desc');

  const filtered = exercises.filter((ex) =>
    exerciseMatchesFilters(ex, {
      search,
      category: categoryFilter,
      difficulty: difficultyFilter,
      bodyArea: bodyAreaFilter,
      equipment: equipmentFilter,
    })
  );

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'name-asc': return a.name.localeCompare(b.name, 'he');
      case 'name-desc': return b.name.localeCompare(a.name, 'he');
      case 'date-asc': return getTimestampSeconds(a) - getTimestampSeconds(b);
      case 'date-desc': return getTimestampSeconds(b) - getTimestampSeconds(a);
      case 'category': return a.category.localeCompare(b.category);
      default: return 0;
    }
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

      {/* Controls row */}
      <div className="flex flex-wrap items-center gap-2">
        {/* View mode toggle */}
        <div className="flex border border-gray-300 rounded-lg overflow-hidden">
          <button
            onClick={() => setViewMode('grid')}
            className={cn(
              'px-3 py-2 flex items-center gap-1.5 text-sm transition-colors',
              viewMode === 'grid' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'
            )}
            title="תצוגת רשת"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={cn(
              'px-3 py-2 flex items-center gap-1.5 text-sm border-r border-gray-300 transition-colors',
              viewMode === 'list' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'
            )}
            title="תצוגת רשימה"
          >
            <List className="w-4 h-4" />
          </button>
        </div>

        {/* Thumbnail size (grid only) */}
        {viewMode === 'grid' && (
          <div className="flex border border-gray-300 rounded-lg overflow-hidden text-xs font-medium">
            {(['sm', 'md', 'lg'] as ThumbnailSize[]).map((s) => (
              <button
                key={s}
                onClick={() => setThumbnailSize(s)}
                className={cn(
                  'px-3 py-2 border-r border-gray-300 last:border-r-0 transition-colors',
                  thumbnailSize === s ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'
                )}
                title={{ sm: 'תמונה קטנה', md: 'תמונה בינונית', lg: 'תמונה גדולה' }[s]}
              >
                {{ sm: 'ק', md: 'ב', lg: 'ג' }[s]}
              </button>
            ))}
          </div>
        )}

        {/* Sort */}
        <div className="flex items-center gap-1.5 border border-gray-300 rounded-lg px-2 py-2 text-sm text-gray-600">
          <SortAsc className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="bg-transparent focus:outline-none text-sm text-gray-700 cursor-pointer"
          >
            {(Object.entries(SORT_LABELS) as [SortKey, string][]).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>

        <div className="w-px h-6 bg-gray-200 mx-1 hidden sm:block" />

        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('exercises.searchPlaceholder')}
            className="pr-10 pl-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-52"
          />
        </div>

        {/* Category filter */}
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">{t('common.filter')}: {t('exercises.category')}</option>
          {EXERCISE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{t(`exercises.categories.${c}`)}</option>
          ))}
        </select>

        {/* Difficulty filter */}
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value as DifficultyFilter)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">{t('exercises.difficulty')}</option>
          {DIFFICULTY_LEVELS.map((d) => (
            <option key={d} value={d}>{t(`exercises.difficulties.${d}`)}</option>
          ))}
        </select>

        {/* Body area filter */}
        <select
          value={bodyAreaFilter}
          onChange={(e) => setBodyAreaFilter(e.target.value as BodyAreaFilter)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">{t('exercises.bodyArea')}</option>
          {BODY_AREAS.map((area) => (
            <option key={area} value={area}>{t(`exercises.bodyAreaOptions.${area}`)}</option>
          ))}
        </select>

        {/* Equipment filter */}
        <select
          value={equipmentFilter}
          onChange={(e) => setEquipmentFilter(e.target.value as EquipmentFilter)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">{t('exercises.equipment')}</option>
          <option value="with">{t('exercises.withEquipment')}</option>
          <option value="without">{t('exercises.withoutEquipment')}</option>
        </select>
      </div>

      {/* Exercise count */}
      {!isLoading && sorted.length > 0 && (
        <p className="text-xs text-gray-400">{sorted.length} תרגילים</p>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : sorted.length === 0 ? (
        <div className="text-center py-20 text-gray-500">{t('exercises.noExercises')}</div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {sorted.map((ex) => (
            <ExerciseCard
              key={ex.id}
              exercise={ex}
              onDelete={() => handleDelete(ex)}
              onPlay={setVideoUrl}
              thumbnailSize={thumbnailSize}
              isDeleting={isDeletingExercise}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((ex) => (
            <ExerciseListItem
              key={ex.id}
              exercise={ex}
              onDelete={() => handleDelete(ex)}
              onPlay={setVideoUrl}
              isDeleting={isDeletingExercise}
            />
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
