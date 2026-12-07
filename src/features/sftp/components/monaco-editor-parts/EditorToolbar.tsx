/**
 * Toolbar (top bar) for the Monaco editor page.
 * Memoized — only re-renders when its specific props change.
 */
import React, { useState, useEffect } from "react";
import { Loader2, Save, WrapText, RefreshCw, Info, Columns2, Sparkles, Bug, ExternalLink } from "lucide-react";
import FileIcon from "@/components/common/FileIcon";
import { ThemePicker, type ThemeId } from "./ThemePicker";
import { ChangelogModal } from "./ChangelogModal";

const CHANGELOG_DISMISSED_KEY = "terminus-changelog-dismissed-v3";

interface EditorToolbarProps {
    currentFileName: string;
    currentFilePath: string;
    modified: boolean;
    loading: boolean;
    saving: boolean;
    wordWrap: boolean;
    themeId: ThemeId;
    showThemePicker: boolean;
    canSplit: boolean;
    onReload: () => void;
    onToggleWordWrap: () => void;
    onToggleThemePicker: () => void;
    onThemeSelect: (id: ThemeId) => void;
    onShowShortcuts: () => void;
    onSave: () => void;
    onSplit: () => void;
}

function EditorToolbarInner({
    currentFileName,
    currentFilePath,
    modified,
    loading,
    saving,
    wordWrap,
    themeId,
    showThemePicker,
    canSplit,
    onReload,
    onToggleWordWrap,
    onToggleThemePicker,
    onThemeSelect,
    onShowShortcuts,
    onSave,
    onSplit,
}: EditorToolbarProps) {
    const [showChangelog, setShowChangelog] = useState(false);
    const [showIssueForm, setShowIssueForm] = useState(false);
    const [issueTitle, setIssueTitle] = useState("");
    const [issueBody, setIssueBody] = useState("");
    const [badgeDismissed, setBadgeDismissed] = useState(() => {
        try { return localStorage.getItem(CHANGELOG_DISMISSED_KEY) === "1"; }
        catch { return false; }
    });

    useEffect(() => {
        if (badgeDismissed) {
            try { localStorage.setItem(CHANGELOG_DISMISSED_KEY, "1"); }
            catch { /* noop */ }
        }
    }, [badgeDismissed]);

    const handleOpenChangelog = () => {
        setShowChangelog(true);
        setBadgeDismissed(true);
    };

    const handleSubmitIssue = () => {
        const params = new URLSearchParams();
        if (issueTitle.trim()) params.set("title", issueTitle.trim());
        if (issueBody.trim()) params.set("body", issueBody.trim());
        window.open(
            `https://github.com/Mullayam/terminus-web/issues/new?${params.toString()}`,
            "_blank",
            "noopener,noreferrer",
        );
        setShowIssueForm(false);
        setIssueTitle("");
        setIssueBody("");
    };

    return (
        <>
        <div
            className="flex items-center justify-between gap-3 px-3.5 h-11 shrink-0 select-none"
            style={{
                background: "var(--editor-sidebar-bg, #0f1014)",
                borderBottom: "1px solid var(--editor-border, rgba(255,255,255,0.07))",
                color: "var(--editor-fg, #e4e4e7)",
            }}
        >
            {/* Left: file info */}
            <div className="flex items-center gap-2.5 min-w-0 overflow-hidden">
                <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border shrink-0"
                    style={{
                        background: "var(--editor-hover-bg, rgba(255,255,255,0.04))",
                        borderColor: "var(--editor-border, rgba(255,255,255,0.08))",
                    }}
                >
                    <FileIcon name={currentFileName} isDirectory={false} className="w-4 h-4 shrink-0" />
                    <span className="text-[12.5px] font-semibold truncate max-w-[180px] select-text">
                        {currentFileName}
                    </span>
                    {modified && (
                        <span
                            className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25 shrink-0"
                            title="Unsaved changes"
                        >
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                            Unsaved
                        </span>
                    )}
                </span>
                <span
                    className="text-[11px] font-mono truncate hidden lg:inline opacity-55 select-text"
                    title={currentFilePath}
                >
                    {currentFilePath}
                </span>
            </div>

            {/* Center: quick links */}
            <div className="hidden md:flex items-center gap-1.5 shrink-0">
                <button
                    onClick={handleOpenChangelog}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer shrink-0"
                    style={{
                        background: badgeDismissed
                            ? "var(--editor-hover-bg, rgba(255,255,255,0.04))"
                            : "var(--editor-accent, #10b981)",
                        color: badgeDismissed ? "var(--editor-fg, #a1a1aa)" : "#fff",
                        border: badgeDismissed
                            ? "1px solid var(--editor-border, rgba(255,255,255,0.08))"
                            : "1px solid transparent",
                    }}
                    title="View changelog"
                >
                    <Sparkles className="w-3 h-3" />
                    <span>{badgeDismissed ? "Changelog" : "Try new features!"}</span>
                    {!badgeDismissed && (
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                        </span>
                    )}
                </button>

                {/* Open in VS Code */}
                <button
                    onClick={() => {
                        const url = new URL(window.location.href);
                        url.protocol = "https:";
                        url.host = "editor.enjoys.in";
                        url.port = "";
                        window.open(url.toString(), "_blank");
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer shrink-0 hover:opacity-90"
                    style={{
                        background: "var(--editor-hover-bg, rgba(255,255,255,0.04))",
                        color: "var(--editor-fg, #a1a1aa)",
                        border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                    }}
                    title="Open in VS Code"
                >
                    <ExternalLink className="w-3 h-3" />
                    <span>VS Code Web</span>
                </button>

                {/* Report Issue */}
                <button
                    onClick={() => setShowIssueForm(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer shrink-0 hover:opacity-90"
                    style={{
                        background: "var(--editor-hover-bg, rgba(255,255,255,0.04))",
                        color: "var(--editor-fg, #a1a1aa)",
                        border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                    }}
                    title="Report an issue"
                >
                    <Bug className="w-3 h-3" />
                    <span>Report Issue</span>
                </button>
            </div>

            {/* Right: actions */}
            <div className="flex items-center gap-1 shrink-0">
                {/* Reload */}
                <button
                    onClick={onReload}
                    disabled={loading}
                    title="Reload file from server"
                    className="p-1.5 rounded-lg transition-colors opacity-75 hover:opacity-100"
                    style={{
                        color: "var(--editor-fg, #a1a1aa)",
                    }}
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                </button>

                {/* Word wrap toggle */}
                <button
                    onClick={onToggleWordWrap}
                    title={wordWrap ? "Disable word wrap" : "Enable word wrap"}
                    className="p-1.5 rounded-lg transition-colors"
                    style={{
                        background: wordWrap ? "var(--editor-hover-bg, rgba(255,255,255,0.08))" : "transparent",
                        color: "var(--editor-fg, #d4d4d8)",
                        opacity: wordWrap ? 1 : 0.65,
                    }}
                >
                    <WrapText className="w-3.5 h-3.5" />
                </button>

                {/* Theme picker */}
                <ThemePicker
                    themeId={themeId}
                    open={showThemePicker}
                    onToggle={onToggleThemePicker}
                    onSelect={onThemeSelect}
                />

                {/* Shortcuts help */}
                <button
                    onClick={onShowShortcuts}
                    title="Keyboard Shortcuts"
                    className="p-1.5 rounded-lg transition-colors opacity-75 hover:opacity-100"
                    style={{
                        color: "var(--editor-fg, #a1a1aa)",
                    }}
                >
                    <Info className="w-3.5 h-3.5" />
                </button>

                {/* Split editor */}
                {canSplit && (
                    <button
                        onClick={onSplit}
                        title="Split Editor Right"
                        className="p-1.5 rounded-lg transition-colors opacity-75 hover:opacity-100"
                        style={{
                            color: "var(--editor-fg, #a1a1aa)",
                        }}
                    >
                        <Columns2 className="w-3.5 h-3.5" />
                    </button>
                )}

                {/* Save */}
                <button
                    onClick={onSave}
                    disabled={saving || !modified}
                    className="inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium px-3 py-1.5 rounded-lg transition-all ml-1 shadow-sm"
                    style={{
                        background: "var(--editor-accent, #10b981)",
                        color: "#ffffff",
                    }}
                >
                    {saving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                        <Save className="w-3.5 h-3.5" />
                    )}
                    {saving ? "Saving…" : "Save"}
                </button>
            </div>
        </div>
            {showChangelog && <ChangelogModal onClose={() => setShowChangelog(false)} />}

            {/* Report Issue modal */}
            {showIssueForm && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                    onClick={() => { setShowIssueForm(false); }}
                >
                    <div
                        className="w-full max-w-md rounded-2xl p-5 shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
                        style={{
                            background: "var(--editor-sidebar-bg, #0b0c10)",
                            border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                            color: "var(--editor-fg, #e4e4e7)",
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-sm font-semibold mb-1 flex items-center gap-2">
                            <Bug className="w-4 h-4 text-rose-400" /> Report an Issue
                        </h3>
                        <p className="text-[11px] opacity-55 mb-3">Opens a prefilled issue on GitHub</p>
                        <input
                            type="text"
                            placeholder="Issue title"
                            value={issueTitle}
                            onChange={(e) => setIssueTitle(e.target.value)}
                            className="w-full mb-2.5 px-3 py-2 rounded-xl text-[12px] outline-none"
                            style={{
                                background: "var(--editor-input-bg, #0f1014)",
                                border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                                color: "var(--editor-fg, #e4e4e7)",
                            }}
                            autoFocus
                        />
                        <textarea
                            placeholder="Describe your concern…"
                            value={issueBody}
                            onChange={(e) => setIssueBody(e.target.value)}
                            rows={5}
                            className="w-full mb-4 px-3 py-2 rounded-xl text-[12px] outline-none resize-none"
                            style={{
                                background: "var(--editor-input-bg, #0f1014)",
                                border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                                color: "var(--editor-fg, #e4e4e7)",
                            }}
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => { setShowIssueForm(false); setIssueTitle(""); setIssueBody(""); }}
                                className="px-3.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors"
                                style={{
                                    background: "var(--editor-hover-bg, rgba(255,255,255,0.05))",
                                    color: "var(--editor-fg, #a1a1aa)",
                                    border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSubmitIssue}
                                disabled={!issueTitle.trim()}
                                className="px-4 py-1.5 rounded-lg text-[11px] font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-white"
                                style={{ background: "var(--editor-accent, #10b981)" }}
                            >
                                Submit on GitHub
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export const EditorToolbar = React.memo(EditorToolbarInner);
