import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator,
  Alert, Image,
} from 'react-native';
import Video from 'react-native-video';
import firestore from '@react-native-firebase/firestore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import { getAssignmentDayProgress, useMyAssignments } from '@/hooks/useAssignments';
import { useMarkComplete, useMyCompletions } from '@/hooks/useCompletions';
import { COLLECTIONS } from '@efrat/utils';
import { ExerciseReminderSection } from '@/components/ExerciseReminderSection';
import { FitnessConfetti } from '@/components/FitnessConfetti';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/AppNavigator';
import type { ExerciseWithId } from '@efrat/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ExerciseDetail'>;

function ExerciseMediaBanner({ exercise }: { exercise: ExerciseWithId }) {
  const images = exercise.imageUrls ?? [];

  if (exercise.videoUrl) {
    return (
      <View style={styles.mediaBanner}>
        <Video
          source={{ uri: exercise.videoUrl }}
          style={styles.bannerVideo}
          resizeMode="contain"
          controls
          paused={false}
          repeat={false}
        />
      </View>
    );
  }

  if (images.length > 0) {
    return (
      <View style={styles.mediaBanner}>
        <Image source={{ uri: images[0] }} style={styles.bannerImage} resizeMode="cover" />
      </View>
    );
  }

  return (
    <View style={[styles.mediaBanner, styles.bannerPlaceholder]}>
      <Text style={styles.bannerPlaceholderText}>{exercise.name.charAt(0)}</Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <TouchableOpacity style={styles.faqItem} onPress={() => setOpen(!open)} activeOpacity={0.7}>
      <View style={styles.faqHeader}>
        <Text style={styles.faqQ}>{question}</Text>
        <Text style={styles.faqChevron}>{open ? '▲' : '▼'}</Text>
      </View>
      {open && <Text style={styles.faqA}>{answer}</Text>}
    </TouchableOpacity>
  );
}

