import {
  showErrorMessage,
  showSuccessMessage,
} from "@/src/components/toastMessage";
import AppLogo from "@/src/components/AppLogo";
import { useAuth } from "@/src/context/AuthContext";
import { apiUrlService } from "@/src/services/apiClient";
import axios from "axios";
import { CameraView, useCameraPermissions } from "expo-camera";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function ExitScannerScreen() {
  const [dots, setDots] = useState("");
  const [isPausedUI, setIsPausedUI] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [scannedData, setScannedData] = useState<string | null>(null);
  const [facing, setFacing] = useState<"front" | "back">("back");

  const { user } = useAuth();
  const router = useRouter();
  const [savedStation,setSavedStation] = useState<string>();
  const [stationName,setStationName] = useState<string>();
  // Camera permissions
  const [permission, requestPermission] = useCameraPermissions();
  const [baseUrl,setBaseUrl] = useState<string>();
  // animations
  const pulse = useRef(new Animated.Value(1)).current;
  const fade = useRef(new Animated.Value(0)).current;

  // scanner refs
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownIntRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isPausedRef = useRef(false);

  const PAUSE_MS = 1500;


      const fetchBaseUrl = async () => {
    try {
      const baseUrl = await apiUrlService.getBaseUrl();
      setBaseUrl(baseUrl);
      console.log("Base URL:", baseUrl);
    } catch (error) {
      console.error("Error loading base URL:", error);
    }
  };

      const fetchStation = async () => {
      try {
        const savedStation = await apiUrlService.getStation();
        const savedStationName = await apiUrlService.getStationName();
        setStationName(savedStationName);
        setSavedStation(savedStation);
      } catch (error) {
        console.error("Error loading station:", error);
      }
    };

  useEffect(() => {
    fetchBaseUrl();
    fetchStation();
    const id = setInterval(() => {
      setDots((p) => (p.length >= 3 ? "" : p + "."));
    }, 450);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.05,
          duration: 500,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 500,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulse]);

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 450,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [fade]);

  useEffect(() => {
    return () => {
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
      if (countdownIntRef.current) clearInterval(countdownIntRef.current);
    };
  }, []);

  const startPause = () => {
    isPausedRef.current = true;
    setIsPausedUI(true);
    setCountdown(PAUSE_MS / 1000);

    if (countdownIntRef.current) clearInterval(countdownIntRef.current);
    countdownIntRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (countdownIntRef.current) clearInterval(countdownIntRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);

    if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
    pauseTimerRef.current = setTimeout(() => {
      isPausedRef.current = false;
      setIsPausedUI(false);
      setScannedData(null);
    }, PAUSE_MS);
  };


  const handleManualExitPress = async () => { 
    Alert.alert(
      "Confirm Manual Exit",
      "Are you sure you want to perform a manual exit?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        { 
          text: "Yes", 
          onPress: async () => {
            const data = {
              operatorId: user?.accountCode,
              station: savedStation,
            };

            console.log("Sending data to API:", data);
            try {
              const response = await axios.post(`${baseUrl}/transaction/manual-exit`, data, {
                headers: {
                  "Content-Type": "application/json",
                },
                timeout: 10000,
              });
              console.log("API response:", response.data);

              if (response.data.status === 0) {
                showErrorMessage("Scan Error", response.data.message);
              }

              if (response.data.status === 1) {
                showSuccessMessage("Scan Success", `${response.data.message}`);
              }
            } catch (error: any) {
              showErrorMessage("Scan Error", error.message);
            }
          }
        }
      ]
    );
  }
  const handleScan = (data: string) => {
    const id = data.trim();
    if (!id) return;
    console.log("Scanned QR code value:", id);
    validateTransaction(id);
    startPause();
  };

  const validateTransaction = async (qrData: string) => {
    const data = {
      cardUid: qrData,
      operatorId: user?.accountCode,
      station: savedStation,
    };
    console.log("Sending data to API:", data);
    try {
      const response = await axios.post(`${baseUrl}/transaction/set-location`, data, {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 10000,
      });

      console.log("API response:", response.data);

      if (response.data.status === 0) {
        showErrorMessage("Scan Error", response.data.message);
      }

      if (response.data.status === 1) {
        showSuccessMessage("Scan Success", `${response.data.message}`);
      }
    } catch (error: any) {
      console.error("API error:", error);

      if (
        error.code === "ERR_NETWORK" ||
        error.message?.includes("Network Error")
      ) {
        showErrorMessage(
          "Connection Error",
          "Cannot connect to API server. Please check the API Base URL in login settings."
        );
      } else if (error.response?.status === 404) {
        showErrorMessage(
          "API Error",
          "Endpoint not found. Please verify the API Base URL."
        );
      } else if (error.response?.status >= 500) {
        showErrorMessage(
          "Server Error",
          "The API server is experiencing issues."
        );
      } else {
        showErrorMessage(
          "Scan Error",
          error.response?.data?.message ||
            "Failed to process scan. Please try again."
        );
      }
    }
  };

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (isPausedRef.current) return;

    setScannedData(data);
    handleScan(data);
  };

  const toggleCameraFacing = () => {
    setFacing((current) => (current === "back" ? "front" : "back"));
  };

  const handleBackPress = () => {
    router.back();
  };

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <LinearGradient
        colors={["#ff9a9e", "#8e44ad", "#85f9ffff"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 20,
        }}
      >
        <Text className="text-white text-lg mb-4 text-center">
          We need your permission to use the camera for QR code scanning
        </Text>
        <TouchableOpacity
          className="bg-blue-600 px-6 py-3 rounded-lg"
          onPress={requestPermission}
        >
          <Text className="text-white text-base">Grant Camera Permission</Text>
        </TouchableOpacity>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={["#ff9a9e", "#8e44ad", "#85f9ffff"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >

      <TouchableOpacity
        style={styles.manualExit}
        onPress={handleManualExitPress}
        activeOpacity={0.7}
      >
         <Text style={styles.manualExitText}> Manual Exit -1</Text>
      </TouchableOpacity>


      <TouchableOpacity
        style={styles.backButton}
        onPress={handleBackPress}
        activeOpacity={0.7}
      >

        <Text style={styles.backButtonText}>← Back</Text>
      </TouchableOpacity>
      <View className="flex-1 justify-center items-center p-8">
        <AppLogo
          fallback={require("@/assets/images/logo.png")}
          style={{ width: 200, height: 180, marginBottom: 40 }}
        />

         <Text className="text-white text-lg font-medium mb-3">
                    Operator Incharge
                  </Text>
                  <Text className="text-white text-3xl font-bold mb-3">
                    {user?.fullName}
                  </Text>
                  <View className="flex-row gap-3 mb-5">
                    <View className="bg-white/25 px-4 py-2 rounded-full">
                      <Text className="text-white text-sm font-bold">
                        {user?.type}
                      </Text>
                    </View>
                    <View className="bg-white/25 px-4 py-2 rounded-full">
                      <Text className="text-white text-sm font-bold">
                        {stationName}
                      </Text>
                    </View>
                    </View>
        

        <Animated.View style={{ opacity: fade, transform: [{ scale: pulse }] }}>
          <Text className="text-white text-2xl font-semibold tracking-wider text-center">
            {isPausedUI
              ? `Processing… ${countdown || ""}`
              : `Scan QR Code${dots}`}
          </Text>
        </Animated.View>

        <View style={styles.cameraContainer}>
          {!isPausedUI ? (
            <CameraView
              style={styles.camera}
              facing={facing}
              onBarcodeScanned={
                isPausedRef.current ? undefined : handleBarCodeScanned
              }
              barcodeScannerSettings={{
                barcodeTypes: ["qr"],
              }}
            >
              <View style={styles.overlay}>
                <View style={styles.scanFrame} />
                <TouchableOpacity
                  style={styles.flipButton}
                  onPress={toggleCameraFacing}
                  activeOpacity={0.7}
                >
                  <Text style={styles.flipButtonText}>🔄</Text>
                </TouchableOpacity>
              </View>
            </CameraView>
          ) : (
            <View style={styles.pausedOverlay}>
              <Text className="text-white text-lg font-semibold text-center">
                Processing scanned data...
              </Text>
              <Text className="text-white text-sm mt-2">
                Resuming in {countdown} seconds
              </Text>
            </View>
          )}
        </View>

        {scannedData && !isPausedUI && (
          <Text className="text-white text-sm mt-4 text-center">
            Last scanned: {scannedData}
          </Text>
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  cameraContainer: {
    width: 300,
    height: 300,
    borderRadius: 20,
    overflow: "hidden",
    marginVertical: 20,
    backgroundColor: "#000",
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: "transparent",
    justifyContent: "center",
    alignItems: "center",
  },
  scanFrame: {
    width: 200,
    height: 200,
    borderWidth: 2,
    borderColor: "#fff",
    borderRadius: 10,
    backgroundColor: "transparent",
  },
  manualExitText: {
    color: "#ffffffff",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
  },
  pausedOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  flipButton: {
    position: "absolute",
    bottom: 20,
    right: 20,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    borderRadius: 30,
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
  },
  flipButtonText: {
    fontSize: 24,
  },
  manualExit:{
    position: "absolute",
    top: 930,
    left: 225,
    backgroundColor: "rgb(15, 128, 242)",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    zIndex: 10,
  },
  backButton: {
    position: "absolute",
    top: 860,
    left: 250,
    backgroundColor: "rgba(205, 4, 4, 0.5)",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    zIndex: 10,
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
