import { useEditorHistory } from "@/hooks/useEditorHistory";
import { useEditorSettings } from "@/hooks/useEditorSettings";
import { useIncomingFile } from "@/hooks/useIncomingFile";
import { useTabClose } from "@/hooks/useTabClose";
import { mergeOpenedFile, reorderFiles } from "@/lib/editorAlerts";
import {
  openFile,
  openFileFromUri,
  saveFile,
  saveFileAs,
} from "@/lib/fileHelpers";
import { renameFileOnDisk } from "@/lib/filePathUtils";
import {
  generateId,
  loadActiveTabId,
  loadInitialFiles,
  persistTabs,
  saveActiveTabId,
  saveFileContent,
} from "@/lib/tabStore";
import type { FileData, FileResult } from "@/types/editorTypes";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";

export type SaveOutcome = "saved" | "saved_as" | "cancelled";

export const useEditor = () => {
  const [files, setFiles] = useState<FileData[]>(loadInitialFiles);
  const [activeFileId, setActiveFileIdState] = useState(() => {
    const savedActiveId = loadActiveTabId();
    if (savedActiveId && files.some((f) => f.id === savedActiveId)) {
      return savedActiveId;
    }
    return files[0]?.id ?? "";
  });

  const setActiveFileId = useCallback((id: string) => {
    setActiveFileIdState(id);
    saveActiveTabId(id);
  }, []);

  const activeFile = files.find((f) => f.id === activeFileId) ?? files[0];
  const filesRef = useRef(files);
  filesRef.current = files;
  const activeFileRef = useRef(activeFile);
  activeFileRef.current = activeFile;

  const settings = useEditorSettings();
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const flushActive = () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
      if (activeFileRef.current) {
        saveFileContent(
          activeFileRef.current.id,
          activeFileRef.current.content,
        );
      }
    };

    const subscription = AppState.addEventListener(
      "change",
      (status: AppStateStatus) => {
        if (status === "background" || status === "inactive") {
          flushActive();
        }
      },
    );

    return () => {
      subscription.remove();
      flushActive();
    };
  }, []);

  const updateFile = useCallback((id: string, updates: Partial<FileData>) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...updates } : f)),
    );
  }, []);

  const { canUndo, canRedo, recordChange, handleUndo, handleRedo } =
    useEditorHistory(activeFile, updateFile, saveFileContent);

  const applyOpenedFile = useCallback(
    (result: FileResult) => {
      if (!result.success || result.content === undefined) return;
      const merged = mergeOpenedFile(filesRef.current, result);
      setFiles(merged.updated);
      persistTabs(merged.updated);

      if (merged.targetId) {
        setActiveFileId(merged.targetId);
        saveFileContent(merged.targetId, merged.content);
      }
    },
    [setActiveFileId],
  );

  const handleOpenUri = useCallback(
    async (uri: string) => {
      const result = await openFileFromUri(uri);
      applyOpenedFile(result);
    },
    [applyOpenedFile],
  );

  useIncomingFile((uri) => {
    void handleOpenUri(uri);
  });

  const handleContentChange = useCallback(
    (text: string) => {
      if (!activeFile) return;
      recordChange(text);
      const isModified = text !== (activeFile.savedContent ?? "");
      updateFile(activeFile.id, { content: text, isModified });

      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      const fileId = activeFile.id;
      saveTimeoutRef.current = setTimeout(
        () => saveFileContent(fileId, text),
        300,
      );
    },
    [activeFile, recordChange, updateFile],
  );

  const handleNew = useCallback(() => {
    const newId = generateId();
    const newFile: FileData = {
      id: newId,
      name: "Untitled",
      content: "",
      savedContent: "",
      uri: null,
      isModified: false,
    };
    setFiles((prev) => {
      const updated = [...prev, newFile];
      persistTabs(updated);
      return updated;
    });
    setActiveFileId(newId);
    saveFileContent(newId, "");
  }, [setActiveFileId]);

  const handleOpen = useCallback(async () => {
    applyOpenedFile(await openFile());
  }, [applyOpenedFile]);

  const handleRename = useCallback((newName: string): boolean => {
    const target = activeFileRef.current;
    if (!target) return false;
    const renamed = renameFileOnDisk(target.uri, newName);
    if (!renamed.success) return false;
    setFiles((prev) => {
      const updated = prev.map((f) =>
        f.id === target.id ? { ...f, name: renamed.name, uri: renamed.uri } : f,
      );
      persistTabs(updated);
      return updated;
    });
    return true;
  }, []);

  const handleReorderTabs = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setFiles((prev) => {
      const updated = reorderFiles(prev, fromIndex, toIndex);
      if (updated !== prev) persistTabs(updated);
      return updated;
    });
  }, []);

  const handleSaveAs = useCallback(async (): Promise<SaveOutcome> => {
    const target = activeFileRef.current;
    if (!target) return "cancelled";
    const result = await saveFileAs(target.content, target.name);
    if (result.success && result.uri) {
      const newName = result.fileName ?? target.name;
      saveFileContent(target.id, target.content);
      setFiles((prev) => {
        const saved = {
          uri: result.uri!,
          name: newName,
          savedContent: target.content,
          isModified: false,
        };
        const updated = prev.map((f) =>
          f.id === target.id ? { ...f, ...saved } : f,
        );
        persistTabs(updated);
        return updated;
      });
      return "saved_as";
    }
    return "cancelled";
  }, []);

  const handleSave = useCallback(async (): Promise<SaveOutcome> => {
    const target = activeFileRef.current;
    if (!target) return "cancelled";
    if (target.uri) {
      const result = await saveFile(target.content, target.uri);
      if (result.success) {
        saveFileContent(target.id, target.content);
        setFiles((prev) => {
          const updated = prev.map((f) =>
            f.id === target.id
              ? { ...f, savedContent: target.content, isModified: false }
              : f,
          );
          persistTabs(updated);
          return updated;
        });
        return "saved";
      }
    }
    return await handleSaveAs();
  }, [handleSaveAs]);

  const tabClose = useTabClose(files, activeFileId, setFiles, setActiveFileId);

  return {
    activeFile,
    activeFileId,
    files,
    canUndo,
    canRedo,
    ...settings,
    ...tabClose,
    handleContentChange,
    handleNew,
    handleOpen,
    handleRename,
    handleReorderTabs,
    handleSave,
    handleSaveAs,
    handleUndo,
    handleRedo,
    setActiveFileId,
  };
};
