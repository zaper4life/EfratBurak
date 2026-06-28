export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type BodyArea =
  | 'neck'
  | 'shoulders'
  | 'upperBack'
  | 'lowerBack'
  | 'chest'
  | 'core'
  | 'hips'
  | 'knees'
  | 'ankles'
  | 'legs'
  | 'arms'
  | 'fullBody'
  | 'other';

export type ExerciseCategory =
  | 'strength'
  | 'flexibility'
  | 'balance'
  | 'cardio'
  | 'rehabilitation'
  | 'posture'
  | 'breathing'
  | 'other';

export interface FAQ {
  question: string;
  answer: string;
}

export interface ExerciseDocument {
  name: string;
  description: string;
  category: ExerciseCategory;
  difficultyLevel: DifficultyLevel;
  bodyAreas?: BodyArea[];
  requiresEquipment?: boolean;
  videoUrl?: string;
  imageUrls: string[];
  muscleIllustrationUrl?: string;
  audioUrl?: string;
  instructions: string[];
  commonMistakes: string[];
  faq: FAQ[];
  redFlags: string[];
  whenToStop: string[];
  painDiscomfortLevel: string;
  safetyNotes?: string;
  defaultSets: number;
  defaultReps: number;
  defaultDurationSeconds: number;
  defaultRestSeconds: number;
  createdBy: string;
  createdAt: Date | { seconds: number; nanoseconds: number };
  updatedAt?: Date | { seconds: number; nanoseconds: number };
}

export interface ExerciseWithId extends ExerciseDocument {
  id: string;
}

export interface CreateExerciseInput {
  name: string;
  description: string;
  category: ExerciseCategory;
  difficultyLevel: DifficultyLevel;
  bodyAreas?: BodyArea[];
  requiresEquipment?: boolean;
  videoUrl?: string;
  imageUrls?: string[];
  muscleIllustrationUrl?: string;
  audioUrl?: string;
  instructions: string[];
  commonMistakes?: string[];
  faq?: FAQ[];
  redFlags?: string[];
  whenToStop?: string[];
  painDiscomfortLevel?: string;
  safetyNotes?: string;
  defaultSets?: number;
  defaultReps?: number;
  defaultDurationSeconds?: number;
  defaultRestSeconds?: number;
}
