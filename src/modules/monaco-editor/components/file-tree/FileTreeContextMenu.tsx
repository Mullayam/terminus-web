/**
 * @module FileTreeContextMenu
 *
 * VS Code-style right-click context menu for the editor file tree.
 * Uses Radix ContextMenu primitives and matches the editor theme
 * via CSS custom properties.
 *
 * Menu items adapt based on whether the target is a file or directory:
 *   Directories  → New File, New Folder, Upload File, Upload Folder, …
 *   Files        → Open, Copy Path, Rename, Delete, …
 *   Both         → Copy, Cut, Paste, Rename, Delete, Copy Path
 *
 * This component is purely presentational — all actions are fired
 * through the `actions` prop callback map.
 */
import React from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  ClipboardCopy,
  ClipboardPaste,
  Copy,
  FileIcon,
  FilePlus2,
  FolderInput,
  FolderPlus,
  Move,
  PenLine,
  Scissors,
  Trash2,
  Upload,
  UploadCloud,
} from "lucide-react";
import type { FileTreeNode } from "../EditorFileTree";

/* ── Types ──────────────────────────────────────────────── */

export interface ContextMenuActions {
  onNewFile?: (parentDir: string) => void;
  onNewFolder?: (parentDir: string) => void;
  onRename?: (node: FileTreeNode) => void;
  onDelete?: (node: FileTreeNode) => void;
  onCopyPath?: (fullPath: string) => void;
  onCut?: (node: FileTreeNode) => void;
  onCopy?: (node: FileTreeNode) => void;
  onPaste?: (targetDir: string) => void;
  onMove?: (node: FileTreeNode) => void;
  onUploadFile?: (targetDir: string) => void;
  onUploadFolder?: (targetDir: string) => void;
  onOpen?: (node: FileTreeNode) => void;
}

export interface FileTreeContextMenuProps {
  /** The tree node that was right-clicked */
  node: FileTreeNode;
  /** All action callbacks */
  actions: ContextMenuActions;
  /** Whether the clipboard has a node to paste */
  hasClipboard?: boolean;
  /** Wrap children with context menu trigger */
  children: React.ReactNode;
}

/* ── Helpers ──────────────────────────────────────────────── */

/** Get parent directory from a full path */
function parentDir(fullPath: string): string {
  return fullPath.substring(0, fullPath.lastIndexOf("/")) || "/";
}

/** Context dir: self for dirs, parent for files */
function contextDir(node: FileTreeNode): string {
  return node.type === "d" ? node.fullPath : parentDir(node.fullPath);
}

/* ── Shared styles ───────────────────────────────────────── */

const menuContentStyle: React.CSSProperties = {
  background: "var(--editor-sidebar-bg, #0b0c10)",
  border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
  color: "var(--editor-fg, #e4e4e7)",
  minWidth: 210,
  zIndex: 100,
  boxShadow: "0 18px 50px rgba(0,0,0,0.65)",
};

const menuItemClass =
  "flex items-center gap-2 px-2.5 py-1.5 text-[12px] cursor-pointer rounded-lg outline-none " +
  "transition-colors duration-75 " +
  "focus:bg-[var(--editor-hover-bg,rgba(255,255,255,0.08))] focus:text-[var(--editor-fg,#ffffff)] " +
  "data-[disabled]:opacity-35 data-[disabled]:pointer-events-none";

const separatorStyle: React.CSSProperties = {
  background: "var(--editor-border, rgba(255,255,255,0.06))",
};

const shortcutClass = "ml-auto text-[11px] opacity-50";

/* ── Component ───────────────────────────────────────────── */

