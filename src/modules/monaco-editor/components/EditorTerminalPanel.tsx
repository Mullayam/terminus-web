/**
 * @module monaco-editor/components/EditorTerminalPanel
 *
 * Resizable bottom terminal panel for MonacoEditor / FileEditorMonacoPage.
 * Provides:
 *   - Drag-handle to resize height vertically (min 140px, max 70% of viewport)
 *   - Obsidian SaaS header with live status indicator, CWD pill, Search (Ctrl+F),
 *     Suggestions (Ctrl+Space), Quick Command Palette (Alt+K), Font -/+, Clear,
 *     Reconnect, Minimize, Maximize/Restore, and Close controls
 *   - Keep-alive container (display toggled so SSH session persists when minimized)
 */
import React, { useState, useRef, useCallback } from "react";
import {
    Terminal as TerminalIcon,
    Minimize2,
    Maximize2,
    X,
    ChevronUp,
    ChevronDown,
    Search,
    Sparkles,
    Command,
    Trash2,
    RotateCw,
    Minus,
    Plus,
    Folder,
} from "lucide-react";
import {
    EditorTerminalWithGhost,
    type EditorTerminalHandle,
    type TerminalStatus,
} from "@/modules/editor/terminal/EditorTerminalWithGhost";
import type { ITheme } from "@xterm/xterm";
import type { TerminalEvents } from "@/modules/editor/terminal/XtermTerminal";

/* ── Props ─────────────────────────────────────────────────── */

export interface EditorTerminalPanelProps {
    /** Whether the terminal panel body is expanded (shown) */
    open: boolean;
    /** Toggle open / minimized */
    onToggle: () => void;
    /** Close & destroy the terminal session */
    onClose?: () => void;
    /** Socket.IO endpoint URL for the terminal */
    terminalUrl?: string;
    /** Session ID forwarded as query parameter */
    sessionId?: string;
    /** Initial working directory for the terminal */
    cwd?: string;
    /** Custom socket event names */
    events?: TerminalEvents;
    /** Font size (default: 13) */
    fontSize?: number;
    /** Font family */
    fontFamily?: string;
    /** Theme (matched from Monaco editor theme) */
    terminalTheme?: ITheme;
}

const DEFAULT_HEIGHT = 240;
const MIN_HEIGHT = 130;

