/**
 * @module ConfirmDeleteDialog
 *
 * Themed confirmation dialog before deleting a file or directory.
 */
import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Trash2 } from "lucide-react";

export interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Name of the item being deleted */
  name: string;
  /** Whether the target is a directory */
  isDirectory: boolean;
  /** Called when user confirms deletion */
  onConfirm: () => void;
}

export const ConfirmDeleteDialog = React.memo(function ConfirmDeleteDialog({
  open,
  onOpenChange,
  name,
  isDirectory,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        className="sm:max-w-[420px] rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-xl"
        style={{
          background: "var(--editor-sidebar-bg, #0b0c10)",
          border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
          color: "var(--editor-fg, #e4e4e7)",
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-sm" style={{ color: "var(--editor-fg, #f4f4f5)" }}>
            <Trash2 className="h-4 w-4 text-rose-400" />
            Delete {isDirectory ? "Folder" : "File"}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-[12px] opacity-75" style={{ color: "var(--editor-fg, #a1a1aa)" }}>
            Are you sure you want to permanently delete{" "}
            <span className="font-mono font-semibold text-rose-400">{name}</span>?
            {isDirectory && " This will remove the folder and all its contents."}
            {" "}This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            className="text-[12px] rounded-lg bg-white/[0.04] hover:bg-white/[0.08]"
            style={{ color: "var(--editor-fg, #d4d4d8)", borderColor: "var(--editor-border, rgba(255,255,255,0.08))" }}
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="text-[12px] rounded-lg bg-rose-600 hover:bg-rose-500 text-white"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
});
