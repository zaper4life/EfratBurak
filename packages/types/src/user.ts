export type UserRole = 'admin' | 'patient';

export interface UserDocument {
  role: UserRole;
  email: string;
  displayName: string;
  fcmToken?: string;
  createdAt: Date | { seconds: number; nanoseconds: number };
}

export interface UserWithId extends UserDocument {
  id: string;
}
