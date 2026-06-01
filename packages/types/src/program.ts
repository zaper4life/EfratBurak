export interface ProgramExerciseRef {
  exerciseId: string;
  sets: number;
  reps: number;
  durationSeconds: number;
  restSeconds: number;
  order: number;
  notes?: string;
}

export interface ProgramDocument {
  name: string;
  description?: string;
  exercises: ProgramExerciseRef[];
  createdBy: string;
  createdAt: Date | { seconds: number; nanoseconds: number };
  updatedAt?: Date | { seconds: number; nanoseconds: number };
}

export interface ProgramWithId extends ProgramDocument {
  id: string;
}

export interface CreateProgramInput {
  name: string;
  description?: string;
  exercises: ProgramExerciseRef[];
}
