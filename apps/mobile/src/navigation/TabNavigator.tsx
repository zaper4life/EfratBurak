import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { HomeScreen } from '@/screens/HomeScreen';
import { ExercisesScreen } from '@/screens/ExercisesScreen';
import { ProgressScreen } from '@/screens/ProgressScreen';
import { MessagesScreen } from '@/screens/MessagesScreen';

const Tab = createBottomTabNavigator();

export function TabNavigator() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const tabBarBottom = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: {
          borderTopColor: '#f3f4f6',
          paddingBottom: tabBarBottom,
          height: 50 + tabBarBottom,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, string> = {
            Home: 'home-outline',
            Exercises: 'dumbbell',
            Progress: 'chart-bar',
            Messages: 'message-outline',
          };
          return <Icon name={icons[route.name] ?? 'circle'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('nav.home') }} />
      <Tab.Screen name="Exercises" component={ExercisesScreen} options={{ title: t('nav.exercises') }} />
      <Tab.Screen name="Progress" component={ProgressScreen} options={{ title: t('nav.progress') }} />
      <Tab.Screen name="Messages" component={MessagesScreen} options={{ title: t('nav.messages') }} />
    </Tab.Navigator>
  );
}
