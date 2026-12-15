import { SettingRow } from "@/components/SettingRow";
import { colors } from "@/lib/colors";
import { buzz } from "@/lib/haptics";
import type { ThemePreference } from "@/lib/settingsStore";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";

interface AppearanceSettingsCardProps {
  isDark: boolean;
  theme: ThemePreference;
  showLineNumbers: boolean;
  highlightLine: boolean;
  onThemePress: () => void;
  onToggleLineNumbers: () => void;
  onToggleHighlightLine: () => void;
}

const THEME_LABELS: Record<ThemePreference, string> = {
  system: "System",
  dark: "Dark",
  light: "Light",
};

const THEME_ICONS: Record<
  ThemePreference,
  "brightness-auto" | "dark-mode" | "light-mode"
> = {
  system: "brightness-auto",
  dark: "dark-mode",
  light: "light-mode",
};

export const AppearanceSettingsCard = ({
  isDark,
  theme,
  showLineNumbers,
  highlightLine,
  onThemePress,
  onToggleLineNumbers,
  onToggleHighlightLine,
}: AppearanceSettingsCardProps) => {
  const cardBg = isDark ? "bg-dark-600" : "bg-white-50";
  const cardBorder = isDark ? "border-dark-400" : "border-white-300";
  const textPrimary = isDark ? "text-dark-100" : "text-white-900";
  const textSecondary = isDark ? "text-dark-200" : "text-white-600";
  const borderColor = isDark ? "border-dark-400" : "border-white-300";
  const iconColor = isDark ? colors.dark[200] : colors.white[600];

  return (
    <View className={`rounded-lg border p-4 mb-4 ${cardBg} ${cardBorder}`}>
      <Text className={`text-xs font-semibold uppercase mb-3 ${textSecondary}`}>
        Appearance
      </Text>

      <TouchableOpacity
        onPress={() => {
          buzz();
          onThemePress();
        }}
        className={`flex-row items-center justify-between py-3 ${borderColor} border-b`}
      >
        <View className="flex-row items-center flex-1 mr-4">
          <View className="mr-3">
            <MaterialIcons
              name={THEME_ICONS[theme]}
              size={22}
              color={iconColor}
            />
          </View>
          <View className="flex-1">
            <Text className={`text-sm font-medium ${textPrimary}`}>Theme</Text>
            <Text className={`text-xs mt-0.5 ${textSecondary}`}>
              Choose System, Dark, or Light appearance
            </Text>
          </View>
        </View>
        <View className="flex-row items-center gap-1.5">
          <Text className={`text-sm font-bold ${textPrimary}`}>
            {THEME_LABELS[theme]}
          </Text>
          <Feather name="chevron-right" size={18} color={iconColor} />
        </View>
      </TouchableOpacity>

      <SettingRow
        icon={
          <MaterialIcons
            name="format-list-numbered"
            size={22}
            color={iconColor}
          />
        }
        label="Show line numbers"
        description="Displays line numbers in the left gutter"
        isDark={isDark}
        enabled={showLineNumbers}
        onToggle={onToggleLineNumbers}
      />

      <SettingRow
        icon={<MaterialIcons name="highlight" size={22} color={iconColor} />}
        label="Highlight current line"
        description="Shows a subtle background on the line where cursor is"
        isDark={isDark}
        enabled={highlightLine}
        onToggle={onToggleHighlightLine}
        isLast
      />
    </View>
  );
};
