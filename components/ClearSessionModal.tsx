import { colors } from "@/lib/colors";
import { buzz } from "@/lib/haptics";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { useCallback } from "react";
import { Modal, Pressable, Text, TouchableOpacity, View } from "react-native";

interface ClearSessionModalProps {
  visible: boolean;
  isDark: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ClearSessionModal = ({
  visible,
  isDark,
  onCancel,
  onConfirm,
}: ClearSessionModalProps) => {
  const handleCancel = useCallback(() => {
    buzz();
    onCancel();
  }, [onCancel]);

  const handleConfirm = useCallback(() => {
    buzz();
    onConfirm();
  }, [onConfirm]);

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
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2.5 flex-1 mr-2">
              <MaterialIcons
                name="warning-amber"
                size={22}
                color={colors.danger[isDark ? "dark" : "light"]}
              />
              <Text className={`text-base font-bold ${textPrimary}`}>
                Clear Session on Restart?
              </Text>
            </View>
            <TouchableOpacity onPress={handleCancel} className="p-1">
              <Feather name="x" size={20} color={iconColor} />
            </TouchableOpacity>
          </View>

          <Text className={`text-sm leading-5 mb-5 ${textSecondary}`}>
            Turning this on will close all open files and discard any unsaved
            changes every time the app restarts.
          </Text>

          <View
            className={`flex-row items-center justify-end gap-2 pt-3 border-t ${cardBorder}`}
          >
            <TouchableOpacity onPress={handleCancel} className="py-2 px-3">
              <Text className={`text-sm font-medium ${textSecondary}`}>
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleConfirm} className="py-2 px-3">
              <Text
                className={`text-sm font-bold ${
                  isDark ? "text-red-400" : "text-red-500"
                }`}
              >
                Enable
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};
