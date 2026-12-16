import { LinkedTextLayer } from "@/components/LinkedTextLayer";
import { useUncontrolledTextSync } from "@/hooks/useUncontrolledTextSync";
import { getEditorPalette } from "@/lib/colors";
import { CONTENT_PADDING_TOP, getOffsetFromTap } from "@/lib/editorHelpers";
import { buzz } from "@/lib/haptics";
import {
  findLinkAtOffset,
  openUrlInBrowser,
  splitTextWithLinks,
} from "@/lib/linkHelpers";
import { mergeSegmentsWithMatches } from "@/lib/searchHelpers";
import type { EditorCanvasProps } from "@/types/editorTypes";
import { forwardRef, useCallback, useEffect, useMemo, useRef } from "react";
import {
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputSelectionChangeEvent,
} from "react-native";

export const EditorCanvas = forwardRef<TextInputInstance, EditorCanvasProps>(
  (
    {
      editable,
      fontSize,
      lineHeight,
      resolvedFont,
      isDark,
      padLeft,
      wordWrap,
      canvasWidth,
      totalHeight,
      highlightLine,
      highlightTop,
      currentLineHeight,
      normalizedContent,
      searchMatches = [],
      activeMatchIndex = -1,
      handleTextLayout,
      handleChangeText,
      handleSelectionChange,
      onActiveLinkChange,
      onPreFocusOffset,
      onTapBlank,
      onReadOnlyNotice,
    },
    ref,
  ) => {
    const linkTappedRef = useRef(false);
    const isFocusedRef = useRef(false);
    const { setInputRef, handleLocalChangeText } = useUncontrolledTextSync(
      normalizedContent,
      ref,
      handleChangeText,
    );

    const segments = useMemo(
      () => splitTextWithLinks(normalizedContent),
      [normalizedContent],
    );
    const hasLinks = useMemo(
      () => segments.some((seg) => seg.isLink),
      [segments],
    );
    const hasMatches = searchMatches.length > 0;
    const needsRichOverlay = hasLinks || hasMatches;
    const styledRuns = useMemo(
      () =>
        mergeSegmentsWithMatches(segments, searchMatches, activeMatchIndex),
      [segments, searchMatches, activeMatchIndex],
    );

    useEffect(() => {
      if (!hasLinks || !editable) onActiveLinkChange?.(null);
    }, [hasLinks, editable, onActiveLinkChange]);

    const handleSelection = useCallback(
      (e: TextInputSelectionChangeEvent) => {
        handleSelectionChange(e);
        if (!onActiveLinkChange) return;
        const { start, end } = e.nativeEvent.selection;
        onActiveLinkChange(
          start === end && hasLinks
            ? findLinkAtOffset(normalizedContent, start)
            : null,
        );
      },
      [handleSelectionChange, onActiveLinkChange, hasLinks, normalizedContent],
    );

    const handleLinkPress = useCallback((url: string) => {
      linkTappedRef.current = true;
      buzz();
      void openUrlInBrowser(url);
      setTimeout(() => { linkTappedRef.current = false; }, 250);
    }, []);

    const handleTouchStart = useCallback(
      (e: { nativeEvent: { locationX: number; locationY: number } }) => {
        if (isFocusedRef.current || !onPreFocusOffset) return;
        const { locationX, locationY } = e.nativeEvent;
        const isMono = resolvedFont === "monospace" || resolvedFont === "Menlo";
        onPreFocusOffset(
          getOffsetFromTap(normalizedContent, locationX, locationY, padLeft, CONTENT_PADDING_TOP, lineHeight, fontSize, isMono),
        );
      },
      [onPreFocusOffset, resolvedFont, normalizedContent, padLeft, lineHeight, fontSize],
    );

    const palette = getEditorPalette(isDark);
    const typographyStyle = {
      fontSize,
      lineHeight,
      fontFamily: resolvedFont,
      includeFontPadding: false,
    } as const;
    const canvasPadding = { left: padLeft, right: 6, top: CONTENT_PADDING_TOP, bottom: 24 };
    const sharedLayerProps = {
      content: normalizedContent,
      runs: styledRuns,
      textColor: palette.textColor,
      placeholderColor: palette.placeholderColor,
      linkColor: palette.linkColor,
      matchBg: palette.matchBg,
      activeMatchBg: palette.activeMatchBg,
      baseStyle: typographyStyle,
      padding: canvasPadding,
    };

    return (
      <View
        onTouchEnd={(e) => {
          if (!editable) {
            if (!linkTappedRef.current) onReadOnlyNotice?.();
          } else if (e.target === e.currentTarget) {
            onTapBlank();
          }
        }}
        style={{
          flex: 1,
          width: wordWrap ? "100%" : canvasWidth,
          minHeight: totalHeight,
          position: "relative",
        }}
      >
        {wordWrap && (
          <Text
            onTextLayout={handleTextLayout}
            textBreakStrategy="simple"
            style={{
              ...typographyStyle,
              position: "absolute",
              opacity: 0,
              left: padLeft,
              right: 6,
              pointerEvents: "none",
            }}
          >
            {normalizedContent.endsWith("\n") ? `${normalizedContent} ` : normalizedContent}
          </Text>
        )}

        {highlightLine && (
          <View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: highlightTop + CONTENT_PADDING_TOP,
              height: currentLineHeight,
              backgroundColor: palette.lineHighlightBg,
              pointerEvents: "none",
            }}
          />
        )}

        {!editable ? (
          <LinkedTextLayer
            mode="readonly"
            {...sharedLayerProps}
            totalHeight={totalHeight}
            onLinkPress={handleLinkPress}
          />
        ) : (
          <>
            {!normalizedContent && (
              <Text
                pointerEvents="none"
                style={{
                  ...typographyStyle,
                  position: "absolute",
                  left: canvasPadding.left,
                  top: canvasPadding.top,
                  color: palette.placeholderColor,
                }}
              >
                Write something...
              </Text>
            )}

            {needsRichOverlay && (
              <LinkedTextLayer mode="backdrop" {...sharedLayerProps} />
            )}

            <TextInput
              key={resolvedFont}
              ref={setInputRef}
              textBreakStrategy="simple"
              style={{
                ...typographyStyle,
                paddingLeft: canvasPadding.left,
                paddingRight: canvasPadding.right,
                paddingTop: canvasPadding.top,
                paddingBottom: canvasPadding.bottom,
                backgroundColor: "transparent",
                color: needsRichOverlay ? palette.invisibleInputColor : palette.textColor,
                flex: 1,
                minHeight: totalHeight,
                width: "100%",
                textAlignVertical: "top",
              }}
              cursorColor={palette.textColor}
              selectionColor={palette.selectionColor}
              multiline
              scrollEnabled={false}
              defaultValue={normalizedContent}
              editable
              onFocus={() => { isFocusedRef.current = true; }}
              onBlur={() => { isFocusedRef.current = false; }}
              onTouchStart={handleTouchStart}
              onChangeText={handleLocalChangeText}
              onSelectionChange={handleSelection}
              textAlignVertical="top"
              underlineColorAndroid="transparent"
              autoCapitalize="none"
              autoCorrect={false}
              showSoftInputOnFocus
            />
          </>
        )}
      </View>
    );
  },
);

EditorCanvas.displayName = "EditorCanvas";
export default EditorCanvas;
