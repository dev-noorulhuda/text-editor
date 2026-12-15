import {
  loadSettings,
  resolveTheme,
  saveSettings,
  type FontFamily,
  type ThemePreference,
} from "@/lib/settingsStore";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

export const useEditorSettings = () => {
  const saved = useRef(loadSettings());

  const [isEditable, setIsEditable] = useState(saved.current.isEditable);
  const [fontSize, setFontSize] = useState(saved.current.fontSize);
  const [fontFamily, setFontFamily] = useState<FontFamily>(
    saved.current.fontFamily ?? "system",
  );
  const [theme, setTheme] = useState<ThemePreference>(saved.current.theme);
  const [highlightLine, setHighlightLine] = useState(
    saved.current.highlightLine,
  );
  const [showLineNumbers, setShowLineNumbers] = useState(
    saved.current.showLineNumbers,
  );
  const [wordWrap, setWordWrap] = useState(saved.current.wordWrap ?? false);
  const [edgeSpacing, setEdgeSpacing] = useState(saved.current.edgeSpacing);
  const [openKeyboardAtStart, setOpenKeyboardAtStart] = useState(
    saved.current.openKeyboardAtStart,
  );
  const [clearSessionOnRestart, setClearSessionOnRestart] = useState(
    saved.current.clearSessionOnRestart ?? false,
  );

  const colorScheme = resolveTheme(theme);

  useEffect(() => {
    saveSettings({
      theme,
      colorScheme: resolveTheme(theme),
      isEditable,
      fontSize,
      fontFamily,
      highlightLine,
      showLineNumbers,
      wordWrap,
      edgeSpacing,
      openKeyboardAtStart,
      clearSessionOnRestart,
    });
  }, [
    theme,
    isEditable,
    fontSize,
    fontFamily,
    highlightLine,
    showLineNumbers,
    wordWrap,
    edgeSpacing,
    openKeyboardAtStart,
    clearSessionOnRestart,
  ]);

  useFocusEffect(
    useCallback(() => {
      const fresh = loadSettings();
      setTheme(fresh.theme);
      setHighlightLine(fresh.highlightLine);
      setShowLineNumbers(fresh.showLineNumbers);
      setWordWrap(fresh.wordWrap ?? false);
      setFontSize(fresh.fontSize);
      setFontFamily(fresh.fontFamily ?? "system");
      setEdgeSpacing(fresh.edgeSpacing);
      setOpenKeyboardAtStart(fresh.openKeyboardAtStart);
      setClearSessionOnRestart(fresh.clearSessionOnRestart ?? false);
    }, []),
  );

  return {
    isEditable,
    fontSize,
    fontFamily,
    theme,
    colorScheme,
    highlightLine,
    showLineNumbers,
    wordWrap,
    edgeSpacing,
    openKeyboardAtStart,
    clearSessionOnRestart,
    toggleEditable: useCallback(() => setIsEditable((prev) => !prev), []),
    increaseFontSize: useCallback(
      () => setFontSize((prev) => Math.min(prev + 2, 40)),
      [],
    ),
    decreaseFontSize: useCallback(
      () => setFontSize((prev) => Math.max(prev - 2, 10)),
      [],
    ),
    toggleColorScheme: useCallback(
      () =>
        setTheme((prev) => (resolveTheme(prev) === "dark" ? "light" : "dark")),
      [],
    ),
    toggleHighlightLine: useCallback(
      () => setHighlightLine((prev) => !prev),
      [],
    ),
    toggleShowLineNumbers: useCallback(
      () => setShowLineNumbers((prev) => !prev),
      [],
    ),
    toggleWordWrap: useCallback(() => setWordWrap((prev) => !prev), []),
    increaseEdgeSpacing: useCallback(
      () => setEdgeSpacing((prev) => Math.min(prev + 2, 40)),
      [],
    ),
    decreaseEdgeSpacing: useCallback(
      () => setEdgeSpacing((prev) => Math.max(prev - 2, 0)),
      [],
    ),
  };
};
