import type { UserRole } from './user';

export interface MessageDocument {
  senderId: string;
  receiverId: string;
  text: string;
  sentAt: Date | { seconds: number; nanoseconds: number };
  readAt?: Date | { seconds: number; nanoseconds: number } | null;
  senderRole: UserRole;
}

export interface MessageWithId extends MessageDocument {
  id: string;
}

export interface SendMessageInput {
  receiverId: string;
  text: string;
}

export interface ConversationSummary {
  patientId: string;
  patientName: string;
  lastMessage: string;
  lastMessageAt: Date | { seconds: number; nanoseconds: number };
  unreadCount: number;
}
