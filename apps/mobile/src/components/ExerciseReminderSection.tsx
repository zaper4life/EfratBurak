import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import messaging from '@react-native-firebase/messaging';
import { roundReminderTime, toDateString } from '@efrat/utils';
import { registerFCMToken } from '@/lib/notifications';
import {
  useExerciseReminder,
  useUpsertExerciseReminder,
  useDeleteExerciseReminder,
} from '@/hooks/useReminders';
import { TimeWheelPicker } from '@/components/TimeWheelPicker';

function formatDisplayDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'short' });
}

function buildDateOptions(): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = [];
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const value = toDateString(d);
    const label = i === 0 ? 'היום' : i === 1 ? 'מחר' : formatDisplayDate(value);
    options.push({ value, label });
  }
  return options;
}

async function ensureNotificationPermission(): Promise<boolean> {
  try {
    const status = await messaging().requestPermission();
    return (
      status === messaging.AuthorizationStatus.AUTHORIZED ||
      status === messaging.AuthorizationStatus.PROVISIONAL
    );
  } catch {
    return false;
  }
}

interface Props {
  patientId: string;
  assignmentId: string;
  exerciseId: string;
  exerciseName: string;
  kind?: 'exercise' | 'workout';
  title?: string;
  deleteMessage?: string;
  hint?: string;
}

export function ExerciseReminderSection({
  patientId,
  assignmentId,
  exerciseId,
  exerciseName,
  kind = 'exercise',
  title = 'תזכורת לתרגיל',
  deleteMessage = 'להסיר את התזכורת לתרגיל זה?',
  hint = 'התראה תישלח לטלפון (דורש אישור התראות). המטפל רואה את התזכורת באתר.',
}: Props) {
  const { data: saved, isLoading } = useExerciseReminder(patientId, assignmentId);
  const { mutate: saveReminder, isPending: isSaving } = useUpsertExerciseReminder();
  const { mutate: deleteReminder, isPending: isDeleting } = useDeleteExerciseReminder();

  const dateOptions = useMemo(() => buildDateOptions(), []);
  const hasSavedReminder = Boolean(saved?.enabled && saved?.time);

  const [isCreating, setIsCreating] = useState(false);
  const [startDate, setStartDate] = useState(toDateString(new Date()));
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);

  useEffect(() => {
    if (!saved?.enabled) return;
    setStartDate(saved.startDate ?? toDateString(new Date()));
    const [h, m] = (saved.time ?? '09:00').split(':').map(Number);
    setHour(h);
    setMinute(Math.min(55, Math.round(m / 5) * 5));
    setIsCreating(false);
  }, [saved?.id, saved?.enabled, saved?.startDate, saved?.time]);

  async function handleSave() {
    const time = roundReminderTime(hour, minute);
    const granted = await ensureNotificationPermission();
    if (!granted) {
      Alert.alert(
        'הרשאת התראות',
        'כדי לקבל תזכורות, אפשר התראות בהגדרות המכשיר. התזכורת תישמר בכל מקרה.',
        [{ text: 'המשך', onPress: () => persistReminder(time) }]
      );
      return;
    }
    persistReminder(time);
  }

  async function persistReminder(time: string) {
    await registerFCMToken(patientId);
    saveReminder(
      {
        patientId,
        assignmentId,
        exerciseId,
        exerciseName,
        kind,
        startDate,
        time,
        repeatDaily: true,
        enabled: true,
      },
      {
        onSuccess: () => {
          setIsCreating(false);
          Alert.alert('נשמר', `${title} מ-${formatDisplayDate(startDate)} בשעה ${time}`);
        },
        onError: (err: unknown) => {
          const msg = err instanceof Error ? err.message : 'לא ניתן לשמור';
          Alert.alert('שגיאה', msg);
        },
      }
    );
  }

  function handleDelete() {
    Alert.alert('מחיקת תזכורת', deleteMessage, [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'מחק',
        style: 'destructive',
        onPress: () =>
          deleteReminder(
            { patientId, assignmentId },
            {
              onSuccess: () => {
                setIsCreating(false);
                setStartDate(toDateString(new Date()));
                setHour(9);
                setMinute(0);
              },
              onError: () => Alert.alert('שגיאה', 'לא ניתן למחוק'),
            }
          ),
      },
    ]);
  }

  if (isLoading) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color="#2563eb" />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>

      {isCreating && (
        <>
          <Text style={styles.label}>תאריך</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
            {dateOptions.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[styles.dateChip, startDate === opt.value && styles.dateChipActive]}
                onPress={() => setStartDate(opt.value)}
              >
                <Text style={[styles.dateChipText, startDate === opt.value && styles.dateChipTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.label}>שעה</Text>
          <TimeWheelPicker
            hour={hour}
            minute={minute}
            onHourChange={setHour}
            onMinuteChange={setMinute}
          />
        </>
      )}

      {hasSavedReminder && !isCreating && (
        <Text style={styles.savedTime}>
          {formatDisplayDate(saved!.startDate ?? toDateString(new Date()))} · {saved!.time}
        </Text>
      )}

      {!hasSavedReminder && (
        <TouchableOpacity
          style={[styles.primaryBtn, (isSaving || isDeleting) && styles.primaryBtnDisabled]}
          onPress={isCreating ? handleSave : () => setIsCreating(true)}
          disabled={isSaving || isDeleting}
        >
          {isSaving ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.primaryBtnText}>
              {isCreating ? 'שמור תזכורת' : 'צור תזכורת'}
            </Text>
          )}
        </TouchableOpacity>
      )}

      {hasSavedReminder && !isCreating && (
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={handleDelete}
          disabled={isDeleting}
        >
          {isDeleting ? (
            <ActivityIndicator color="#dc2626" size="small" />
          ) : (
            <Text style={styles.deleteBtnText}>מחק תזכורת</Text>
          )}
        </TouchableOpacity>
      )}

      <Text style={styles.hint}>
        {hint}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  title: { fontSize: 16, fontWeight: '600', color: '#111827', textAlign: 'right', marginBottom: 12 },
  label: { fontSize: 13, color: '#6b7280', textAlign: 'right', marginBottom: 8, marginTop: 4 },
  dateScroll: { marginBottom: 12 },
  dateChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#f3f4f6', marginLeft: 8,
  },
  dateChipActive: { backgroundColor: '#2563eb' },
  dateChipText: { fontSize: 13, color: '#374151' },
  dateChipTextActive: { color: '#fff', fontWeight: '600' },
  primaryBtn: {
    backgroundColor: '#2563eb', borderRadius: 12, paddingVertical: 14, alignItems: 'center',
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  savedTime: {
    fontSize: 15, fontWeight: '600', color: '#111827', textAlign: 'center',
    marginTop: 4, marginBottom: 10,
  },
  deleteBtn: {
    alignSelf: 'center',
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8,
    borderWidth: 1, borderColor: '#fecaca', backgroundColor: '#fef2f2',
    marginTop: 4,
  },
  deleteBtnText: { color: '#dc2626', fontSize: 13, fontWeight: '500' },
  hint: { fontSize: 11, color: '#9ca3af', textAlign: 'center', marginTop: 10, lineHeight: 16 },
});
