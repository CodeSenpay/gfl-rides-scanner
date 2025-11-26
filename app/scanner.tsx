import {
  showErrorMessage,
  showSuccessMessage,
} from "@/src/components/toastMessage";
import { useAuth } from "@/src/context/AuthContext";
import { apiUrlService } from "@/src/services/apiClient";
import axios from "axios";
import { CameraView, useCameraPermissions } from "expo-camera";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// const SOUNDS = {
//   NOTIFICATION: require("../assets/sounds/info.mp3"),
//   ALERT: require("../assets/sounds/error.mp3"),
//   MESSAGE: require("../assets/sounds/success.wav"),
// };

export default function ScannerScreen() {

  const [dots, setDots] = useState("");
  const [isPausedUI, setIsPausedUI] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [scannedData, setScannedData] = useState<string | null>(null);
  const [facing, setFacing] = useState<"front" | "back">("back");
  const [savedStation,setSavedStation] = useState<string>();
  const [stationName,setStationName] = useState<string>();
  const [foodName, setFoodName] = useState<string>();
  const [foodId, setFoodId] = useState<string>();
  const [stationPrice, setStationPrice] = useState<string>();
  const [baseUrl,setBaseUrl] = useState<string>();
  const [showConfirmation, setShowConfirmation] = useState(false);
const [currentScanData, setCurrentScanData] = useState<string | null>(null);

  const { user } = useAuth();
  const router = useRouter();

  // Camera permissions
  const [permission, requestPermission] = useCameraPermissions();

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
      console.log(`saved station ${savedStation}`);
      const savedStationName = await apiUrlService.getStationName();
      const savedFoodName = await apiUrlService.getFoodName();
      const savedFood = await apiUrlService.getFood();
      const savedStationPrice = await apiUrlService.getStationPrice();
      setStationPrice(savedStationPrice);
      setStationName(savedStationName);
      setSavedStation(savedStation);
      setFoodName(savedFoodName);
      setFoodId(savedFood);
    } catch (error) {
      console.error("Error loading station:", error);
    }
  };

  useEffect(() => {
    const id = setInterval(() => {
      setDots((p) => (p.length >= 3 ? "" : p + "."));
    }, 450);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    fetchBaseUrl();
    fetchStation();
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

const handleScan = (data: string) => {
  if (isPausedRef.current) return;
  
  const id = data.trim();
  if (!id) return;
  
  console.log("Scanned QR code value:", id);
  setCurrentScanData(id);
  setShowConfirmation(true);
  isPausedRef.current = true;
};

const handleProceed = () => {
  if (!currentScanData) return;
  setShowConfirmation(false);
  validateTransaction(currentScanData);
  isPausedRef.current = false;
};

const handleCancel = () => {
  setShowConfirmation(false);
  setCurrentScanData(null);
  isPausedRef.current = false;
};

  const validateTransaction = async (qrData: string) => {
    const data = {
      cardUid: qrData,
      operatorId: user?.accountCode || "unknown",
      station: stationName?.toUpperCase() === "FOOD" ? foodId : savedStation,
    };

    try {
      const response = await axios.post(`${baseUrl}/transaction/enter`, data, {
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
        showSuccessMessage(
          "Scan Success",
          `balance: ${response.data.responseData.balance}`
        );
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
        colors={["#ff9a9e", "#8e44ad", "#fbc531"]}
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
      colors={["#ff9a9e", "#8e44ad", "#fbc531"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <View className="flex-1 justify-start items-center mt-10 p-8">
        <Image
          source={require("@/assets/images/gfl-logo.png")}
          style={{ width: 200, height: 180, marginBottom: 10 }}
          resizeMode="contain"
        />

        {scannedData && !isPausedUI && (
          <Text className="text-white text-lg text-center font-medium mb-5">
            Last scanned: {scannedData}
          </Text>
        )}
         <Text className="text-white text-lg font-medium mb-1">
            Operator Incharge
          </Text>
          <Text className="text-white text-3xl font-bold mb-5">
            {user?.fullName}
          </Text>
          <View className="flex-col gap-3 mb-5">
            <View className="bg-white/25 px-4 py-2 rounded-full">
              <Text className="text-white text-sm font-bold">
                Station: {stationName}
              </Text>
            </View>
            {
              stationName === "FOOD" ? <></> :
            <View className="bg-white/25 px-4 py-2 rounded-full">
              <Text className="text-white text-sm font-bold text-center">
                Price: {stationPrice}
              </Text>
            </View>
            }
            {stationName?.toUpperCase() === "FOOD" && (
              <View className="bg-white/25 px-4 py-2 rounded-full">
                <Text className="text-white text-sm font-bold text-center">{foodName}</Text>
              </View>
            )}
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

              <TouchableOpacity
        style={styles.backButton}
        onPress={handleBackPress}
        activeOpacity={0.7}
      >
        <Text style={styles.backButtonText}>← Back</Text>
      </TouchableOpacity>

      </View>


      <Modal
  animationType="fade"
  transparent={true}
  visible={showConfirmation}
  onRequestClose={handleCancel}
>
  <View style={styles.modalOverlay}>
    <View style={styles.modalContent}>
      <Text style={styles.modalTitle}>Confirm Transaction</Text>
      <Text style={styles.modalText}>
        Proceed with scanning {currentScanData}?
      </Text>
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.cancelButton]}
          onPress={handleCancel}
        >
          <Text style={styles.buttonText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.proceedButton]}
          onPress={handleProceed}
        >
          <Text style={styles.buttonText}>Proceed</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
</Modal>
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
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: "#fff",
    borderRadius: 10,
    backgroundColor: "transparent",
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
  backButton: {
    backgroundColor: "rgba(205, 4, 4, 0.5)",
    marginTop:10,
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderRadius: 20,
    zIndex: 10,
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },

  // 5. Add these styles to your StyleSheet
modalOverlay: {
  flex: 1,
  backgroundColor: 'rgba(0, 0, 0, 0.5)',
  justifyContent: 'center',
  alignItems: 'center',
  padding: 20,
},
modalContent: {
  width: '80%',
  backgroundColor: 'white',
  borderRadius: 10,
  padding: 20,
  alignItems: 'center',
  elevation: 5,
},
modalTitle: {
  fontSize: 18,
  fontWeight: 'bold',
  marginBottom: 10,
  color: '#333',
},
modalText: {
  fontSize: 16,
  marginBottom: 20,
  textAlign: 'center',
  color: '#555',
},
buttonContainer: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  width: '100%',
},
button: {
  flex: 1,
  padding: 12,
  borderRadius: 5,
  alignItems: 'center',
  marginHorizontal: 5,
},
cancelButton: {
  backgroundColor: '#e74c3c',
},
proceedButton: {
  backgroundColor: '#2ecc71',
},
buttonText: {
  color: 'white',
  fontWeight: 'bold',
},
});
