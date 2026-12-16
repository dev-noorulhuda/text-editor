export interface TextLayoutLine {
  text: string;
  y?: number;
  height?: number;
}

export const LINE_HEIGHT_RATIO = 1.4;
export const BASE_EDGE_SPACING = 14;
export const CONTENT_PADDING_TOP = 12;

export const getLineFromOffset = (text: string, offset: number): number => {
  const safeOffset = Math.max(0, Math.min(offset, text.length));
  let line = 1;
  for (let i = 0; i < safeOffset; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
};

export const getEstimatedCursor = (prev: string, next: string): number => {
  let diffStart = 0;
  const minLen = Math.min(prev.length, next.length);
  while (
    diffStart < minLen &&
    prev.charCodeAt(diffStart) === next.charCodeAt(diffStart)
  ) {
    diffStart++;
  }
  const delta = next.length - prev.length;
  return delta > 0 ? diffStart + delta : diffStart;
};

const getCharWidthFactor = (ch: string): number => {
  if ("ilIjtfr.,;:'`|! ".includes(ch)) return 0.3;
  if ("mwMW@#%&_".includes(ch)) return 0.78;
  if (ch >= "A" && ch <= "Z") return 0.62;
  return 0.52;
};

export const getOffsetFromTap = (
  content: string,
  x: number,
  y: number,
  padLeft: number,
  padTop: number,
  lineHeight: number,
  fontSize: number,
  isMonospace = false,
): number => {
  if (!content) return 0;
  const lines = content.split("\n");
  const lineIndex = Math.max(
    0,
    Math.min(
      Math.floor((y - padTop) / Math.max(lineHeight, 1)),
      lines.length - 1,
    ),
  );
  let offset = 0;
  for (let i = 0; i < lineIndex; i++) {
    offset += (lines[i]?.length ?? 0) + 1;
  }
  const lineText = lines[lineIndex] ?? "";
  const relX = Math.max(0, x - padLeft);
  if (isMonospace) {
    const col = Math.min(
      Math.round(relX / Math.max(fontSize * 0.6, 1)),
      lineText.length,
    );
    return offset + col;
  }
  let acc = 0;
  let col = 0;
  for (let i = 0; i < lineText.length; i++) {
    const w = getCharWidthFactor(lineText[i] ?? "") * fontSize;
    if (acc + w * 0.5 >= relX) break;
    acc += w;
    col++;
  }
  return offset + col;
};

export interface VisualLineInfo {
  label: string;
  start: number;
  end: number;
  y?: number;
  height?: number;
}

export const parseVisualLines = (
  nativeLines: TextLayoutLine[],
  content: string,
): VisualLineInfo[] => {
  if (nativeLines.length === 0) return [];
  let logLine = 1;
  let charIdx = 0;
  const parsed: VisualLineInfo[] = [];

  for (let i = 0; i < nativeLines.length; i++) {
    const line = nativeLines[i];
    if (!line) continue;

    const prevText = i > 0 ? nativeLines[i - 1]?.text || "" : "";
    const isStart =
      i === 0 || prevText.endsWith("\n") || prevText.endsWith("\r");

    const lineText = line.text || "";
    const start = charIdx;
    charIdx += lineText.length;

    parsed.push({
      label: isStart ? String(logLine++) : "",
      start,
      end: charIdx,
      y: line.y,
      height: line.height,
    });
  }

  const totalLogicalLines = content.split("\n").length;
  while (parsed.length < totalLogicalLines) {
    const lastParsed = parsed[parsed.length - 1];
    const defaultHeight = lastParsed?.height ?? 24;
    const lastY = (lastParsed?.y ?? 0) + (lastParsed ? defaultHeight : 0);
    parsed.push({
      label: String(logLine++),
      start: charIdx,
      end: charIdx,
      y: lastY,
      height: defaultHeight,
    });
  }

  return parsed;
};
