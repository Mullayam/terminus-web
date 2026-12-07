import { ShieldCheck, Terminal } from 'lucide-react';
import { useState, useEffect } from 'react';

export function FullScreenLoader({ text }: { text?: string }) {
  const [dots, setDots] = useState('.');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length < 3 ? prev + '.' : '.'));
    }, 450);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#09090b]/85 backdrop-blur-md">
      <div className="relative flex flex-col items-center rounded-2xl border border-white/[0.08] bg-[#0f1014]/95 px-10 py-8 shadow-2xl shadow-black/60 max-w-sm w-full mx-4">
        <div className="absolute -top-px inset-x-10 h-px bg-gradient-to-r from-transparent via-emerald-500/60 to-transparent" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 mb-4">
          <Terminal className="h-5 w-5 text-emerald-400" />
          <span className="absolute inset-0 rounded-xl border border-emerald-400/30 animate-ping" />
        </div>
        <p className="text-sm font-medium text-zinc-100">Establishing SSH tunnel{dots}</p>
        {text && (
          <p className="mt-1.5 text-xs font-mono text-zinc-400 bg-white/[0.04] border border-white/[0.06] rounded-md px-2.5 py-1">
            {text}
          </p>
        )}
        <div className="mt-4 flex items-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500/80" />
          <span>End-to-end encrypted handshake</span>
        </div>
      </div>
    </div>
  );
}
