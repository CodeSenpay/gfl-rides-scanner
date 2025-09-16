// toast-config.tsx
import React from "react";
import { BaseToast, ErrorToast, InfoToast } from "react-native-toast-message";

const baseToastStyle = {
  borderLeftWidth: 0,
  backgroundColor: "white",
  width: "85%",
  minHeight: 120, // Bigger height
  borderRadius: 16,
  alignSelf: "center",
  position: "absolute" as const,
  top: "45%", // Center vertically
  shadowColor: "#000",
  shadowOffset: {
    width: 0,
    height: 4,
  },
  shadowOpacity: 0.3,
  shadowRadius: 4.65,
  elevation: 8,
};

const baseContentStyle = {
  paddingHorizontal: 20,
  paddingVertical: 15,
};

const baseText1Style = {
  fontSize: 20, // Larger text
  fontWeight: "700" as const,
  color: "#333",
};

const baseText2Style = {
  fontSize: 16, // Larger text
  color: "#666",
  marginTop: 4,
};

export const toastConfig = {
  success: (props: any) => (
    <BaseToast
      {...props}
      style={[baseToastStyle, { borderLeftColor: "#4CAF50" }]}
      contentContainerStyle={baseContentStyle}
      text1Style={baseText1Style}
      text2Style={baseText2Style}
    />
  ),

  error: (props: any) => (
    <ErrorToast
      {...props}
      style={[baseToastStyle, { borderLeftColor: "#F44336" }]}
      contentContainerStyle={baseContentStyle}
      text1Style={baseText1Style}
      text2Style={baseText2Style}
    />
  ),

  info: (props: any) => (
    <InfoToast
      {...props}
      style={[baseToastStyle, { borderLeftColor: "#2196F3" }]}
      contentContainerStyle={baseContentStyle}
      text1Style={baseText1Style}
      text2Style={baseText2Style}
    />
  ),
};
