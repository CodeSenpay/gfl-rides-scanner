// toast-functions.ts
import Toast from "react-native-toast-message";

export const showSuccessMessage = (title: string, message: string) => {
  Toast.show({
    type: "success",
    text1: title,
    text2: message,
    position: "top", // This ensures it appears in center
    visibilityTime: 3000,
    autoHide: true,
  });
};

export const showErrorMessage = (title: string, message: string) => {
  Toast.show({
    type: "error",
    text1: title,
    text2: message,
    position: "top", // This ensures it appears in center
    visibilityTime: 4000,
    autoHide: true,
  });
};

export const showInfoMessage = (title: string, message: string) => {
  Toast.show({
    type: "info",
    text1: title,
    text2: message,
    position: "top", // This ensures it appears in center
    visibilityTime: 3000,
    autoHide: true,
  });
};
