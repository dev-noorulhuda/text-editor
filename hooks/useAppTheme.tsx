import {
  loadSettings,
  saveSettings,
  type ThemePreference,
} from "@/lib/settingsStore";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useColorScheme as useRNColorScheme } from "react-native";

interface AppThemeContextValue {
  theme: ThemePreference;
  colorScheme: "light" | "dark";
  isDark: boolean;
  setTheme: (next: ThemePreference) => void;
}

const AppThemeContext = createContext<AppThemeContextValue | null>(null);

export const AppThemeProvider = ({ children }: { children: ReactNode }) => {
  const systemScheme = useRNColorScheme();
  const [theme, setThemeState] = useState<ThemePreference>(
    () => loadSettings().theme,
  );

  const colorScheme: "light" | "dark" =
    theme === "system"
      ? systemScheme === "dark"
        ? "dark"
        : "light"
      : theme;

  const setTheme = useCallback(
    (next: ThemePreference) => {
      setThemeState(next);
      const resolved: "light" | "dark" =
        next === "system"
          ? systemScheme === "dark"
            ? "dark"
            : "light"
          : next;
      saveSettings({ theme: next, colorScheme: resolved });
    },
    [systemScheme],
  );

  const value = useMemo(
    () => ({
      theme,
      colorScheme,
      isDark: colorScheme === "dark",
      setTheme,
    }),
    [theme, colorScheme, setTheme],
  );

  return (
    <AppThemeContext.Provider value={value}>
      {children}
    </AppThemeContext.Provider>
  );
};

export const useAppTheme = (): AppThemeContextValue => {
  const ctx = useContext(AppThemeContext);
  if (!ctx) {
    throw new Error("useAppTheme must be used within AppThemeProvider");
  }
  return ctx;
};
