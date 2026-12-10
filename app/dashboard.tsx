import AppLogo from "@/src/components/AppLogo";
import { useAuth } from "@/src/context/AuthContext";
import { apiUrlService } from "@/src/services/apiClient";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface StationProps {
  rNo: number;
  rCost: number;
  rName: string;
  type: string;
  createdBy: string;
  createdDate: string;
}
export default function Dashboard() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const [stationName, setStationName] = useState<string>();
  const [stationPrice, setStationPrice] = useState<string>();
  const [foods, setFoods] = useState<StationProps[]>([]);
  const [selectedRide, setSelectedRide] = useState<StationProps | null>(null);
  const [selectedRideName, setSelectedRideName] = useState<string>();
  const [showRidePicker, setShowRidePicker] = useState(false);
  const [baseUrl, setBaseUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const loadStationName = async () => {
    try {
      const savedStationName = await apiUrlService.getStationName();
      console.log(savedStationName);
      setStationName(savedStationName);
      const savedStationPrice = await apiUrlService.getStationPrice();
      console.log(savedStationPrice);
      setStationPrice(savedStationPrice);
      const savedBaseUrl = await apiUrlService.getBaseUrl();
      setBaseUrl(savedBaseUrl);
      const savedFoodName = await apiUrlService.getFoodName();
      setSelectedRideName(savedFoodName);
      
      // If station is FOOD, fetch rides
      if (savedStationName?.toUpperCase() === 'FOOD') {
        fetchRides(savedBaseUrl);
      }
    } catch (error) {
      console.error("Error loading station data:", error);
    }
  };

  const fetchRides = async (url: string) => {
    try {
      const response = await axios.post(`${url}/report/get-rides`, {}, {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 10000,
      });

      if (response.data.status === 1 && Array.isArray(response.data.responseData)) {
          const filteredStations = response.data.responseData.filter((station: StationProps) => station.type === "2");
        setFoods(filteredStations);
      } else {
        console.error("Invalid rides response format");
        setFoods([]);
      }
    } catch (error) {
      console.error("Error fetching rides:", error);
      setFoods([]);
    }
  };

  const handleRideSelect = async (food: StationProps) => {
    try {
      setIsLoading(true);
      await apiUrlService.setFood(food.rNo.toString());
      await apiUrlService.setFoodName(food.rName);
      
      console.log("Selected Food:", food);
      setSelectedRideName(food.rName);
      setSelectedRide(food);
      setShowRidePicker(false);
      
      // Show success message
      Alert.alert("Success", `Successfully selected ${food.rName}`);
    } catch (error) {
      console.error("Error selecting ride:", error);
      Alert.alert("Error", "Failed to save selection. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

    useEffect(() => {
      
    loadStationName();
  
  }, []);

  return (
    <LinearGradient
      colors={["#ff9a9e", "#8e44ad", "#85f9ffff"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <View className="flex-1 justify-center items-center p-8 gap-4">
        {/* Logo */}
        <AppLogo
          fallback={require("@/assets/images/logo.png")}
          style={{ width: 200, height: 180, marginBottom: 50 }}
        />
        {/* Welcome Text */}
        <View className="items-center mb-4">
          <Text className="text-white/70 text-sm font-medium uppercase tracking-widest mb-2">
            Welcome Back
          </Text>
          <Text className="text-white text-3xl font-bold mb-3">
            {user?.fullName}
          </Text>
          <View className="flex-col gap-3">
            <View className="bg-white/25 px-4 py-2 rounded-full">
              <Text className="text-white text-sm font-bold text-center">
                {user?.type.toUpperCase()}
              </Text>
            </View>
            <View className="bg-white/25 px-4 py-2 rounded-full">
              <Text className="text-white text-sm font-bold text-center">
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
          </View>
        </View>
        {/* Start Scanning Button */}
        {stationName?.toLowerCase() != "entrance" &&
        stationName?.toLowerCase() != "exit" ? (
          <View className="flex flex-col gap-5 w-full items-center">
            {stationName?.toUpperCase() === 'FOOD' && (
              <View className="w-full mb-4">
                <TouchableOpacity
                  onPress={() => setShowRidePicker(true)}
                  className="bg-white/90 p-4 rounded-lg border border-gray-200 w-full"
                >
                  <Text className="text-gray-700">
                    {selectedRideName ? selectedRideName: 'Select food...'}
                  </Text>
                </TouchableOpacity>
                
                <Modal
                  visible={showRidePicker}
                  transparent={true}
                  animationType="slide"
                  onRequestClose={() => setShowRidePicker(false)}
                >
                  <Pressable 
                    className="flex-1 justify-center items-center bg-black/50"
                    onPress={() => setShowRidePicker(false)}
                  >
                    <View className="w-4/5 bg-white rounded-lg max-h-96">
                      <ScrollView>
                        {foods.map((food) => (
                          <TouchableOpacity
                            key={food.rNo}
                            className="p-4 border-b border-gray-100"
                            onPress={() => handleRideSelect(food)}
                            disabled={isLoading}
                          >
                            <View className="flex-row justify-between items-center">
                              <View>
                                <Text className="text-gray-800">{food.rName}</Text>
                                <Text className="text-gray-500 text-sm">Price: {food.rCost}</Text>
                              </View>
                              {isLoading && selectedRide?.rNo === food.rNo && (
                                <ActivityIndicator size="small" color="#8e44ad" />
                              )}
                            </View>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  </Pressable>
                </Modal>
              </View>
            )}
            
            {/* Scanner Button */}
            <TouchableOpacity
              className="bg-white px-12 py-5 rounded-2xl shadow-2xl active:scale-95 w-full items-center"
              activeOpacity={0.85}
              onPress={() => {
                if (stationName?.toUpperCase() === 'FOOD' && !selectedRideName) {
                  alert('Please select a food first');
                  return;
                }
                router.push("/scanner");
              }}
              style={{
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.3,
                shadowRadius: 15,
                elevation: 10,
              }}
            >
              <View className="flex-row items-center justify-center gap-3">
                <Ionicons name="scan" size={26} color="#2563eb" />
                <Text className="text-blue-600 text-xl font-bold tracking-wide">
                  Start Scanning!
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        ) : stationName?.toLowerCase() === "exit" ? (
          <View className="flex flex-col gap-8">
            <TouchableOpacity
              className="bg-white px-12 py-5 rounded-2xl shadow-2xl active:scale-95"
              activeOpacity={0.85}
              onPress={() => router.push("/exit-scanner")}
              style={{
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.3,
                shadowRadius: 15,
                elevation: 10,
              }}
            >
              <View className="flex-row items-center justify-center gap-3">
                <Ionicons name="exit" size={26} color="#2563eb" />
                <Text className="text-blue-600 text-xl font-bold tracking-wide">
                  Exit Scanning
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        ) : stationName?.toLowerCase() === "entrance" ? (
          <View className="flex flex-col gap-8">
            <TouchableOpacity
              className="bg-white px-12 py-5 rounded-2xl shadow-2xl active:scale-95"
              activeOpacity={0.85}
              onPress={() => router.push("/entrance-scanner")}
              style={{
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.3,
                shadowRadius: 15,
                elevation: 10,
              }}
            >
              <View className="flex-row items-center justify-center gap-3">
                <Ionicons name="scan" size={26} color="#2563eb" />
                <Text className="text-blue-600 text-xl font-bold tracking-wide">
                  Entrance Scanning
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Sign Out Button at Top Right */}
        <View className="top-10">
          <TouchableOpacity
            className="bg-red-600 px-12 py-5 rounded-2xl shadow-lg flex-row items-center active:scale-95"
            activeOpacity={0.85}
            onPress={() => {
              logout();
              // router.replace("/(auth)/login");
            }}
            style={{
              shadowColor: "#dc2626",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.4,
              shadowRadius: 8,
              elevation: 5,
            }}
          >
            <Ionicons name="log-out-outline" size={22} color="white" />
            <Text className="text-white font-bold ml-2 text-base">Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      {/* Floating Action Button */}
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => router.push('/balance-scanner')}
      >
        <View style={styles.fabContent}>
          <Ionicons name="wallet-outline" size={20} color="white" />
          <Text style={styles.fabText}>Check Balance</Text>
        </View>
      </TouchableOpacity>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 20,
    top: 60,
    backgroundColor: '#8e44ad',
    paddingHorizontal: 16,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  fabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabText: {
    color: 'white',
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
  },
});
