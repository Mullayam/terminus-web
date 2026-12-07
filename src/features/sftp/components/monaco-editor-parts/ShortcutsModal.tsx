/**
 * Keyboard shortcuts modal for the Monaco editor page.
 * Pure presentational — no side-effects, safe to React.memo.
 */
import React from "react";
import { Info, X } from "lucide-react";

const SHORTCUT_GROUPS = [
    {
        title: "File",
        items: [
            { keys: "Ctrl+S", desc: "Save file" },
            { keys: "Ctrl+F", desc: "Find" },
            { keys: "Ctrl+H", desc: "Find & Replace" },
            { keys: "Ctrl+G", desc: "Go to Line" },
            { keys: "Ctrl+P", desc: "Quick Open (Command Palette)" },
        ],
    },
    {
        title: "Editing",
        items: [
            { keys: "Ctrl+Z", desc: "Undo" },
            { keys: "Ctrl+Shift+Z", desc: "Redo" },
            { keys: "Ctrl+X", desc: "Cut line / selection" },
            { keys: "Ctrl+C", desc: "Copy line / selection" },
            { keys: "Ctrl+Shift+K", desc: "Delete line" },
            { keys: "Ctrl+D", desc: "Select next occurrence" },
            { keys: "Ctrl+/", desc: "Toggle line comment" },
            { keys: "Ctrl+Shift+A", desc: "Toggle block comment" },
        ],
    },
    {
        title: "Navigation",
        items: [
            { keys: "Alt+Up", desc: "Move line up" },
            { keys: "Alt+Down", desc: "Move line down" },
            { keys: "Alt+Shift+Up", desc: "Copy line up" },
            { keys: "Alt+Shift+Down", desc: "Copy line down" },
            { keys: "Ctrl+Shift+\\", desc: "Jump to bracket" },
        ],
    },
    {
        title: "Multi-cursor",
        items: [
            { keys: "Alt+Click", desc: "Add cursor" },
            { keys: "Ctrl+Alt+Up", desc: "Add cursor above" },
            { keys: "Ctrl+Alt+Down", desc: "Add cursor below" },
            { keys: "Ctrl+Shift+L", desc: "Select all occurrences" },
        ],
    },
] as const;

interface ShortcutsModalProps {
    onClose: () => void;
}

function ShortcutsModalInner({ onClose }: ShortcutsModalProps) {
    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <div
                className="rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.75)] w-[580px] max-w-[92vw] max-h-[82vh] overflow-hidden flex flex-col"
                style={{
                    background: "var(--editor-sidebar-bg, #0b0c10)",
                    border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                    color: "var(--editor-fg, #e4e4e7)",
                }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div
                    className="flex items-center justify-between px-5 py-3.5"
                    style={{ borderBottom: "1px solid var(--editor-border, rgba(255,255,255,0.06))" }}
                >
                    <div className="flex items-center gap-2.5">
                        <Info className="w-4 h-4" style={{ color: "var(--editor-accent, #10b981)" }} />
                        <span className="text-[14px] font-semibold">
                            Keyboard Shortcuts
                        </span>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/[0.06] transition-all"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Body */}
                <div className="overflow-y-auto p-5 space-y-5">
                    {SHORTCUT_GROUPS.map((group) => (
                        <div key={group.title}>
                            <h3 className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--editor-accent, #10b981)" }}>
                                {group.title}
                            </h3>
                            <div className="space-y-1">
                                {group.items.map((item) => (
                                    <div
                                        key={item.keys}
                                        className="flex items-center justify-between py-1.5 px-2.5 rounded-lg hover:bg-white/[0.04] transition-colors"
                                    >
                                        <span className="text-[13px] opacity-90">
                                            {item.desc}
                                        </span>
                                        <div className="flex items-center gap-1">
                                            {item.keys.split("+").map((key, ki) => (
                                                <span key={ki}>
                                                    <kbd
                                                        className="px-1.5 py-0.5 rounded-md text-[11px] font-mono shadow-sm"
                                                        style={{
                                                            background: "var(--editor-bg, #090a0d)",
                                                            border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                                                        }}
                                                    >
                                                        {key.trim()}
                                                    </kbd>
                                                    {ki < item.keys.split("+").length - 1 && (
                                                        <span className="text-[10px] mx-0.5 opacity-50">
                                                            +
                                                        </span>
                                                    )}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}

                    {/* Tips section */}
                    <div className="pt-4" style={{ borderTop: "1px solid var(--editor-border, rgba(255,255,255,0.06))" }}>
                        <h3 className="text-[11px] font-semibold uppercase tracking-wider mb-2 text-emerald-400">
                            Tips
                        </h3>
                        <ul className="space-y-1.5 text-[12px] opacity-80">
                            <li className="flex items-start gap-2">
                                <span className="mt-0.5 text-blue-400">•</span>
                                Ctrl+F opens Monaco's built-in find with regex, case-sensitive, and
                                whole word options
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="mt-0.5 text-blue-400">•</span>
                                Ctrl+Shift+P opens the Command Palette for all available actions
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="mt-0.5 text-blue-400">•</span>
                                Use Alt+Click to place multiple cursors for simultaneous editing
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="mt-0.5 text-blue-400">•</span>
                                Ctrl+C/X with no selection copies/cuts the entire current line
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="mt-0.5 text-blue-400">•</span>
                                The minimap on the right gives a bird's-eye view of the full file
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="mt-0.5 text-blue-400">•</span>
                                Unsaved changes show an orange dot next to the filename
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-5 py-3 flex justify-end" style={{ borderTop: "1px solid var(--editor-border, rgba(255,255,255,0.06))" }}>
                    <button
                        onClick={onClose}
                        className="text-[12px] px-4 py-1.5 rounded-lg font-medium text-white transition-colors"
                        style={{ background: "var(--editor-accent, #10b981)" }}
                    >
                        Got it
                    </button>
                </div>
            </div>
        </div>
    );
}

export const ShortcutsModal = React.memo(ShortcutsModalInner);
