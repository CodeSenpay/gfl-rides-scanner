import { toastConfig } from "@/src/config/toast-config";
import { AuthProvider, useAuth } from "@/src/context/AuthContext";
import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { Toast } from "react-native-toast-message/lib/src/Toast";
import "./global.css";

function RootLayoutNav() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <>
      {!user ? (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen
            name="(auth)/login"
            options={{ headerShown: false, statusBarHidden: true }}
          />
          <Stack.Screen
            name="index"
            options={{ headerShown: false, statusBarHidden: true }}
          />
        </Stack>
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen
            name="dashboard"
            options={{ headerShown: false, statusBarHidden: true }}
          />
          <Stack.Screen
            name="scanner"
            options={{ headerShown: false, statusBarHidden: true }}
          />
          <Stack.Screen
            name="entrance-scanner"
            options={{ headerShown: false, statusBarHidden: true }}
          />
          <Stack.Screen
            name="exit-scanner"
            options={{ headerShown: false, statusBarHidden: true }}
          />
          <Stack.Screen
            name="balance-scanner"
            options={{ headerShown: false, statusBarHidden: true }}
          />
        </Stack>
      )}
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
      <Toast 
        config={toastConfig} 
        autoHide={true}
        topOffset={0}
        bottomOffset={0}
      />
    </AuthProvider>
  );
}
