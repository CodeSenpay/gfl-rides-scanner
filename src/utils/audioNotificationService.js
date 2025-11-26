// src/utils/AudioNotificationService.js
import { Audio } from "expo-audio";

class AudioNotificationService {
  static soundMap = new Map();

  // Preload sounds for better performance
  static async preloadSounds(soundFiles) {
    try {
      for (const [key, soundFile] of Object.entries(soundFiles)) {
        const { sound } = await Audio.Sound.createAsync(soundFile);
        this.soundMap.set(key, sound);
      }
      console.log("Sounds preloaded successfully");
    } catch (error) {
      console.error("Error preloading sounds:", error);
    }
  }

  // Play specific sound
  static async playSound(soundKey) {
    try {
      const sound = this.soundMap.get(soundKey);
      if (sound) {
        await sound.replayAsync();
      }
    } catch (error) {
      console.error("Error playing sound:", error);
    }
  }

  // Play sound from file (without preloading)
  static async playSoundFromFile(soundFile) {
    try {
      const { sound } = await Audio.Sound.createAsync(soundFile, {
        shouldPlay: true,
      });

      sound.setOnPlaybackStatusUpdate(async (status) => {
        if (status.didJustFinish) {
          await sound.unloadAsync();
        }
      });

      return sound;
    } catch (error) {
      console.error("Error playing sound from file:", error);
    }
  }

  // Stop all sounds
  static async stopAllSounds() {
    try {
      for (const sound of this.soundMap.values()) {
        await sound.stopAsync();
      }
    } catch (error) {
      console.error("Error stopping sounds:", error);
    }
  }

  // Clean up resources
  static async unloadAllSounds() {
    try {
      for (const sound of this.soundMap.values()) {
        await sound.unloadAsync();
      }
      this.soundMap.clear();
    } catch (error) {
      console.error("Error unloading sounds:", error);
    }
  }
}

export default AudioNotificationService;
