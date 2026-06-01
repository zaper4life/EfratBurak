import messaging from '@react-native-firebase/messaging';
import firestore from '@react-native-firebase/firestore';
import { COLLECTIONS } from '@efrat/utils';

export async function registerFCMToken(uid: string): Promise<void> {
  try {
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    if (!enabled) return;

    const token = await messaging().getToken();
    if (token) {
      await firestore().collection(COLLECTIONS.USERS).doc(uid).update({ fcmToken: token });
    }

    // Refresh token
    messaging().onTokenRefresh(async (newToken) => {
      await firestore().collection(COLLECTIONS.USERS).doc(uid).update({ fcmToken: newToken });
    });
  } catch (err) {
    console.warn('FCM registration error:', err);
  }
}

export function setupBackgroundHandler() {
  messaging().setBackgroundMessageHandler(async (remoteMessage) => {
    console.log('Background FCM message:', remoteMessage);
    // System tray notification is shown automatically by react-native-firebase
  });
}
