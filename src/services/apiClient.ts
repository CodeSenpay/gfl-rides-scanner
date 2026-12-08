// lib/api.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import * as SecureStore from "expo-secure-store";

// Default base URL, used until one is saved in the login settings.
// Includes the /api prefix the server mounts its routes under.
// On an Android phone/emulator, "localhost" is the device itself: run
// `adb reverse tcp:3000 tcp:3000` so it forwards to this PC, or use the PC's LAN IP.
const DEFAULT_BASE_URL = "http://localhost:3000/api";

// Create axios instance
export const api = axios.create({
  baseURL: DEFAULT_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// API URL management
export const apiUrlService = {

  //Get food 
  getFoodName: async (): Promise<string> => {
     try {
      const savedFoodName = await AsyncStorage.getItem("foodName");
      return savedFoodName || "";
    } catch (error) {
      console.error("Error retrieving type:", error);
      return "";
    }
  },


  //Set food
  setFoodName: async (foodName:string) => {
    try{
      await AsyncStorage.setItem("foodName", foodName)
    }catch(error){
      console.error("Error retrieving type:", error);
    }
  },

  //Get food 
  getFood: async (): Promise<string> => {
     try {
      const savedFood = await AsyncStorage.getItem("food");
      return savedFood || "";
    } catch (error) {
      console.error("Error retrieving type:", error);
      return "";
    }
  },


  //Set food
  setFood: async (food:string) => {
    try{
      await AsyncStorage.setItem("food", food)
    }catch(error){
      console.error("Error retrieving type:", error);
    }
  },


  // Get the type 
  getType: async (): Promise<string> => {
    try {
      const savedType = await AsyncStorage.getItem("type");
      return savedType || "";
    } catch (error) {
      console.error("Error retrieving type:", error);
      return "";
    }
  },

  // Set the Type
  setType: async (type: string) => {
    try{
      await AsyncStorage.setItem("type", type)
    }catch(error){
      console.error("Error retrieving type:", error);
    }
    },

  // Get the current API base URL
  getBaseUrl: async (): Promise<string> => {
    try {
      const savedUrl = await AsyncStorage.getItem("apiBaseUrl");
      return savedUrl || DEFAULT_BASE_URL;
    } catch (error) {
      console.error("Error retrieving API URL:", error);
      return DEFAULT_BASE_URL;
    }
  },

  // Set a new API base URL
  setBaseUrl: async (url: string) => {
    try {
      await AsyncStorage.setItem("apiBaseUrl", url);
      api.defaults.baseURL = url;
    } catch (error) {
      console.error("Error setting API URL:", error);
    }
  },

  // Get the station
  getStation: async (): Promise<string> => {
    try {
      const savedStation = await AsyncStorage.getItem("station");
      return savedStation || "";
    } catch (error) {
      console.error("Error retrieving station:", error);
      return "";
    }
  },

  // Set station
  setStation: async (station: string | undefined) => {
    try {
      await AsyncStorage.setItem("station", station || "");
    } catch (error) {
      console.error("Error setting station:", error);
    }
  },
  //Get the Station Name
   getStationName: async (): Promise<string> => {
   try {
     const savedStationName = await AsyncStorage.getItem("stationName");
     return savedStationName || "";
   } catch (error) {
     console.error("Error retrieving station name:", error);
     return "";
   }
  },
  
  //Set the Station Name
  setStationName: async (stationName: string | undefined) => {
   try {
     await AsyncStorage.setItem("stationName", stationName || "");
   } catch (error) {
     console.error("Error setting station name:", error);
   }
  },

 // Set the Station Price
 setStationPrice: async (stationPrice: string | undefined) => {
   try {
     await AsyncStorage.setItem("stationPrice", stationPrice || "");
   } catch (error) {
     console.error("Error setting station price:", error);
   }
 },

 //Get the Station Price
 getStationPrice: async (): Promise<string> => {
   try {
     const savedStationPrice = await AsyncStorage.getItem("stationPrice");
     return savedStationPrice || "";
   } catch (error) {
     console.error("Error retrieving station price:", error);
     return "";
   }
 },
};


// Token management
export const tokenService = {
  // Store token securely
  setToken: async (token: string) => {
    try {
      await SecureStore.setItemAsync("jwtToken", token);
    } catch (error) {
      console.error("Error storing token:", error);
    }
  },

  // Get token
  getToken: async (): Promise<string | null> => {
    try {
      return await SecureStore.getItemAsync("jwtToken");
    } catch (error) {
      console.error("Error retrieving token:", error);
      return null;
    }
  },

  // Remove token (logout)
  removeToken: async () => {
    try {
      await SecureStore.deleteItemAsync("jwtToken");
    } catch (error) {
      console.error("Error removing token:", error);
    }
  },
};

// Request interceptor to add token and update base URL
api.interceptors.request.use(
  async (config) => {
    // Update base URL from storage
    const baseUrl = await apiUrlService.getBaseUrl();
    config.baseURL = baseUrl;

    // // Add token to request
    // const token = await tokenService.getToken();
    // console.log("Attaching token to request:", token);
    // if (token) {
    //   config.headers.Authorization = token;
    // }
    return config;
  },

  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh and auth errors
// api.interceptors.response.use(
//   (response) => {
//     // Check if response contains a new token
//     const newToken =
//       response.headers["authorization"] || response.headers["Authorization"];
//     if (newToken && newToken.startsWith("Bearer ")) {
//       const token = newToken.substring(7);
//       tokenService.setToken(token);
//     }
//     return response;
//   },

//   async (error) => {
//     if (error.response?.status === 401) {
//       // Token expired or invalid
//       await tokenService.removeToken();
//       // You might want to redirect to login here
//       // For Expo Router, you can use router.replace('/login')
//     }
//     return Promise.reject(error);
//   }
// );

export default api;
