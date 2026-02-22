import { Platform } from 'react-native';

type NotificationsModule = typeof import('expo-notifications');

let configured = false;
let notificationsModule: NotificationsModule | null | undefined;

async function getNotificationsModule(): Promise<NotificationsModule | null> {
  if (notificationsModule !== undefined) {
    return notificationsModule;
  }

  try {
    notificationsModule = await import('expo-notifications');
    return notificationsModule;
  } catch {
    notificationsModule = null;
    return null;
  }
}

export async function configureNotifications(): Promise<void> {
  if (configured) {
    return;
  }

  const Notifications = await getNotificationsModule();
  if (!Notifications) {
    return;
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('inkly-reminders', {
      name: 'Inkly Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#1d4ed8',
    });
  }

  configured = true;
}

export async function ensureNotificationPermission(): Promise<boolean> {
  const Notifications = await getNotificationsModule();
  if (!Notifications) {
    return false;
  }

  await configureNotifications();

  let permissions = await Notifications.getPermissionsAsync();
  if (permissions.granted) {
    return true;
  }

  permissions = await Notifications.requestPermissionsAsync();
  return permissions.granted;
}

export async function scheduleNoteReminder(
  title: string,
  reminderAt: string
): Promise<string | null> {
  const Notifications = await getNotificationsModule();
  if (!Notifications) {
    return null;
  }

  const hasPermission = await ensureNotificationPermission();
  if (!hasPermission) {
    return null;
  }

  const triggerDate = new Date(reminderAt);
  if (!Number.isFinite(triggerDate.getTime()) || triggerDate.getTime() <= Date.now()) {
    return null;
  }

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Inkly Reminder',
      body: title,
      data: { source: 'note-reminder' },
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
      channelId: Platform.OS === 'android' ? 'inkly-reminders' : undefined,
    },
  });

  return identifier;
}

export async function cancelNoteReminder(identifier: string | null): Promise<void> {
  if (!identifier) {
    return;
  }

  const Notifications = await getNotificationsModule();
  if (!Notifications) {
    return;
  }

  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch {
    // Ignore cancellation errors if reminder was already delivered or removed.
  }
}
