export interface PatientDocument {
  firstName: string;
  lastName: string;
  dateOfBirth: string; // ISO date string YYYY-MM-DD
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  injuryNotes?: string;
  isActive: boolean;
  createdAt: Date | { seconds: number; nanoseconds: number };
  lastActivityAt?: Date | { seconds: number; nanoseconds: number };
  createdBy: string; // therapist uid
}

export interface PatientWithId extends PatientDocument {
  id: string; // same as Firebase Auth uid
}

export interface CreatePatientInput {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  injuryNotes?: string;
}

export interface UpdatePatientInput {
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  phone?: string;
  address?: string;
  city?: string;
  injuryNotes?: string;
  isActive?: boolean;
}
