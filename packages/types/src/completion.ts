export interface CompletionDocument {
  patientId: string;
  assignmentId: string;
  exerciseId: string;
  completedAt: Date | { seconds: number; nanoseconds: number };
  date: string; // YYYY-MM-DD — for efficient date-range queries
}

export interface CompletionWithId extends CompletionDocument {
  id: string;
}

export interface CreateCompletionInput {
  patientId: string;
  assignmentId: string;
  exerciseId: string;
  date: string; // YYYY-MM-DD
}

export interface DailyCompletionSummary {
  date: string;
  completed: number;
  assigned: number;
}
