import { AboutSettingsCard } from "@/components/AboutSettingsCard";
import { AppearanceSettingsCard } from "@/components/AppearanceSettingsCard";
import { ClearSessionModal } from "@/components/ClearSessionModal";
import { EdgeSpacingModal } from "@/components/EdgeSpacingModal";
import { FontFamilyModal } from "@/components/FontFamilyModal";
import { FontSettingsCard } from "@/components/FontSettingsCard";
import { SettingRow } from "@/components/SettingRow";
import { ThemeModal } from "@/components/ThemeModal";
import { useAppTheme } from "@/hooks/useAppTheme";
import { colors } from "@/lib/colors";
import {
  loadSettings,
  saveSettings,
  type AppSettings,
  type ThemePreference,
} from "@/lib/settingsStore";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { buzz } from "@/lib/haptics";

export default function SettingsScreen() {
  const { isDark, theme, setTheme } = useAppTheme();

  const [settings, setSettings] = useState(loadSettings);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showSpacingModal, setShowSpacingModal] = useState(false);
  const [showFontFamilyModal, setShowFontFamilyModal] = useState(false);
  const [showClearSessionModal, setShowClearSessionModal] = useState(false);
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateFields = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (saveTimeout.current) clearTimeout(saveTimeout.current);
      saveTimeout.current = setTimeout(() => saveSettings(next), 200);
      return next;
    });
  }, []);

  const update = useCallback(
    <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      updateFields({ [key]: value } as Partial<AppSettings>);
    },
    [updateFields],
  );

  const handleConfirmTheme = useCallback(
    (nextTheme: ThemePreference) => {
      if (saveTimeout.current) {
        clearTimeout(saveTimeout.current);
        saveTimeout.current = null;
      }
      setTheme(nextTheme);
      setSettings((prev) => ({ ...prev, theme: nextTheme }));
    },
    [setTheme],
  );

  const bg = isDark ? "bg-dark-500" : "bg-white-100";
  const headerBg = isDark ? "bg-dark-600" : "bg-white-200";
  const textPrimary = isDark ? "text-dark-100" : "text-white-900";
  const textSecondary = isDark ? "text-dark-200" : "text-white-600";
  const cardBg = isDark ? "bg-dark-600" : "bg-white-50";
  const cardBorder = isDark ? "border-dark-400" : "border-white-300";
  const iconColor = isDark ? colors.dark[200] : colors.white[600];

  return (
    <SafeAreaView className={`flex-1 ${bg}`} edges={["top", "bottom"]}>
      {/* Header */}
      <View className={`flex-row items-center gap-3 px-4 py-3 ${headerBg}`}>
        <TouchableOpacity
          onPress={() => {
            buzz();
            router.back();
          }}
          className="p-1"
        >
          <Feather name="arrow-left" size={22} color={iconColor} />
        </TouchableOpacity>
        <Text className={`text-lg font-bold ${textPrimary}`}>Settings</Text>
      </View>

      <ScrollView className="flex-1 px-4 py-4">
        <AppearanceSettingsCard
          isDark={isDark}
          theme={theme}
          showLineNumbers={settings.showLineNumbers}
          highlightLine={settings.highlightLine}
          onThemePress={() => setShowThemeModal(true)}
          onToggleLineNumbers={() =>
            update("showLineNumbers", !settings.showLineNumbers)
          }
          onToggleHighlightLine={() =>
            update("highlightLine", !settings.highlightLine)
          }
        />

        {/* Section 2: Font Settings */}
        <FontSettingsCard
          fontSize={settings.fontSize}
          fontFamily={settings.fontFamily ?? "system"}
          isDark={isDark}
          onFontSizeChange={(size) => update("fontSize", size)}
          onFontFamilyPress={() => setShowFontFamilyModal(true)}
        />

        {/* Section 3: Editor Settings */}
        <View className={`rounded-lg border p-4 ${cardBg} ${cardBorder}`}>
          <Text
            className={`text-xs font-semibold uppercase mb-3 ${textSecondary}`}
          >
            Editor Settings
          </Text>

          <TouchableOpacity
            onPress={() => setShowSpacingModal(true)}
            className={`flex-row items-center justify-between py-3 ${
              isDark ? "border-dark-400" : "border-white-300"
            } border-b`}
          >
            <View className="flex-row items-center flex-1 mr-4">
              <View className="mr-3">
                <MaterialIcons name="space-bar" size={22} color={iconColor} />
              </View>
              <View className="flex-1">
                <Text className={`text-sm font-medium ${textPrimary}`}>
                  Edge spacing
                </Text>
                <Text className={`text-xs mt-0.5 ${textSecondary}`}>
                  Horizontal spacing from screen edges
                </Text>
              </View>
            </View>
            <View className="flex-row items-center gap-1.5">
              <Text className={`text-sm font-bold ${textPrimary}`}>
                {settings.edgeSpacing}dps
              </Text>
              <Feather name="chevron-right" size={18} color={iconColor} />
            </View>
          </TouchableOpacity>

          <SettingRow
            icon={
              <MaterialIcons name="wrap-text" size={22} color={iconColor} />
            }
            label="Word wrap"
            description="Wrap long lines to fit within the screen width"
            isDark={isDark}
            enabled={settings.wordWrap}
            onToggle={() => update("wordWrap", !settings.wordWrap)}
          />

          <SettingRow
            icon={<MaterialIcons name="keyboard" size={22} color={iconColor} />}
            label="Open keyboard at start"
            description="Automatically focus editor and show keyboard on launch"
            isDark={isDark}
            enabled={settings.openKeyboardAtStart}
            onToggle={() =>
              update("openKeyboardAtStart", !settings.openKeyboardAtStart)
            }
          />

          <SettingRow
            icon={
              <MaterialIcons name="restart-alt" size={22} color={iconColor} />
            }
            label="Clear session on restart"
            description="Start with a fresh empty tab on launch instead of restoring text"
            isDark={isDark}
            enabled={settings.clearSessionOnRestart}
            onToggle={() => {
              if (settings.clearSessionOnRestart) {
                update("clearSessionOnRestart", false);
              } else {
                setShowClearSessionModal(true);
              }
            }}
            isLast
          />
        </View>

        {/* Section 4: About */}
        <AboutSettingsCard isDark={isDark} />
      </ScrollView>

      {/* Theme Modal */}
      <ThemeModal
        visible={showThemeModal}
        value={theme}
        isDark={isDark}
        onClose={() => setShowThemeModal(false)}
        onConfirm={handleConfirmTheme}
      />

      {/* Edge Spacing Modal */}
      <EdgeSpacingModal
        visible={showSpacingModal}
        value={settings.edgeSpacing}
        isDark={isDark}
        onClose={() => setShowSpacingModal(false)}
        onConfirm={(val) => update("edgeSpacing", val)}
      />

      {/* Font Family Modal */}
      <FontFamilyModal
        visible={showFontFamilyModal}
        value={settings.fontFamily ?? "system"}
        isDark={isDark}
        onClose={() => setShowFontFamilyModal(false)}
        onConfirm={(family) => update("fontFamily", family)}
      />

      {/* Clear Session Confirmation Modal */}
      <ClearSessionModal
        visible={showClearSessionModal}
        isDark={isDark}
        onCancel={() => setShowClearSessionModal(false)}
        onConfirm={() => {
          setShowClearSessionModal(false);
          update("clearSessionOnRestart", true);
        }}
      />
    </SafeAreaView>
  );
}
