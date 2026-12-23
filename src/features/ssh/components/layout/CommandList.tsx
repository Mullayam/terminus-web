import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Pencil, Play, Plus, RotateCcw, Terminal, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCommandStore } from "@/store";
import {
  SaasDrawerCard,
  SaasDrawerEmptyState,
  SaasDrawerHeader,
  SaasDrawerSearch,
} from "@/components/common/SaasDrawer";

type CommandItem = { name: string; command: string };

interface CommandRowProps {
  cmd: CommandItem;
  onClick: (e: React.MouseEvent<HTMLButtonElement>, command: string) => void;
  onRun: (command: string) => void;
  onEdit: (cmd: CommandItem) => void;
  onDelete: (command: string) => void;
}

const CommandRow = memo(function CommandRow({
  cmd,
  onClick,
  onRun,
  onEdit,
  onDelete,
}: CommandRowProps) {
  return (
    <SaasDrawerCard className="group p-2.5">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <button
          type="button"
          onClick={(e) => onClick(e, cmd.command)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left text-[var(--drawer-fg,#f4f4f5)] hover:opacity-100 transition-opacity"
          title={`${cmd.name} (Click: paste · Double-click: execute)`}
        >
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
            style={{
              borderColor: "var(--drawer-accent-border, rgba(16,185,129,0.28))",
              backgroundColor: "var(--drawer-accent-soft, rgba(16,185,129,0.12))",
              color: "var(--drawer-accent, #10b981)",
            }}
          >
            <Terminal className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0 flex-1 truncate text-xs font-medium">{cmd.name}</span>
        </button>

        <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => onRun(cmd.command)}
            className="flex h-6 items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 text-[10px] font-medium text-emerald-400 hover:bg-emerald-500/25 transition-colors"
            title="Run command"
          >
            <Play className="h-2.5 w-2.5 fill-current" />
            Run
          </button>
          <button
            type="button"
            onClick={() => onEdit(cmd)}
            className="flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors"
            title="Edit snippet"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(cmd.command)}
            className="flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            title="Delete snippet"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {cmd.command && (
        <p
          className="mt-1.5 ml-8 rounded-md border border-[var(--drawer-border,rgba(255,255,255,0.06))] bg-[var(--drawer-code-bg,rgba(0,0,0,0.25))] px-2 py-1 font-mono text-[11px] text-[var(--drawer-muted,#a1a1aa)] truncate"
          title={cmd.command}
        >
          {cmd.command}
        </p>
      )}
    </SaasDrawerCard>
  );
});

export const CommandList = memo(function CommandList() {
  const allCommands = useCommandStore((s) => s.allCommands);
  const setCommand = useCommandStore((s) => s.setCommand);
  const addToAllCommands = useCommandStore((s) => s.addToAllCommands);
  const removeFromAllCommands = useCommandStore((s) => s.removeFromAllCommands);
  const resetToDefaults = useCommandStore((s) => s.resetToDefaults);
  const hydrate = useCommandStore((s) => s.hydrate);
  const clickTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [query, setQuery] = useState("");
  const [snippet, setSnippet] = useState<CommandItem>({ name: "", command: "" });
  const [isEditing, setIsEditing] = useState(false);

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allCommands;
    return allCommands.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.command.toLowerCase().includes(q),
    );
  }, [allCommands, query]);

  const handleMouseClick = useCallback(
    (_e: React.MouseEvent<HTMLButtonElement>, command: string) => {
      if (clickTimerRef.current) {
        clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
        setCommand(command, "double");
      } else {
        clickTimerRef.current = setTimeout(() => {
          setCommand(command, "single");
          clickTimerRef.current = null;
        }, 350);
      }
    },
    [setCommand],
  );

  const handleRun = useCallback((command: string) => setCommand(command, "double"), [setCommand]);

  const handleEdit = useCallback((cmd: CommandItem) => {
    setIsEditing(true);
    setSnippet(cmd);
  }, []);

  const handleAddNewSnippet = useCallback(() => {
    if (!snippet.name.trim() && !snippet.command.trim()) return;
    setIsEditing(false);
    addToAllCommands(snippet);
    setSnippet({ name: "", command: "" });
  }, [addToAllCommands, snippet]);

  useEffect(() => {
    hydrate();
    return () => {
      if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
    };
  }, [hydrate]);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[var(--drawer-bg,#0b0c10)] text-[var(--drawer-fg,#f4f4f5)]">
      <SaasDrawerHeader
        icon={<Terminal className="h-3.5 w-3.5" style={{ color: "var(--drawer-accent, #10b981)" }} />}
        title="Command Snippets"
        subtitle="Click to paste · Double-click to run"
        badge={
          <span className="rounded-md border border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.04))] px-1.5 py-px font-mono text-[10px] text-[var(--drawer-muted,#a1a1aa)]">
            {filteredCommands.length}
          </span>
        }
        actions={
          <div className="flex items-center gap-1">
            {allCommands.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirm("Reset to default commands?")) resetToDefaults();
                }}
                className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                title="Reset to defaults"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              className="flex h-7 items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25 transition-colors"
              title="Add command snippet"
            >
              {isEditing ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
              <span>{isEditing ? "Close" : "Add"}</span>
            </button>
          </div>
        }
      />

      <SaasDrawerSearch
        value={query}
        onChange={setQuery}
        placeholder="Search snippets or commands..."
      />

      {isEditing && (
        <div className="p-3.5 border-b border-[var(--drawer-border,rgba(255,255,255,0.07))] bg-[var(--drawer-surface,rgba(255,255,255,0.02))] shrink-0">
          <div className="rounded-xl border border-[var(--drawer-border,rgba(255,255,255,0.09))] bg-[var(--drawer-bg,#111217)] p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium text-[var(--drawer-fg,#f4f4f5)]">
                Save Command Snippet
              </Label>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  type="button"
                  className="h-6 w-6 text-[var(--drawer-muted,#a1a1aa)] hover:text-[var(--drawer-fg,#f4f4f5)]"
                  onClick={() => setIsEditing(false)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  type="button"
                  className="h-6 w-6 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/15"
                  onClick={handleAddNewSnippet}
                >
                  <Check className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <Input
              value={snippet.name}
              onChange={(e) => setSnippet((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Snippet Name"
              className="h-8 rounded-lg border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.03))] text-xs text-[var(--drawer-fg,#f4f4f5)]"
            />
            <Textarea
              rows={3}
              value={snippet.command}
              onChange={(e) => setSnippet((prev) => ({ ...prev, command: e.target.value }))}
              placeholder="Command (e.g. docker ps -a)"
              className="rounded-lg border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-code-bg,rgba(0,0,0,0.25))] font-mono text-xs text-[var(--drawer-fg,#f4f4f5)] resize-none"
            />
          </div>
        </div>
      )}

      {/* Radix wraps viewport content in `display: table`, which grows to the widest
          snippet and defeats `truncate`. Force block layout so cards fit the drawer. */}
      <ScrollArea className="flex-1 min-h-0 [&_[data-radix-scroll-area-viewport]>div]:!block">
        <div className="p-3 space-y-2 min-w-0">
          {filteredCommands.length === 0 ? (
            <SaasDrawerEmptyState
              icon={<Terminal className="h-4 w-4" />}
              title="No matching snippets"
              description="Try another filter or add a reusable snippet for quick execution."
            />
          ) : (
            filteredCommands.map((cmd, index) => (
              <CommandRow
                key={`${cmd.name}-${index}`}
                cmd={cmd}
                onClick={handleMouseClick}
                onRun={handleRun}
                onEdit={handleEdit}
                onDelete={removeFromAllCommands}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
});
