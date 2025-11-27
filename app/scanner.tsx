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
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

export default function ScannerScreen() {
  const [dots, setDots] = useState("");
  const [isPausedUI, setIsPausedUI] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const [scannedData, setScannedData] = useState<string | null>(null); // LAST SCANNED
  const [facing, setFacing] = useState<"front" | "back">("front");

  const [savedStation, setSavedStation] = useState<string>();
  const [stationName, setStationName] = useState<string>();
  const [foodName, setFoodName] = useState<string>();
  const [foodId, setFoodId] = useState<string>();
  const [stationPrice, setStationPrice] = useState<string>();
  const [baseUrl, setBaseUrl] = useState<string>();

  const [showConfirmation, setShowConfirmation] = useState(false);
  const [currentScanData, setCurrentScanData] = useState<string | null>(null); // TEMP SCAN VALUE

  const { user } = useAuth();
  const router = useRouter();

  const { width, height } = useWindowDimensions();
  const isSmallDevice = width < 340 || height < 640;

  const [permission, requestPermission] = useCameraPermissions();

  const pulse = useRef(new Animated.Value(1)).current;
  const fade = useRef(new Animated.Value(0)).current;

  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownIntRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isPausedRef = useRef(false);


  const fetchBaseUrl = async () => {
    try {
      const baseUrl = await apiUrlService.getBaseUrl();
      setBaseUrl(baseUrl);
    } catch (error) {
      console.error("Error loading base URL:", error);
    }
  };

  const fetchStation = async () => {
    try {
      const savedStation = await apiUrlService.getStation();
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
  }, []);

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 450,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    return () => {
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
      if (countdownIntRef.current) clearInterval(countdownIntRef.current);
    };
  }, []);

  // ✨ SHOW POPUP ONLY
  const handleScan = (data: string) => {
    if (isPausedRef.current) return;

    const id = data.trim();
    if (!id) return;

    console.log("Scanned QR code value:", id);

    setCurrentScanData(id);       // TEMP ONLY
    setShowConfirmation(true);    // OPEN POPUP
    isPausedRef.current = true;   // WAIT FOR USER ACTION
  };

  // ❌ Do NOT record last scanned here
  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (isPausedRef.current) return;
    handleScan(data);
  };

  // ✔️ ONLY record "Last scanned" when pressing PROCEED
  const handleProceed = () => {
    if (!currentScanData) return;

    setScannedData(currentScanData); // THIS IS NOW THE LAST SCANNED
    setShowConfirmation(false);
    validateTransaction(currentScanData);
    isPausedRef.current = false;

  };

  const handleCancel = () => {
    setShowConfirmation(false);
    setCurrentScanData(null); // CLEAR TEMP DATA
    isPausedRef.current = false; // allow scanning again
  };

  const validateTransaction = async (qrData: string) => {
    const data = {
      cardUid: qrData,
      operatorId: user?.accountCode || "unknown",
      station: stationName?.toUpperCase() === "FOOD" ? foodId : savedStation,
    };

    try {
      const response = await axios.post(`${baseUrl}/transaction/enter`, data, {
        headers: { "Content-Type": "application/json" },
        timeout: 10000,
      });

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
      showErrorMessage(
        "Scan Error",
        error.response?.data?.message ?? "Failed to process scan."
      );
    }
  };

  const toggleCameraFacing = () =>
    setFacing((current) => (current === "back" ? "front" : "back"));

  const handleBackPress = () => router.back();

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <LinearGradient
        colors={["#ff9a9e", "#8e44ad", "#fbc531"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientFull}
      >
        <Text style={styles.permissionText}>
          We need your permission to use the camera for QR code scanning
        </Text>

        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Camera Permission</Text>
        </TouchableOpacity>
      </LinearGradient>
    );
  }

  const cameraSize = Math.min(width * 0.85, 360);
  const topInset = Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0;

  return (
    <LinearGradient
      colors={["#ff9a9e", "#8e44ad", "#fbc531"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradientFull}
    >
      {/* 🔙 Fixed Back Button */}
      <TouchableOpacity
        style={[styles.backButton, { top: topInset + 12 }]}
        onPress={handleBackPress}
      >
        <Text style={styles.backButtonText}>← Back</Text>
      </TouchableOpacity>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        scrollEnabled={!showConfirmation}
        bounces={false}
      >
        <View style={styles.mainContainer}>
          <Image
            source={require("@/assets/images/gfl-logo.png")}
            style={{ width: 200, height: 160, marginBottom: 10 }}
            resizeMode="contain"
          />

          {/* LAST SCANNED */}
          {scannedData && !isPausedUI && (
            <Text style={styles.lastScannedText}>
              Last scanned: {scannedData}
            </Text>
          )}

          <Text style={styles.labelText}>Operator Incharge</Text>
          <Text style={styles.operatorName}>{user?.fullName}</Text>

          <View style={styles.infoBadgesContainer}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Station: {stationName}</Text>
            </View>

            {stationName !== "FOOD" && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Price: {stationPrice}</Text>
              </View>
            )}

            {stationName?.toUpperCase() === "FOOD" && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{foodName}</Text>
              </View>
            )}
          </View>

          <Animated.View style={{ opacity: fade, transform: [{ scale: pulse }] }}>
            <Text style={styles.scanText}>
              {isPausedUI ? `Processing… ${countdown}` : `Scan QR Code${dots}`}
            </Text>
          </Animated.View>

          {/* CAMERA */}
          <View style={[styles.cameraContainer, { width: cameraSize, height: cameraSize }]}>
            {!isPausedUI ? (
              <CameraView
                style={styles.camera}
                facing={facing}
                onBarcodeScanned={
                  isPausedRef.current ? undefined : handleBarCodeScanned
                }
                barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              >
                <View style={styles.overlay}>
                  <View style={styles.scanFrame} />

                  <TouchableOpacity
                    style={styles.flipButton}
                    onPress={toggleCameraFacing}
                  >
                    <Text style={styles.flipButtonText}>🔄</Text>
                  </TouchableOpacity>
                </View>
              </CameraView>
            ) : (
              <View style={styles.pausedOverlay}>
                <Text style={styles.pausedTitle}>Processing scanned data...</Text>
                <Text style={styles.pausedSubtitle}>
                  Resuming in {countdown} seconds
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* MODAL: Confirm */}
      <Modal animationType="fade" transparent visible={showConfirmation}>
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
  gradientFull: { flex: 1 },

  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    paddingBottom: 40,
    paddingTop: 60,
  },


  mainContainer: {
    width: "100%",
    alignItems: "center",
  },

 permissionText: {
  color: "#fff",
  fontSize: 16,
  marginBottom: 16,
  textAlign: "center",
  paddingHorizontal: 24,
},

