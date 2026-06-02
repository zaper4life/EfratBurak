import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import auth from '@react-native-firebase/auth';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/stores/authStore';

export function ChangePasswordScreen({ navigation }: { navigation: any }) {
  const { t } = useTranslation();
  const { setIsFirstLogin } = useAuthStore();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleChange() {
    if (password.length < 8) {
      Alert.alert('שגיאה', 'הסיסמה חייבת להכיל לפחות 8 תווים');
      return;
    }
    if (password !== confirm) {
      Alert.alert('שגיאה', 'הסיסמאות אינן תואמות');
      return;
    }
    setLoading(true);
    try {
      await auth().currentUser?.updatePassword(password);
      setIsFirstLogin(false);
      Alert.alert('בוצע', 'הסיסמה שונתה בהצלחה', [
        { text: 'המשך', onPress: () => navigation.replace('Main') },
      ]);
    } catch (err) {
      Alert.alert('שגיאה', 'לא ניתן לשנות סיסמה. אנא נסה שנית.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>שינוי סיסמה</Text>
      <Text style={styles.subtitle}>אנא בחר סיסמה חדשה לכניסות הבאות</Text>
      <TextInput
        value={password}
        onChangeText={setPassword}
        placeholder={t('auth.newPassword')}
        secureTextEntry
        style={styles.input}
        textAlign="right"
      />
      <TextInput
        value={confirm}
        onChangeText={setConfirm}
        placeholder={t('auth.confirmPassword')}
        secureTextEntry
        style={styles.input}
        textAlign="right"
      />
      <TouchableOpacity style={styles.btn} onPress={handleChange} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>{t('common.save')}</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#fff', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '700', color: '#111827', textAlign: 'right', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#6b7280', textAlign: 'right', marginBottom: 24 },
  input: {
    borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, color: '#111827', backgroundColor: '#f9fafb', marginBottom: 12,
  },
  btn: { backgroundColor: '#2563eb', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
