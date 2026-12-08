import AsyncStorage from "@react-native-async-storage/async-storage";
import { File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";

const LOGO_KEY = "customLogoUri";

// Custom login logo chosen from the phone's gallery.
// The picked image is copied into the app's document directory, because the
// picker's own copy lives in the cache and Android may delete it.
export const logoService = {
  // Saved logo URI, or null when the built-in logo should be used.
  getLogo: async (): Promise<string | null> => {
    try {
      const uri = await AsyncStorage.getItem(LOGO_KEY);
      if (!uri) return null;
      if (!new File(uri).exists) {
        await AsyncStorage.removeItem(LOGO_KEY);
        return null;
      }
      return uri;
    } catch (error) {
      console.error("Error loading logo:", error);
      return null;
    }
  },

  // Opens the gallery and saves the chosen image.
  // Returns the new logo URI, or null if the user cancelled.
  pickLogo: async (): Promise<string | null> => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.length) return null;

    // New file name each time so <Image> doesn't show a cached old logo.
    const picked = new File(result.assets[0].uri);
    const ext = picked.extension || ".jpg";
    const dest = new File(Paths.document, `login-logo-${Date.now()}${ext}`);
    await picked.copy(dest);

    await removeSavedFile();
    await AsyncStorage.setItem(LOGO_KEY, dest.uri);
    return dest.uri;
  },

  // Goes back to the built-in logo.
  resetLogo: async () => {
    await removeSavedFile();
    await AsyncStorage.removeItem(LOGO_KEY);
  },
};

async function removeSavedFile() {
  try {
    const old = await AsyncStorage.getItem(LOGO_KEY);
    if (old) {
      const file = new File(old);
      if (file.exists) file.delete();
    }
  } catch (error) {
    console.error("Error removing old logo:", error);
  }
}
