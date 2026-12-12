import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from './supabase';

// Show the banner and play the sound even while the app is open.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

/** Ask for permission, get this phone's push token and save it for the signed-in user. */
export async function registerPush(userId: string): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice) return null;

  if (Platform.OS === 'android') {
    // High importance = sound + heads-up banner. The server sends to this channel.
    await Notifications.setNotificationChannelAsync('requests', {
      name: 'طلبات المواد',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 300, 150, 300],
      lightColor: '#ff5c8a',
    });
  }

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return 'denied';

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
  await supabase.from('push_tokens').upsert({
    token, user_id: userId, platform: Platform.OS, updated_at: new Date().toISOString(),
  });
  return token;
}

export async function unregisterPush(token: string | null) {
  if (token && token !== 'denied') await supabase.from('push_tokens').delete().eq('token', token);
}
