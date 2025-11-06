import {
  showErrorMessage,
  showSuccessMessage,
} from "@/src/components/toastMessage";
import { useAuth } from "@/src/context/AuthContext";
import { apiUrlService } from "@/src/services/apiClient";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function Login() {
  const [usercode, setUsercode] = useState("");
  const [apiBaseUrl, setApiBaseUrl] = useState("");
  const [station, setStation] = useState("");
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [tempApiUrl, setTempApiUrl] = useState("");
  const [tempStation, setTempStation] = useState("");
  const { login } = useAuth();

  const router = useRouter();
  const fade = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(20)).current;
  const logoScale = useRef(new Animated.Value(0.9)).current;

  const loadApiUrl = async () => {
    try {
      const savedUrl = await apiUrlService.getBaseUrl();
      const savedStation = await apiUrlService.getStation();
      setApiBaseUrl(savedUrl);
      setStation(savedStation);
    } catch (error) {
      console.error("Error loading API URL:", error);
    }
  };

  const saveApiUrl = async () => {
    try {
      if (tempApiUrl.trim() === "") {
        showErrorMessage("Validation Error", "API URL cannot be empty.");
        return;
      }
      // if (tempStation.trim() === "") {
      //   showErrorMessage("Validation Error", "Station cannot be empty.");
      //   return;
      // }
      await apiUrlService.setBaseUrl(tempApiUrl);
      await apiUrlService.setStation(tempStation);
      setApiBaseUrl(tempApiUrl);
      setStation(tempStation);
      setShowSettingsModal(false);
      showSuccessMessage(
        "Settings Saved",
        "API Base URL and Station updated successfully."
      );
    } catch (error) {
      console.error("Error saving settings:", error);
      showErrorMessage("Error", "Failed to save settings.");
    }
  };

  const openSettingsModal = () => {
    setTempApiUrl(apiBaseUrl);
    setTempStation(station);
    setShowSettingsModal(true);
  };

  const handleLogin = async () => {
    if (!apiBaseUrl || apiBaseUrl.trim() === "") {
      showErrorMessage(
        "Configuration Required",
        "Please configure the API Base URL in settings before logging in."
      );
      return;
    }

    if (usercode.trim() === "") {
      showErrorMessage("Validation Error", "User code cannot be empty.");
      return;
    }

    const url = `${apiBaseUrl}/account/login`;
    console.log("=== LOGIN ATTEMPT ===");
    console.log("API Base URL:", apiBaseUrl);
    console.log("Full URL:", url);
    console.log("User Code:", usercode);
    console.log("Station:", station);
    console.log("====================");

    // Build payload with accountCode and station (if available)
    const payload: { accountCode: string; station?: string } = {
      accountCode: usercode,
    };
    
    if (station && station.trim() !== "") {
      payload.station = station;
    }

    try {
      const response = await axios.post(
        url,
        payload,
        {
          headers: {
            "Content-Type": "application/json",
          },
          timeout: 10000, // 10 second timeout
        }
      );

      console.log("Login response:", response.data.responseData);
      console.log("Response headers:", response.headers);

      if (response.data.status === 0) {
        showErrorMessage("Login Error", response.data.message);
        return;
      }
      if (response.data.message === "success" && response.data.status === 1) {
        // Try to get token from authorization header first
        let token = response.headers["authorization"];

        // If not in authorization header, try to extract from cookie
        if (!token) {
          const setCookie = response.headers["set-cookie"];
          console.log("Set-Cookie header:", setCookie);

          if (setCookie) {
            // setCookie might be a string or array
            const cookieString = Array.isArray(setCookie)
              ? setCookie[0]
              : setCookie;

            // Extract token from cookie (assuming format like "token=VALUE; Path=/; HttpOnly")
            const tokenMatch = cookieString.match(/token=([^;]+)/);
            if (tokenMatch) {
              token = tokenMatch[1];
            }
          }
        }

        if (!token || typeof token !== "string") {
          showErrorMessage("Login Error", "No authentication token received");
          return;
        }

        const user = {
          type: response.data.responseData.type,
          accountCode: response.data.responseData.accountCode,
          fullName: response.data.responseData.fullName,
          station: response.data.responseData.station,
        };
        showSuccessMessage("Login Success", response.data.message);
        await login(token, user);
        router.replace("/");
      }
    } catch (e: any) {
      console.error("Login Error:", e.code, "-", e.message);
      if (e.response) {
        console.error("Status:", e.response.status, "Data:", e.response.data);
      }

      // Handle network errors
      if (e.code === "ERR_NETWORK" || e.message?.includes("Network Error")) {
        showErrorMessage("Connection Error", "Cannot connect to API server");
      }
      // Handle timeout errors
      else if (e.code === "ECONNABORTED" || e.message?.includes("timeout")) {
        showErrorMessage("Timeout Error", "Request timed out");
      }
      // Handle 404, 500, etc.
      else if (e.response) {
        const status = e.response.status;
        if (status === 404) {
          showErrorMessage("API Error", "Endpoint not found (404)");
        } else if (status >= 500) {
          showErrorMessage("Server Error", `Server error (${status})`);
        } else {
          showErrorMessage(
            "Login Failed",
            e.response.data?.message || `Error ${status}`
          );
        }
      }
      // Generic error
      else {
        showErrorMessage("Login Error", "An unexpected error occurred");
      }
    }
  };

  useEffect(() => {
    loadApiUrl();
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideY, {
        toValue: 0,
        duration: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <LinearGradient
      colors={["#ff9a9e", "#8e44ad", "#fbc531"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            padding: 20,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={{ opacity: fade, transform: [{ translateY: slideY }] }}
          >
            <Animated.Image
              source={require("@/assets/images/gfl-logo.png")}
              style={{
                width: 300,
                height: 250,
                alignSelf: "center",
                transform: [{ scale: logoScale }],
              }}
              resizeMode="contain"
            />

            <Text className="text-gray-100 text-center text-lg mb-6">
              Please sign in to continue
            </Text>

            {/* Username */}
            <View className="mb-4">
              <Text className="text-white font-medium">User ID Code</Text>
              <TextInput
                className="bg-white/80 border border-gray-300 rounded-lg p-4 mt-2"
                placeholder="Enter User ID Code"
                placeholderTextColor="#777"
                value={usercode}
                onChangeText={setUsercode}
                autoCapitalize="none"
              />
            </View>

            {/* Login Button */}
            <TouchableOpacity
              className="bg-blue-600 p-4 rounded-lg mt-6"
              onPress={handleLogin}
              activeOpacity={0.9}
            >
              <Text className="text-white text-center font-semibold">
                Login
              </Text>
            </TouchableOpacity>

            {/* Settings Button (Tricky/Hidden) */}
            <TouchableOpacity
              className="mt-8 py-2"
              onPress={openSettingsModal}
              activeOpacity={0.7}
            >
              <Text className="text-white/30 text-center text-xs">⚙</Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Settings Modal */}
      <Modal
        visible={showSettingsModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <View className="flex-1 justify-center items-center bg-black/50">
          <View className="bg-white rounded-2xl p-6 w-[85%] max-w-md">
            <Text className="text-xl font-bold text-gray-800 mb-4">
              API Settings
            </Text>

            <Text className="text-gray-600 mb-2">API Base URL</Text>
            <TextInput
              className="bg-gray-100 border border-gray-300 rounded-lg p-4 mb-4"
              placeholder="e.g., http://192.168.1.100:3333"
              placeholderTextColor="#999"
              value={tempApiUrl}
              onChangeText={setTempApiUrl}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text className="text-gray-600 mb-2">Station</Text>
            <TextInput
              className="bg-gray-100 border border-gray-300 rounded-lg p-4 mb-4"
              placeholder="e.g., Station A"
              placeholderTextColor="#999"
              value={tempStation}
              onChangeText={setTempStation}
              autoCapitalize="words"
              autoCorrect={false}
            />

            <View className="flex-row gap-3">
              <TouchableOpacity
                className="flex-1 bg-gray-300 p-4 rounded-lg"
                onPress={() => setShowSettingsModal(false)}
                activeOpacity={0.8}
              >
                <Text className="text-gray-700 text-center font-semibold">
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="flex-1 bg-blue-600 p-4 rounded-lg"
                onPress={saveApiUrl}
                activeOpacity={0.8}
              >
                <Text className="text-white text-center font-semibold">
                  Save
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}
