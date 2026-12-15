import { CONTENT_PADDING_TOP } from "@/lib/editorHelpers";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Dimensions,
  Keyboard,
  Platform,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from "react-native";

interface UseEditorScrollProps {
  highlightTop: number;
  currentLineHeight: number;
}

export const useEditorScroll = ({
  highlightTop,
  currentLineHeight,
}: UseEditorScrollProps) => {
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(
    () => Dimensions.get("window").height,
  );
  const [viewportWidth, setViewportWidth] = useState(
    () => Dimensions.get("window").width,
  );
  const scrollYRef = useRef(0);
  const layoutHeightRef = useRef(0);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    const scrollToCaret = () => {
      const currentVisibleHeight = layoutHeightRef.current || viewportHeight;
      if (currentVisibleHeight <= 0) return;

      const lineTop = highlightTop + CONTENT_PADDING_TOP;
      const lineBottom = lineTop + currentLineHeight + 24;
      const scrollY = scrollYRef.current;

      if (lineBottom > scrollY + currentVisibleHeight) {
        scrollViewRef.current?.scrollTo({
          y: Math.max(0, lineBottom - currentVisibleHeight + 20),
          animated: true,
        });
      } else if (lineTop < scrollY) {
        scrollViewRef.current?.scrollTo({
          y: Math.max(0, lineTop - 20),
          animated: true,
        });
      }
    };

    const t1 = setTimeout(scrollToCaret, 60);
    const t2 = keyboardHeight > 0 ? setTimeout(scrollToCaret, 220) : null;

    return () => {
      clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, [highlightTop, currentLineHeight, keyboardHeight, viewportHeight]);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollYRef.current = e.nativeEvent.contentOffset.y;
    },
    [],
  );

  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const { height, width } = e.nativeEvent.layout;
      layoutHeightRef.current = height;
      if (height > 0) setViewportHeight(height);
      if (width > 0) setViewportWidth(width);
    },
    [],
  );

  return {
    scrollViewRef,
    keyboardHeight,
    viewportHeight,
    viewportWidth,
    handleScroll,
    handleLayout,
  };
};