export function ExerciseDetailScreen({ route }: Props) {
  const { assignmentId, exerciseId } = route.params;
  const { user } = useAuthStore();
  const qc = useQueryClient();

  const { data: exercise, isLoading } = useQuery<ExerciseWithId | null>({
    queryKey: ['exercise', exerciseId],
    queryFn: async () => {
      const doc = await firestore().collection(COLLECTIONS.EXERCISES).doc(exerciseId).get();
      // RNFirebase exposes `exists` as a property (getter), not a method.
      if (!doc.exists) return null;
      return { id: doc.id, ...(doc.data() as Omit<ExerciseWithId, 'id'>) };
    },
    staleTime: 1000 * 60 * 10,
  });

  const { data: completions = [] } = useMyCompletions(user?.uid);
  const { data: assignments = [] } = useMyAssignments(user?.uid);
  const { mutate: markComplete, isPending: isCompleting } = useMarkComplete(user?.uid);
  const [confettiKey, setConfettiKey] = useState(0);

  const { completedAssignmentIds } = getAssignmentDayProgress(assignments, completions);
  const isCompleted = completedAssignmentIds.has(assignmentId);
  const assignment = assignments.find((item) => item.id === assignmentId);

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#2563eb" size="large" />
      </View>
    );
  }

  if (!exercise) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>תרגיל לא נמצא</Text>
      </View>
    );
  }

  const effectiveSets = assignment?.customSets ?? exercise.defaultSets;
  const effectiveReps = assignment?.customReps ?? exercise.defaultReps;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <ExerciseMediaBanner exercise={exercise} />

        <View style={styles.content}>
          {/* Name + category */}
          <Text style={styles.exerciseName}>{exercise.name}</Text>
          <View style={styles.badges}>
            <View style={styles.badge}><Text style={styles.badgeText}>{exercise.category}</Text></View>
            <View style={[styles.badge, styles.badgeSecondary]}><Text style={styles.badgeText}>{exercise.difficultyLevel}</Text></View>
          </View>

          {/* Sets / Reps */}
          <View style={styles.configRow}>
            {[
              { label: 'סטים', value: effectiveSets },
              { label: 'חזרות', value: effectiveReps },
              ...(exercise.defaultDurationSeconds > 0 ? [{ label: 'שניות', value: exercise.defaultDurationSeconds }] : []),
              { label: 'מנוחה', value: `${exercise.defaultRestSeconds}″` },
            ].map((item) => (
              <View key={item.label} style={styles.configItem}>
                <Text style={styles.configValue}>{item.value}</Text>
                <Text style={styles.configLabel}>{item.label}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.description}>{exercise.description}</Text>

          {/* Instructions */}
          {exercise.instructions.length > 0 && (
            <Section title="הוראות שלב אחר שלב">
              {exercise.instructions.map((step, i) => (
                <View key={i} style={styles.step}>
                  <View style={styles.stepNum}><Text style={styles.stepNumText}>{i + 1}</Text></View>
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))}
            </Section>
          )}

          {/* Common Mistakes */}
          {exercise.commonMistakes.length > 0 && (
            <Section title="טעויות נפוצות">
              {exercise.commonMistakes.map((m, i) => (
                <Text key={i} style={styles.listItem}>⚠️ {m}</Text>
              ))}
            </Section>
          )}

          {/* Safety */}
          {(exercise.redFlags.length > 0 || exercise.whenToStop.length > 0) && (
            <Section title="בטיחות">
              {exercise.redFlags.map((f, i) => (
                <Text key={i} style={styles.redFlag}>🚩 {f}</Text>
              ))}
              {exercise.whenToStop.map((w, i) => (
                <Text key={i} style={styles.listItem}>⛔ {w}</Text>
              ))}
              {exercise.painDiscomfortLevel && (
                <Text style={styles.listItem}>💬 {exercise.painDiscomfortLevel}</Text>
              )}
            </Section>
          )}

          {user?.uid && (
            <ExerciseReminderSection
              patientId={user.uid}
              assignmentId={assignmentId}
              exerciseId={exerciseId}
              exerciseName={exercise.name}
            />
          )}

          {/* FAQ */}
          {exercise.faq.length > 0 && (
            <Section title="שאלות ותשובות">
              {exercise.faq.map((f, i) => (
                <FAQItem key={i} question={f.question} answer={f.answer} />
              ))}
            </Section>
          )}
        </View>
      </ScrollView>

      {/* Complete button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.completeBtn, isCompleted && styles.completeBtnDone]}
          disabled={isCompleted || isCompleting}
          onPress={() => {
            markComplete(
              { assignmentId, exerciseId },
              {
                onSuccess: () => setConfettiKey((key) => key + 1),
                onError: (err: unknown) => {
                  const message = err instanceof Error ? err.message : 'לא ניתן לסמן כהושלם';
                  Alert.alert('שגיאה', message);
                },
              }
            );
          }}
        >
          {isCompleting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.completeBtnText}>
              {isCompleted ? '✓ הושלם' : 'סמן כהושלם'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
      <FitnessConfetti burstKey={confettiKey} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: '#ef4444', fontSize: 15 },
  scroll: { paddingBottom: 100 },
  mediaBanner: { height: 220, backgroundColor: '#000', overflow: 'hidden' },
  bannerVideo: { width: '100%', height: '100%' },
  bannerImage: { width: '100%', height: '100%' },
  bannerPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#eff6ff' },
  bannerPlaceholderText: { fontSize: 80, fontWeight: '700', color: '#bfdbfe' },
  content: { padding: 20 },
  exerciseName: { fontSize: 24, fontWeight: '700', color: '#111827', textAlign: 'right', marginBottom: 10 },
  badges: { flexDirection: 'row', gap: 8, marginBottom: 16, justifyContent: 'flex-end' },
  badge: { backgroundColor: '#dbeafe', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeSecondary: { backgroundColor: '#d1fae5' },
  badgeText: { fontSize: 12, fontWeight: '500', color: '#1e40af' },
  configRow: {
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 16,
    marginBottom: 16, justifyContent: 'space-around',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  configItem: { alignItems: 'center' },
  configValue: { fontSize: 22, fontWeight: '700', color: '#2563eb' },
  configLabel: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  description: { fontSize: 14, color: '#374151', lineHeight: 22, textAlign: 'right', marginBottom: 20 },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#111827', textAlign: 'right', marginBottom: 10 },
  step: { flexDirection: 'row-reverse', gap: 10, marginBottom: 10, alignItems: 'flex-start' },
  stepNum: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: '#2563eb',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  stepNumText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  stepText: { flex: 1, fontSize: 14, color: '#374151', lineHeight: 20, textAlign: 'right' },
  listItem: { fontSize: 14, color: '#374151', marginBottom: 6, textAlign: 'right' },
  redFlag: { fontSize: 14, color: '#dc2626', marginBottom: 6, textAlign: 'right' },
  faqItem: { backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 8 },
  faqHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  faqQ: { fontSize: 14, fontWeight: '500', color: '#111827', flex: 1, textAlign: 'right' },
  faqChevron: { fontSize: 12, color: '#6b7280', marginStart: 8 },
  faqA: { fontSize: 14, color: '#6b7280', marginTop: 8, textAlign: 'right', lineHeight: 20 },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#fff', padding: 16, paddingBottom: 24,
    borderTopWidth: 1, borderTopColor: '#f3f4f6',
  },
  completeBtn: {
    backgroundColor: '#2563eb', borderRadius: 14, paddingVertical: 16,
    alignItems: 'center',
  },
  completeBtnDone: { backgroundColor: '#22c55e' },
  completeBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
