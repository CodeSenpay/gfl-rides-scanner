// toast-config.tsx
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

type ToastProps = {
  text1?: string;
  text2?: string;
  backgroundColor: string;
  iconName: React.ComponentProps<typeof Ionicons>["name"];
};

// A normal (non-absolute) card: react-native-toast-message measures this view
// to position and animate it, so it must have a real size. Vertical placement
// comes from `topOffset` in toastMessage.tsx.
const CustomToast = ({ text1, text2, backgroundColor, iconName }: ToastProps) => (
  <View style={[styles.card, { backgroundColor }]}>
    <View style={styles.iconWrap}>
      <Ionicons name={iconName} size={28} color="#ffffff" />
    </View>
    <View style={styles.textWrap}>
      {!!text1 && (
        <Text style={styles.title} numberOfLines={2}>
          {text1}
        </Text>
      )}
      {!!text2 && (
        <Text style={styles.message} numberOfLines={4}>
          {text2}
        </Text>
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    width: "88%",
    maxWidth: 380,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 18,
    elevation: 6,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(0, 0, 0, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#ffffff",
  },
  message: {
    marginTop: 4,
    fontSize: 15,
    lineHeight: 20,
    color: "#ffffff",
  },
});

export const toastConfig = {
  success: (props: any) => (
    <CustomToast
      text1={props.text1}
      text2={props.text2}
      backgroundColor="#059669"
      iconName="checkmark-circle"
    />
  ),

  error: (props: any) => (
    <CustomToast
      text1={props.text1}
      text2={props.text2}
      backgroundColor="#dc2626"
      iconName="close-circle"
    />
  ),

  info: (props: any) => (
    <CustomToast
      text1={props.text1}
      text2={props.text2}
      backgroundColor="#2563eb"
      iconName="information-circle"
    />
  ),
};
