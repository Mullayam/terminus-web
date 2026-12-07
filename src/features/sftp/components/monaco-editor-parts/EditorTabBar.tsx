/**
 * Tab bar for an editor split group.
 * Memoized — only re-renders when tabs in this group change.
 * Includes VS Code-style right-click context menu with:
 *   Close, Close to the Left, Close to the Right, Close All,
 *   Close Saved, Split Right.
 */
import React from "react";
import { Loader2, XIcon, ArrowLeftToLine, ArrowRightToLine, XCircle, SplitSquareHorizontal, CheckCircle2 } from "lucide-react";
import FileIcon from "@/components/common/FileIcon";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

export interface EditorTab {
    id: string;
    filePath: string;
    fileName: string;
    content: string | null;
    originalContent: string;
    modified: boolean;
    loading: boolean;
    error: string | null;
}

interface EditorTabBarProps {
    tabIds: string[];
    tabs: Record<string, EditorTab>;
    activeTabId: string | null;
    pinnedTabId: string;
    groupId: string;
    onSwitch: (groupId: string, tabId: string) => void;
    onClose: (tabId: string) => void;
    onCloseToLeft?: (tabId: string) => void;
    onCloseToRight?: (tabId: string) => void;
    onCloseAll?: () => void;
    onCloseSaved?: () => void;
    onSplitRight?: (tabId: string) => void;
    /** Extra content rendered at the end of the tab bar (e.g. view panel tabs) */
    children?: React.ReactNode;
}

/* ── Shared styles ───────────────────────────────────────── */

const menuContentStyle: React.CSSProperties = {
    background: "var(--editor-sidebar-bg, #0b0c10)",
    border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
    color: "var(--editor-fg, #e4e4e7)",
    minWidth: 196,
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

function EditorTabBarInner({
    tabIds,
    tabs,
    activeTabId,
    pinnedTabId,
    groupId,
    onSwitch,
    onClose,
    onCloseToLeft,
    onCloseToRight,
    onCloseAll,
    onCloseSaved,
    onSplitRight,
    children,
}: EditorTabBarProps) {
    return (
        <div
            className="flex items-center shrink-0 overflow-x-auto tab-bar-scroll"
            style={{
                background: "var(--editor-sidebar-bg, #0f1014)",
                borderBottom: "1px solid var(--editor-border, rgba(255,255,255,0.07))",
            }}
        >
            {tabIds.map((tid) => {
                const tab = tabs[tid];
                if (!tab) return null;
                const isActive = tid === activeTabId;
                const isPinned = tid === pinnedTabId;
                return (
                    <ContextMenu key={tid}>
                        <ContextMenuTrigger asChild>
                            <div
                                className="group/tab relative flex items-center gap-1.5 px-3 py-1.5 cursor-pointer text-[12px] shrink-0 transition-colors"
                                style={{
                                    background: isActive ? "var(--editor-bg, #090a0d)" : "transparent",
                                    color: isActive ? "var(--editor-fg, #f4f4f5)" : "var(--editor-fg, #71717a)",
                                    opacity: isActive ? 1 : 0.72,
                                    borderRight: "1px solid var(--editor-border, rgba(255,255,255,0.06))",
                                    boxShadow: isActive ? "inset 0 -2px 0 var(--editor-accent, #10b981)" : undefined,
                                }}
                                onClick={() => onSwitch(groupId, tid)}
                                onMouseEnter={(e) => {
                                    if (!isActive) {
                                        e.currentTarget.style.background = "var(--editor-hover-bg, rgba(255,255,255,0.04))";
                                        e.currentTarget.style.opacity = "0.95";
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (!isActive) {
                                        e.currentTarget.style.background = "transparent";
                                        e.currentTarget.style.opacity = "0.72";
                                    }
                                }}
                            >
                                <FileIcon name={tab.fileName} isDirectory={false} size={14} />
                                <span className="truncate max-w-[140px] font-medium">{tab.fileName}</span>
                                {tab.modified && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" title="Modified" />
                                )}
                                {tab.loading && (
                                    <Loader2 className="w-3 h-3 animate-spin shrink-0 text-emerald-400" />
                                )}
                                {!isPinned && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onClose(tid);
                                        }}
                                        className="ml-1 p-0.5 rounded-md opacity-0 group-hover/tab:opacity-100 hover:bg-white/10 transition-all"
                                        title="Close"
                                    >
                                        <XIcon className="w-3 h-3" />
                                    </button>
                                )}
                            </div>
                        </ContextMenuTrigger>

                        <ContextMenuContent
                            className="rounded-xl p-1.5 backdrop-blur-xl"
                            style={menuContentStyle}
                        >
                            {/* Close */}
                            <ContextMenuItem
                                className={menuItemClass}
                                disabled={isPinned}
                                onSelect={() => { if (!isPinned) onClose(tid); }}
                            >
                                <XIcon className="h-3.5 w-3.5 opacity-70" />
                                Close
                            </ContextMenuItem>

                            <ContextMenuSeparator style={separatorStyle} />

                            {/* Close to the Left */}
                            <ContextMenuItem
                                className={menuItemClass}
                                onSelect={() => onCloseToLeft?.(tid)}
                            >
                                <ArrowLeftToLine className="h-3.5 w-3.5 opacity-70" />
                                Close to the Left
                            </ContextMenuItem>

                            {/* Close to the Right */}
                            <ContextMenuItem
                                className={menuItemClass}
                                onSelect={() => onCloseToRight?.(tid)}
                            >
                                <ArrowRightToLine className="h-3.5 w-3.5 opacity-70" />
                                Close to the Right
                            </ContextMenuItem>

                            <ContextMenuSeparator style={separatorStyle} />

                            {/* Close All */}
                            <ContextMenuItem
                                className={menuItemClass}
                                onSelect={() => onCloseAll?.()}
                            >
                                <XCircle className="h-3.5 w-3.5 opacity-70" />
                                Close All
                            </ContextMenuItem>

                            {/* Close Saved */}
                            <ContextMenuItem
                                className={menuItemClass}
                                onSelect={() => onCloseSaved?.()}
                            >
                                <CheckCircle2 className="h-3.5 w-3.5 opacity-70" />
                                Close Saved
                            </ContextMenuItem>

                            <ContextMenuSeparator style={separatorStyle} />

                            {/* Split Right */}
                            <ContextMenuItem
                                className={menuItemClass}
                                onSelect={() => onSplitRight?.(tid)}
                            >
                                <SplitSquareHorizontal className="h-3.5 w-3.5 opacity-70" />
                                Split Right
                            </ContextMenuItem>
                        </ContextMenuContent>
                    </ContextMenu>
                );
            })}
            {children}
        </div>
    );
}

export const EditorTabBar = React.memo(EditorTabBarInner);
