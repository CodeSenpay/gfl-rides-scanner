import {
  showErrorMessage,
  showSuccessMessage,
} from "@/src/components/toastMessage";
import { useAuth } from "@/src/context/AuthContext";
import { apiUrlService } from "@/src/services/apiClient";
import { logoService } from "@/src/services/logoService";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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


type StationProps = {
  rNo:number;
  rCost:number;
  rName:string;
  createdBy:string;
  createdDate:string;
  type:string;
}

export default function Login() {
  const [usercode, setUsercode] = useState("");
  const [apiBaseUrl, setApiBaseUrl] = useState("");
  const [station, setStation] = useState<string | undefined>();
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [tempApiUrl, setTempApiUrl] = useState("");
  const [tempStation, setTempStation] = useState<string | undefined>();
  const [showStationPicker, setShowStationPicker] = useState(false);
  const [stations, setStations] = useState<StationProps[]>([]);
  const [loadingStations, setLoadingStations] = useState(false);
  const [stationsError, setStationsError] = useState<string | null>(null);
  const [stationName, setStationName] = useState<string>();
  const [stationType,setStationType] = useState<string>();
  const [stationPrice, setStationPrice] = useState<string>();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState(false);
  const [logoUri, setLogoUri] = useState<string | null>(null);
  const [isPickingLogo, setIsPickingLogo] = useState(false);
  const { login } = useAuth();

  const router = useRouter();
  const fade = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(20)).current;
  const logoScale = useRef(new Animated.Value(0.9)).current;

  const loadApiUrl = async () => {
    try {
      const savedUrl = await apiUrlService.getBaseUrl();
      const savedStation = await apiUrlService.getStation();
      const saveStationName = await apiUrlService.getStationName();
      const saveStationPrice = await apiUrlService.getStationPrice();
      setApiBaseUrl(savedUrl);
      setStation(savedStation);
      setStationName(saveStationName);
      setStationPrice(saveStationPrice);
      setLogoUri(await logoService.getLogo());
    } catch (error) {
      console.error("Error loading API URL:", error);
    }
  };

  const changeLogo = async () => {
    if (isPickingLogo) return;
    setIsPickingLogo(true);
    try {
      const uri = await logoService.pickLogo();
      if (uri) {
        setLogoUri(uri);
        showSuccessMessage("Logo Updated", "The login logo has been changed.");
      }
    } catch (error) {
      console.error("Error changing logo:", error);
      Alert.alert("Error", "Failed to change the logo.");
    } finally {
      setIsPickingLogo(false);
    }
  };

  const resetLogo = async () => {
    await logoService.resetLogo();
    setLogoUri(null);
    showSuccessMessage("Logo Reset", "The default logo has been restored.");
  };

  const saveApiUrl = async () => {
    try {
      const url = normalizeUrl(tempApiUrl);
      if (url === "") {
        Alert.alert("Validation Error", "API URL cannot be empty.");
        return;
      }
      await apiUrlService.setType(stationType || "");
      await apiUrlService.setBaseUrl(url);
      await apiUrlService.setStation(tempStation);
      await apiUrlService.setStationName(stationName);
      await apiUrlService.setStationPrice(stationPrice);
      console.log(`Station Price: ${stationPrice}`)
      setApiBaseUrl(url);
      setTempApiUrl(url);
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

  // Trim spaces and trailing slashes so `${url}/report/...` doesn't become `//report`.
  const normalizeUrl = (url: string) => url.trim().replace(/\/+$/, "");

  // Errors are shown inside the settings modal, not as a toast:
  // toasts render behind an open <Modal> on Android.
  const fetchStations = async (rawUrl: string) => {
    const baseUrl = normalizeUrl(rawUrl);
    console.log("Fetching stations...");
    console.log(`URL: ${baseUrl}`);

    setStationsError(null);
    if (!baseUrl) {
      setStations([]);
      setStationsError("Enter the API URL to load stations.");
      return;
    }
    if (!/^https?:\/\//i.test(baseUrl)) {
      setStations([]);
      setStationsError(
        "The URL must start with http:// (e.g. http://192.168.1.6:3000/api)."
      );
      return;
    }
    setLoadingStations(true);
    try {
      const response = await axios.post(`${baseUrl}/report/get-rides`,{},{
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 10000,
      });

      console.log(response.data.responseData);

      if (response.data.status === 1 && Array.isArray(response.data.responseData)) {
        const filteredStations = response.data.responseData.filter((station: StationProps) => station.type === "1");
        console.log(filteredStations);
        setStations(filteredStations);
      } else {
        console.log("Invalid stations response:", response.data);
        setStations([]);
        setStationsError(
          response.data?.message || "The API did not return any stations."
        );
      }
    } catch (error: any) {
      console.log("Error fetching stations:", error?.message);
      const reason = error?.response?.status
        ? `Error ${error.response.status}`
        : error?.message || "Request failed";
      setStationsError(`Cannot reach ${baseUrl}/report/get-rides (${reason}).`);
      setStations([]);
    } finally {
      setLoadingStations(false);
    }
  };

  const openSettingsModal = () => {
    setPassword('');
    setPasswordError(false);
    setShowPasswordModal(true);
  };

  const handlePasswordSubmit = () => {
    if (password === '2468') {
      setShowPasswordModal(false);
      setTempApiUrl(apiBaseUrl);
      setTempStation(station);
      setShowSettingsModal(true);
      // Fetch stations when modal opens if API URL is set
      if (apiBaseUrl && apiBaseUrl.trim() !== "") {
        fetchStations(apiBaseUrl);
      }
    } else {
      setPasswordError(true);
      setPassword('');
    }
  };

  const handleLogin = async () => {
    if (isLoggingIn) return; // Prevent multiple clicks
    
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
    
    setIsLoggingIn(true);

    // Build payload with accountCode and station (if available)
    const payload: { accountCode: string;} = {
      accountCode: usercode,
    };
  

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

      if (response.data.status === 0) {
        showErrorMessage("Login Error", response.data.message);
        return;
      }
      if (response.data.message === "success" && response.data.status === 1) {
        // // Try to get token from authorization header first
        // let token = response.headers["authorization"];

        // // If not in authorization header, try to extract from cookie
        // if (!token) {
        //   const setCookie = response.headers["set-cookie"];
        //   console.log("Set-Cookie header:", setCookie);

        //   if (setCookie) {
        //     // setCookie might be a string or array
        //     const cookieString = Array.isArray(setCookie)
        //       ? setCookie[0]
        //       : setCookie;

        //     // Extract token from cookie (assuming format like "token=VALUE; Path=/; HttpOnly")
        //     const tokenMatch = cookieString.match(/token=([^;]+)/);
        //     if (tokenMatch) {
        //       token = tokenMatch[1];
        //     }
        //   }
        // }

        // if (!token || typeof token !== "string") {
        //   showErrorMessage("Login Error", "No authentication token received");
        //   return;
        // }

        const user = {
          type: response.data.responseData.type,
          accountCode: response.data.responseData.accountCode,
          fullName: response.data.responseData.fullName,
        };
        showSuccessMessage("Login Success", response.data.message);
        await login(user);
        router.replace("/");
      }
    } catch (e: any) {
      console.log("Login Error:", e.code, "-", e.message);
      if (e.response) {
        console.log("Status:", e.response.status, "Data:", e.response.data);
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
    } finally {
      setIsLoggingIn(false);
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
      colors={["#ff9a9e", "#8e44ad", "#85f9ffff"]}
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
              source={
                logoUri ? { uri: logoUri } : require("@/assets/images/logo.png")
              }
              style={{
                width: 300,
                height: 250,
                alignSelf: "center",
                transform: [{ scale: logoScale }],
              }}
              resizeMode="contain"
            />

            <Text className="text-gray-100 text-center text-lg mb-6">
              Please sign in to continue!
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
              className="bg-pink-600 p-4 rounded-lg mt-6 flex-row justify-center items-center"
              onPress={handleLogin}
              activeOpacity={0.9}
              disabled={isLoggingIn}
            >
              {isLoggingIn ? (
                <>
                  <ActivityIndicator color="#fff" className="mr-2" />
                  <Text className="text-white font-semibold">Logging in...</Text>
                </>
              ) : (
                <Text className="text-white font-semibold">Login</Text>
              )}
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
              onEndEditing={() => fetchStations(tempApiUrl)}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />

            <Text className="text-gray-600 mb-2">Station</Text>
            {loadingStations ? (
              <View className="bg-gray-100 border border-gray-300 rounded-lg p-4 mb-4 items-center justify-center">
                <ActivityIndicator size="small" color="#3b82f6" />
                <Text className="text-gray-500 mt-2">Loading stations...</Text>
              </View>
            ) : (
              <TouchableOpacity
                className="bg-gray-100 border border-gray-300 rounded-lg p-4 mb-4"
                onPress={() => setShowStationPicker(true)}
                activeOpacity={0.7}
              >
                <Text className={tempStation ? "text-gray-800" : "text-gray-400"}>
                  {stationName || "Select a station"}
                </Text>
              </TouchableOpacity>
            )}
            {!loadingStations && stations.length === 0 && (
              <TouchableOpacity
                className="-mt-2 mb-4"
                onPress={() => fetchStations(tempApiUrl)}
                activeOpacity={0.7}
              >
                {stationsError && (
                  <Text className="text-red-600 text-sm mb-1">
                    {stationsError}
                  </Text>
                )}
                <Text className="text-blue-600 text-sm">
                  {stationsError ? "Tap to retry" : "No stations loaded — tap to retry"}
                </Text>
              </TouchableOpacity>
            )}

            <Text className="text-gray-600 mb-2">Login Logo</Text>
            <View className="flex-row gap-3 mb-6">
              <TouchableOpacity
                className="flex-1 bg-pink-600 p-3 rounded-lg flex-row justify-center items-center"
                onPress={changeLogo}
                activeOpacity={0.8}
                disabled={isPickingLogo}
              >
                {isPickingLogo ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text className="text-white text-center font-semibold">
                    Change Logo
                  </Text>
                )}
              </TouchableOpacity>
              {logoUri && (
                <TouchableOpacity
                  className="flex-1 bg-gray-200 p-3 rounded-lg"
                  onPress={resetLogo}
                  activeOpacity={0.8}
                >
                  <Text className="text-gray-700 text-center font-semibold">
                    Use Default
                  </Text>
                </TouchableOpacity>
              )}
            </View>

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

      {/* Password Modal */}
      <Modal
        visible={showPasswordModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPasswordModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20,
        }}>
          <View style={{
            backgroundColor: 'white',
            padding: 20,
            borderRadius: 10,
            width: '100%',
            maxWidth: 350,
          }}>
            <Text style={{
              fontSize: 18,
              fontWeight: 'bold',
              marginBottom: 15,
              textAlign: 'center',
            }}>Enter Passcode</Text>
            
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: passwordError ? 'red' : '#ccc',
                borderRadius: 5,
                padding: 10,
                marginBottom: 10,
                fontSize: 16,
              }}
              placeholder="Enter passcode"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={handlePasswordSubmit}
              autoFocus
            />
            
            {passwordError && (
              <Text style={{ color: 'red', marginBottom: 10, textAlign: 'center' }}>
                Incorrect passcode. Please try again.
              </Text>
            )}
            
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
              <TouchableOpacity
                style={{
                  padding: 10,
                  marginRight: 10,
                }}
                onPress={() => setShowPasswordModal(false)}
              >
                <Text style={{ color: '#666' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  backgroundColor: '#f95f5fff',
                  padding: 10,
                  borderRadius: 5,
                }}
                onPress={handlePasswordSubmit}
              >
                <Text style={{ color: 'white' }}>Submit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Station Picker Modal */}
      <Modal
        visible={showStationPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowStationPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6 max-h-[70%]">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-xl font-bold text-gray-800">
                Select Station
              </Text>
              <TouchableOpacity
                onPress={() => setShowStationPicker(false)}
                activeOpacity={0.7}
              >
                <Text className="text-gray-500 text-2xl">×</Text>
              </TouchableOpacity>
            </View>

            <ScrollView className="mb-4">
              <TouchableOpacity
                className="p-4 border-b border-gray-200"
                onPress={() => {
                  setTempStation(undefined);
                  
                  setShowStationPicker(false);
                }}
                activeOpacity={0.7}
              >
                <Text className={!tempStation ? "text-blue-600 font-semibold" : "text-gray-600"}>
                  Select a station
                </Text>
              </TouchableOpacity>

              {stations.map((stationName, index) => (
                <TouchableOpacity
                  key={index}
                  className="p-4 border-b border-gray-200"
                  onPress={() => {
                    setTempStation(stationName.rNo.toString());
                    setStationName(stationName.rName);  
                    setStationPrice(stationName.rCost.toString());
                    setStationType(stationName.type);
                    setShowStationPicker(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text className={tempStation === stationName.rNo.toString() ? "text-blue-600 font-semibold" : "text-gray-800"}>
                    {stationName.rName}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}
