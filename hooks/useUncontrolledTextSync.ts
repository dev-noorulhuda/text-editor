import { useCallback, useEffect, useRef, type ForwardedRef } from "react";
import type { TextInputInstance } from "react-native";

export const useUncontrolledTextSync = (
  normalizedContent: string,
  forwardedRef: ForwardedRef<TextInputInstance>,
  onChangeText: (text: string) => void,
) => {
  const localInputRef = useRef<TextInputInstance | null>(null);
  const lastNativeTextRef = useRef(normalizedContent);

  const setInputRef = useCallback(
    (node: TextInputInstance | null) => {
      localInputRef.current = node;
      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    },
    [forwardedRef],
  );

  useEffect(() => {
    if (normalizedContent !== lastNativeTextRef.current) {
      lastNativeTextRef.current = normalizedContent;
      localInputRef.current?.setNativeProps({ text: normalizedContent });
    }
  }, [normalizedContent]);

  const handleLocalChangeText = useCallback(
    (text: string) => {
      lastNativeTextRef.current = text.includes("\r")
        ? text.replace(/\r\n/g, "\n").replace(/\r/g, "\n")
        : text;
      onChangeText(text);
    },
    [onChangeText],
  );

  return { setInputRef, handleLocalChangeText };
};
