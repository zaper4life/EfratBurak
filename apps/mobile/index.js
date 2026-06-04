import messaging from '@react-native-firebase/messaging';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// Must be registered before the app component loads (RN Firebase requirement).
messaging().setBackgroundMessageHandler(async (remoteMessage) => {
  console.log('Background FCM message:', remoteMessage);
});

AppRegistry.registerComponent(appName, () => App);