export const FileTreeContextMenu = React.memo(function FileTreeContextMenu({
  node,
  actions,
  hasClipboard = false,
  children,
}: FileTreeContextMenuProps) {
  const isDir = node.type === "d";
  const dir = contextDir(node);

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>

      <ContextMenuContent
        className="rounded-xl p-1.5 backdrop-blur-xl"
        style={menuContentStyle}
      >
        {/* ── Open (files only) ──────────────────────────── */}
        {!isDir && actions.onOpen && (
          <>
            <ContextMenuItem
              className={menuItemClass}
              onSelect={() => actions.onOpen?.(node)}
            >
              <FileIcon className="h-3.5 w-3.5 opacity-70" />
              Open
            </ContextMenuItem>
            <ContextMenuSeparator style={separatorStyle} />
          </>
        )}

        {/* ── New File / New Folder ──────────────────────── */}
        {isDir && (
          <>
            <ContextMenuItem
              className={menuItemClass}
              onSelect={() => actions.onNewFile?.(dir)}
            >
              <FilePlus2 className="h-3.5 w-3.5 opacity-70" />
              New File
            </ContextMenuItem>
            <ContextMenuItem
              className={menuItemClass}
              onSelect={() => actions.onNewFolder?.(dir)}
            >
              <FolderPlus className="h-3.5 w-3.5 opacity-70" />
              New Folder
            </ContextMenuItem>
            <ContextMenuSeparator style={separatorStyle} />
          </>
        )}

        {/* ── Cut / Copy / Paste ─────────────────────────── */}
        <ContextMenuItem
          className={menuItemClass}
          onSelect={() => actions.onCut?.(node)}
        >
          <Scissors className="h-3.5 w-3.5 opacity-70" />
          Cut
          <ContextMenuShortcut className={shortcutClass}>Ctrl+X</ContextMenuShortcut>
        </ContextMenuItem>

        <ContextMenuItem
          className={menuItemClass}
          onSelect={() => actions.onCopy?.(node)}
        >
          <Copy className="h-3.5 w-3.5 opacity-70" />
          Copy
          <ContextMenuShortcut className={shortcutClass}>Ctrl+C</ContextMenuShortcut>
        </ContextMenuItem>

        {isDir && (
          <ContextMenuItem
            className={menuItemClass}
            disabled={!hasClipboard}
            onSelect={() => actions.onPaste?.(dir)}
          >
            <ClipboardPaste className="h-3.5 w-3.5 opacity-70" />
            Paste
            <ContextMenuShortcut className={shortcutClass}>Ctrl+V</ContextMenuShortcut>
          </ContextMenuItem>
        )}

        <ContextMenuSeparator style={separatorStyle} />

        {/* ── Copy Path ──────────────────────────────────── */}
        <ContextMenuItem
          className={menuItemClass}
          onSelect={() => actions.onCopyPath?.(node.fullPath)}
        >
          <ClipboardCopy className="h-3.5 w-3.5 opacity-70" />
          Copy Path
          <ContextMenuShortcut className={shortcutClass}>Shift+Alt+C</ContextMenuShortcut>
        </ContextMenuItem>

        <ContextMenuSeparator style={separatorStyle} />

        {/* ── Rename ─────────────────────────────────────── */}
        <ContextMenuItem
          className={menuItemClass}
          onSelect={() => actions.onRename?.(node)}
        >
          <PenLine className="h-3.5 w-3.5 opacity-70" />
          Rename
          <ContextMenuShortcut className={shortcutClass}>F2</ContextMenuShortcut>
        </ContextMenuItem>

        {/* ── Move ───────────────────────────────────────── */}
        <ContextMenuItem
          className={menuItemClass}
          onSelect={() => actions.onMove?.(node)}
        >
          <Move className="h-3.5 w-3.5 opacity-70" />
          Move to…
        </ContextMenuItem>

        {/* ── Delete ─────────────────────────────────────── */}
        <ContextMenuItem
          className={menuItemClass}
          onSelect={() => actions.onDelete?.(node)}
        >
          <Trash2 className="h-3.5 w-3.5 text-red-400 opacity-80" />
          <span className="text-red-400">Delete</span>
          <ContextMenuShortcut className={shortcutClass}>Del</ContextMenuShortcut>
        </ContextMenuItem>

        {/* ── Upload ─────────────────────────────────────── */}
        {isDir && (
          <>
            <ContextMenuSeparator style={separatorStyle} />
            <ContextMenuItem
              className={menuItemClass}
              onSelect={() => actions.onUploadFile?.(dir)}
            >
              <Upload className="h-3.5 w-3.5 opacity-70" />
              Upload File
            </ContextMenuItem>
            <ContextMenuItem
              className={menuItemClass}
              onSelect={() => actions.onUploadFolder?.(dir)}
            >
              <UploadCloud className="h-3.5 w-3.5 opacity-70" />
              Upload Folder
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
});
