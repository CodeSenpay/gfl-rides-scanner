// toast-functions.ts
import Toast from "react-native-toast-message";

export const showSuccessMessage = (title: string, message: string, duration: number = 3000) => {
  Toast.show({
    type: "success",
    text1: title,
    text2: message,
    position: "top",
    visibilityTime: duration,
    autoHide: true,
    topOffset: 0,
  });
};

export const showErrorMessage = (title: string, message: string, duration: number = 4000) => {
  Toast.show({
    type: "error",
    text1: title,
    text2: message,
    position: "top",
    visibilityTime: duration,
    autoHide: true,
    topOffset: 0,
  });
};

export const showInfoMessage = (title: string, message: string, duration: number = 3000) => {
  Toast.show({
    type: "info",
    text1: title,
    text2: message,
    position: "top",
    visibilityTime: duration,
    autoHide: true,
    topOffset: 0,
  });
};
