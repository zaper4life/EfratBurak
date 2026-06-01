import { useEffect } from 'react';
import {
  collection, addDoc, updateDoc, doc, query, where, orderBy, serverTimestamp, onSnapshot,
} from 'firebase/firestore';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { db } from '@/firebase';
import { COLLECTIONS } from '@efrat/utils';
import { useAuthStore } from '@/stores/authStore';
import type { MessageWithId } from '@efrat/types';

function mapMessageDoc(d: { id: string; data: () => unknown }): MessageWithId {
  return { id: d.id, ...(d.data() as Omit<MessageWithId, 'id'>) };
}

function sortBySentAtAsc(messages: MessageWithId[]): MessageWithId[] {
  return [...messages].sort((a, b) => {
    const ta = typeof a.sentAt === 'object' && a.sentAt && 'seconds' in a.sentAt ? a.sentAt.seconds : 0;
    const tb = typeof b.sentAt === 'object' && b.sentAt && 'seconds' in b.sentAt ? b.sentAt.seconds : 0;
    return ta - tb;
  });
}

function sortBySentAtDesc(messages: MessageWithId[]): MessageWithId[] {
  return [...messages].sort((a, b) => {
    const ta = typeof a.sentAt === 'object' && a.sentAt && 'seconds' in a.sentAt ? a.sentAt.seconds : 0;
    const tb = typeof b.sentAt === 'object' && b.sentAt && 'seconds' in b.sentAt ? b.sentAt.seconds : 0;
    return tb - ta;
  });
}

export function useConversation(patientId: string | undefined) {
  const qc = useQueryClient();
  const { user } = useAuthStore();

  useEffect(() => {
    if (!patientId || !user) return;
    const therapistId = user.uid;
    const cacheKey = ['messages', patientId] as const;

    let outbound: MessageWithId[] = [];
    let inbound: MessageWithId[] = [];

    const sync = () => {
      const byId = new Map<string, MessageWithId>();
      [...outbound, ...inbound].forEach((m) => byId.set(m.id, m));
      qc.setQueryData(cacheKey, sortBySentAtAsc([...byId.values()]));
    };

    const qOut = query(
      collection(db, COLLECTIONS.MESSAGES),
      where('senderId', '==', therapistId),
      where('receiverId', '==', patientId)
    );
    const qIn = query(
      collection(db, COLLECTIONS.MESSAGES),
      where('senderId', '==', patientId),
      where('receiverId', '==', therapistId)
    );

    const unsubOut = onSnapshot(
      qOut,
      (snap) => {
        outbound = snap.docs.map(mapMessageDoc);
        sync();
      },
      (err) => console.error('[Firestore messages-out]', err.code, err.message)
    );
    const unsubIn = onSnapshot(
      qIn,
      (snap) => {
        inbound = snap.docs.map(mapMessageDoc);
        sync();
      },
      (err) => console.error('[Firestore messages-in]', err.code, err.message)
    );

    return () => {
      unsubOut();
      unsubIn();
    };
  }, [patientId, user, qc]);

  return useQuery<MessageWithId[]>({
    queryKey: ['messages', patientId],
    queryFn: () => [],
    enabled: !!patientId && !!user,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });
}

export function useSendMessage() {
  const qc = useQueryClient();
  const { user } = useAuthStore();

  return useMutation({
    mutationFn: ({ receiverId, text }: { receiverId: string; text: string }) => {
      if (!user) throw new Error('Not authenticated');
      return addDoc(collection(db, COLLECTIONS.MESSAGES), {
        senderId: user.uid,
        receiverId,
        text,
        sentAt: serverTimestamp(),
        readAt: null,
        senderRole: 'admin',
      });
    },
    onMutate: async ({ receiverId, text }) => {
      if (!user) return;
      const key = ['messages', receiverId] as const;
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<MessageWithId[]>(key) ?? [];
      const optimistic: MessageWithId = {
        id: `optimistic_${Date.now()}`,
        senderId: user.uid,
        receiverId,
        text,
        sentAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 } as MessageWithId['sentAt'],
        readAt: null,
        senderRole: 'admin',
      };
      qc.setQueryData(key, sortBySentAtAsc([...previous, optimistic]));
      return { previous, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) qc.setQueryData(ctx.key, ctx.previous);
    },
  });
}

export function useMarkMessageRead() {
  return useMutation({
    mutationFn: (messageId: string) =>
      updateDoc(doc(db, COLLECTIONS.MESSAGES, messageId), { readAt: serverTimestamp() }),
  });
}

export function useAllConversations() {
  const qc = useQueryClient();
  const { user } = useAuthStore();

  useEffect(() => {
    if (!user) return;
    const therapistId = user.uid;

    let outbound: MessageWithId[] = [];
    let inbound: MessageWithId[] = [];

    const sync = () => {
      const byId = new Map<string, MessageWithId>();
      [...outbound, ...inbound].forEach((m) => byId.set(m.id, m));
      qc.setQueryData(['messages_all'], sortBySentAtDesc([...byId.values()]));
    };

    const unsubOut = onSnapshot(
      query(
        collection(db, COLLECTIONS.MESSAGES),
        where('senderId', '==', therapistId)
      ),
      (snap) => {
        outbound = snap.docs.map(mapMessageDoc);
        sync();
      },
      (err) => console.error('[Firestore messages-all-out]', err.code, err.message)
    );
    const unsubIn = onSnapshot(
      query(
        collection(db, COLLECTIONS.MESSAGES),
        where('receiverId', '==', therapistId)
      ),
      (snap) => {
        inbound = snap.docs.map(mapMessageDoc);
        sync();
      },
      (err) => console.error('[Firestore messages-all-in]', err.code, err.message)
    );

    return () => {
      unsubOut();
      unsubIn();
    };
  }, [user, qc]);

  return useQuery<MessageWithId[]>({
    queryKey: ['messages_all'],
    queryFn: () => [],
    enabled: !!user,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });
}
