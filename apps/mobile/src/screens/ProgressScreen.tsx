import React from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/stores/authStore';
import { useMyCompletions, useWeeklyChartData } from '@/hooks/useCompletions';
import { useMyAssignments } from '@/hooks/useAssignments';
import { calculateStreak, getLast7Days, toDateString } from '@efrat/utils';
import { SafeScreen } from '@/components/SafeScreen';

function ProgressBar({ value, max, color = '#2563eb' }: { value: number; max: number; color?: string }) {
  const pct = max === 0 ? 0 : Math.min(100, (value / max) * 100);
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${pct}%` as unknown as number, backgroundColor: color }]} />
    </View>
  );
}

function WeekChart({ data }: { data: { date: string; completed: number }[] }) {
  const maxVal = Math.max(...data.map((d) => d.completed), 1);
  const days = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

  return (
    <View style={styles.chart}>
      {data.map((d, i) => {
        const pct = d.completed / maxVal;
        const dayDate = new Date(d.date + 'T00:00:00');
        const dayIdx = dayDate.getDay();
        return (
          <View key={d.date} style={styles.chartBar}>
            <Text style={styles.chartValue}>{d.completed > 0 ? d.completed : ''}</Text>
            <View style={styles.chartTrack}>
              <View style={[styles.chartFill, { height: `${Math.max(pct * 100, d.completed > 0 ? 5 : 0)}%` as unknown as number }]} />
            </View>
            <Text style={styles.chartDay}>{days[dayIdx]}</Text>
          </View>
        );
      })}
    </View>
  );
}

export function ProgressScreen() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const { data: completions = [], isLoading } = useMyCompletions(user?.uid);
  const { data: assignments = [] } = useMyAssignments(user?.uid);
  const chartData = useWeeklyChartData(user?.uid);

  const streak = calculateStreak(completions);
  const today = toDateString(new Date());
  const last7 = new Set(getLast7Days());
  const completedToday = completions.filter((c) => c.date === today).length;
  const totalThisWeek = completions.filter((c) => last7.has(c.date)).length;
  const completionRate = assignments.length === 0 ? 0 : Math.round((totalThisWeek / (assignments.length * 7)) * 100);

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#2563eb" />
      </View>
    );
  }

  return (
    <SafeScreen>
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.scroll}>
      <Text style={styles.pageTitle}>{t('progress.title')}</Text>

      {/* Stats grid */}
      <View style={styles.statsGrid}>
        {[
          { label: 'הושלמו השבוע', value: totalThisWeek, color: '#2563eb' },
          { label: 'הושלמו היום', value: completedToday, color: '#0d9488' },
          { label: t('progress.streak'), value: `${streak}`, color: '#7c3aed' },
          { label: 'אחוז השלמה', value: `${completionRate}%`, color: '#d97706' },
        ].map((s) => (
          <View key={s.label} style={styles.statCard}>
            <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Weekly chart */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>השלמות השבוע</Text>
        {chartData.every((d) => d.completed === 0) ? (
          <Text style={styles.emptyText}>{t('progress.noProgress')}</Text>
        ) : (
          <WeekChart data={chartData} />
        )}
      </View>

      {/* Completion rate */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t('progress.completionRate')}</Text>
        <View style={styles.rateRow}>
          <Text style={styles.rateValue}>{completionRate}%</Text>
          <ProgressBar value={completionRate} max={100} />
        </View>
        <Text style={styles.rateNote}>{totalThisWeek} מתוך {assignments.length * 7} שיעורים אפשריים השבוע</Text>
      </View>
    </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pageTitle: { fontSize: 22, fontWeight: '700', color: '#111827', textAlign: 'right', marginBottom: 16 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  statCard: {
    flex: 1, minWidth: '45%', backgroundColor: '#fff', borderRadius: 12, padding: 16, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  statValue: { fontSize: 28, fontWeight: '800' },
  statLabel: { fontSize: 12, color: '#6b7280', marginTop: 4, textAlign: 'center' },
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#111827', textAlign: 'right', marginBottom: 12 },
  chart: { flexDirection: 'row', justifyContent: 'space-between', height: 100, alignItems: 'flex-end', gap: 6 },
  chartBar: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  chartValue: { fontSize: 10, color: '#6b7280', marginBottom: 2 },
  chartTrack: { width: '100%', flex: 1, backgroundColor: '#f3f4f6', borderRadius: 6, overflow: 'hidden', justifyContent: 'flex-end' },
  chartFill: { width: '100%', backgroundColor: '#2563eb', borderRadius: 6 },
  chartDay: { fontSize: 11, color: '#6b7280', marginTop: 4 },
  emptyText: { color: '#9ca3af', fontSize: 13, textAlign: 'center', paddingVertical: 16 },
  rateRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  rateValue: { fontSize: 22, fontWeight: '700', color: '#2563eb', width: 54, textAlign: 'center' },
  progressTrack: { flex: 1, height: 10, backgroundColor: '#e5e7eb', borderRadius: 5, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5 },
  rateNote: { fontSize: 12, color: '#9ca3af', textAlign: 'right', marginTop: 8 },
});
