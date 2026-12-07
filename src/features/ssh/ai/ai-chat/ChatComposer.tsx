import { memo } from "react";
import { Loader2, Send, Square, StopCircle } from "lucide-react";
import type { AgentStatus, AIModelOption } from "@/store/aiChatStore";

const MAX_INPUT_HEIGHT = 112;

function autoGrow(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${Math.min(el.scrollHeight, MAX_INPUT_HEIGHT)}px`;
}

export const ChatComposer = memo(function ChatComposer({
  inputRef,
  value,
  onChange,
  onKeyDown,
  onSend,
  onAbort,
  onStopAgent,
  loading,
  agentStatus,
  selectedModel,
  colors,
}: {
  inputRef: React.RefObject<HTMLTextAreaElement>;
  value: string;
  onChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onSend: () => void;
  onAbort: () => void;
  onStopAgent: () => void;
  loading: boolean;
  agentStatus?: AgentStatus;
  selectedModel?: AIModelOption;
  colors: Record<string, string>;
}) {
  const running = !!agentStatus?.running;

  return (
    <div
      className="px-3.5 py-3 border-t shrink-0"
      style={{
        borderColor: `${colors.foreground}16`,
        backgroundColor: `${colors.foreground}04`,
      }}
    >
      {running && (
        <div
          className="flex items-center gap-2 mb-2 px-3 py-1.5 rounded-xl text-[11px]"
          style={{
            backgroundColor: `${colors.yellow}16`,
            color: colors.yellow,
            border: `1px solid ${colors.yellow}30`,
          }}
        >
          <Loader2 size={12} className="animate-spin shrink-0" />
          <span className="flex-1 truncate font-medium">
            Step {agentStatus!.step}: {agentStatus!.action}
          </span>
          <button
            type="button"
            onClick={onStopAgent}
            className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium transition-opacity hover:opacity-85 shrink-0"
            style={{ backgroundColor: `${colors.red}25`, color: colors.red }}
            title="Stop agent"
          >
            <Square size={9} />
            Stop
          </button>
        </div>
      )}

      <div
        className="flex items-end gap-2 rounded-xl border px-3 py-2 transition-colors"
        style={{
          borderColor: running ? `${colors.yellow}50` : `${colors.foreground}20`,
          backgroundColor: `${colors.foreground}08`,
        }}
      >
        <textarea
          ref={inputRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={
            running
              ? "Agent is working… type to send a follow-up"
              : loading
                ? "AI is responding…"
                : "Ask about your terminal or run a task…"
          }
          rows={1}
          className="flex-1 bg-transparent text-xs resize-none outline-none max-h-28 min-h-[22px] themed-scrollbar"
          style={
            {
              color: colors.foreground,
              "--sb-thumb": `${colors.foreground}30`,
              "--sb-thumb-hover": `${colors.foreground}50`,
              "--sb-track": `${colors.foreground}08`,
            } as React.CSSProperties
          }
          onInput={(e) => autoGrow(e.currentTarget)}
          onPaste={() => requestAnimationFrame(() => autoGrow(inputRef.current))}
        />
        {loading && !running ? (
          <button
            type="button"
            onClick={onAbort}
            className="flex h-7 w-7 items-center justify-center rounded-lg transition-opacity hover:opacity-85 shrink-0"
            style={{ backgroundColor: `${colors.red}22`, color: colors.red }}
            title="Stop generating"
          >
            <StopCircle size={15} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSend}
            disabled={!value.trim()}
            className="flex h-7 w-7 items-center justify-center rounded-lg transition-all shrink-0 disabled:opacity-30"
            style={{
              backgroundColor: value.trim() ? colors.cyan : `${colors.foreground}15`,
              color: value.trim() ? colors.background : `${colors.foreground}60`,
            }}
            title="Send (Enter)"
          >
            <Send size={13} />
          </button>
        )}
      </div>

      <p className="text-[10px] mt-1.5 text-center truncate" style={{ color: `${colors.foreground}55` }}>
        {running
          ? "Agent auto-executing • You can still queue messages"
          : `Enter to send · Shift+Enter for newline · ${selectedModel?.label ?? "No model"}`}
      </p>
    </div>
  );
});

export default ChatComposer;
