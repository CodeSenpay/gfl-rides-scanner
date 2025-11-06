import { useAuth } from "@/src/context/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Image, Text, TouchableOpacity, View } from "react-native";
export default function Dashboard() {
  const router = useRouter();
  const { user, logout } = useAuth();
  return (
    <LinearGradient
      colors={["#ff9a9e", "#8e44ad", "#fbc531"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <View className="flex-1 justify-center items-center p-8 gap-4">
        {/* Logo */}
        <Image
          source={require("@/assets/images/gfl-logo.png")}
          style={{ width: 200, height: 180, marginBottom: 50 }}
          resizeMode="contain"
        />
        {/* Welcome Text */}
        <View className="items-center mb-4">
          <Text className="text-white/70 text-sm font-medium uppercase tracking-widest mb-2">
            Welcome Back
          </Text>
          <Text className="text-white text-3xl font-bold mb-3">
            {user?.fullName}
          </Text>
          <View className="flex-row gap-3">
            <View className="bg-white/25 px-4 py-2 rounded-full">
              <Text className="text-white text-sm font-bold">
                {user?.type}
              </Text>
            </View>
            <View className="bg-white/25 px-4 py-2 rounded-full">
              <Text className="text-white text-sm font-bold">
                {user?.station}
              </Text>
            </View>
          </View>
        </View>
        {/* Start Scanning Button */}

        {user?.station.toLowerCase() != "enter" &&
        user?.station.toLowerCase() != "exit" ? (
          <View className="flex flex-col gap-8">
            <TouchableOpacity
              className="bg-white px-12 py-5 rounded-2xl shadow-2xl active:scale-95"
              activeOpacity={0.85}
              onPress={() => router.push("/scanner")}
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
                  Start Scanning
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        ) : user?.station.toLowerCase() === "exit" ? (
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
        ) : user?.station.toLowerCase() === "enter" ? (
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
              router.replace("/(auth)/login");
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
    </LinearGradient>
  );
}
