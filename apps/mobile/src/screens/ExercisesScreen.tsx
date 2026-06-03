import React, { useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import firestore from '@react-native-firebase/firestore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import { getAssignmentDay, getAssignmentDayProgress, useMyAssignments } from '@/hooks/useAssignments';
import { useMyCompletions } from '@/hooks/useCompletions';
import { COLLECTIONS } from '@efrat/utils';
import type { ExerciseWithId } from '@efrat/types';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/AppNavigator';
import { SafeScreen } from '@/components/SafeScreen';
import { ExerciseMediaIcon } from '@/components/ExerciseMediaIcon';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ExercisesScreen() {
  const { user } = useAuthStore();
  const navigation = useNavigation<Nav>();
  const { data: assignments = [], isLoading } = useMyAssignments(user?.uid);
  const { data: completions = [] } = useMyCompletions(user?.uid);
  const qc = useQueryClient();

  const {
    completedAssignmentIds,
    currentDay: currentAssignmentDay,
  } = getAssignmentDayProgress(assignments, completions);

  const exerciseIds = [...new Set(assignments.map((a) => a.exerciseId).filter(Boolean))] as string[];

  useEffect(() => {
    if (exerciseIds.length === 0) return;
    Promise.all(
      exerciseIds.map((id) =>
        firestore().collection(COLLECTIONS.EXERCISES).doc(id).get()
      )
    ).then((docs) => {
      const map: Record<string, ExerciseWithId> = {};
      docs.forEach((doc) => {
        if (doc.exists) map[doc.id] = { id: doc.id, ...(doc.data() as Omit<ExerciseWithId, 'id'>) };
      });
      qc.setQueryData(['exercise_map_all'], map);
    });
  }, [exerciseIds.join(',')]);

  const { data: exerciseMap = {} } = useQuery<Record<string, ExerciseWithId>>({
    queryKey: ['exercise_map_all'],
    queryFn: () => ({}),
    staleTime: Infinity,
  });

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#2563eb" />
      </View>
    );
  }

  return (
    <SafeScreen>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>כל התרגילים שלי</Text>
        <Text style={styles.headerSub}>
          {assignments.length} תרגילים מוקצים{currentAssignmentDay ? ` · עכשיו Day ${currentAssignmentDay}` : ''}
        </Text>
      </View>
      <FlatList
        data={assignments}
        keyExtractor={(a) => a.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>אין תרגילים מוקצים עדיין</Text>
          </View>
        }
        renderItem={({ item: assignment }) => {
          const exercise = exerciseMap[assignment.exerciseId ?? ''];
          const isDone = completedAssignmentIds.has(assignment.id);
          const assignmentDay = getAssignmentDay(assignment);
          return (
            <TouchableOpacity
              style={[styles.card, isDone && styles.cardDone]}
              onPress={() => {
                if (assignment.exerciseId) {
                  navigation.navigate('ExerciseDetail', {
                    assignmentId: assignment.id,
                    exerciseId: assignment.exerciseId,
                  });
                }
              }}
            >
              <View style={styles.cardLeft}>
                <ExerciseMediaIcon exercise={exercise} isDone={isDone} size={40} />
              </View>
              <View style={styles.cardBody}>
                <View style={styles.titleRow}>
                  <Text style={styles.dayBadge} dir="ltr">Day {assignmentDay}</Text>
                  <Text style={styles.cardTitle}>{exercise?.name ?? 'תרגיל'}</Text>
                </View>
                <Text style={styles.cardMeta}>
                  {assignment.customSets ?? exercise?.defaultSets} × {assignment.customReps ?? exercise?.defaultReps}
                  {exercise?.category ? ` · ${exercise.category}` : ''}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { padding: 20, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#111827', textAlign: 'right' },
  headerSub: { fontSize: 13, color: '#6b7280', marginTop: 2, textAlign: 'right' },
  list: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: '#fff', borderRadius: 12, marginBottom: 10, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  cardDone: { borderWidth: 1, borderColor: '#bbf7d0', backgroundColor: '#f0fdf4' },
  cardLeft: { justifyContent: 'center' },
  cardBody: { flex: 1 },
  titleRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  dayBadge: {
    paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10,
    backgroundColor: '#eff6ff', color: '#1d4ed8', fontSize: 11, fontWeight: '700',
  },
  cardTitle: { flex: 1, fontSize: 15, fontWeight: '600', color: '#111827', textAlign: 'right' },
  cardMeta: { fontSize: 12, color: '#6b7280', marginTop: 3, textAlign: 'right' },
  empty: { flex: 1, alignItems: 'center', paddingVertical: 60 },
  emptyText: { color: '#9ca3af', fontSize: 14 },
});
