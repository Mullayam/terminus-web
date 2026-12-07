/**
 * @module FileUploadDialog
 *
 * Reusable file / folder upload component for the editor file tree.
 * Opens a hidden file-input, lets the user pick files (or a folder),
 * then uploads via `ApiCore.uploadFile`.
 *
 * Two modes controlled by the `mode` prop:
 *   "file"   — single / multi file picker
 *   "folder" — folder picker (webkitdirectory)
 *
 * Displays progress via the `uploading` / `error` state.
 * Styled to match the editor theme via CSS variables.
 */
import React, { useCallback, useRef, useState } from "react";
import { ApiCore } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Upload, UploadCloud, CheckCircle2, XCircle } from "lucide-react";

export interface FileUploadDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Close handler */
  onOpenChange: (open: boolean) => void;
  /** "file" for single/multi file upload, "folder" for directory upload */
  mode: "file" | "folder";
  /** Remote directory to upload into */
  targetDir: string;
  /** SFTP session identifier required by the upload endpoint */
  sessionId?: string;
  /** Called after successful upload so the tree can refresh */
  onUploadComplete?: (targetDir: string) => void;
}

type UploadStatus = "idle" | "uploading" | "success" | "error";

export const FileUploadDialog = React.memo(function FileUploadDialog({
  open,
  onOpenChange,
  mode,
  targetDir,
  sessionId,
  onUploadComplete,
}: FileUploadDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setSelectedFiles([]);
    setStatus("idle");
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) reset();
      onOpenChange(next);
    },
    [onOpenChange, reset],
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;
      setSelectedFiles(Array.from(files));
      setStatus("idle");
      setError(null);
    },
    [],
  );

  const handleUpload = useCallback(async () => {
    if (selectedFiles.length === 0) return;
    setStatus("uploading");
    setError(null);
    try {
      // Annotate files with webkitRelativePath for folder uploads
      const annotated = selectedFiles.map((f) => {
        const extended = f as File & { path?: string };
        extended.path = (f as any).webkitRelativePath || f.name;
        return extended;
      });

      await ApiCore.uploadFile(annotated, targetDir, sessionId);
      setStatus("success");
      onUploadComplete?.(targetDir);
      // Auto-close after short delay
      setTimeout(() => handleOpenChange(false), 800);
    } catch (err: any) {
      setStatus("error");
      setError(err?.message ?? "Upload failed");
    }
  }, [selectedFiles, targetDir, sessionId, onUploadComplete, handleOpenChange]);

  const triggerPicker = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const Icon = mode === "folder" ? UploadCloud : Upload;
  const title = mode === "folder" ? "Upload Folder" : "Upload File";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="sm:max-w-[440px] rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-xl"
        style={{
          background: "var(--editor-sidebar-bg, #0b0c10)",
          border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
          color: "var(--editor-fg, #e4e4e7)",
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm" style={{ color: "var(--editor-fg, #f4f4f5)" }}>
            <Icon className="h-4 w-4" style={{ color: "var(--editor-accent, #10b981)" }} />
            {title}
          </DialogTitle>
          <DialogDescription className="text-[11px] opacity-65" style={{ color: "var(--editor-fg, #a1a1aa)" }}>
            Upload to <code className="font-mono" style={{ color: "var(--editor-accent, #10b981)" }}>{targetDir}</code>
          </DialogDescription>
        </DialogHeader>

        {/* Hidden file input */}
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          multiple={mode === "file"}
          {...(mode === "folder"
            ? { webkitdirectory: "", directory: "" } as any
            : {})}
          onChange={handleFileChange}
        />

        <div className="space-y-3 py-2">
          {/* Drop zone / picker */}
          <button
            type="button"
            onClick={triggerPicker}
            className="w-full flex flex-col items-center gap-2 border-2 border-dashed rounded-xl p-6 transition-colors"
            style={{
              borderColor: "var(--editor-border, rgba(255,255,255,0.12))",
              color: "var(--editor-fg, #a1a1aa)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "var(--editor-accent, #10b981)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "var(--editor-border, rgba(255,255,255,0.12))";
            }}
          >
            <Icon className="h-8 w-8 opacity-50" />
            <span className="text-[12px]">
              Click to select {mode === "folder" ? "a folder" : "file(s)"}
            </span>
          </button>

          {/* Selected files list */}
          {selectedFiles.length > 0 && (
            <div
              className="max-h-32 overflow-auto rounded-xl p-2.5 text-[11px] font-mono space-y-0.5"
              style={{
                background: "var(--editor-bg, #090a0d)",
                border: "1px solid var(--editor-border, rgba(255,255,255,0.06))",
              }}
            >
              {selectedFiles.slice(0, 20).map((f, i) => (
                <div key={i} className="truncate opacity-80">
                  {(f as any).webkitRelativePath || f.name}
                </div>
              ))}
              {selectedFiles.length > 20 && (
                <div style={{ color: "var(--editor-accent, #10b981)" }}>
                  …and {selectedFiles.length - 20} more
                </div>
              )}
            </div>
          )}

          {/* Status messages */}
          {status === "success" && (
            <div className="flex items-center gap-2 text-emerald-400 text-[12px]">
              <CheckCircle2 className="h-4 w-4" />
              Upload completed successfully!
            </div>
          )}
          {status === "error" && error && (
            <div className="flex items-center gap-2 text-rose-400 text-[12px]">
              <XCircle className="h-4 w-4" />
              {error}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleOpenChange(false)}
            className="text-[12px] rounded-lg"
            style={{ color: "var(--editor-fg, #d4d4d8)" }}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleUpload}
            disabled={selectedFiles.length === 0 || status === "uploading"}
            className="text-[12px] rounded-lg text-white"
            style={{ background: "var(--editor-accent, #10b981)" }}
          >
            {status === "uploading" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Uploading…
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5 mr-1.5" />
                Upload
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});
