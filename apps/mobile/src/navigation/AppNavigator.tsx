import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '@/stores/authStore';
import { TabNavigator } from './TabNavigator';
import { LoginScreen } from '@/screens/LoginScreen';
import { ExerciseDetailScreen } from '@/screens/ExerciseDetailScreen';
import { MessageThreadScreen } from '@/screens/MessageThreadScreen';
import { ChangePasswordScreen } from '@/screens/ChangePasswordScreen';

export type RootStackParamList = {
  Login: undefined;
  Main: undefined;
  ExerciseDetail: { assignmentId: string; exerciseId: string };
  MessageThread: { therapistId: string };
  ChangePassword: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  const { user, isLoading } = useAuthStore();

  if (isLoading) return null;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : (
        <>
          <Stack.Screen name="Main" component={TabNavigator} />
          <Stack.Screen
            name="ExerciseDetail"
            component={ExerciseDetailScreen}
            options={{ headerShown: true, title: 'פרטי תרגיל' }}
          />
          <Stack.Screen
            name="MessageThread"
            component={MessageThreadScreen}
            options={{ headerShown: true, title: 'הודעות' }}
          />
          <Stack.Screen
            name="ChangePassword"
            component={ChangePasswordScreen}
            options={{ headerShown: true, title: 'שינוי סיסמה' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