permissionButton: {
  backgroundColor: "#2563eb",
  paddingHorizontal: 24,
  paddingVertical: 12,
  borderRadius: 12,
  marginTop: 10,
},

permissionButtonText: {
  color: "#fff",
  fontSize: 15,
  fontWeight: "500",
  textAlign: "center",
},

  lastScannedText: {
    color: "#fff",
    marginBottom: 8,
  },

  labelText: {
    color: "#fff",
    fontWeight: "500",
  },

  operatorName: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 22,
    marginBottom: 10,
  },

  infoBadgesContainer: {
    marginVertical: 10,
    gap: 8,
    width: "100%",
    alignItems: "center",
  },

  badge: {
    backgroundColor: "rgba(255,255,255,0.25)",
    padding: 10,
    borderRadius: 50,
    minWidth: "60%",
  },

  badgeText: {
    color: "#fff",
    fontWeight: "700",
    textAlign: "center",
  },

  scanText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 12,
  },

  cameraContainer: {
    marginTop: 10,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#000",
  },

  camera: { flex: 1 },

  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  scanFrame: {
    width: "70%",
    height: "70%",
    borderWidth: 2,
    borderColor: "#fff",
    borderRadius: 10,
  },

  pausedOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.7)",
  },

  pausedTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },

  pausedSubtitle: {
    color: "#ccc",
    marginTop: 5,
  },

  flipButton: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },

  flipButtonText: { fontSize: 24 },

  /* ⬅️ BETTER FIXED BACK BUTTON */
  backButton: {
    position: "absolute",
    left: 16,
    backgroundColor: "rgba(0,0,0,0.35)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 50,
    zIndex: 20,
  },

  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },

  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: 20,
  },

  modalContent: {
    width: "90%",
    maxWidth: 400,
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 10,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },

  modalText: {
    fontSize: 16,
    marginBottom: 20,
    textAlign: "center",
  },

  buttonContainer: {
    flexDirection: "row",
    gap: 10,
  },

  button: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },

  cancelButton: { backgroundColor: "#e74c3c" },
  proceedButton: { backgroundColor: "#2ecc71" },

  buttonText: {
    color: "#fff",
    fontWeight: "bold",
  },
});
