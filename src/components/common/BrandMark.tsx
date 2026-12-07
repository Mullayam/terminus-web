import { Terminal } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  compact?: boolean;
  className?: string;
}

export function BrandMark({ compact = false, className }: BrandMarkProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-gradient-to-br from-emerald-500/20 via-emerald-500/10 to-transparent shadow-[0_0_20px_-6px_rgba(16,185,129,0.55)]">
        <Terminal className="h-4 w-4 text-emerald-400" />
        <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#09090b]" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-tight text-zinc-100">
            Terminus<span className="text-emerald-400">.sh</span>
          </span>
          <span className="text-[10px] font-medium tracking-wider uppercase text-zinc-500 mt-0.5">
            Cloud Console
          </span>
        </div>
      )}
    </div>
  );
}
