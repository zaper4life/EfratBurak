export type AssignmentType = 'exercise' | 'program' | 'weekly' | 'monthly';

export type DayOfWeek = 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';
export type AssignmentDay = 'A' | 'B' | 'C' | 'D' | 'E';

export interface AssignmentDocument {
  patientId: string;
  type: AssignmentType;
  exerciseId?: string;
  programId?: string;
  customSets?: number;
  customReps?: number;
  customDurationSeconds?: number;
  customRestSeconds?: number;
  therapistNotes?: string;
  assignmentDay?: AssignmentDay;
  scheduledDays?: DayOfWeek[];
  startDate: string; // YYYY-MM-DD
  endDate?: string;  // YYYY-MM-DD
  isActive: boolean;
  assignedBy: string; // therapist uid
  assignedAt: Date | { seconds: number; nanoseconds: number };
}

export interface AssignmentWithId extends AssignmentDocument {
  id: string;
}

export interface CreateAssignmentInput {
  patientId: string;
  type: AssignmentType;
  exerciseId?: string;
  programId?: string;
  customSets?: number;
  customReps?: number;
  customDurationSeconds?: number;
  customRestSeconds?: number;
  therapistNotes?: string;
  assignmentDay?: AssignmentDay;
  scheduledDays?: DayOfWeek[];
  startDate: string;
  endDate?: string;
}
