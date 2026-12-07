import React, { useState } from "react";
import { X, Save, GitCompare } from "lucide-react";
import { MonacoDiffEditor } from "@/modules/monaco-editor";

interface SaveDiffModalProps {
  fileName: string;
  /** Current content on the remote (diff base). */
  original: string;
  /** The content about to be written. */
  modified: string;
  language: string;
  theme: string;
  saving?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** Disable the diff prompt for the rest of the session. */
  onDisableForSession: () => void;
}

/**
 * Shows a side-by-side Monaco diff of the current remote file vs. the pending
 * edit and asks the user to confirm before writing over SFTP.
 */
const SaveDiffModal: React.FC<SaveDiffModalProps> = ({
  fileName,
  original,
  modified,
  language,
  theme,
  saving = false,
  onConfirm,
  onCancel,
  onDisableForSession,
}) => {
  const [dontAsk, setDontAsk] = useState(false);

  const confirm = () => {
    if (dontAsk) onDisableForSession();
    onConfirm();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div className="flex h-[82vh] w-[92vw] max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[var(--editor-bg,#0b0c10)] shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
        {/* Header */}
        <div className="flex items-center gap-2.5 border-b border-white/[0.06] px-4 py-3 bg-[var(--editor-sidebar-bg,#0f1014)]">
          <GitCompare className="h-4 w-4 text-emerald-400" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-zinc-100 truncate">Review changes — {fileName}</div>
            <div className="text-[11px] text-zinc-400">Left: current remote file · Right: your changes</div>
          </div>
          <button onClick={onCancel} title="Cancel (Esc)" className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.08] hover:text-zinc-100 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Diff */}
        <div className="flex-1 overflow-hidden">
          <MonacoDiffEditor original={original} modified={modified} language={language} theme={theme} />
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 border-t border-white/[0.06] px-4 py-3 bg-[var(--editor-sidebar-bg,#0f1014)]">
          <label className="flex items-center gap-2 text-xs text-zinc-400 select-none cursor-pointer">
            <input type="checkbox" checked={dontAsk} onChange={(e) => setDontAsk(e.target.checked)} className="accent-emerald-500" />
            Don&apos;t ask again this session
          </label>
          <div className="flex-1" />
          <button
            onClick={onCancel}
            className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.08] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={confirm}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-60 transition-colors"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SaveDiffModal;
