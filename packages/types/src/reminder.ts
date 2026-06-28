export interface ExerciseReminderDocument {
  patientId: string;
  assignmentId: string;
  exerciseId: string;
  exerciseName: string;
  kind?: 'exercise' | 'workout';
  /** First date the reminder is active, YYYY-MM-DD (Asia/Jerusalem). */
  startDate: string;
  /** Time of day 24h "HH:mm" (rounded to 15-min slots for push delivery). */
  time: string;
  /** If true, fires every day on/after startDate at time; if false, only on startDate. */
  repeatDaily: boolean;
  enabled: boolean;
  /** YYYY-MM-DD of last push sent — avoids duplicate sends if cron overlaps. */
  lastSentDate?: string;
  createdAt: Date | { seconds: number; nanoseconds: number };
  updatedAt: Date | { seconds: number; nanoseconds: number };
}

export interface ExerciseReminderWithId extends ExerciseReminderDocument {
  id: string;
}

export interface UpsertExerciseReminderInput {
  patientId: string;
  assignmentId: string;
  exerciseId: string;
  exerciseName: string;
  kind?: 'exercise' | 'workout';
  startDate: string;
  time: string;
  repeatDaily?: boolean;
  enabled: boolean;
}
