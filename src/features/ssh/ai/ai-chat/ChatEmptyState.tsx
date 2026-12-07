import { memo } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";

const SUGGESTIONS = [
  "Explain the last error",
  "How to find large files?",
  "Fix permission denied",
  "Show disk usage",
];

export const ChatEmptyState = memo(function ChatEmptyState({
  colors,
  onPick,
}: {
  colors: Record<string, string>;
  onPick: (question: string) => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 px-4 text-center">
      <div
        className="w-12 h-12 rounded-2xl border flex items-center justify-center shadow-lg"
        style={{
          background: `linear-gradient(135deg, ${colors.cyan}22, ${colors.blue}22)`,
          borderColor: `${colors.cyan}38`,
        }}
      >
        <Sparkles size={20} style={{ color: colors.cyan }} />
      </div>

      <div className="space-y-1 max-w-[260px]">
        <p className="text-sm font-semibold tracking-tight" style={{ color: colors.foreground }}>
          AI Terminal Assistant
        </p>
        <p className="text-xs leading-relaxed" style={{ color: `${colors.foreground}80` }}>
          Ask anything about your SSH session or highlight terminal output for live context.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-[340px]">
        {SUGGESTIONS.map((q) => (
          <button
            type="button"
            key={q}
            onClick={() => onPick(q)}
            className="group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-[11px] text-left transition-all hover:-translate-y-px"
            style={{
              backgroundColor: `${colors.foreground}08`,
              color: `${colors.foreground}cc`,
              borderColor: `${colors.foreground}16`,
            }}
          >
            <span className="truncate">{q}</span>
            <ArrowUpRight
              size={12}
              className="shrink-0 opacity-40 group-hover:opacity-100 transition-opacity"
              style={{ color: colors.cyan }}
            />
          </button>
        ))}
      </div>
    </div>
  );
});

export default ChatEmptyState;
