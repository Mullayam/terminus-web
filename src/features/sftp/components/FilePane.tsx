/* eslint-disable @typescript-eslint/no-explicit-any */
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  FileIcon,
  Filter,
  FolderCode,
  HomeIcon,
  Loader2,
  MoreVertical,
  RefreshCwIcon,
  Upload,
} from "lucide-react";
import { FileList } from "./FileList";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { SFTP_FILES_LIST } from "@/types/sftp";

import { ApiCore } from "@/lib/api";
import { toast } from "@/hooks/use-toast";

import { SocketEventConstants } from "@/lib/sockets/event-constants";
import { FilterDropdown } from "./FilterDropdown";
import EnhancedFileUploadPopup from "@/components/common/FileUpload";

import { useSFTPContext } from "../sftp-context";
import PathBreadcrumb from "./PathBreadcrumb";
import { ShowProgressBar } from "./DownloadProgress";
import { DownloadProgressType } from "@/types/sftp";
import { useSFTPStore } from "@/store/sftpStore";
import { useResumableUpload } from "../hooks/useResumableUpload";
import { useDirSuggestions } from "../hooks/useDirSuggestions";
import { UploadManagerPanel } from "./upload";
import { ArchiveProgress } from "./ArchiveProgress";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";
import { SftpFileTree, TreeContextActions } from "./SftpFileTree";
import { DeleteFolderDialog } from "./DeleteDialog";
import { NewFolderDialog } from "./NewDialog";
import { FilePermissions } from "./edit-permission";
import { StatsInfoCard } from "./StatsInfoCards";
import { FileEditor } from "./FileEditor";
import type { RootObject } from "./FileList";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";

type DroppedFile = File & { path?: string };

/**
 * Reads everything from a drop, expanding dropped folders recursively via the
 * webkitGetAsEntry API so nested files keep their relative path (folder upload).
 * Falls back to the flat file list when the entries API is unavailable.
 */