export const EditorTerminalPanel: React.FC<EditorTerminalPanelProps> = React.memo(function EditorTerminalPanel({
    open,
    onToggle,
    onClose,
    terminalUrl = "",
    sessionId = "default",
    cwd = "/",
    events,
    fontSize: initialFontSize = 13,
    fontFamily,
    terminalTheme,
}) {
    const [height, setHeight] = useState(DEFAULT_HEIGHT);
    const [maximized, setMaximized] = useState(false);
    const [localFontSize, setLocalFontSize] = useState(initialFontSize);
    const [status, setStatus] = useState<TerminalStatus>("connecting");

    const termHandleRef = useRef<EditorTerminalHandle>(null);
    const prevHeightRef = useRef(DEFAULT_HEIGHT);
    const dragRef = useRef<{ startY: number; startH: number } | null>(null);

    /* ── Vertical resize drag ──────────────────────────────── */
    const handleMouseDown = useCallback(
        (e: React.MouseEvent) => {
            e.preventDefault();
            dragRef.current = { startY: e.clientY, startH: height };

            const onMouseMove = (ev: MouseEvent) => {
                if (!dragRef.current) return;
                const delta = dragRef.current.startY - ev.clientY;
                const maxH = Math.floor(window.innerHeight * 0.72);
                const next = Math.max(MIN_HEIGHT, Math.min(maxH, dragRef.current.startH + delta));
                setHeight(next);
                setMaximized(false);
            };

            const onMouseUp = () => {
                dragRef.current = null;
                document.removeEventListener("mousemove", onMouseMove);
                document.removeEventListener("mouseup", onMouseUp);
            };

            document.addEventListener("mousemove", onMouseMove);
            document.addEventListener("mouseup", onMouseUp);
        },
        [height],
    );

    const handleMaximize = useCallback(() => {
        if (maximized) {
            setHeight(prevHeightRef.current);
            setMaximized(false);
        } else {
            prevHeightRef.current = height;
            setHeight(Math.floor(window.innerHeight * 0.62));
            setMaximized(true);
        }
        if (!open) onToggle();
    }, [maximized, height, open, onToggle]);

    const statusBadge =
        status === "ready"
            ? { label: "Connected", dot: "bg-emerald-400", text: "text-emerald-300" }
            : status === "error"
              ? { label: "Disconnected", dot: "bg-rose-400", text: "text-rose-300" }
              : { label: "Connecting…", dot: "bg-amber-400 animate-pulse", text: "text-amber-300" };

    return (
        <div
            className="shrink-0 flex flex-col select-none"
            style={{
                borderTop: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                background: "var(--editor-sidebar-bg, #0f1014)",
            }}
        >
            {/* Drag handle (only when open) */}
            {open && (
                <div
                    onMouseDown={handleMouseDown}
                    className="h-[3px] cursor-ns-resize transition-colors hover:bg-emerald-500/60"
                    title="Drag to resize terminal"
                />
            )}

            {/* Header bar */}
            <div
                className="flex items-center justify-between px-3 h-9 text-xs shrink-0"
                style={{
                    background: "var(--editor-sidebar-bg, #0f1014)",
                    borderBottom: open ? "1px solid var(--editor-border, rgba(255,255,255,0.06))" : undefined,
                    color: "var(--editor-fg, #e4e4e7)",
                }}
            >
                {/* Left: terminal identity + status + CWD */}
                <div
                    className="flex items-center gap-2 min-w-0 cursor-pointer"
                    onClick={onToggle}
                >
                    <TerminalIcon className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--editor-accent, #10b981)" }} />
                    <span className="font-semibold text-[11px] uppercase tracking-wider">
                        Terminal
                    </span>
                    <span className={`inline-flex items-center gap-1.5 text-[10px] px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.07] ${statusBadge.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                        <span className="hidden sm:inline">{statusBadge.label}</span>
                    </span>
                    {cwd && (
                        <span
                            className="hidden md:inline-flex items-center gap-1 text-[10.5px] font-mono opacity-65 px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/[0.06] truncate max-w-[260px]"
                            title={cwd}
                        >
                            <Folder className="w-3 h-3 shrink-0 opacity-75" />
                            <span className="truncate">{cwd}</span>
                        </span>
                    )}
                </div>

                {/* Right: rich terminal tools + window actions */}
                <div className="flex items-center gap-0.5 shrink-0">
                    {open && (
                        <>
                            <button
                                onClick={() => termHandleRef.current?.toggleSearch()}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md opacity-75 hover:opacity-100 hover:bg-white/[0.07] transition-colors text-[11px]"
                                title="Find in terminal (Ctrl+F)"
                            >
                                <Search className="w-3 h-3" />
                                <span className="hidden lg:inline">Find</span>
                            </button>
                            <button
                                onClick={() => termHandleRef.current?.toggleSuggestions()}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md opacity-75 hover:opacity-100 hover:bg-white/[0.07] transition-colors text-[11px]"
                                title="Command suggestions (Ctrl+Space)"
                            >
                                <Sparkles className="w-3 h-3" />
                                <span className="hidden lg:inline">Suggest</span>
                            </button>
                            <button
                                onClick={() => termHandleRef.current?.togglePalette()}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md opacity-75 hover:opacity-100 hover:bg-white/[0.07] transition-colors text-[11px]"
                                title="Command & History Palette (Alt+K)"
                            >
                                <Command className="w-3 h-3" />
                                <span className="hidden lg:inline">Commands</span>
                            </button>

                            <span className="mx-1 h-3.5 w-px bg-white/[0.08] hidden sm:inline-block" />

                            <div className="hidden sm:flex items-center rounded-md bg-white/[0.03] border border-white/[0.06] px-0.5">
                                <button
                                    onClick={() => setLocalFontSize((s) => Math.max(10, s - 1))}
                                    className="p-1 opacity-70 hover:opacity-100"
                                    title="Decrease font size"
                                >
                                    <Minus className="w-2.5 h-2.5" />
                                </button>
                                <span className="text-[10px] font-mono px-1 opacity-70">{localFontSize}</span>
                                <button
                                    onClick={() => setLocalFontSize((s) => Math.min(22, s + 1))}
                                    className="p-1 opacity-70 hover:opacity-100"
                                    title="Increase font size"
                                >
                                    <Plus className="w-2.5 h-2.5" />
                                </button>
                            </div>

                            <button
                                onClick={() => termHandleRef.current?.clear()}
                                className="p-1.5 rounded-md opacity-70 hover:opacity-100 hover:bg-white/[0.07] transition-colors"
                                title="Clear terminal"
                            >
                                <Trash2 className="w-3 h-3" />
                            </button>
                            <button
                                onClick={() => termHandleRef.current?.reconnect()}
                                className="p-1.5 rounded-md opacity-70 hover:opacity-100 hover:bg-white/[0.07] transition-colors"
                                title="Reconnect terminal socket"
                            >
                                <RotateCw className="w-3 h-3" />
                            </button>

                            <span className="mx-1 h-3.5 w-px bg-white/[0.08]" />
                        </>
                    )}

                    <button
                        onClick={onToggle}
                        className="p-1.5 rounded-md opacity-70 hover:opacity-100 hover:bg-white/[0.07] transition-colors"
                        title={open ? "Minimize terminal" : "Restore terminal"}
                    >
                        {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                    </button>
                    <button
                        onClick={handleMaximize}
                        className="p-1.5 rounded-md opacity-70 hover:opacity-100 hover:bg-white/[0.07] transition-colors"
                        title={maximized ? "Restore panel size" : "Maximize terminal"}
                    >
                        {maximized ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                    </button>
                    {onClose && (
                        <button
                            onClick={onClose}
                            className="p-1.5 rounded-md opacity-70 hover:opacity-100 hover:bg-rose-500/20 hover:text-rose-400 transition-colors"
                            title="Kill terminal"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
            </div>

            {/* Keep-alive terminal body */}
            <div
                style={{
                    height: open ? height : 0,
                    overflow: "hidden",
                    display: open ? "block" : "none",
                    background: terminalTheme?.background ?? "#090a0d",
                }}
            >
                {terminalUrl ? (
                    <EditorTerminalWithGhost
                        ref={termHandleRef}
                        socketUrl={terminalUrl}
                        sessionId={sessionId}
                        cwd={cwd}
                        events={events}
                        visible={open}
                        fontSize={localFontSize}
                        fontFamily={fontFamily}
                        theme={terminalTheme}
                        onStatusChange={setStatus}
                    />
                ) : (
                    <div className="flex items-center justify-center h-full text-xs text-zinc-500">
                        No terminal URL configured
                    </div>
                )}
            </div>
        </div>
    );
});
