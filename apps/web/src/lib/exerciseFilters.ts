import type { BodyArea, DifficultyLevel, ExerciseCategory, ExerciseWithId } from '@efrat/types';

export type BodyAreaFilter = 'all' | BodyArea;
export type CategoryFilter = 'all' | ExerciseCategory;
export type DifficultyFilter = 'all' | DifficultyLevel;
export type EquipmentFilter = 'all' | 'with' | 'without';

export interface ExerciseFilterState {
  search?: string;
  category?: CategoryFilter;
  difficulty?: DifficultyFilter;
  bodyArea?: BodyAreaFilter;
  equipment?: EquipmentFilter;
}

export function getExerciseBodyAreas(exercise: ExerciseWithId): BodyArea[] {
  return exercise.bodyAreas ?? [];
}

export function exerciseRequiresEquipment(exercise: ExerciseWithId): boolean {
  return exercise.requiresEquipment === true;
}

export function exerciseMatchesFilters(exercise: ExerciseWithId, filters: ExerciseFilterState): boolean {
  const search = filters.search?.trim().toLowerCase() ?? '';
  const bodyAreas = getExerciseBodyAreas(exercise);
  const requiresEquipment = exerciseRequiresEquipment(exercise);

  const matchesSearch = !search || exercise.name.toLowerCase().includes(search);
  const matchesCategory = !filters.category || filters.category === 'all' || exercise.category === filters.category;
  const matchesDifficulty = !filters.difficulty || filters.difficulty === 'all' || exercise.difficultyLevel === filters.difficulty;
  const matchesBodyArea = !filters.bodyArea || filters.bodyArea === 'all' || bodyAreas.includes(filters.bodyArea);
  const matchesEquipment =
    !filters.equipment ||
    filters.equipment === 'all' ||
    (filters.equipment === 'with' ? requiresEquipment : !requiresEquipment);

  return matchesSearch && matchesCategory && matchesDifficulty && matchesBodyArea && matchesEquipment;
}
