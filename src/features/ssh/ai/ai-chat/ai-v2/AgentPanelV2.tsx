import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Loader2,
  Send,
  Square,
  Trash2,
  Zap,
  ZapOff,
} from "lucide-react";
import { useSessionTheme } from "@/hooks/useSessionTheme";
import { useAgentV2 } from "./useAgentV2";
import { TranscriptView } from "./TranscriptView";
import { ConfirmDialog } from "./ConfirmDialog";

interface Props {
  sessionId: string;
  open: boolean;
  onClose: () => void;
}

const EXAMPLES = [
  "stop my container caddy and force recreate",
  "what's on my screen?",
  "remove the old build folder recursively",
  "restart the nginx service",
];

function schemeFor(bg: string): "dark" | "light" {
  const m = /^#?([0-9a-f]{6})$/i.exec(bg.trim());
  if (!m) return "dark";
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum < 0.5 ? "dark" : "light";
}

const AgentPanelV2 = memo(function AgentPanelV2({ sessionId, open, onClose }: Props) {
  const { colors } = useSessionTheme();
  const agent = useAgentV2(sessionId);
  const { transcript, running, confirm, autoMode, model, catalog, connected, error } = agent;
  const colorScheme = schemeFor(colors.background);

  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stickRef = useRef(true);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !stickRef.current) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [transcript, confirm, running]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 180);
  }, [open]);

  const submit = useCallback(() => {
    const t = input.trim();
    if (!t || running) return;
    setInput("");
    agent.sendPrompt(t);
  }, [input, running, agent]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-y-0 right-0 z-[45] flex flex-col overflow-hidden border-l backdrop-blur-xl shadow-[-16px_0_40px_-12px_rgba(0,0,0,0.75)] themed-scrollbar"
      style={
        {
          width: "min(500px, 100%)",
          backgroundColor: `${colors.background}f5`,
          color: colors.foreground,
          borderLeftColor: `${colors.foreground}1c`,
          "--sb-thumb": `${colors.foreground}30`,
          "--sb-thumb-hover": `${colors.foreground}50`,
          "--sb-track": `${colors.foreground}08`,
        } as React.CSSProperties
      }
    >
      {/* ── SaaS Header ── */}
      <div
        className="flex items-center gap-2.5 px-3.5 py-2.5 shrink-0 border-b"
        style={{
          borderColor: `${colors.foreground}16`,
          backgroundColor: `${colors.foreground}06`,
        }}
      >
        <button
          type="button"
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded-lg border transition-colors hover:opacity-90"
          style={{
            borderColor: `${colors.foreground}16`,
            backgroundColor: `${colors.foreground}08`,
            color: colors.foreground,
          }}
          title="Back to AI chat"
        >
          <ArrowLeft size={14} />
        </button>

        <div
          className="w-7 h-7 rounded-lg border flex items-center justify-center shrink-0"
          style={{
            background: `linear-gradient(135deg, ${colors.magenta}28, ${colors.blue}28)`,
            borderColor: `${colors.magenta}45`,
          }}
        >
          <Bot size={14} style={{ color: colors.magenta }} />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] font-semibold tracking-tight" style={{ color: colors.foreground }}>
              AI Agent
            </span>
            <span
              className="text-[9px] font-mono font-semibold px-1.5 py-px rounded border uppercase"
              style={{
                backgroundColor: `${colors.magenta}1c`,
                borderColor: `${colors.magenta}40`,
                color: colors.magenta,
              }}
            >
              v2 Live
            </span>
          </div>
          <span
            className="block text-[10px] font-mono leading-tight truncate"
            style={{ color: `${colors.foreground}65` }}
          >
            Session {sessionId.slice(0, 8)} • PTY Agent
          </span>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => agent.setAutoMode(!autoMode)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-medium transition-colors"
            style={{
              borderColor: autoMode ? `${colors.green}45` : `${colors.foreground}18`,
              backgroundColor: autoMode ? `${colors.green}18` : `${colors.foreground}06`,
              color: autoMode ? colors.green : `${colors.foreground}90`,
            }}
            title={
              autoMode
                ? "Auto-mode ON — confirm-tier runs without asking (blocked still asks)"
                : "Auto-mode OFF — dangerous commands require approval"
            }
          >
            {autoMode ? <Zap size={11} /> : <ZapOff size={11} />}
            <span>Auto</span>
          </button>
          <button
            type="button"
            onClick={agent.clear}
            className="p-1.5 rounded-md hover:opacity-80 transition-opacity"
            title="Clear transcript"
          >
            <Trash2 size={13} style={{ color: `${colors.foreground}75` }} />
          </button>
        </div>
      </div>

      {/* ── Model picker + live connection status ── */}
      <div
        className="flex items-center gap-2 px-3.5 py-2 border-b shrink-0"
        style={{
          borderColor: `${colors.foreground}12`,
          backgroundColor: `${colors.foreground}03`,
        }}
      >
        <select
          value={model}
          onChange={(e) => agent.setModel(e.target.value)}
          disabled={catalog.providers.length === 0}
          className="text-[11px] rounded-lg px-2.5 py-1 outline-none cursor-pointer disabled:opacity-60 max-w-[230px]"
          style={{
            backgroundColor: colors.background,
            color: colors.foreground,
            border: `1px solid ${colors.foreground}24`,
            colorScheme,
          }}
        >
          {!model && (
            <option value="" style={{ backgroundColor: colors.background, color: colors.foreground }}>
              {catalog.providers.length ? "Default model" : "Loading models…"}
            </option>
          )}
          {catalog.providers.map((p) => {
            const configured = catalog.configured.includes(p.id);
            return (
              <optgroup
                key={p.id}
                label={configured ? p.label : `${p.label} (no key)`}
                style={{ backgroundColor: colors.background, color: colors.foreground }}
              >
                {p.models.map((m) => (
                  <option
                    key={m.id}
                    value={m.id}
                    disabled={!configured}
                    style={{ backgroundColor: colors.background, color: colors.foreground }}
                  >
                    {m.label}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>

        <span
          className="ml-auto inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-mono"
          style={{
            borderColor: connected ? `${colors.green}35` : `${colors.red}35`,
            backgroundColor: connected ? `${colors.green}12` : `${colors.red}12`,
            color: connected ? colors.green : colors.brightRed || colors.red,
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: connected ? colors.green : colors.brightRed || colors.red }}
          />
          {connected ? "connected" : "connecting…"}
        </span>
      </div>

      {/* ── Error strip ── */}
      {error && (
        <div
          className="flex items-center gap-1.5 px-3.5 py-1.5 border-b shrink-0 text-[11px]"
          style={{
            borderColor: `${colors.red}30`,
            backgroundColor: `${colors.red}14`,
            color: colors.foreground,
          }}
        >
          <AlertCircle size={12} style={{ color: colors.brightRed || colors.red }} />
          <span className="truncate">{error}</span>
        </div>
      )}

      {/* ── Transcript ── */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto overflow-x-hidden px-3.5 py-3 relative"
      >
        {transcript.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div
              className="w-12 h-12 rounded-2xl border flex items-center justify-center mb-3 shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${colors.magenta}22, ${colors.blue}22)`,
                borderColor: `${colors.magenta}38`,
              }}
            >
              <Bot size={20} style={{ color: colors.magenta }} />
            </div>
            <p className="text-sm font-semibold tracking-tight" style={{ color: colors.foreground }}>
              AI Agent v2
            </p>
            <p
              className="text-xs mt-1 mb-4 max-w-[290px] leading-relaxed"
              style={{ color: `${colors.foreground}80` }}
            >
              Executes multi-step server tasks directly on your PTY stream and pauses for approval on destructive commands.
            </p>
            <div className="flex flex-col gap-1.5 w-full max-w-[330px]">
              {EXAMPLES.map((ex) => (
                <button
                  type="button"
                  key={ex}
                  onClick={() => {
                    setInput(ex);
                    inputRef.current?.focus();
                  }}
                  className="group flex items-center justify-between gap-2 text-left text-[11.5px] rounded-xl px-3 py-2 border transition-all hover:-translate-y-px"
                  style={{
                    color: `${colors.foreground}cc`,
                    borderColor: `${colors.foreground}16`,
                    backgroundColor: `${colors.foreground}07`,
                  }}
                >
                  <span className="truncate">{ex}</span>
                  <ArrowUpRight
                    size={12}
                    className="shrink-0 opacity-40 group-hover:opacity-100 transition-opacity"
                    style={{ color: colors.magenta }}
                  />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <TranscriptView items={transcript} colors={colors as Record<string, string>} />
            {running && !confirm && transcript[transcript.length - 1]?.type !== "message" && (
              <div className="flex items-start gap-2 mt-2.5">
                <div
                  className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${colors.magenta}20` }}
                >
                  <Bot size={12} style={{ color: colors.magenta }} />
                </div>
                <div
                  className="rounded-xl border px-3 py-2 text-xs flex items-center gap-1.5"
                  style={{
                    backgroundColor: `${colors.foreground}08`,
                    borderColor: `${colors.foreground}14`,
                    color: `${colors.foreground}90`,
                  }}
                >
                  <Loader2 size={12} className="animate-spin" />
                  <span>Thinking…</span>
                </div>
              </div>
            )}
          </>
        )}

        {confirm && (
          <ConfirmDialog
            request={confirm}
            colors={colors as Record<string, string>}
            onReply={agent.replyConfirm}
          />
        )}
      </div>

      {/* ── Composer ── */}
      <div
        className="shrink-0 border-t px-3.5 py-3"
        style={{
          borderColor: `${colors.foreground}16`,
          backgroundColor: `${colors.foreground}04`,
        }}
      >
        <div
          className="flex items-end gap-2 rounded-xl px-3 py-2 border"
          style={{
            backgroundColor: `${colors.foreground}08`,
            borderColor: `${colors.foreground}20`,
          }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            rows={1}
            placeholder={running ? "Agent is working…" : "Ask Agent v2 to execute a server task…"}
            className="flex-1 bg-transparent resize-none outline-none text-xs max-h-28 min-h-[22px]"
            style={{ color: colors.foreground }}
          />
          {running ? (
            <button
              type="button"
              onClick={agent.abort}
              className="shrink-0 flex items-center justify-center w-7 h-7 rounded-lg transition-opacity hover:opacity-90"
              style={{ backgroundColor: colors.brightRed || colors.red, color: colors.background }}
              title="Stop (@@AI_AGENT_ABORT)"
            >
              <Square size={12} />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!input.trim()}
              className="shrink-0 flex items-center justify-center w-7 h-7 rounded-lg transition-all disabled:opacity-35"
              style={{
                backgroundColor: input.trim() ? colors.magenta : `${colors.foreground}15`,
                color: input.trim() ? colors.background : `${colors.foreground}60`,
              }}
              title="Send (@@AI_AGENT_PROMPT)"
            >
              <Send size={13} />
            </button>
          )}
        </div>
        <p className="text-[10px] mt-1.5 text-center" style={{ color: `${colors.foreground}55` }}>
          Enter to send · Shift+Enter for newline · {autoMode ? "Auto-mode active" : "Interactive confirmation"}
        </p>
      </div>
    </div>
  );
});

export default AgentPanelV2;
