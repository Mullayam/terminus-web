import { memo, useCallback, useMemo, useState } from "react";
import { History, Play, Terminal, Trash2 } from "lucide-react";
import { useSSHStore } from "@/store/sshStore";
import { SocketEventConstants } from "@/lib/sockets/event-constants";
import { useCommandStore } from "@/store";
import { List, type RowComponentProps } from "react-window";
import AutoSizer from "@/features/ssh/panels/AutoSizer";
import {
  SaasDrawerEmptyState,
  SaasDrawerHeader,
  SaasDrawerSearch,
} from "@/components/common/SaasDrawer";

const EMPTY_HISTORY: string[] = [];

interface RowData {
  filtered: string[];
  pasteCommand: (cmd: string) => void;
  runCommand: (cmd: string) => void;
  removeCommand: (cmd: string) => void;
}

const HistoryRowInner = memo(function HistoryRowInner({
  index,
  style,
  filtered,
  pasteCommand,
  runCommand,
  removeCommand,
}: RowComponentProps<RowData>) {
  const cmd = filtered[index];

  return (
    <div style={style} className="px-3">
      <div
        className="group flex items-center gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors hover:bg-[var(--drawer-surface-hover,rgba(255,255,255,0.05))] border border-transparent hover:border-[var(--drawer-border,rgba(255,255,255,0.08))] overflow-hidden h-[34px]"
        title="Double-click to paste into terminal"
        onDoubleClick={() => pasteCommand(cmd)}
      >
        <Terminal className="h-3.5 w-3.5 shrink-0 text-[var(--drawer-muted,#a1a1aa)]" />
        <span className="w-0 flex-grow text-xs font-mono text-[var(--drawer-fg,#f4f4f5)] truncate select-none" title={cmd}>
          {cmd}
        </span>
        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              runCommand(cmd);
            }}
            className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 text-[10px] font-medium transition-colors"
            title="Run command"
          >
            <Play className="h-2.5 w-2.5 fill-current" />
            Run
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              removeCommand(cmd);
            }}
            className="p-1 rounded-md text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            title="Remove from history"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
});

function HistoryRow(props: RowComponentProps<RowData>) {
  return <HistoryRowInner {...props} />;
}

const CommandHistory = memo(function CommandHistory() {
  const activeTabId = useSSHStore((s) => s.activeTabId);
  const host = useSSHStore((s) =>
    s.activeTabId ? (s.sessions[s.activeTabId]?.host ?? s.activeTabId) : null,
  );
  const socket = useSSHStore((s) =>
    s.activeTabId ? (s.sessions[s.activeTabId]?.socket ?? null) : null,
  );
  const rawHistory = useCommandStore((s) =>
    host ? (s.shellHistory[host] ?? EMPTY_HISTORY) : EMPTY_HISTORY,
  );
  const removeShellHistoryCommand = useCommandStore((s) => s.removeShellHistoryCommand);

  const commands = useMemo(() => [...rawHistory].reverse(), [rawHistory]);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => c.toLowerCase().includes(q));
  }, [commands, query]);

  const pasteCommand = useCallback(
    (cmd: string) => {
      if (!socket) return;
      socket.emit(SocketEventConstants.SSH_EMIT_INPUT, cmd);
    },
    [socket],
  );

  const runCommand = useCallback(
    (cmd: string) => {
      if (!socket) return;
      socket.emit(SocketEventConstants.SSH_EMIT_INPUT, cmd + "\r");
    },
    [socket],
  );

  const removeCommand = useCallback(
    (cmd: string) => {
      if (!host) return;
      removeShellHistoryCommand(host, cmd);
    },
    [host, removeShellHistoryCommand],
  );

  if (!activeTabId || !host) {
    return (
      <div className="p-4 h-full flex items-center justify-center bg-[var(--drawer-bg,#0b0c10)]">
        <SaasDrawerEmptyState
          icon={<History className="h-4 w-4" />}
          title="No active SSH session"
          description="Connect to a host to record and replay shell commands."
          className="w-full"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[var(--drawer-bg,#0b0c10)] text-[var(--drawer-fg,#f4f4f5)]">
      <SaasDrawerHeader
        icon={<History className="h-3.5 w-3.5" style={{ color: "var(--drawer-cyan, #38bdf8)" }} />}
        title="Shell History"
        subtitle={host}
        badge={
          <span className="rounded-md border border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.04))] px-1.5 py-px font-mono text-[10px] tabular-nums text-[var(--drawer-muted,#a1a1aa)]">
            {filtered.length}
          </span>
        }
      />

      <SaasDrawerSearch
        value={query}
        onChange={setQuery}
        placeholder="Filter shell history..."
      />

      <div className="flex-1 min-h-0 py-1.5">
        {filtered.length === 0 ? (
          <div className="p-3.5">
            <SaasDrawerEmptyState
              icon={<History className="h-4 w-4" />}
              title={commands.length === 0 ? "No commands recorded yet" : "No matches"}
              description={
                commands.length === 0
                  ? "Commands executed inside this session will appear here."
                  : "Try clearing or changing your search filter."
              }
            />
          </div>
        ) : (
          <AutoSizer>
            {({ height, width }) => (
              <List
                style={{ height, width }}
                rowCount={filtered.length}
                rowHeight={38}
                overscanCount={10}
                rowComponent={HistoryRow}
                rowProps={{ filtered, pasteCommand, runCommand, removeCommand }}
              />
            )}
          </AutoSizer>
        )}
      </div>
    </div>
  );
});

export default CommandHistory;
