import { useAuth } from "@/src/context/AuthContext";
import { Redirect } from "expo-router";

export default function Index() {
  const { user } = useAuth();

  // Redirect based on auth status
  if (user) {
    return <Redirect href="/dashboard" />;
  } else {
    return <Redirect href="/(auth)/login" />;
  }
}
