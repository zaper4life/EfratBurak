import { useTranslation } from 'react-i18next';
import { Users, UserCheck, UserX, CheckCircle, TrendingUp } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { usePatients } from '@/hooks/usePatients';
import { useTodayCompletionCount, useWeekCompletionCount, useWeeklyChartData } from '@/hooks/useCompletions';
import { cn } from '@/lib/utils';

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  color: string;
}) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', color)}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { t } = useTranslation();
  const { data: patients = [] } = usePatients();
  const { data: todayCount = 0 } = useTodayCompletionCount();
  const { data: weekCount = 0 } = useWeekCompletionCount();
  const { data: chartData = [] } = useWeeklyChartData();

  const totalPatients = patients.length;
  const activePatients = patients.filter((p) => p.isActive).length;
  const inactivePatients = totalPatients - activePatients;

  const dayLabels: Record<string, string> = {
    '0': 'א', '1': 'ב', '2': 'ג', '3': 'ד', '4': 'ה', '5': 'ו', '6': 'ש',
  };

  const chartFormatted = chartData.map((d) => {
    const date = new Date(d.date + 'T00:00:00');
    return {
      day: date.toLocaleDateString('he-IL', { weekday: 'short' }),
      completed: d.completed,
    };
  });

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={Users} label={t('dashboard.totalPatients')} value={totalPatients} color="bg-blue-500" />
        <StatCard icon={UserCheck} label={t('dashboard.activePatients')} value={activePatients} color="bg-teal-500" />
        <StatCard icon={UserX} label={t('dashboard.inactivePatients')} value={inactivePatients} color="bg-gray-400" />
        <StatCard icon={CheckCircle} label={t('dashboard.completedToday')} value={todayCount} color="bg-green-500" />
        <StatCard icon={TrendingUp} label={t('dashboard.completedThisWeek')} value={weekCount} color="bg-purple-500" />
      </div>

      {/* Weekly chart */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-base font-semibold text-gray-900 mb-4">{t('dashboard.weeklyOverview')}</h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartFormatted} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="day" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
            <Tooltip formatter={(v) => [`${v} השלמות`, '']} />
            <Bar dataKey="completed" fill="#3b82f6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
