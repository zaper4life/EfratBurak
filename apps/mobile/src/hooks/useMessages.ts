import { useEffect } from 'react';
import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { COLLECTIONS } from '@efrat/utils';
import type { MessageWithId } from '@efrat/types';
import { mapQuerySnapshot } from './firestoreSnapshot';

function toMessage(doc: FirebaseFirestoreTypes.QueryDocumentSnapshot): MessageWithId {
  return { id: doc.id, ...(doc.data() as Omit<MessageWithId, 'id'>) };
}

function sortBySentAt(messages: MessageWithId[]): MessageWithId[] {
  return [...messages].sort((a, b) => {
    const ta = typeof a.sentAt === 'object' && a.sentAt && 'seconds' in a.sentAt ? a.sentAt.seconds : 0;
    const tb = typeof b.sentAt === 'object' && b.sentAt && 'seconds' in b.sentAt ? b.sentAt.seconds : 0;
    return ta - tb;
  });
}

export function useMyMessages(uid: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!uid) return;

    let sent: MessageWithId[] = [];
    let received: MessageWithId[] = [];

    const sync = () => {
      const byId = new Map<string, MessageWithId>();
      [...sent, ...received].forEach((m) => byId.set(m.id, m));
      qc.setQueryData(['messages_all', uid], sortBySentAt([...byId.values()]));
    };

    // No orderBy — pending serverTimestamp() on new messages would hide them from the query.
    const unsubSent = firestore()
      .collection(COLLECTIONS.MESSAGES)
      .where('senderId', '==', uid)
      .onSnapshot((snap) => {
        const msgs = mapQuerySnapshot(snap, undefined, toMessage);
        if (msgs !== null) {
          sent = msgs;
          sync();
        }
      }, (error) => {
        mapQuerySnapshot(null, error, () => null);
      });

    const unsubReceived = firestore()
      .collection(COLLECTIONS.MESSAGES)
      .where('receiverId', '==', uid)
      .onSnapshot((snap) => {
        const msgs = mapQuerySnapshot(snap, undefined, toMessage);
        if (msgs !== null) {
          received = msgs;
          sync();
        }
      }, (error) => {
        mapQuerySnapshot(null, error, () => null);
      });

    return () => {
      unsubSent();
      unsubReceived();
    };
  }, [uid, qc]);

  return useQuery<MessageWithId[]>({
    queryKey: ['messages_all', uid],
    queryFn: () => [],
    enabled: !!uid,
    staleTime: Infinity,
  });
}

export function useSendMessage(uid: string | undefined) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ receiverId, text }: { receiverId: string; text: string }) => {
      if (!uid) throw new Error('Not authenticated');
      return firestore().collection(COLLECTIONS.MESSAGES).add({
        senderId: uid,
        receiverId,
        text,
        sentAt: firestore.FieldValue.serverTimestamp(),
        readAt: null,
        senderRole: 'patient',
      });
    },
    onSuccess: () => {
      if (uid) qc.invalidateQueries({ queryKey: ['messages_all', uid], refetchType: 'none' });
    },
  });
}

export function useMarkRead() {
  return useMutation({
    mutationFn: (messageId: string) =>
      firestore()
        .collection(COLLECTIONS.MESSAGES)
        .doc(messageId)
        .update({ readAt: firestore.FieldValue.serverTimestamp() }),
  });
}
