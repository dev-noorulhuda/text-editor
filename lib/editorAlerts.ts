import { saveFile, saveFileAs } from "@/lib/fileHelpers";
import { deleteFileContent, generateId } from "@/lib/tabStore";
import type { FileData, FileResult } from "@/types/editorTypes";

export const getTabsAfterClose = (
  prev: FileData[],
  id: string,
  activeFileId: string,
): { updated: FileData[]; nextActiveId?: string } => {
  if (prev.length <= 1) {
    const newId = generateId();
    const newFile: FileData = {
      id: newId,
      name: "Untitled",
      content: "",
      savedContent: "",
      uri: null,
      isModified: false,
    };
    return { updated: [newFile], nextActiveId: newId };
  }

  const closedIndex = prev.findIndex((f) => f.id === id);
  const updated = prev.filter((f) => f.id !== id);
  let nextActiveId: string | undefined;

  if (activeFileId === id) {
    const nextIndex = Math.min(
      closedIndex === -1 ? 0 : closedIndex,
      updated.length - 1,
    );
    const nextActive = updated[Math.max(0, nextIndex)];
    if (nextActive) {
      nextActiveId = nextActive.id;
    }
  }

  return { updated, nextActiveId };
};

const normalizeUri = (uri: string): string => {
  try {
    return decodeURIComponent(uri).replace(/\/+$/, "");
  } catch {
    return uri.replace(/\/+$/, "");
  }
};

const findExistingTab = (
  prev: FileData[],
  uri: string | null,
  name: string,
  content: string,
): FileData | undefined => {
  if (uri) {
    const normalized = normalizeUri(uri);
    const byUri = prev.find((f) => f.uri && normalizeUri(f.uri) === normalized);
    if (byUri) return byUri;
  }
  if (name !== "Untitled") {
    const lowerName = name.toLowerCase();
    return prev.find(
      (f) =>
        f.uri !== null &&
        f.name.toLowerCase() === lowerName &&
        f.content === content,
    );
  }
  return undefined;
};

export const mergeOpenedFile = (
  prev: FileData[],
  result: FileResult,
): { updated: FileData[]; targetId: string; content: string } => {
  const content = result.content ?? "";
  const uri = result.uri ?? null;
  const name = result.fileName ?? "Untitled";

  const existing = findExistingTab(prev, uri, name, content);
  if (existing) {
    const updated = prev.map((f) =>
      f.id === existing.id && !f.isModified
        ? { ...f, content, savedContent: content, name }
        : f,
    );
    return {
      updated,
      targetId: existing.id,
      content: existing.isModified ? existing.content : content,
    };
  }

  const newId = generateId();
  const newFile: FileData = {
    id: newId,
    name,
    content,
    savedContent: content,
    uri,
    isModified: false,
  };

  const onlyTab = prev.length === 1 ? prev[0] : undefined;
  if (
    onlyTab &&
    !onlyTab.uri &&
    !onlyTab.isModified &&
    onlyTab.content === ""
  ) {
    deleteFileContent(onlyTab.id);
    return { updated: [newFile], targetId: newId, content };
  }

  return { updated: [...prev, newFile], targetId: newId, content };
};

export const mergeOpenedFilesBatch = (
  prev: FileData[],
  results: FileResult[],
): { updated: FileData[]; lastTargetId: string; savedEntries: [string, string][] } => {
  let nextFiles = prev;
  let lastTargetId = "";
  const savedEntries: [string, string][] = [];

  for (const result of results) {
    if (!result.success || result.content === undefined) continue;
    const merged = mergeOpenedFile(nextFiles, result);
    nextFiles = merged.updated;
    if (merged.targetId) {
      lastTargetId = merged.targetId;
      savedEntries.push([merged.targetId, merged.content]);
    }
  }

  return { updated: nextFiles, lastTargetId, savedEntries };
};

export const reorderFiles = (
  prev: FileData[],
  fromIndex: number,
  toIndex: number,
): FileData[] => {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= prev.length ||
    toIndex >= prev.length
  ) {
    return prev;
  }
  const moved = prev[fromIndex];
  if (!moved) return prev;
  const without = prev.filter((_, idx) => idx !== fromIndex);
  return [...without.slice(0, toIndex), moved, ...without.slice(toIndex)];
};

export const saveAndCloseFile = async (
  target: FileData,
  onClose: (id: string) => void,
): Promise<boolean> => {
  if (target.uri) {
    const res = await saveFile(target.content, target.uri);
    if (res.success) {
      onClose(target.id);
      return true;
    }
  }

  const res = await saveFileAs(target.content, target.name);
  if (res.success) {
    onClose(target.id);
    return true;
  }
  return false;
};
