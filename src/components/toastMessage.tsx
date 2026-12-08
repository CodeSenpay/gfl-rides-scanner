// toast-functions.ts
import { Dimensions } from "react-native";
import Toast from "react-native-toast-message";

type ToastType = "success" | "error" | "info";

// Show toasts around the middle of the screen (the card is ~110px tall).
const middleOffset = () =>
  Math.max(40, Dimensions.get("window").height / 2 - 75);

const show = (type: ToastType, title: string, message: string, duration: number) => {
  Toast.show({
    type,
    text1: title,
    text2: message,
    position: "top",
    visibilityTime: duration,
    autoHide: true,
    topOffset: middleOffset(),
  });
};

export const showSuccessMessage = (title: string, message: string, duration: number = 3000) =>
  show("success", title, message, duration);

export const showErrorMessage = (title: string, message: string, duration: number = 4000) =>
  show("error", title, message, duration);

export const showInfoMessage = (title: string, message: string, duration: number = 3000) =>
  show("info", title, message, duration);
