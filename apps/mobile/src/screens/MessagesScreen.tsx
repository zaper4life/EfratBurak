import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/stores/authStore';
import { useMyMessages, useSendMessage, useMarkRead } from '@/hooks/useMessages';
import { usePatientProfile } from '@/hooks/usePatientProfile';
import type { MessageWithId } from '@efrat/types';
import { SafeScreen } from '@/components/SafeScreen';

function formatTime(ts: MessageWithId['sentAt']): string {
  if (!ts) return '';
  const d = 'seconds' in (ts as object) ? new Date((ts as { seconds: number }).seconds * 1000) : ts as Date;
  return (d as Date).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
}

export function MessagesScreen() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const { data: messages = [] } = useMyMessages(user?.uid);
  const { data: patient } = usePatientProfile(user?.uid);
  const { mutate: sendMessage, isPending } = useSendMessage(user?.uid);
  const { mutate: markRead } = useMarkRead();
  const [text, setText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const therapistId =
    patient?.createdBy ??
    messages.find((m) => m.senderRole === 'admin')?.senderId ??
    messages.find((m) => m.receiverId === user?.uid && m.senderId !== user?.uid)?.senderId ??
    null;

  useEffect(() => {
    messages.forEach((m) => {
      if (m.receiverId === user?.uid && !m.readAt) {
        markRead(m.id);
      }
    });
  }, [messages.length, user?.uid]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages.length]);

  function handleSend() {
    if (!therapistId || !text.trim()) return;
    const messageText = text.trim();
    sendMessage(
      { receiverId: therapistId, text: messageText },
      {
        onSuccess: () => {
          setText('');
          setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 150);
        },
        onError: (err) => {
          const msg = err instanceof Error ? err.message : 'לא ניתן לשלוח הודעה';
          Alert.alert('שגיאה', msg);
        },
      }
    );
  }

  if (!therapistId && messages.length === 0) {
    return (
      <SafeScreen>
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{t('messages.noMessages')}</Text>
          <Text style={styles.emptySubtext}>הודעות מהמטפל שלך יופיעו כאן</Text>
        </View>
      </SafeScreen>
    );
  }

  return (
    <SafeScreen edges={['top']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>שיחה עם המטפל</Text>
        </View>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <Text style={styles.emptyChat}>אין הודעות עדיין. שלח הודעה למטפל שלך.</Text>
          }
          renderItem={({ item: msg }) => {
            const isMe = msg.senderId === user?.uid;
            return (
              <View style={[styles.bubbleRow, isMe ? styles.bubbleRowMe : styles.bubbleRowThem]}>
                <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
                  <Text style={[styles.bubbleText, isMe ? styles.bubbleTextMe : styles.bubbleTextThem]}>
                    {msg.text}
                  </Text>
                  <Text style={[styles.bubbleTime, isMe ? styles.bubbleTimeMe : styles.bubbleTimeThem]}>
                    {formatTime(msg.sentAt)}
                    {isMe && msg.readAt ? ' · נקרא' : ''}
                  </Text>
                </View>
              </View>
            );
          }}
        />
        <View style={styles.inputRow}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={t('messages.placeholder')}
            style={styles.input}
            multiline
            maxLength={2000}
            textAlign="right"
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!text.trim() || !therapistId) && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!text.trim() || !therapistId || isPending}
          >
            {isPending ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.sendIcon}>↑</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    padding: 16, backgroundColor: '#fff', borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#111827', textAlign: 'right' },
  list: { padding: 16, paddingBottom: 8, flexGrow: 1 },
  emptyChat: { textAlign: 'center', color: '#9ca3af', fontSize: 14, paddingVertical: 24 },
  bubbleRow: { marginBottom: 8, maxWidth: '80%' },
  bubbleRowMe: { alignSelf: 'flex-start' },
  bubbleRowThem: { alignSelf: 'flex-end' },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleMe: { backgroundColor: '#2563eb', borderBottomStartRadius: 4 },
  bubbleThem: { backgroundColor: '#fff', borderBottomEndRadius: 4, borderWidth: 1, borderColor: '#f3f4f6' },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleTextMe: { color: '#fff' },
  bubbleTextThem: { color: '#111827' },
  bubbleTime: { fontSize: 10, marginTop: 4 },
  bubbleTimeMe: { color: '#bfdbfe', textAlign: 'left' },
  bubbleTimeThem: { color: '#9ca3af', textAlign: 'right' },
  inputRow: {
    flexDirection: 'row-reverse', gap: 8, padding: 12,
    backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#f3f4f6', alignItems: 'flex-end',
  },
  input: {
    flex: 1, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, maxHeight: 100, backgroundColor: '#f9fafb',
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#2563eb',
    alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: '#93c5fd' },
  sendIcon: { color: '#fff', fontSize: 20, fontWeight: '700' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#374151', textAlign: 'center' },
  emptySubtext: { fontSize: 13, color: '#9ca3af', marginTop: 8, textAlign: 'center' },
});