async function readDroppedFiles(dataTransfer: DataTransfer): Promise<DroppedFile[]> {
  const items = dataTransfer.items;
  // Entries must be captured synchronously while the drop event is still live.
  const entries: any[] = [];
  if (items && items.length) {
    for (let i = 0; i < items.length; i++) {
      const entry = (items[i] as any).webkitGetAsEntry?.();
      if (entry) entries.push(entry);
    }
  }
  if (!entries.length) {
    return Array.from(dataTransfer.files ?? []) as DroppedFile[];
  }

  const out: DroppedFile[] = [];
  const walk = (entry: any): Promise<void> =>
    new Promise((resolve) => {
      if (entry.isFile) {
        entry.file(
          (file: File) => {
            const withPath = file as DroppedFile;
            withPath.path = (entry.fullPath || file.name).replace(/^\//, "");
            out.push(withPath);
            resolve();
          },
          () => resolve(),
        );
      } else if (entry.isDirectory) {
        const reader = entry.createReader();
        const pending: Promise<void>[] = [];
        const readBatch = () => {
          // readEntries returns at most 100 entries per call — loop until empty.
          reader.readEntries(
            (batch: any[]) => {
              if (!batch.length) {
                Promise.all(pending).then(() => resolve());
                return;
              }
              for (const child of batch) pending.push(walk(child));
              readBatch();
            },
            () => resolve(),
          );
        };
        readBatch();
      } else {
        resolve();
      }
    });

  await Promise.all(entries.map((entry) => walk(entry)));
  return out;
}

/** Archives the classic endpoint extracts server-side — kept off the resumable path. */
function isExtractableArchive(name: string): boolean {
  return /\.(zip|tar\.gz|tgz|gz)$/i.test(name);
}

/** Relative path for folder detection (drag sets `.path`, folder-select sets `webkitRelativePath`). */
function relPath(f: { path?: string; webkitRelativePath?: string }): string {
  return f.path || f.webkitRelativePath || "";
}

/**
 * Returns the files eligible for resumable upload — a single file or several
 * loose (non-nested) non-archive files. Folders and extractable archives return
 * null so they keep the classic `/api/upload` path.
 */
function resumableFiles(file: unknown): File[] | null {
  const arr = (Array.isArray(file) ? file : [file]) as Array<File & { path?: string }>;
  if (arr.length === 0) return null;
  const allEligible = arr.every(
    (f) => f instanceof File && !relPath(f).includes("/") && !isExtractableArchive(f.name),
  );
  return allEligible ? (arr as File[]) : null;
}

export function FilePane({
  title,
  files,
  path,
  handleSetCurrentDir,
  handleSetLoading,
  loading,
  hasError,
}: any) {
  const splitedPath = path.split("/") as string[];
  const { socket, tabId } = useSFTPContext();
  const session = useSFTPStore((s) => tabId ? s.sessions[tabId] : undefined);
  const updateSession = useSFTPStore((s) => s.updateSession);
  const [filteredFiles, setFilteredFiles] = useState(files);
  const [dragOver, setDragOver] = useState(false);
  const [open, setOpen] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<
    Array<File & { path?: string }>
  >([]);
  const [isUploading, setIsUploading] = useState(false);
  const [showHiddenFiles, setShowHiddenFiles] = useState<boolean>(false);
  const [uploadFileName, setUploadFileName] = useState<string | null>(null);
  const [sessionClosed, setSessionClosed] = useState(false);
  const [fileUploadProgress, setFileUploadProgress] =
    useState<DownloadProgressType | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [treeCollapsed, setTreeCollapsed] = useState(false);
  const [treeStats, setTreeStats] = useState<RootObject | null>(null);
  const [newItemDialog, setNewItemDialog] = useState<{ open: boolean; type: "file" | "folder" }>({ open: false, type: "file" });

  // Get homeDir from the store — always use own tabId, never activeTabId
  const homeDir = session?.homeDir || "/";

  // ── Resumable, multi-file uploads (loose non-archive files) ──
  const refreshAfterUpload = useCallback(() => {
    socket?.emit(SocketEventConstants.SFTP_GET_FILE, { dirPath: path });
  }, [socket, path]);

  const {
    enqueue: enqueueResumable,
    retry: retryUpload,
    pause: pauseUpload,
    resume: resumeUpload,
    abort: abortUpload,
    dismiss: dismissUpload,
  } = useResumableUpload({
    sessionId: tabId ?? "",
    socket,
    onComplete: refreshAfterUpload,
  });

  /** Navigate to parent directory, clamped to homeDir */
  const handleGoBack = useCallback(() => {
    if (!path || path === "/" || path === homeDir) return;
    // Prevent going above home directory
    const parentDir = path.substring(0, path.lastIndexOf("/")) || "/";
    // Check that parentDir starts with homeDir (or IS homeDir)
    if (parentDir.length < homeDir.length && homeDir.startsWith(parentDir) === false) return;
    handleSetCurrentDir(parentDir);
  }, [path, homeDir, handleSetCurrentDir]);

  const canGoBack = path !== "/" && path !== homeDir && path.length > homeDir.length;

  /** Create file/folder from toolbar (in current directory) */
  const handleToolbarCreate = useCallback(
    (name: string, type: "file" | "folder" | "rename" | "move" | "copy") => {
      const fullPath = `${path}/${name}`;
      if (type === "file") {
        socket?.emit(SocketEventConstants.SFTP_CREATE_FILE, { filePath: fullPath });
      } else if (type === "folder") {
        socket?.emit(SocketEventConstants.SFTP_CREATE_DIR, { folderPath: fullPath });
      }
      socket?.emit(SocketEventConstants.SFTP_GET_FILE, { dirPath: path });
      setNewItemDialog({ open: false, type: "file" });
    },
    [socket, path],
  );

  /** Create/rename/move/copy handler for tree context menu.
   *  `fullPath` is the absolute path of the target node (or new file path for create). */
  const handleTreeCreateFileOrDir = useCallback(
    (fullPath: string, type: "file" | "folder" | "rename" | "move" | "copy", newPath?: string) => {
      if (type === "file") {
        socket?.emit(SocketEventConstants.SFTP_CREATE_FILE, { filePath: fullPath });
      } else if (type === "folder") {
        socket?.emit(SocketEventConstants.SFTP_CREATE_DIR, { folderPath: fullPath });
      } else if (type === "rename") {
        const parentDir = fullPath.substring(0, fullPath.lastIndexOf("/")) || "/";
        socket?.emit(SocketEventConstants.SFTP_RENAME_FILE, {
          oldPath: fullPath,
          newPath: `${parentDir}/${newPath}`,
        });
      } else if (type === "move") {
        socket?.emit(SocketEventConstants.SFTP_MOVE_FILE, {
          oldPath: fullPath,
          newPath: newPath,
        });
      } else if (type === "copy") {
        socket?.emit(SocketEventConstants.SFTP_COPY_FILE, {
          currentPath: fullPath,
          destinationPath: newPath,
        });
      }
      socket?.emit(SocketEventConstants.SFTP_GET_FILE, { dirPath: path });
    },
    [socket, path],
  );

  // Listen for stats events for tree context menu
  useEffect(() => {
    if (!socket) return;
    const onStats = (data: RootObject) => setTreeStats(data);
    socket.on(SocketEventConstants.SFTP_FILE_STATS, onStats);
    return () => { socket.off(SocketEventConstants.SFTP_FILE_STATS, onStats); };
  }, [socket]);

  // ── Path-bar folder suggestions (2 levels, cached per host in IDB) ──
  const { getCached: getCachedDirSuggestions, fetchFresh: fetchDirSuggestions } =
    useDirSuggestions(socket, session?.host ? `${session.username || ""}@${session.host}` : undefined);

  const treeContextActions = useMemo<TreeContextActions>(
    () => ({
      onEditWithEditor: (fullPath) => {
        const host = session?.host ?? "";
        window.open(
          `/ssh/sftp/editor?path=${encodeURIComponent(fullPath)}&tabId=${encodeURIComponent(tabId ?? "")}&user=${encodeURIComponent(host)}`,
          "_blank",
        );
      },
      onPreview: (fullPath) => {
        window.open(
          `/ssh/sftp/preview?path=${encodeURIComponent(fullPath)}&tabId=${encodeURIComponent(tabId ?? "")}`,
          "_blank",
        );
      },
      onRefresh: () => {
        socket?.emit(SocketEventConstants.SFTP_GET_FILE, { dirPath: path });
      },
      onDownload: async (node) => {
        try {
          await ApiCore.downloadToDisk({
            remotePath: node.fullPath,
            type: node.type === "d" ? "dir" : "file",
            name: node.name,
            sessionId: tabId,
          });
        } catch (error: any) {
          toast({
            variant: "destructive",
            title: "Error",
            description: error.message,
            duration: 2000,
          });
        }
      },
      onCopyContent: async (node) => {
        if (node.type === "d") return;
        if (!tabId) {
          toast({
            variant: "destructive",
            title: "Error",
            description: "No active session.",
            duration: 2000,
          });
          return;
        }
        try {
          const res = await ApiCore.fetchFileContent(tabId, node.fullPath);
          if (!res.status) throw new Error(res.message || "Failed to read file");
          await navigator.clipboard.writeText(res.result ?? "");
          toast({
            title: "Copied",
            description: `${node.name} content copied to clipboard.`,
            duration: 2000,
          });
        } catch (error: any) {
          toast({
            variant: "destructive",
            title: "Copy failed",
            description: error.message,
            duration: 2000,
          });
        }
      },
      onProperties: (fullPath) => {
        socket?.emit(SocketEventConstants.SFTP_FILE_STATS, { path: fullPath });
      },
      onDelete: (node) => {
        if (node.type === "d") {
          socket?.emit(SocketEventConstants.SFTP_DELETE_DIR, {
            path: node.fullPath,
          });
        } else {
          socket?.emit(SocketEventConstants.SFTP_DELETE_FILE, {
            path: node.fullPath,
          });
        }
        socket?.emit(SocketEventConstants.SFTP_GET_FILE, { dirPath: path });
      },
      isPreviewable: (name) => {
        const ext = name.includes(".")
          ? name.split(".").pop()?.toLowerCase()
          : "";
        return [
          "jpg",
          "jpeg",
          "png",
          "gif",
          "svg",
          "webp",
          "bmp",
          "ico",
          "mp4",
          "webm",
          "mp3",
          "wav",
          "ogg",
          "pdf",
          "md",
          "txt",
          "log",
          "html",
          "htm",
        ].includes(ext || "");
      },
      /* ── Render functions for tree context menu dialogs ── */
      renderEdit: (fullPath, name) => (
        <FileEditor filePath={fullPath} fileName={name} socket={socket} />
      ),
      renderRename: (node) => (
        <NewFolderDialog
          type="rename"
          data={{ name: node.name, type: node.type } as SFTP_FILES_LIST}
          onClick={(_name, type, newName) => {
            handleTreeCreateFileOrDir(node.fullPath, type, newName);
          }}
        />
      ),
      renderMove: (node) => (
        <NewFolderDialog
          type="move"
          data={{ name: node.name, type: node.type } as SFTP_FILES_LIST}
          currentDir={path}
          homeDir={homeDir}
          onClick={(_name, type, destPath) => {
            handleTreeCreateFileOrDir(node.fullPath, type, destPath);
          }}
        />
      ),
      renderCopy: (node) => (
        <NewFolderDialog
          type="copy"
          data={{ name: node.name, type: node.type } as SFTP_FILES_LIST}
          currentDir={path}
          homeDir={homeDir}
          onClick={(_name, _type, destPath) => {
            handleTreeCreateFileOrDir(node.fullPath, "copy", destPath);
          }}
        />
      ),
      renderDelete: (node) => (
        <DeleteFolderDialog
          folderName={node.name}
          type={node.type}
          onDelete={() => {
            if (node.type === "d") {
              socket?.emit(SocketEventConstants.SFTP_DELETE_DIR, { path: node.fullPath });
            } else {
              socket?.emit(SocketEventConstants.SFTP_DELETE_FILE, { path: node.fullPath });
            }
            socket?.emit(SocketEventConstants.SFTP_GET_FILE, { dirPath: path });
          }}
        />
      ),
      renderNewFile: (node) => (
        <NewFolderDialog
          type="file"
          data={{ name: node.name, type: node.type } as SFTP_FILES_LIST}
          onClick={(enteredName, type) => {
            const parentDir = node.type === "d" ? node.fullPath : node.fullPath.substring(0, node.fullPath.lastIndexOf("/"));
            handleTreeCreateFileOrDir(`${parentDir}/${enteredName}`, type);
          }}
        />
      ),
      renderNewFolder: (node) => (
        <NewFolderDialog
          type="folder"
          data={{ name: node.name, type: node.type } as SFTP_FILES_LIST}
          onClick={(enteredName, type) => {
            const parentDir = node.type === "d" ? node.fullPath : node.fullPath.substring(0, node.fullPath.lastIndexOf("/"));
            handleTreeCreateFileOrDir(`${parentDir}/${enteredName}`, type);
          }}
        />
      ),
      renderProperties: () => <StatsInfoCard data={treeStats} />,
      renderPermissions: (node) => (
        <FilePermissions
          data={{ name: node.name, type: node.type, rights: { user: "", group: "", other: "" } } as SFTP_FILES_LIST}
        />
      ),
    }),
    [socket, tabId, path, homeDir, session?.host, handleTreeCreateFileOrDir, treeStats],
  );

  const handleHiddenFilesFilter = () => {
    setShowHiddenFiles(!showHiddenFiles);
    if (!showHiddenFiles) {
      setFilteredFiles(files);
      return;
    }
    setFilteredFiles(
      files.filter((file: SFTP_FILES_LIST) => !file.name.startsWith(".")),
    );
  };
  // Track nested drag enter/leave so the overlay doesn't flicker when the
  // pointer moves between child rows/cells (dragenter/dragleave fire per node).
  const dragCounterRef = useRef(0);

  const handleDragEnter = (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    // Ignore drags that aren't files (e.g. text selection, internal elements)
    if (!e.dataTransfer?.types?.includes("Files")) return;
    dragCounterRef.current += 1;
    setDragOver(true);
  };

  const handleDragOver = (e: any) => {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    if (!e.dataTransfer?.types?.includes("Files")) return;
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setDragOver(false);
    }
  };

  const handleDrop = async (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setDragOver(false);

    const dataTransfer = e.dataTransfer;
    if (!dataTransfer) return;

    const collected = await readDroppedFiles(dataTransfer);
    if (collected.length === 0) return;

    // A single loose file keeps the simple single-upload path; anything with a
    // nested path (folder) or multiple files goes through the batch uploader.
    if (collected.length === 1 && !collected[0].path?.includes("/")) {
      startUpload(collected[0]);
    } else {
      startUpload(collected);
    }
  };

  const startUpload = async (file: any) => {
    // Loose non-archive files (single or many) go through the resumable
    // uploader; folders, multi-selections with nested paths and extractable
    // archives keep the classic path.
    const resumable = resumableFiles(file);
    if (resumable) {
      enqueueResumable(resumable, path);
      setUploadedFiles([]);
      setIsUploading(false);
      setOpen(false);
      return;
    }

    const label = Array.isArray(file)
      ? file.length === 1
        ? file[0].name
        : `${file.length} items`
      : file?.name;
    setUploadFileName(label);
    try {
      const data = await ApiCore.uploadFile(file, path, tabId, label);
      if (!data.status) {
        throw new Error(data.message);
      }
      setOpen(false);
    } catch (error: any) {
      setUploadFileName(null);
      setFileUploadProgress(null);
      setIsExtracting(false);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const handleFilterChange = (fileName: string) => {
    if (!fileName) {
      setFilteredFiles(files);
    } else {
      setFilteredFiles(
        files.filter((file: SFTP_FILES_LIST) => file.name.includes(fileName)),
      );
    }
  };
  const handleRetrySFTPConnect = () => {
    handleSetLoading(true);
    if (session) {
      const d = JSON.stringify({
        host: session.host,
        username: session.username,
        password: session.password || "",
        authMethod: session.authMethod || "password",
      });

      return socket?.emit(SocketEventConstants.SFTP_CONNECT, d);
    }
    return toast({
      title: "No session data",
      description:
        "Session data is missing, please refresh the page and try again",
    });
  };
  useEffect(() => {
    if (!socket) return;
    const onUploadProgress = (data: DownloadProgressType & { phase?: string }) => {
      if (data.phase) return; // resumable uploads render in UploadManagerPanel
      setIsExtracting(false);
      setFileUploadProgress(data);
    };
    const onExtracting = () => {
      setIsExtracting(true);
    };
    const onFileUploaded = () => {
      setUploadFileName(null);
      setFileUploadProgress(null);
      setIsExtracting(false);
    };
    const onSftpReady = () => {
      if (tabId) {
        updateSession(tabId, {
          isConnected: true,
          isConnecting: false,
          error: undefined,
        });
      }
    };
    const onSftpEnded = (mesage: string) => {
      toast({
        title: "SFTP Session Ended",
        description: mesage,
      });
      setSessionClosed(true);
      if (tabId) {
        updateSession(tabId, {
          isConnected: false,
          isConnecting: false,
          error: "Session Ended",
        });
      }
    };
    socket.on(SocketEventConstants.SFTP_READY, onSftpReady);
    socket.on(SocketEventConstants.EXTRACTING, onExtracting);
    socket.on(SocketEventConstants.FILE_UPLOADED_PROGRESS, onUploadProgress);
    socket.on(SocketEventConstants.FILE_UPLOADED, onFileUploaded);
    socket.on(SocketEventConstants.SFTP_ENDED, onSftpEnded);
    setFilteredFiles(
      showHiddenFiles
        ? files
        : files.filter((file: SFTP_FILES_LIST) => !file.name.startsWith(".")),
    );
    const loadingTimer = setTimeout(
      () => files.length > 0 && handleSetLoading(false),
      1000,
    );

    return () => {
      clearTimeout(loadingTimer);
      socket.off(SocketEventConstants.EXTRACTING, onExtracting);
      socket.off(SocketEventConstants.FILE_UPLOADED_PROGRESS, onUploadProgress);
      socket.off(SocketEventConstants.FILE_UPLOADED, onFileUploaded);
      socket.off(SocketEventConstants.SFTP_ENDED, onSftpEnded);
      socket.off(SocketEventConstants.SFTP_READY, onSftpReady);
    };
  }, [files, handleSetLoading, socket, showHiddenFiles]);

  return (
    <>
      <EnhancedFileUploadPopup
        open={open}
        setOpen={setOpen}
        files={uploadedFiles}
        setFiles={setUploadedFiles}
        isUploading={isUploading}
        setIsUploading={setIsUploading}
        startUpload={startUpload}
      />
      <div className="flex flex-col h-full">
        <ResizablePanelGroup direction="horizontal" className="flex-1 min-h-0">
          {/* ── Left: File Tree Sidebar ── */}
          <ResizablePanel
            defaultSize={treeCollapsed ? 3 : 20}
            minSize={15}
            maxSize={40}
            collapsible
            onCollapse={() => setTreeCollapsed(true)}
            onExpand={() => setTreeCollapsed(false)}
          >
            <SftpFileTree
              currentDir={path}
              files={filteredFiles}
              onNavigate={(dirPath) => handleSetCurrentDir(dirPath)}
              collapsed={treeCollapsed}
              onCollapsedChange={setTreeCollapsed}
              showHiddenFiles={showHiddenFiles}
              contextActions={treeContextActions}
            />
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* ── Right: Existing file pane content ── */}
          <ResizablePanel defaultSize={80}>
            <div
              className="flex flex-col h-full"
              onDragEnter={handleDragEnter}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="flex justify-between items-center px-3 py-2 border-b border-white/[0.07] bg-[#0f1014]/90 gap-3 flex-wrap">
                <div className="flex items-center gap-2 min-w-0">
                  {canGoBack && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-lg hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-200"
                      onClick={handleGoBack}
                      title="Go back"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  <span className="text-xs font-semibold text-zinc-200 px-2 py-1 rounded-md border border-white/[0.07] bg-white/[0.03] shrink-0">{title}</span>
                  <PathBreadcrumb
                    handleSetCurrentDir={handleSetCurrentDir}
                    loading={loading}
                    getCachedSuggestions={getCachedDirSuggestions}
                    fetchSuggestions={fetchDirSuggestions}
                    currentPath={path}
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {hasError ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-lg text-rose-400 hover:bg-rose-500/10"
                      onClick={handleRetrySFTPConnect}
                      title="Retry SFTP connection"
                    >
                      <RefreshCwIcon className="h-3.5 w-3.5" />
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06]"
                      onClick={() =>
                        socket?.emit(SocketEventConstants.SFTP_GET_FILE, {
                          dirPath: path,
                        })
                      }
                      title="Refresh directory"
                    >
                      <RefreshCwIcon className="h-3.5 w-3.5" />
                    </Button>
                  )}

                  {!loading && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06]"
                        onClick={() => handleSetCurrentDir("")}
                        title="Home directory"
                      >
                        <HomeIcon className="h-3.5 w-3.5" />
                      </Button>
                      <Input
                        type="text"
                        placeholder="Filter files…"
                        onChange={(e) => handleFilterChange(e.target.value)}
                        className="h-7 w-40 text-xs bg-white/[0.03] border-white/[0.08] focus:border-sky-500/50 text-zinc-200 placeholder:text-zinc-500"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 rounded-lg text-xs text-sky-300 border border-sky-500/25 bg-sky-500/10 hover:bg-sky-500/20 gap-1"
                        onClick={() => setOpen(true)}
                        title="Upload file or folder"
                      >
                        <Upload className="h-3 w-3" />
                        <span className="hidden md:inline">Upload</span>
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06]" onClick={handleHiddenFilesFilter} title={`${showHiddenFiles ? "Hide" : "Show"} dot files`}>
                        <Filter className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10" onClick={() => setNewItemDialog({ open: true, type: "file" })} title="New File">
                        <FileIcon className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg text-zinc-400 hover:text-sky-400 hover:bg-sky-500/10" onClick={() => setNewItemDialog({ open: true, type: "folder" })} title="New Folder">
                        <FolderCode className="h-3.5 w-3.5" />
                      </Button>
                      <FilterDropdown
                        menu={[
                          {
                            label: `${showHiddenFiles ? "Hide" : "Show"} Hidden Files`,
                            action: () => handleHiddenFilesFilter(),
                            disabled: false,
                          },
                          {
                            label: "Upload File/Folder",
                            action: () => setOpen(true),
                          },
                          {
                            label: "Download Current Dir Zip",
                            action: async () => {
                              try {
                                const dirName = path.split("/").filter(Boolean).pop() || "download";
                                await ApiCore.downloadToDisk({
                                  remotePath: path,
                                  type: "dir",
                                  name: dirName,
                                  sessionId: tabId,
                                });
                              } catch (error: any) {
                                toast({
                                  variant: "destructive",
                                  title: "Error",
                                  description: error.message,
                                  duration: 2000,
                                });
                              }
                            },
                          },
                          {
                            label: "Refresh",
                            action: () =>
                              socket?.emit(SocketEventConstants.SFTP_GET_FILE, {
                                dirPath: path,
                              }),
                          },
                        ]}
                      >
                        <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06]">
                          <MoreVertical className="h-3.5 w-3.5" />
                        </Button>
                      </FilterDropdown>
                    </>
                  )}
                </div>
              </div>

              {/* Directory Telemetry Strip */}
              <div className="flex items-center justify-between px-3.5 py-1.5 border-b border-white/[0.05] bg-[#0b0c10] text-[11px] text-zinc-500 shrink-0">
                <div className="flex items-center gap-2 font-mono">
                  <span>
                    {filteredFiles.filter((f: Partial<SFTP_FILES_LIST>) => f.type === "d").length} folders ·{" "}
                    {filteredFiles.filter((f: Partial<SFTP_FILES_LIST>) => f.type !== "d").length} files
                  </span>
                  <span className="text-zinc-700">•</span>
                  <button
                    type="button"
                    onClick={handleHiddenFilesFilter}
                    className="hover:text-zinc-300 transition-colors"
                  >
                    Hidden: {showHiddenFiles ? "Visible" : "Hidden"}
                  </button>
                </div>
                <span className="hidden sm:inline text-[10.5px] text-zinc-600">
                  Drag &amp; drop files or folders anywhere to upload
                </span>
              </div>

              <ScrollArea className="flex-grow relative bg-[#09090b]">
                {loading ? (
                  <div className="absolute inset-0 bg-[#09090b]/80 backdrop-blur-sm flex flex-col items-center justify-center gap-2 z-10">
                    <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
                    <div className="text-zinc-300 text-xs font-mono">Loading directory…</div>
                  </div>
                ) : (
                  <FileList files={filteredFiles} currentDir={path} />
                )}
                {dragOver && (
                  <div
                    className="absolute inset-3 z-20 border-2 border-dashed border-emerald-500/60 rounded-2xl bg-[#09090b]/90 backdrop-blur-md flex items-center justify-center transition-all duration-200 ease-in-out pointer-events-none"
                  >
                    <div className="text-center space-y-2">
                      <div className="mx-auto w-12 h-12 rounded-xl border border-emerald-500/30 bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                        <Upload className="h-6 w-6" />
                      </div>
                      <p className="text-zinc-100 text-sm font-semibold">
                        Drop files or folders to upload
                      </p>
                      <p className="text-xs text-zinc-400 font-mono">
                        Target: <span className="text-emerald-400">{path}</span>
                      </p>
                    </div>
                  </div>
                )}
              </ScrollArea>

              {isExtracting && (
                <div className="fixed bottom-5 right-4 z-[1000] flex items-center gap-2 rounded-xl border border-white/[0.09] bg-[#0f1014]/95 px-4 py-3 shadow-2xl backdrop-blur-xl">
                  <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                  <span className="text-xs font-medium text-zinc-100">Extracting archive…</span>
                </div>
              )}

              {uploadFileName && fileUploadProgress && (
                <ShowProgressBar
                  index={1}
                  download={fileUploadProgress}
                  onCancel={() => {
                    socket?.emit(SocketEventConstants.CANCEL_UPLOADING, uploadFileName);
                    setUploadFileName(null);
                    setFileUploadProgress(null);
                    setIsExtracting(false);
                  }}
                />
              )}

              <UploadManagerPanel
                sessionId={tabId ?? ""}
                onPause={pauseUpload}
                onResume={resumeUpload}
                onRetry={retryUpload}
                onAbort={abortUpload}
                onDismiss={dismissUpload}
              />

              <ArchiveProgress socket={socket} />
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      {/* New File / Folder Dialog (toolbar buttons) */}
      <Dialog open={newItemDialog.open} onOpenChange={(open) => setNewItemDialog(prev => ({ ...prev, open }))}>
        <DialogContent className="sm:max-w-[500px] bg-[#0f1014]/95 backdrop-blur-xl border border-white/[0.09] rounded-2xl shadow-2xl shadow-black/50">
          <VisuallyHidden.Root>
            <DialogTitle>New {newItemDialog.type === "file" ? "File" : "Folder"}</DialogTitle>
          </VisuallyHidden.Root>
          <NewFolderDialog
            type={newItemDialog.type}
            data={{ name: "", type: newItemDialog.type === "folder" ? "d" : "-" } as SFTP_FILES_LIST}
            onClick={handleToolbarCreate}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
