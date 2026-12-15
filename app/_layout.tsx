import { colors } from "@/lib/colors";
import { loadSettings } from "@/lib/settingsStore";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useColorScheme } from "nativewind";
import { useEffect, useMemo } from "react";
import { AppState } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";

export default function RootLayout() {
  const { colorScheme, setColorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const bg = isDark ? colors.dark[500] : colors.white[100];

  useEffect(() => {
    const syncTheme = () => {
      const settings = loadSettings();
      setColorScheme(settings.theme);
    };

    syncTheme();

    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active") syncTheme();
    });

    return () => {
      appStateSub.remove();
    };
  }, [setColorScheme]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(bg);
  }, [bg]);

  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: bg,
        card: bg,
      },
    };
  }, [isDark, bg]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: bg }}>
      <ThemeProvider value={navTheme}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: bg },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="settings" />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
