export type NotificationType =
  | 'new_exercise'
  | 'exercise_reminder'
  | 'patient_exercise_reminder'
  | 'patient_workout_reminder'
  | 'new_message'
  | 'exercise_completed'
  | 'exercises_missed';

export interface NotificationDocument {
  recipientId: string;
  title: string;
  body: string;
  type: NotificationType;
  data?: Record<string, string>;
  isRead: boolean;
  createdAt: Date | { seconds: number; nanoseconds: number };
}

export interface NotificationWithId extends NotificationDocument {
  id: string;
}
