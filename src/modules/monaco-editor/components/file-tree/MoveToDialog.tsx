/**
 * @module MoveToDialog
 *
 * Dialog that asks the user for a destination path when moving a file/folder.
 * Styled to match the editor theme.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FolderInput } from "lucide-react";

export interface MoveToDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Current full path of the item */
  sourcePath: string;
  /** Name of the item */
  name: string;
  /** Called with the new full destination path */
  onConfirm: (destinationPath: string) => void;
}

export const MoveToDialog = React.memo(function MoveToDialog({
  open,
  onOpenChange,
  sourcePath,
  name,
  onConfirm,
}: MoveToDialogProps) {
  const parentDir = sourcePath.substring(0, sourcePath.lastIndexOf("/")) || "/";
  const [destDir, setDestDir] = useState(parentDir);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setDestDir(parentDir);
      setTimeout(() => inputRef.current?.select(), 50);
    }
  }, [open, parentDir]);

  const handleSubmit = useCallback(() => {
    const trimmed = destDir.trim();
    if (!trimmed) return;
    const fullDest = trimmed.endsWith("/")
      ? `${trimmed}${name}`
      : `${trimmed}/${name}`;
    if (fullDest !== sourcePath) {
      onConfirm(fullDest);
    }
    onOpenChange(false);
  }, [destDir, name, sourcePath, onConfirm, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
            <FolderInput className="h-4 w-4" style={{ color: "var(--editor-accent, #10b981)" }} />
            Move "{name}"
          </DialogTitle>
          <DialogDescription className="text-[11px] opacity-65" style={{ color: "var(--editor-fg, #a1a1aa)" }}>
            Enter the destination directory path.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          <label className="text-[11px] mb-1.5 block opacity-75" style={{ color: "var(--editor-fg, #d4d4d8)" }}>
            Destination directory
          </label>
          <input
            ref={inputRef}
            value={destDir}
            onChange={(e) => setDestDir(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSubmit();
              }
            }}
            className="w-full px-3 py-2 rounded-xl text-[12px] font-mono outline-none border"
            style={{
              background: "var(--editor-bg, #090a0d)",
              color: "var(--editor-fg, #e4e4e7)",
              borderColor: "var(--editor-border, rgba(255,255,255,0.08))",
            }}
            placeholder="/destination/path"
          />
          <p className="text-[10px] font-mono mt-1.5 opacity-50 truncate">
            Current: {sourcePath}
          </p>
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-[12px] rounded-lg"
            style={{ color: "var(--editor-fg, #d4d4d8)" }}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleSubmit}
            className="text-[12px] rounded-lg text-white"
            style={{ background: "var(--editor-accent, #10b981)" }}
          >
            Move
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});
