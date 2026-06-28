export const COLLECTIONS = {
  USERS: 'users',
  PATIENTS: 'patients',
  EXERCISES: 'exercises',
  PROGRAMS: 'programs',
  ASSIGNMENTS: 'assignments',
  COMPLETIONS: 'completions',
  MESSAGES: 'messages',
  NOTIFICATIONS: 'notifications',
  REMINDERS: 'reminders',
} as const;

/** Minutes allowed when setting a daily exercise reminder (matches server cron). */
export const REMINDER_MINUTES = [0, 15, 30, 45] as const;

export const WORKOUT_REMINDER_ASSIGNMENT_ID = 'workout';
export const WORKOUT_REMINDER_EXERCISE_ID = 'workout';

export const EXERCISE_CATEGORIES = [
  'strength',
  'flexibility',
  'balance',
  'cardio',
  'rehabilitation',
  'posture',
  'breathing',
  'other',
] as const;

export const DIFFICULTY_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

export const BODY_AREAS = [
  'neck',
  'shoulders',
  'upperBack',
  'lowerBack',
  'chest',
  'core',
  'hips',
  'knees',
  'ankles',
  'legs',
  'arms',
  'fullBody',
  'other',
] as const;

export const DAYS_OF_WEEK = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;

export const ASSIGNMENT_DAYS = ['A', 'B', 'C', 'D', 'E'] as const;

export const ASSIGNMENT_TYPES = ['exercise', 'program', 'weekly', 'monthly'] as const;

export const FIREBASE_PROJECT_ID = 'efrat-6a482';
export const FIREBASE_STORAGE_BUCKET = 'efrat-6a482.firebasestorage.app';
export const FIREBASE_MESSAGING_SENDER_ID = '584044452927';
