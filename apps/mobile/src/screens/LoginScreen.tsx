import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator,
  KeyboardAvoidingView, Platform, ScrollView, Alert,
} from 'react-native';
import auth from '@react-native-firebase/auth';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/stores/authStore';
import { registerFCMToken } from '@/lib/notifications';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { setIsFirstLogin } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password.trim()) return;
    setLoading(true);
    try {
      const cred = await auth().signInWithEmailAndPassword(email.trim(), password);
      const user = cred.user;

      // Force token refresh to get custom claims
      const token = await user.getIdTokenResult(true);
      const isPatient = token.claims['role'] === 'patient';

      if (!isPatient) {
        await auth().signOut();
        Alert.alert('שגיאה', 'חשבון זה אינו מורשה לגישה לאפליקציה זו.');
        return;
      }

      // Register FCM token
      await registerFCMToken(user.uid);

      // Check if first login (metadata)
      const creationTime = user.metadata.creationTime;
      const lastSignIn = user.metadata.lastSignInTime;
      if (creationTime === lastSignIn) {
        setIsFirstLogin(true);
        navigation.navigate('ChangePassword');
      }
    } catch (err: unknown) {
      const error = err as { code?: string };
      const msg = error.code === 'auth/invalid-credential'
        ? t('errors.loginFailed')
        : t('errors.unknownError');
      Alert.alert('שגיאת כניסה', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>♥</Text>
          </View>
          <Text style={styles.title}>{t('auth.welcomeBack')}</Text>
          <Text style={styles.subtitle}>{t('auth.loginSubtitle')}</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Text style={styles.label}>{t('auth.email')}</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="doctor@example.com"
            textAlign="left"
          />
          <Text style={[styles.label, { marginTop: 16 }]}>{t('auth.password')}</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            style={styles.input}
            secureTextEntry
            textAlign="left"
          />
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>{t('auth.loginButton')}</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f9ff' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logoContainer: { alignItems: 'center', marginBottom: 36 },
  logo: {
    width: 64, height: 64, borderRadius: 16,
    backgroundColor: '#2563eb', alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  logoText: { fontSize: 32, color: '#fff' },
  title: { fontSize: 24, fontWeight: '700', color: '#111827', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#6b7280', marginTop: 4, textAlign: 'center' },
  form: {
    backgroundColor: '#fff', borderRadius: 20, padding: 24,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
  },
  label: { fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6, textAlign: 'right' },
  input: {
    borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, color: '#111827', backgroundColor: '#f9fafb',
  },
  button: {
    marginTop: 24, backgroundColor: '#2563eb', borderRadius: 12,
    paddingVertical: 14, alignItems: 'center',
  },
  buttonDisabled: { backgroundColor: '#93c5fd' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
