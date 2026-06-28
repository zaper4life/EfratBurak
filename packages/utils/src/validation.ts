import { z } from 'zod';
import { BODY_AREAS, DIFFICULTY_LEVELS, EXERCISE_CATEGORIES } from './constants';

export const createPatientSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  injuryNotes: z.string().optional(),
});

export const updatePatientSchema = z.object({
  firstName: z.string().min(2).optional(),
  lastName: z.string().min(2).optional(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  injuryNotes: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const faqSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

export const createExerciseSchema = z.object({
  name: z.string().min(2, 'Exercise name must be at least 2 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  category: z.enum(EXERCISE_CATEGORIES),
  difficultyLevel: z.enum(DIFFICULTY_LEVELS),
  bodyAreas: z.array(z.enum(BODY_AREAS)).default([]),
  requiresEquipment: z.boolean().default(false),
  videoUrl: z.string().url().optional().or(z.literal('')),
  imageUrls: z.array(z.string().url()).default([]),
  muscleIllustrationUrl: z.string().url().optional().or(z.literal('')),
  audioUrl: z.string().url().optional().or(z.literal('')),
  instructions: z.array(z.string().min(1)).min(1, 'At least one instruction required'),
  commonMistakes: z.array(z.string()).default([]),
  faq: z.array(faqSchema).default([]),
  redFlags: z.array(z.string()).default([]),
  whenToStop: z.array(z.string()).default([]),
  painDiscomfortLevel: z.string().default('No pain expected'),
  safetyNotes: z.string().optional(),
  defaultSets: z.number().int().min(1).default(3),
  defaultReps: z.number().int().min(1).default(10),
  defaultDurationSeconds: z.number().int().min(0).default(0),
  defaultRestSeconds: z.number().int().min(0).default(60),
});

export const createAssignmentSchema = z.object({
  patientId: z.string().min(1),
  type: z.enum(['exercise', 'program', 'weekly', 'monthly']),
  exerciseId: z.string().optional(),
  programId: z.string().optional(),
  customSets: z.number().int().min(1).optional(),
  customReps: z.number().int().min(1).optional(),
  customDurationSeconds: z.number().int().min(0).optional(),
  customRestSeconds: z.number().int().min(0).optional(),
  therapistNotes: z.string().optional(),
  assignmentDay: z.enum(['A', 'B', 'C', 'D', 'E']).optional(),
  scheduledDays: z.array(
    z.enum(['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'])
  ).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const exerciseReminderTimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:mm');

export const upsertExerciseReminderSchema = z.object({
  patientId: z.string().min(1),
  assignmentId: z.string().min(1),
  exerciseId: z.string().min(1),
  exerciseName: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: exerciseReminderTimeSchema,
  repeatDaily: z.boolean().optional(),
  enabled: z.boolean(),
});

/** Rounds minutes to nearest 15 for server cron slots (00, 15, 30, 45). */
export function roundReminderTime(hour: number, minute: number): string {
  const total = hour * 60 + minute;
  const rounded = Math.round(total / 15) * 15;
  const h = Math.floor(rounded / 60) % 24;
  const m = rounded % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function reminderDocId(patientId: string, assignmentId: string): string {
  return `${patientId}_${assignmentId}`;
}

export const sendMessageSchema = z.object({
  receiverId: z.string().min(1),
  text: z.string().min(1, 'Message cannot be empty').max(2000, 'Message too long'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const changePasswordSchema = z
  .object({
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
export type CreateExerciseInput = z.infer<typeof createExerciseSchema>;
export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
