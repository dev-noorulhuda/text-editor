import { colors } from "@/lib/colors";
import { buzz } from "@/lib/haptics";
import type { ThemePreference } from "@/lib/settingsStore";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { useCallback, useState } from "react";
import { Modal, Pressable, Text, TouchableOpacity, View } from "react-native";

interface ThemeModalProps {
  visible: boolean;
  value: ThemePreference;
  isDark: boolean;
  onClose: () => void;
  onConfirm: (value: ThemePreference) => void;
}

const THEME_OPTIONS: {
  id: ThemePreference;
  label: string;
  description: string;
  icon: "brightness-auto" | "dark-mode" | "light-mode";
}[] = [
  {
    id: "system",
    label: "System",
    description: "Follow your device light or dark mode",
    icon: "brightness-auto",
  },
  {
    id: "dark",
    label: "Dark",
    description: "Dark background with high-contrast text",
    icon: "dark-mode",
  },
  {
    id: "light",
    label: "Light",
    description: "Clean light background for daytime",
    icon: "light-mode",
  },
];

export const ThemeModal = ({
  visible,
  value,
  isDark,
  onClose,
  onConfirm,
}: ThemeModalProps) => {
  const [prevVisible, setPrevVisible] = useState(visible);
  const [prevPropValue, setPrevPropValue] = useState(value);
  const [selectedTheme, setSelectedTheme] = useState<ThemePreference>(value);

  if (visible !== prevVisible || value !== prevPropValue) {
    setPrevVisible(visible);
    setPrevPropValue(value);
    setSelectedTheme(value);
  }

  const handleDefault = useCallback(() => {
    buzz();
    setSelectedTheme("system");
  }, []);

  const handleCancel = useCallback(() => {
    buzz();
    setSelectedTheme(value);
    onClose();
  }, [value, onClose]);

  const handleOk = useCallback(() => {
    buzz();
    onConfirm(selectedTheme);
    onClose();
  }, [selectedTheme, onConfirm, onClose]);

  const textPrimary = isDark ? "text-dark-100" : "text-white-900";
  const textSecondary = isDark ? "text-dark-300" : "text-white-500";
  const modalBg = isDark ? "bg-dark-600" : "bg-white-50";
  const cardBorder = isDark ? "border-dark-400" : "border-white-300";
  const iconColor = isDark ? colors.dark[200] : colors.white[600];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <Pressable
        onPress={handleCancel}
        className="flex-1 items-center justify-center bg-black/60 px-4"
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl ${modalBg} ${cardBorder}`}
        >
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2.5">
              <MaterialIcons name="palette" size={20} color={iconColor} />
              <Text className={`text-base font-bold ${textPrimary}`}>Theme</Text>
            </View>
            <TouchableOpacity onPress={handleCancel} className="p-1">
              <Feather name="x" size={20} color={iconColor} />
            </TouchableOpacity>
          </View>

          <View className="gap-2.5">
            {THEME_OPTIONS.map((option) => {
              const isSelected = selectedTheme === option.id;
              return (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => {
                    buzz();
                    setSelectedTheme(option.id);
                  }}
                  activeOpacity={0.7}
                  className={`p-3 rounded-xl border flex-row items-center justify-between ${
                    isSelected
                      ? isDark
                        ? "border-dark-100 bg-dark-500"
                        : "border-white-800 bg-white-200"
                      : `${cardBorder} ${isDark ? "bg-dark-600" : "bg-white-100"}`
                  }`}
                >
                  <View className="flex-row items-center flex-1 mr-3 gap-3">
                    <MaterialIcons
                      name={option.icon}
                      size={20}
                      color={
                        isSelected
                          ? isDark
                            ? colors.dark[50]
                            : colors.white[900]
                          : iconColor
                      }
                    />
                    <View className="flex-1">
                      <Text className={`text-sm font-semibold ${textPrimary}`}>
                        {option.label}
                      </Text>
                      <Text className={`text-xs mt-0.5 ${textSecondary}`}>
                        {option.description}
                      </Text>
                    </View>
                  </View>
                  {isSelected ? (
                    <Feather
                      name="check"
                      size={18}
                      color={isDark ? colors.dark[50] : colors.white[900]}
                    />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>

          <View
            className={`flex-row items-center justify-between mt-6 pt-3 border-t ${cardBorder}`}
          >
            <TouchableOpacity onPress={handleDefault} className="py-2 px-3">
              <Text className={`text-sm font-medium ${textSecondary}`}>
                Default
              </Text>
            </TouchableOpacity>

            <View className="flex-row items-center gap-2">
              <TouchableOpacity onPress={handleCancel} className="py-2 px-3">
                <Text className={`text-sm font-medium ${textSecondary}`}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleOk} className="py-2 px-3">
                <Text className={`text-sm font-bold ${textPrimary}`}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};
