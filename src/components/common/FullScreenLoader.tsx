import { Terminal } from "lucide-react";

const FullScreenLoader = () => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/90 backdrop-blur-md">
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/[0.08] bg-zinc-950/90 px-8 py-6 shadow-2xl">
        <div className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10">
          <Terminal className="h-5 w-5 text-emerald-400" />
          <span className="absolute inset-0 rounded-xl border border-emerald-400/40 animate-ping" />
        </div>
        <div className="text-center space-y-1">
          <p className="text-sm font-medium text-zinc-100">Loading workspace…</p>
          <p className="text-xs text-zinc-500 font-mono">Initializing encrypted session</p>
        </div>
      </div>
    </div>
  );
};

export default FullScreenLoader;
