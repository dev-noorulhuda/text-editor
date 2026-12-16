import {
  DraggableTabItem,
  type TabLayoutRect,
} from "@/components/DraggableTabItem";
import { colors } from "@/lib/colors";
import { buzz } from "@/lib/haptics";
import type { TabsProps } from "@/types/editorTypes";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ScrollView,
  TouchableOpacity,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
} from "react-native";
import { useSharedValue } from "react-native-reanimated";

export const Tabs = ({
  files,
  activeFileId,
  isDark,
  onSelect,
  onClose,
  onNew,
  onReorder,
}: TabsProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const dragIndex = useSharedValue(-1);
  const hoverIndex = useSharedValue(-1);
  const dragTranslateX = useSharedValue(0);
  const tabLayouts = useSharedValue<TabLayoutRect[]>([]);
  const layoutsRef = useRef<TabLayoutRect[]>([]);
  const scrollViewRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (layoutsRef.current.length > files.length) {
      layoutsRef.current = layoutsRef.current.slice(0, files.length);
      tabLayouts.set([...layoutsRef.current]);
    }
  }, [files.length, tabLayouts]);

  const handleLayoutTab = useCallback(
    (index: number, e: LayoutChangeEvent) => {
      const { x, width } = e.nativeEvent.layout;
      layoutsRef.current[index] = { x, width };
      tabLayouts.set(layoutsRef.current.slice(0, files.length));
    },
    [files.length, tabLayouts],
  );

  const handleDragStart = useCallback(() => {
    setIsDragging(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, []);

  const handleHoverSwap = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const handleDragEnd = useCallback(
    (fromIndex: number, toIndex: number) => {
      setIsDragging(false);
      if (fromIndex >= 0 && toIndex >= 0 && fromIndex !== toIndex) {
        onReorder?.(fromIndex, toIndex);
      }
    },
    [onReorder],
  );

  const barBg = isDark ? "bg-dark-500" : "bg-white-200";
  const dividerBorder = isDark ? "border-dark-400" : "border-white-300";

  return (
    <View className={`flex-row items-center ${barBg}`}>
      <TouchableOpacity
        onPress={() => {
          buzz();
          onNew();
          scrollViewRef.current?.scrollTo({ x: 0, animated: true });
        }}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        className={`h-9 px-3.5 justify-center items-center border-r ${dividerBorder}`}
      >
        <Feather
          name="plus"
          size={16}
          color={isDark ? colors.dark[300] : colors.white[600]}
        />
      </TouchableOpacity>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        scrollEnabled={!isDragging}
        showsHorizontalScrollIndicator={false}
        className="flex-1"
      >
        {files.map((file, index) => (
          <DraggableTabItem
            key={file.id}
            file={file}
            index={index}
            tabCount={files.length}
            isActive={file.id === activeFileId}
            isDark={isDark}
            dragIndex={dragIndex}
            hoverIndex={hoverIndex}
            dragTranslateX={dragTranslateX}
            tabLayouts={tabLayouts}
            onLayoutTab={handleLayoutTab}
            onSelect={onSelect}
            onClose={onClose}
            onDragStart={handleDragStart}
            onHoverSwap={handleHoverSwap}
            onDragEnd={handleDragEnd}
          />
        ))}
      </ScrollView>
    </View>
  );
};
