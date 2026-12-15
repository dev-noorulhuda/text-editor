import { File, Paths } from "expo-file-system";
import { Appearance } from "react-native";

const SETTINGS_FILE = "settings.json";

export type FontFamily = "monospace" | "system" | "serif";
export type ThemePreference = "system" | "dark" | "light";

export interface AppSettings {
  theme: ThemePreference;
  colorScheme: "light" | "dark";
  isEditable: boolean;
  fontSize: number;
  fontFamily: FontFamily;
  highlightLine: boolean;
  showLineNumbers: boolean;
  wordWrap: boolean;
  edgeSpacing: number;
  openKeyboardAtStart: boolean;
  clearSessionOnRestart: boolean;
}

export const getSystemColorScheme = (): "light" | "dark" => {
  return Appearance.getColorScheme() === "dark" ? "dark" : "light";
};

export const resolveTheme = (theme: ThemePreference): "light" | "dark" => {
  return theme === "system" ? getSystemColorScheme() : theme;
};

const DEFAULTS: AppSettings = {
  theme: "system",
  colorScheme: "light",
  isEditable: true,
  fontSize: 16,
  fontFamily: "system",
  highlightLine: true,
  showLineNumbers: false,
  wordWrap: false,
  edgeSpacing: 2,
  openKeyboardAtStart: false,
  clearSessionOnRestart: false,
};

type LegacySettings = Partial<AppSettings> & { followSystemTheme?: boolean };

const migrateTheme = (data: LegacySettings): ThemePreference => {
  if (
    data.theme === "system" ||
    data.theme === "dark" ||
    data.theme === "light"
  ) {
    return data.theme;
  }
  if (
    data.followSystemTheme === false &&
    (data.colorScheme === "dark" || data.colorScheme === "light")
  ) {
    return data.colorScheme;
  }
  return "system";
};

export const loadSettings = (): AppSettings => {
  const initialDefaults: AppSettings = {
    ...DEFAULTS,
    colorScheme: getSystemColorScheme(),
  };
  try {
    const file = new File(Paths.document, SETTINGS_FILE);
    if (file.exists) {
      const data = JSON.parse(file.textSync()) as LegacySettings;
      const theme = migrateTheme(data);
      return {
        ...initialDefaults,
        ...data,
        theme,
        colorScheme: resolveTheme(theme),
      };
    }
  } catch {
    // ignore
  }
  return { ...initialDefaults };
};

export const saveSettings = (settings: Partial<AppSettings>): void => {
  try {
    const current = loadSettings();
    const merged = { ...current, ...settings };
    const file = new File(Paths.document, SETTINGS_FILE);
    file.write(JSON.stringify(merged));
  } catch {
    // ignore
  }
};
