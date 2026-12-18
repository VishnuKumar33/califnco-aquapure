import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Califnco Alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#0284c7',
      });
    }

    if (!Device.isDevice) {
      return 'emulator-local-token';
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return null;
    }

    const tokenData = await Notifications.getExpoPushTokenAsync().catch(() => null);
    return tokenData?.data ?? 'local-push-enabled';
  } catch {
    return null;
  }
}

export async function triggerLocalPushNotification(title: string, body: string) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: null,
    });
  } catch {
    // Ignore in environments without notification permissions
  }
}

export async function sendOrderEmail(params: {
  toEmail: string;
  toName: string;
  subject: string;
  message: string;
}): Promise<boolean> {
  if (!params.toEmail) return false;

  // 1. Try Vercel Admin Nodemailer API route if configured
  const apiBase = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (apiBase) {
    try {
      const res = await fetch(`${apiBase.replace(/\/$/, '')}/api/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (res.ok) return true;
    } catch {
      // Fall through to EmailJS fallback
    }
  }

  // 2. Fallback to EmailJS if configured
  const serviceId = process.env.EXPO_PUBLIC_EMAILJS_SERVICE_ID;
  const templateId = process.env.EXPO_PUBLIC_EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.EXPO_PUBLIC_EMAILJS_PUBLIC_KEY;
  if (!serviceId || !templateId || !publicKey) return false;

  try {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: {
          to_email: params.toEmail,
          to_name: params.toName,
          subject: params.subject,
          message: params.message,
        },
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendOrderSms(phone: string, message: string): Promise<boolean> {
  const apiKey = process.env.EXPO_PUBLIC_TEXTBEE_API_KEY;
  const deviceId = process.env.EXPO_PUBLIC_TEXTBEE_DEVICE_ID;
  if (!apiKey || !deviceId || !phone) return false;

  try {
    const res = await fetch(
      `https://api.textbee.dev/api/v1/gateway/devices/${deviceId}/send-sms`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({ recipients: [phone], message }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}
