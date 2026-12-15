import { EditorCanvas } from "@/components/EditorCanvas";
import { EditorGutter } from "@/components/EditorGutter";
import { LinkBanner } from "@/components/LinkBanner";
import { useEditorLayout } from "@/hooks/useEditorLayout";
import { useEditorScroll } from "@/hooks/useEditorScroll";
import { colors } from "@/lib/colors";
import {
  CONTENT_PADDING_TOP,
  LINE_HEIGHT_RATIO,
} from "@/lib/editorHelpers";
import { resolveFontFamily } from "@/lib/fontHelpers";
import type { EditorProps } from "@/types/editorTypes";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  ScrollView,
  View,
  type DimensionValue,
  type TextInputInstance,
} from "react-native";

export const Editor = ({
  content,
  isDark,
  editable,
  fontSize,
  fontFamily = "system",
  edgeSpacing,
  highlightLine,
  showLineNumbers,
  wordWrap = false,
  currentLine,
  jumpSeq = 0,
  autoFocus,
  searchMatches,
  activeMatchIndex,
  onChangeText,
  onSelectionChange,
  onReadOnlyNotice,
}: EditorProps) => {
  const lineHeight = Math.round(fontSize * LINE_HEIGHT_RATIO);
  const inputRef = useRef<TextInputInstance>(null);
  const [activeLine, setActiveLine] = useState(currentLine);
  const [prevJumpSeq, setPrevJumpSeq] = useState(jumpSeq);
  const [activeLinkUrl, setActiveLinkUrl] = useState<string | null>(null);

  if (jumpSeq !== prevJumpSeq) {
    setPrevJumpSeq(jumpSeq);
    setActiveLine(currentLine);
  }

  const normalizedContent = useMemo(
    () => content.replace(/\r\n/g, "\n").replace(/\r/g, "\n"),
    [content],
  );
  const effectiveActiveLine = normalizedContent === "" ? 1 : activeLine;

  useEffect(() => {
    if (!autoFocus || !editable) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 100);
    return () => clearTimeout(timer);
  }, [autoFocus, editable]);

  const lines = useMemo(
    () => normalizedContent.split("\n"),
    [normalizedContent],
  );

  const handleSelection = useCallback(
    (line: number) => {
      setActiveLine(line);
      onSelectionChange?.(line);
    },
    [onSelectionChange],
  );

  const {
    visualLines,
    highlightTop,
    currentLineHeight,
    handleTextLayout,
    handleSelectionChange,
    handleChangeText,
  } = useEditorLayout({
    normalizedContent,
    wordWrap,
    activeLine: effectiveActiveLine,
    lineHeight,
    onSelectionChange: handleSelection,
    onChangeText,
  });

  const {
    scrollViewRef,
    keyboardHeight,
    viewportHeight,
    viewportWidth,
    handleScroll,
    handleLayout,
  } = useEditorScroll({
    highlightTop,
    currentLineHeight,
  });

  const gutterWidth = useMemo(() => {
    const digitCount = Math.max(String(lines.length).length, 1);
    const charWidth = Math.max(Math.ceil((fontSize - 2) * 0.65), 7);
    return digitCount * charWidth + 14;
  }, [lines.length, fontSize]);

  const maxLineLength = useMemo(
    () => lines.reduce((max, l) => Math.max(max, l.length), 0),
    [lines],
  );

  const padLeft = showLineNumbers ? 6 : 0;
  const horizontalPadding = showLineNumbers
    ? (edgeSpacing ?? 0)
    : Math.max(edgeSpacing ?? 0, 12);
  const availableCanvasWidth = Math.max(
    0,
    viewportWidth - horizontalPadding * 2 - (showLineNumbers ? gutterWidth : 0),
  );
  const textContentWidth =
    maxLineLength * Math.ceil(fontSize * 0.65) + padLeft + 20;
  const isWiderThanAvailable =
    !wordWrap && textContentWidth > availableCanvasWidth;
  const canvasWidth: DimensionValue = isWiderThanAvailable
    ? textContentWidth
    : wordWrap
      ? "100%"
      : availableCanvasWidth;
  const gutterColor = isDark ? colors.dark[300] : colors.white[500];
  const resolvedFont = resolveFontFamily(fontFamily);
  const rowCount = Math.max(
    wordWrap && visualLines.length > 0 ? visualLines.length : 0,
    lines.length,
  );
  const textContentHeight = CONTENT_PADDING_TOP + rowCount * lineHeight + 24;
  const totalHeight =
    textContentHeight > viewportHeight ? textContentHeight : undefined;

  const focusInput = useCallback(() => {
    if (editable && !normalizedContent) {
      inputRef.current?.focus();
    }
  }, [editable, normalizedContent]);

  const handlePreFocusOffset = useCallback((offset: number) => {
    inputRef.current?.setSelection(offset, offset);
  }, []);

  const canvasElement = (
    <EditorCanvas
      ref={inputRef}
      editable={editable}
      fontSize={fontSize}
      lineHeight={lineHeight}
      resolvedFont={resolvedFont}
      isDark={isDark}
      padLeft={padLeft}
      wordWrap={wordWrap}
      canvasWidth={canvasWidth}
      totalHeight={totalHeight}
      highlightLine={highlightLine}
      highlightTop={highlightTop}
      currentLineHeight={currentLineHeight}
      normalizedContent={normalizedContent}
      searchMatches={searchMatches}
      activeMatchIndex={activeMatchIndex}
      handleTextLayout={handleTextLayout}
      handleChangeText={handleChangeText}
      handleSelectionChange={handleSelectionChange}
      onActiveLinkChange={setActiveLinkUrl}
      onPreFocusOffset={handlePreFocusOffset}
      onTapBlank={focusInput}
      onReadOnlyNotice={onReadOnlyNotice}
    />
  );

  return (
    <View className="flex-1">
      <ScrollView
        ref={scrollViewRef}
        onScroll={handleScroll}
        onLayout={handleLayout}
        scrollEventThrottle={16}
        style={{ flex: 1, marginBottom: Platform.OS === "ios" ? keyboardHeight : 0 }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
      >
        <View
          onTouchEnd={(e) => {
            if (editable && e.target === e.currentTarget) {
              focusInput();
            }
          }}
          style={{
            flexDirection: "row",
            flex: 1,
            minHeight: totalHeight,
            paddingLeft: horizontalPadding,
            paddingRight: horizontalPadding,
          }}
        >
          {showLineNumbers && (
            <EditorGutter
              lines={lines}
              visualLines={visualLines}
              wordWrap={wordWrap}
              gutterWidth={gutterWidth}
              lineHeight={lineHeight}
              fontSize={fontSize}
              gutterColor={gutterColor}
              resolvedFont={resolvedFont}
              paddingTop={CONTENT_PADDING_TOP}
            />
          )}

          {wordWrap ? (
            <View className="flex-1">{canvasElement}</View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="flex-1"
              contentContainerStyle={{
                flexGrow: 1,
                minHeight: totalHeight,
              }}
              keyboardShouldPersistTaps="handled"
            >
              {canvasElement}
            </ScrollView>
          )}
        </View>
      </ScrollView>

      <LinkBanner
        url={editable ? activeLinkUrl : null}
        keyboardHeight={keyboardHeight}
        isDark={isDark}
      />
    </View>
  );
};
