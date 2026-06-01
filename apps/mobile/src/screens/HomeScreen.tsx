import React from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import firestore from '@react-native-firebase/firestore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import { useTodayAssignments } from '@/hooks/useAssignments';
import { useMyCompletions, useWeeklyChartData } from '@/hooks/useCompletions';
import { calculateStreak, toDateString } from '@efrat/utils';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/AppNavigator';
import type { ExerciseWithId } from '@efrat/types';
import { COLLECTIONS } from '@efrat/utils';
import { SafeScreen } from '@/components/SafeScreen';

type Nav = NativeStackNavigationProp<RootStackParamList>;

function Greeting() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? t('home.goodMorning') : hour < 17 ? t('home.goodAfternoon') : t('home.goodEvening');
  const name = user?.displayName?.split(' ')[0] ?? '';
  return (
    <View style={styles.greetingCard}>
      <Text style={styles.greetingText}>{greeting}{name ? `, ${name}` : ''} 👋</Text>
      <Text style={styles.greetingSubtitle}>כאן תמצא את תרגילי היום שלך</Text>
    </View>
  );
}

export function HomeScreen() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const navigation = useNavigation<Nav>();
  const todayAssignments = useTodayAssignments(user?.uid);
  const { data: completions = [] } = useMyCompletions(user?.uid);
  const qc = useQueryClient();

  const today = toDateString(new Date());
  const completedToday = new Set(
    completions.filter((c) => c.date === today).map((c) => c.assignmentId)
  );

  const streak = calculateStreak(completions);

  // Fetch exercise names for today's assignments
  useQuery({
    queryKey: ['exercises_by_ids', todayAssignments.map((a) => a.exerciseId).join(',')],
    queryFn: async () => {
      const ids = todayAssignments.map((a) => a.exerciseId).filter(Boolean) as string[];
      const exercises: Record<string, ExerciseWithId> = {};
      await Promise.all(
        ids.map(async (id) => {
          const doc = await firestore().collection(COLLECTIONS.EXERCISES).doc(id).get();
          if (doc.exists) exercises[id] = { id: doc.id, ...(doc.data() as Omit<ExerciseWithId, 'id'>) };
        })
      );
      qc.setQueryData(['exercise_map'], exercises);
      return exercises;
    },
    enabled: todayAssignments.length > 0,
    staleTime: 1000 * 60 * 10,
  });

  const { data: exerciseMap = {} } = useQuery<Record<string, ExerciseWithId>>({
    queryKey: ['exercise_map'],
    queryFn: () => ({}),
    staleTime: Infinity,
  });

  const completedCount = todayAssignments.filter((a) => completedToday.has(a.id)).length;

  return (
    <SafeScreen>
      <FlatList
        data={todayAssignments}
        keyExtractor={(a) => a.id}
        ListHeaderComponent={
          <View>
            <Greeting />
            {/* Stats row */}
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{completedCount}/{todayAssignments.length}</Text>
                <Text style={styles.statLabel}>תרגילים היום</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{streak}</Text>
                <Text style={styles.statLabel}>{t('progress.streak')}</Text>
              </View>
            </View>
            <Text style={styles.sectionTitle}>{t('home.todayExercises')}</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>{t('home.noExercisesToday')}</Text>
          </View>
        }
        renderItem={({ item: assignment }) => {
          const exercise = exerciseMap[assignment.exerciseId ?? ''];
          const isDone = completedToday.has(assignment.id);
          return (
            <TouchableOpacity
              style={[styles.exerciseCard, isDone && styles.exerciseCardDone]}
              onPress={() => {
                if (assignment.exerciseId) {
                  navigation.navigate('ExerciseDetail', {
                    assignmentId: assignment.id,
                    exerciseId: assignment.exerciseId,
                  });
                }
              }}
            >
              <View style={styles.exerciseCardContent}>
                <View style={styles.exerciseInfo}>
                  <Text style={styles.exerciseName}>{exercise?.name ?? 'תרגיל'}</Text>
                  <Text style={styles.exerciseMeta}>
                    {assignment.customSets ?? exercise?.defaultSets ?? 3} סטים ×{' '}
                    {assignment.customReps ?? exercise?.defaultReps ?? 10} חזרות
                    {exercise?.category ? ` · ${exercise.category}` : ''}
                  </Text>
                </View>
                <View style={[styles.statusDot, isDone && styles.statusDotDone]}>
                  <Text style={styles.statusDotText}>{isDone ? '✓' : '→'}</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        contentContainerStyle={styles.list}
      />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32 },
  greetingCard: {
    backgroundColor: '#2563eb', borderRadius: 16, padding: 20, marginBottom: 16,
  },
  greetingText: { fontSize: 20, fontWeight: '700', color: '#fff', textAlign: 'right' },
  greetingSubtitle: { fontSize: 13, color: '#bfdbfe', marginTop: 4, textAlign: 'right' },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 14, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  statValue: { fontSize: 28, fontWeight: '700', color: '#111827' },
  statLabel: { fontSize: 12, color: '#6b7280', marginTop: 2, textAlign: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 12, textAlign: 'right' },
  exerciseCard: {
    backgroundColor: '#fff', borderRadius: 12, marginBottom: 10, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
    borderWidth: 1, borderColor: '#f3f4f6',
  },
  exerciseCardDone: { borderColor: '#bbf7d0', backgroundColor: '#f0fdf4' },
  exerciseCardContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  exerciseInfo: { flex: 1 },
  exerciseName: { fontSize: 15, fontWeight: '600', color: '#111827', textAlign: 'right' },
  exerciseMeta: { fontSize: 12, color: '#6b7280', marginTop: 3, textAlign: 'right' },
  statusDot: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: '#e5e7eb',
    alignItems: 'center', justifyContent: 'center', marginStart: 12,
  },
  statusDotDone: { backgroundColor: '#22c55e' },
  statusDotText: { fontSize: 16, color: '#fff' },
  emptyContainer: { flex: 1, alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 14, color: '#9ca3af', textAlign: 'center' },
});
