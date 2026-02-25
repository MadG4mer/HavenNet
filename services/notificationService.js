import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import ApiService from './api';

// Conditionally import Firebase (only available in development builds)
// Conditionally import Firebase (only available in development builds)
let messaging = null;
let AuthorizationStatus = null;

// try {
//   const messagingModule = require('@react-native-firebase/messaging');
//   messaging = messagingModule.default;
//   AuthorizationStatus = messagingModule.AuthorizationStatus;
// } catch (error) {
//   console.log('Firebase not available (running in Expo Go). Using Expo notifications only.');
// }

// Firebase utility functions (only if Firebase is available)
const requestUserPermission = async () => {
  if (!messaging) return false;

  try {
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === AuthorizationStatus.AUTHORIZED ||
      authStatus === AuthorizationStatus.PROVISIONAL;
    return enabled;
  } catch (error) {
    console.log('Firebase permission request failed:', error);
    return false;
  }
};

const getFCMToken = async () => {
  if (!messaging) return null;

  try {
    const fcmToken = await messaging().getToken();
    return fcmToken;
  } catch (error) {
    console.log('Error getting FCM token:', error);
    return null;
  }
};

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

class NotificationService {
  constructor() {
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return;

    try {
      // Request permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('Failed to get push notification permissions!');
        return false;
      }

      // Try Firebase first (only available in development builds), fallback to Expo
      if (Device.isDevice) {
        let tokenObtained = false;

        // Try Firebase FCM token first
        if (messaging) {
          try {
            const firebasePermissionGranted = await requestUserPermission();
            if (firebasePermissionGranted) {
              const fcmToken = await getFCMToken();
              if (fcmToken) {
                console.log('FCM token obtained:', fcmToken);

                // Register FCM token with backend
                try {
                  await ApiService.registerDeviceToken(fcmToken, 'android');
                  console.log('FCM token registered successfully');
                  tokenObtained = true;
                } catch (error) {
                  console.error('Failed to register FCM token:', error);
                }
              }
            }
          } catch (firebaseError) {
            console.log('Firebase not available or failed:', firebaseError.message);
          }
        }

        // Fallback to Expo push token if Firebase didn't work
        if (!tokenObtained) {
          try {
            const expoToken = await Notifications.getExpoPushTokenAsync({
              projectId: Constants.expoConfig?.extra?.eas?.projectId,
            });

            console.log('Expo push token (fallback):', expoToken.data);

            // Register Expo token with backend
            try {
              await ApiService.registerDeviceToken(expoToken.data, 'android');
              console.log('Expo token registered successfully');
              tokenObtained = true;
            } catch (error) {
              console.error('Failed to register Expo token:', error);
            }
          } catch (expoError) {
            console.warn('Could not get Expo push token:', expoError.message);
            console.log('Push notifications require a development build. Run: eas build --platform android --profile development');
          }
        }

        if (!tokenObtained) {
          console.warn('No push notification token could be obtained');
        }
      } else {
        console.log('Must use physical device for push notifications');
      }

      // Set up notification listeners
      this.setupNotificationListeners();

      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Failed to initialize notifications:', error);
      return false;
    }
  }

  setupNotificationListeners() {
    // Handle notification received while app is foregrounded (Expo)
    const notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
    });

    // Handle notification response (when user taps notification) (Expo)
    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification response:', response);
      this.handleNotificationResponse(response.notification.request.content.data);
    });

    // Initialize Firebase listener variables
    let foregroundMessageListener = null;
    let notificationOpenedListener = null;

    // Firebase message handlers (only if Firebase is available)
    if (messaging) {
      try {
        // Handle FCM messages when app is in foreground
        foregroundMessageListener = messaging().onMessage(async remoteMessage => {
          console.log('FCM message received in foreground:', remoteMessage);

          // Show local notification using Expo
          await this.sendLocalNotification(
            remoteMessage.notification?.title || 'New Message',
            remoteMessage.notification?.body || 'You have a new notification',
            remoteMessage.data || {}
          );
        });

        // Handle notification opened from background/quit state
        notificationOpenedListener = messaging().onNotificationOpenedApp(remoteMessage => {
          console.log('Notification opened from background:', remoteMessage);
          this.handleNotificationResponse(remoteMessage.data);
        });

        // Set up background message handler
        messaging().setBackgroundMessageHandler(async remoteMessage => {
          console.log('Message handled in the background!', remoteMessage);
        });

        console.log('Firebase listeners set up successfully');
      } catch (firebaseError) {
        console.log('Firebase listeners setup failed:', firebaseError.message);
        foregroundMessageListener = null;
        notificationOpenedListener = null;
      }
    } else {
      console.log('Firebase not available - using Expo notifications only');
    }

    // Store listeners for cleanup
    this.notificationListener = notificationListener;
    this.responseListener = responseListener;
    this.foregroundMessageListener = foregroundMessageListener;
    this.notificationOpenedListener = notificationOpenedListener;
  }

  handleNotificationResponse(data) {
    if (!data) return;

    const { type, requestId, chatId } = data;

    switch (type) {
      case 'new_request':
        // Navigate to request details
        if (requestId) {
          // This would need to be implemented with navigation
          console.log('Navigate to request:', requestId);
        }
        break;
      case 'request_accepted':
        // Navigate to chat
        if (chatId) {
          console.log('Navigate to chat:', chatId);
        }
        break;
      case 'request_status_change':
        // Navigate to request details
        if (requestId) {
          console.log('Navigate to request status:', requestId);
        }
        break;
      default:
        console.log('Unknown notification type:', type);
    }
  }

  async sendLocalNotification(title, body, data = {}) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'default',
      },
      trigger: null, // Show immediately
    });
  }

  async cleanup() {
    if (this.notificationListener) {
      this.notificationListener.remove();
    }
    if (this.responseListener) {
      this.responseListener.remove();
    }
  }
}

export default new NotificationService();