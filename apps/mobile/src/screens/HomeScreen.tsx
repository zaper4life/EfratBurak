import React, { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import auth from '@react-native-firebase/auth';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import firestore from '@react-native-firebase/firestore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import { getAssignmentDayProgress, useMyAssignments } from '@/hooks/useAssignments';
import { useMarkAssignmentsComplete, useMyCompletions } from '@/hooks/useCompletions';
import {
  calculateStreak,
  COLLECTIONS,
  WORKOUT_REMINDER_ASSIGNMENT_ID,
  WORKOUT_REMINDER_EXERCISE_ID,
} from '@efrat/utils';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/AppNavigator';
import type { ExerciseWithId } from '@efrat/types';
import { queryClient } from '@/lib/queryClient';
import { SafeScreen } from '@/components/SafeScreen';
import { ExerciseMediaIcon } from '@/components/ExerciseMediaIcon';
import { ExerciseReminderSection } from '@/components/ExerciseReminderSection';
import { FitnessConfetti } from '@/components/FitnessConfetti';

type Nav = NativeStackNavigationProp<RootStackParamList>;

function Greeting({ onLogout }: { onLogout: () => void }) {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? t('home.goodMorning') : hour < 17 ? t('home.goodAfternoon') : t('home.goodEvening');
  const name = user?.displayName?.split(' ')[0] ?? '';
  return (
    <View style={styles.greetingCard}>
      <View style={styles.greetingRow}>
        <View style={styles.greetingTextBlock}>
          <Text style={styles.greetingText}>{greeting}{name ? `, ${name}` : ''} 👋</Text>
          <Text style={styles.greetingSubtitle}>כאן תמצא את תרגילי היום שלך</Text>
        </View>
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={onLogout}
          accessibilityLabel={t('auth.logout')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Icon name="logout" size={22} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function HomeScreen() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const navigation = useNavigation<Nav>();
  const { data: allAssignments = [] } = useMyAssignments(user?.uid);
  const { data: completions = [] } = useMyCompletions(user?.uid);
  const { mutate: markWorkoutComplete, isPending: isCompletingWorkout } = useMarkAssignmentsComplete(user?.uid);
  const qc = useQueryClient();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  function handleLogoutPress() {
    Alert.alert(t('auth.logout'), t('auth.logoutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('auth.logout'),
        style: 'destructive',
        onPress: async () => {
          setIsLoggingOut(true);
          try {
            await auth().signOut();
            queryClient.clear();
          } catch {
            Alert.alert('שגיאה', t('errors.unknownError'));
          } finally {
            setIsLoggingOut(false);
          }
        },
      },
    ]);
  }

  const {
    visibleAssignments: todayAssignments,
    completedAssignmentIds,
    currentDay: currentAssignmentDay,
  } = getAssignmentDayProgress(allAssignments, completions);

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

  const completedCount = todayAssignments.filter((a) => completedAssignmentIds.has(a.id)).length;
  const incompleteTodayAssignments = todayAssignments.filter((a) => a.exerciseId && !completedAssignmentIds.has(a.id));

  function triggerConfetti() {
    setConfettiKey((key) => key + 1);
  }

  function handleCompleteWorkout() {
    if (incompleteTodayAssignments.length === 0) return;

    Alert.alert('סיום אימון', 'לסמן את כל תרגילי היום כהושלמו?', [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'כן, סיימתי',
        onPress: () =>
          markWorkoutComplete(
            {
              assignments: incompleteTodayAssignments.map((assignment) => ({
                assignmentId: assignment.id,
                exerciseId: assignment.exerciseId!,
              })),
            },
            {
              onSuccess: triggerConfetti,
              onError: () => Alert.alert('שגיאה', t('errors.unknownError')),
            }
          ),
      },
    ]);
  }

  return (
    <SafeScreen>
      {isLoggingOut && (
        <View style={styles.logoutOverlay}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      )}
      <FlatList
        data={todayAssignments}
        keyExtractor={(a) => a.id}
        ListHeaderComponent={
          <View>
            <Greeting onLogout={handleLogoutPress} />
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
            {user?.uid && (
              <ExerciseReminderSection
                patientId={user.uid}
                assignmentId={WORKOUT_REMINDER_ASSIGNMENT_ID}
                exerciseId={WORKOUT_REMINDER_EXERCISE_ID}
                exerciseName="האימון היומי"
                kind="workout"
                title="תזכורת לאימון"
                deleteMessage="להסיר את התזכורת לאימון?"
                hint="התראה אחת לכל האימון. עדיין אפשר להשאיר תזכורת נפרדת לכל תרגיל במסך התרגיל."
              />
            )}
            {todayAssignments.length > 0 && (
              <TouchableOpacity
                style={[
                  styles.completeWorkoutBtn,
                  incompleteTodayAssignments.length === 0 && styles.completeWorkoutBtnDone,
                  isCompletingWorkout && styles.completeWorkoutBtnDisabled,
                ]}
                disabled={isCompletingWorkout || incompleteTodayAssignments.length === 0}
                onPress={handleCompleteWorkout}
              >
                {isCompletingWorkout ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Icon
                      name={incompleteTodayAssignments.length === 0 ? 'check-all' : 'weight-lifter'}
                      size={20}
                      color="#fff"
                    />
                    <Text style={styles.completeWorkoutBtnText}>
                      {incompleteTodayAssignments.length === 0 ? 'האימון הושלם' : 'סמן את כל האימון כהושלם'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
            <Text style={styles.sectionTitle}>
              {t('home.todayExercises')}{currentAssignmentDay ? ` · Day ${currentAssignmentDay}` : ''}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>{t('home.noExercisesToday')}</Text>
          </View>
        }
        renderItem={({ item: assignment }) => {
          const exercise = exerciseMap[assignment.exerciseId ?? ''];
          const isDone = completedAssignmentIds.has(assignment.id);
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
                <ExerciseMediaIcon exercise={exercise} isDone={isDone} />
              </View>
            </TouchableOpacity>
          );
        }}
        contentContainerStyle={styles.list}
      />
      <FitnessConfetti burstKey={confettiKey} />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32 },
  greetingCard: {
    backgroundColor: '#2563eb', borderRadius: 16, padding: 20, marginBottom: 16,
  },
  greetingRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  greetingTextBlock: { flex: 1 },
  greetingText: { fontSize: 20, fontWeight: '700', color: '#fff', textAlign: 'right' },
  greetingSubtitle: { fontSize: 13, color: '#bfdbfe', marginTop: 4, textAlign: 'right' },
  logoutBtn: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  logoutOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 14, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  statValue: { fontSize: 28, fontWeight: '700', color: '#111827' },
  statLabel: { fontSize: 12, color: '#6b7280', marginTop: 2, textAlign: 'center' },
  completeWorkoutBtn: {
    marginBottom: 18,
    borderRadius: 14,
    paddingVertical: 15,
    paddingHorizontal: 16,
    backgroundColor: '#16a34a',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#16a34a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
  },
  completeWorkoutBtnDone: { backgroundColor: '#22c55e' },
  completeWorkoutBtnDisabled: { opacity: 0.7 },
  completeWorkoutBtnText: { color: '#fff', fontWeight: '800', fontSize: 15, textAlign: 'center' },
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
  emptyContainer: { flex: 1, alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 14, color: '#9ca3af', textAlign: 'center' },
});
