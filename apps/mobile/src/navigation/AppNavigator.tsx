import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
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

function StartupScreen() {
  return (
    <View style={styles.startupContainer}>
      <ActivityIndicator size="large" color="#2563eb" />
      <Text style={styles.startupText}>טוען...</Text>
    </View>
  );
}

export function AppNavigator() {
  const { user, isLoading } = useAuthStore();

  if (isLoading) return <StartupScreen />;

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

const styles = StyleSheet.create({
  startupContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f9ff',
    gap: 12,
  },
  startupText: {
    color: '#374151',
    fontSize: 15,
    fontWeight: '500',
  },
});
