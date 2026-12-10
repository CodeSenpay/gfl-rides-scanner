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
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Easing,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

export default function ScannerScreen() {
  const [dots, setDots] = useState("");
  const [scannedData, setScannedData] = useState<string | null>(null); // LAST SCANNED
  const [facing, setFacing] = useState<"front" | "back">("front");

  const [savedStation, setSavedStation] = useState<string>();
  const [stationName, setStationName] = useState<string>();
  const [foodName, setFoodName] = useState<string>();
  const [foodId, setFoodId] = useState<string>();
  const [stationPrice, setStationPrice] = useState<string>();
  const [baseUrl, setBaseUrl] = useState<string>();
  const [currentBalance, setCurrentBalance] = useState<number | null>(null);

  const [showConfirmation, setShowConfirmation] = useState(false);
  const [currentScanData, setCurrentScanData] = useState<string | null>(null); // TEMP SCAN VALUE

  // number of people to cover with this card
  const [peopleCount, setPeopleCount] = useState<number>(1);
  const [showPeopleModal, setShowPeopleModal] = useState(false);
  const [customPeopleInput, setCustomPeopleInput] = useState<string>("");

  const { user } = useAuth();
  const router = useRouter();

  const { width } = useWindowDimensions();

  const [permission, requestPermission] = useCameraPermissions();

  const pulse = useRef(new Animated.Value(1)).current;
  const fade = useRef(new Animated.Value(0)).current;

  // useRef flag to block scanning when modal is open
  const isPausedRef = useRef(false);

  // ───────────────────────── helpers / API ─────────────────────────

  const fetchBaseUrl = useCallback(async () => {
    try {
      const url = await apiUrlService.getBaseUrl();
      setBaseUrl(url);
      if (__DEV__) {
        console.log("Base URL:", url);
      }
    } catch (error) {
      console.error("Error loading base URL:", error);
      showErrorMessage(
        "Config Error",
        "Failed to load API base URL. Please check settings."
      );
    }
  }, []);

  const fetchStation = useCallback(async () => {
    try {
      const [
        savedStation,
        savedStationName,
        savedFoodName,
        savedFood,
        savedStationPrice,
      ] = await Promise.all([
        apiUrlService.getStation(),
        apiUrlService.getStationName(),
        apiUrlService.getFoodName(),
        apiUrlService.getFood(),
        apiUrlService.getStationPrice(),
      ]);

      setStationPrice(savedStationPrice);
      setStationName(savedStationName);
      setSavedStation(savedStation);
      setFoodName(savedFoodName);
      setFoodId(savedFood);

      if (__DEV__) {
        console.log("Station:", savedStation, savedStationName);
      }
    } catch (error) {
      console.error("Error loading station:", error);
    }
  }, []);

  const checkBalanceTransaction = useCallback(
    async (qrData: string): Promise<number | null> => {
      if (!baseUrl) {
        showErrorMessage(
          "Configuration Error",
          "API Base URL not set. Please check login settings."
        );
        return null;
      }

      try {
        const response = await axios.post(
          `${baseUrl}/report/check-balance-card`,
          { cardUid: qrData },
          {
            headers: {
              "Content-Type": "application/json",
            },
            timeout: 10000,
          }
        );

        if (response.data.status === 0) {
          showErrorMessage("Scan Error", response.data.message, 5000);
          return null;
        }

        if (response.data.status === 1) {
          const rawBalance = response.data.responseData[0].balance;
          const balanceNum =
            typeof rawBalance === "number"
              ? rawBalance
              : parseFloat(String(rawBalance));

          if (isNaN(balanceNum)) {
            showErrorMessage(
              "Balance Error",
              "Unable to read card balance. Please contact support."
            );
            return null;
          }

          setCurrentBalance(balanceNum);
          return balanceNum;
        }

        return null;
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

        return null;
      }
    },
    [baseUrl]
  );

  const validateTransaction = useCallback(
    async (qrData: string) => {
      if (!baseUrl) {
        showErrorMessage(
          "Configuration Error",
          "API Base URL not set. Please check login settings."
        );
        return;
      }

      const data = {
        cardUid: qrData,
        operatorId: user?.accountCode || "unknown",
        station:
          stationName?.toUpperCase() === "FOOD" ? foodId : savedStation,
      };

      try {
        const response = await axios.post(
          `${baseUrl}/transaction/enter`,
          data,
          {
            headers: { "Content-Type": "application/json" },
            timeout: 10000,
          }
        );

        if (response.data.status === 0) {
          showErrorMessage("Scan Error", response.data.message);
        } else if (response.data.status === 1) {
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
    },
    [baseUrl, user?.accountCode, stationName, foodId, savedStation]
  );

  // ───────────────────────── effects ─────────────────────────

  // Dots animation ("Scan QR Code...")
  useEffect(() => {
    const id = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? "" : prev + "."));
    }, 450);
    return () => clearInterval(id);
  }, []);

  // Load base URL + station once, and start pulse animation
  useEffect(() => {
    fetchBaseUrl();
    fetchStation();

    const loop = Animated.loop(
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
    );

    loop.start();

    return () => {
      loop.stop();
    };
  }, [fetchBaseUrl, fetchStation, pulse]);

  // Fade-in animation
  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 450,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [fade]);

  // ───────────────────────── handlers ─────────────────────────

  const handleScan = useCallback((data: string) => {
    if (isPausedRef.current) return;

    const id = data.trim();
    if (!id) return;

    if (__DEV__) {
      console.log("Scanned QR code value:", id);
    }

    setCurrentScanData(id); // TEMP ONLY
    setPeopleCount(1); // reset to default 1 person per scan
    setCustomPeopleInput("");
    setShowConfirmation(true); // OPEN POPUP
    isPausedRef.current = true; // WAIT FOR USER ACTION
  }, []);

  const handleBarCodeScanned = useCallback(
    ({ data }: { data: string }) => {
      if (isPausedRef.current) return;
      handleScan(data);
    },
    [handleScan]
  );

  const handleProceed = useCallback(async () => {
    if (!currentScanData) return;

    // Close confirmation first (UI)
    setShowConfirmation(false);

    // 1. Get latest balance
    const balance = await checkBalanceTransaction(currentScanData);
    if (__DEV__) {
      console.log("Current User Balance from API:", balance);
    }

    // If we couldn't read the balance, stop here
    if (balance === null || isNaN(balance)) {
      isPausedRef.current = false;
      setPeopleCount(1);
      setCustomPeopleInput("");
      return;
    }

    // 2. Parse station price (per person)
    const pricePerPerson = stationPrice
      ? parseFloat(String(stationPrice))
      : 0;

    const count = Math.max(1, peopleCount || 1);

    // If price is valid, check if balance can cover all people
    if (pricePerPerson > 0) {
      const totalNeeded = pricePerPerson * count;

      if (balance < totalNeeded) {
        showErrorMessage(
          "Insufficient Balance",
          `Card balance (${balance}) is not enough for ${count} ${
            count > 1 ? "people" : "person"
          }.`
        );

        isPausedRef.current = false;
        setPeopleCount(1);
        setCustomPeopleInput("");
        return;
      }
    }

    // 3. If we get here, we have enough balance (or no price to check) → proceed
    try {
      for (let i = 0; i < count; i++) {
        // sequential by design (do not change process)
        await validateTransaction(currentScanData);
      }

      // Only mark as "last scanned" AFTER successful transactions
      setScannedData(currentScanData);
    } finally {
      isPausedRef.current = false;
      setPeopleCount(1);
      setCustomPeopleInput("");
    }
  }, [
    checkBalanceTransaction,
    currentScanData,
    peopleCount,
    stationPrice,
    validateTransaction,
  ]);

  const handleCancel = useCallback(() => {
    setShowConfirmation(false);
    setCurrentScanData(null); // CLEAR TEMP DATA
    isPausedRef.current = false; // allow scanning again
    setPeopleCount(1);
    setCustomPeopleInput("");
  }, []);

  const toggleCameraFacing = useCallback(() => {
    setFacing((current) => (current === "back" ? "front" : "back"));
  }, []);

  const handleBackPress = useCallback(() => {
    router.back();
  }, [router]);

  // Helpers for people modal
  const applyQuickPeople = useCallback((count: number) => {
    setPeopleCount(count);
    setShowPeopleModal(false);
  }, []);

  const applyCustomPeople = useCallback(() => {
    const parsed = parseInt(customPeopleInput, 10);
    if (isNaN(parsed) || parsed <= 0) {
      showErrorMessage(
        "Invalid number",
        "Please enter a valid number of people."
      );
      return;
    }
    setPeopleCount(parsed);
    setShowPeopleModal(false);
  }, [customPeopleInput]);

  // ───────────────────────── layout memo ─────────────────────────

  const cameraSize = useMemo(() => Math.min(width * 0.85, 360), [width]);

  const topInset = useMemo(
    () => (Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0),
    []
  );

  // ───────────────────────── permission handling ─────────────────────────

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

        <TouchableOpacity
          style={styles.permissionButton}
          onPress={requestPermission}
        >
          <Text style={styles.permissionButtonText}>
            Grant Camera Permission
          </Text>
        </TouchableOpacity>
      </LinearGradient>
    );
  }

  // ───────────────────────── render ─────────────────────────

  return (
    <LinearGradient
      colors={["#ff9a9e", "#8e44ad", "#85f9ffff"]}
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
          <AppLogo
          fallback={require("@/assets/images/logo.png")}
          style={{ width: 200, height: 160, marginBottom: 10 }}
        />

          {/* LAST SCANNED */}
          {scannedData && (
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

          <Animated.View
            style={{ opacity: fade, transform: [{ scale: pulse }] }}
          >
            <Text style={styles.scanText}>{`Scan QR Code${dots}`}</Text>
          </Animated.View>

          {/* CAMERA */}
          <View
            style={[
              styles.cameraContainer,
              { width: cameraSize, height: cameraSize },
            ]}
          >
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
          </View>
        </View>
      </ScrollView>

      {/* MODAL: Confirm */}
      <Modal animationType="fade" transparent visible={showConfirmation}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Custom Input entry point */}
            <TouchableOpacity
              style={styles.customInputButton}
              onPress={() => setShowPeopleModal(true)}
            >
              <Text style={styles.customInputButtonText}>
                Custom Input (People)
              </Text>
            </TouchableOpacity>

            {/* Show current people count */}
            <Text style={styles.currentPeopleText}>
              Current count: {peopleCount} person{peopleCount > 1 ? "s" : ""}
            </Text>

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

      {/* MODAL: People Count Selector */}
      <Modal animationType="fade" transparent visible={showPeopleModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.peopleModalContent}>
            <Text style={styles.modalTitle}>How many people?</Text>

            <Text style={styles.peopleHintText}>
              Choose quick amount or enter a custom number.
            </Text>

            <View style={styles.quickButtonsRow}>
              {[2, 3, 4, 5].map((n) => (
                <TouchableOpacity
                  key={n}
                  style={[
                    styles.quickButton,
                    peopleCount === n && styles.quickButtonActive,
                  ]}
                  onPress={() => applyQuickPeople(n)}
                >
                  <Text
                    style={[
                      styles.quickButtonText,
                      peopleCount === n && styles.quickButtonTextActive,
                    ]}
                  >
                    {n}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.peopleHintText}>Or enter custom:</Text>

            <TextInput
              style={styles.customInputField}
              keyboardType="numeric"
              value={customPeopleInput}
              onChangeText={setCustomPeopleInput}
              placeholder="e.g. 6"
              placeholderTextColor="#999"
            />

            <View style={styles.peopleButtonsRow}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => setShowPeopleModal(false)}
              >
                <Text style={styles.buttonText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.proceedButton]}
                onPress={applyCustomPeople}
              >
                <Text style={styles.buttonText}>Apply</Text>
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
    textAlign: "center",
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

  // Custom Input Button on top of confirmation modal
  customInputButton: {
    alignSelf: "flex-end",
    marginBottom: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: "#f1f5f9",
  },
  customInputButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#2563eb",
  },

  currentPeopleText: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 8,
    color: "#555",
  },

  // People count modal
  peopleModalContent: {
    width: "90%",
    maxWidth: 400,
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 10,
  },

  peopleHintText: {
    fontSize: 13,
    textAlign: "center",
    color: "#666",
    marginBottom: 8,
  },

  quickButtonsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  quickButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ccc",
    alignItems: "center",
  },

  quickButtonActive: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },

  quickButtonText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },

  quickButtonTextActive: {
    color: "#fff",
  },

  customInputField: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    marginBottom: 12,
    color: "#222",
  },

  peopleButtonsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
});
