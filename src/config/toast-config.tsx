// toast-config.tsx
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Dimensions, Text, View } from "react-native";

const { height } = Dimensions.get("window");

const CustomToast = ({
  text1,
  text2,
  backgroundColor,
  iconName,
  iconColor,
}: {
  text1: string;
  text2: string;
  backgroundColor: string;
  iconName: any;
  iconColor: string;
}) => (
  <View
    style={{
      position: "absolute",
      top: height / 2 - 75,
      left: 0,
      right: 0,
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <View
      style={{
        width: "85%",
        maxWidth: 350,
        backgroundColor: backgroundColor,
        borderRadius: 24,
        padding: 24,
        shadowColor: "#000",
        shadowOffset: {
          width: 0,
          height: 12,
        },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 15,
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.2)",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: "rgba(255, 255, 255, 0.25)",
            justifyContent: "center",
            alignItems: "center",
            marginRight: 16,
          }}
        >
          <Ionicons name={iconName} size={28} color={iconColor} />
        </View>
        <Text
          style={{
            fontSize: 22,
            fontWeight: "800",
            color: "#fff",
            flex: 1,
            letterSpacing: 0.3,
          }}
        >
          {text1}
        </Text>
      </View>
      <Text
        style={{
          fontSize: 16,
          color: "rgba(255, 255, 255, 0.95)",
          lineHeight: 22,
          marginLeft: 64,
          fontWeight: "500",
        }}
      >
        {text2}
      </Text>
    </View>
  </View>
);

export const toastConfig = {
  success: (props: any) => (
    <CustomToast
      text1={props.text1}
      text2={props.text2}
      backgroundColor="#10b981"
      iconName="checkmark-circle"
      iconColor="#fff"
    />
  ),

  error: (props: any) => (
    <CustomToast
      text1={props.text1}
      text2={props.text2}
      backgroundColor="#ef4444"
      iconName="close-circle"
      iconColor="#fff"
    />
  ),

  info: (props: any) => (
    <CustomToast
      text1={props.text1}
      text2={props.text2}
      backgroundColor="#3b82f6"
      iconName="information-circle"
      iconColor="#fff"
    />
  ),
};
