import { useEffect, useState } from "react";
import { Image, ImageSourcePropType, ImageStyle, StyleProp } from "react-native";
import { logoService } from "../services/logoService";

type Props = {
  // Built-in image shown when no custom logo is set (or while it loads).
  fallback: ImageSourcePropType;
  style?: StyleProp<ImageStyle>;
};

// Shows the logo chosen in the login settings, or `fallback` if none is set.
export default function AppLogo({ fallback, style }: Props) {
  const [logoUri, setLogoUri] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    logoService.getLogo().then((uri) => {
      if (active) setLogoUri(uri);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Image
      source={logoUri ? { uri: logoUri } : fallback}
      style={style}
      resizeMode="contain"
    />
  );
}
