import React from 'react';
import { cn } from '@/lib/utils';

const ServerStatus = ({ isConnected }: { isConnected?: boolean }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-tight transition-colors',
        isConnected
          ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
          : 'border-rose-500/25 bg-rose-500/10 text-rose-400',
      )}
    >
      <span className="relative flex h-1.5 w-1.5">
        {isConnected && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        )}
        <span
          className={cn(
            'relative inline-flex rounded-full h-1.5 w-1.5',
            isConnected ? 'bg-emerald-400' : 'bg-rose-400',
          )}
        />
      </span>
      {isConnected ? 'Connected' : 'Disconnected'}
    </span>
  );
};

export default ServerStatus;
