// src/services/notificationService.js
import AudioNotificationService from "./audioNotificationService";
import * as Notifications from "expo-notifications";

// Configure notification handling
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

class NotificationService {
  static async initialize() {
    // Request permissions
    await this.requestPermissions();

    // Setup notification listeners
    this.setupNotificationListeners();
  }

  static async requestPermissions() {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") {
      const { status: newStatus } =
        await Notifications.requestPermissionsAsync();
      return newStatus === "granted";
    }
    return true;
  }

  static setupNotificationListeners() {
    // Listen for incoming notifications
    Notifications.addNotificationReceivedListener((notification) => {
      // Handle custom sounds for notifications
      const customSound = notification.request.content.data?.sound;
      if (customSound) {
        AudioNotificationService.playSound(customSound);
      }
    });

    // Listen for notification responses
    Notifications.addNotificationResponseReceivedListener((response) => {
      console.log("Notification response:", response);
    });
  }

  static async scheduleLocalNotification(title, body, data = {}) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound: "default",
          data, // Include custom data like sound type
        },
        trigger: null, // Immediate
      });
    } catch (error) {
      console.error("Error scheduling notification:", error);
    }
  }
}

export default NotificationService;
