import React from 'react';
import { FileIcon, Clock, User, Users, HardDrive } from 'lucide-react';
import { RootObject } from './FileList';
import { formatBytes } from '@/lib/utils';

interface SystemInfoProps {
  data: RootObject | null;
}


const formatDate = (timestamp: number): string => {
  return new Date(timestamp).toLocaleString();
};

export function StatsInfoCard({ data }: SystemInfoProps) {
  return (
    <div className="p-2 animate-in fade-in duration-200 space-y-5">
      <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">File Properties</h2>
          <p className="text-[11px] text-zinc-500">POSIX permissions, ownership & timestamps</p>
        </div>
        <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
          <FileIcon className="h-4 w-4" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {data ? (
          <>
            <div className="rounded-xl bg-[#0f1014] border border-white/[0.07] p-4 space-y-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Properties</h3>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="flex items-center text-zinc-400"><HardDrive className="h-3.5 w-3.5 mr-2 text-zinc-500" /> Type</span>
                  <span className="font-medium text-zinc-200">
                    {data.isDirectory ? 'Directory' :
                      data.isFile ? 'File' :
                        data.isSymbolicLink ? 'Symbolic Link' :
                          data.isSocket ? 'Socket' :
                            data.isFIFO ? 'FIFO' :
                              data.isBlockDevice ? 'Block Device' :
                                data.isCharacterDevice ? 'Character Device' : 'Unknown'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="text-zinc-400">Mode</span>
                  <code className="px-2 py-0.5 bg-white/[0.06] border border-white/[0.08] rounded font-mono text-emerald-300">{data.mode.toString(8)}</code>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="text-zinc-400">Size</span>
                  <span className="font-mono text-zinc-200">{formatBytes(data.size)}</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#0f1014] border border-white/[0.07] p-4 space-y-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Ownership</h3>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="flex items-center text-zinc-400"><User className="h-3.5 w-3.5 mr-2 text-zinc-500" /> UID</span>
                  <span className="font-mono text-zinc-200">{data.uid}</span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="flex items-center text-zinc-400"><Users className="h-3.5 w-3.5 mr-2 text-zinc-500" /> GID</span>
                  <span className="font-mono text-zinc-200">{data.gid}</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#0f1014] border border-white/[0.07] p-4 space-y-2.5 md:col-span-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Timestamps</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="flex items-center text-zinc-400"><Clock className="h-3.5 w-3.5 mr-2 text-zinc-500" /> Last Access</span>
                  <span className="font-mono text-zinc-200">{formatDate(data.accessTime)}</span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="flex items-center text-zinc-400"><Clock className="h-3.5 w-3.5 mr-2 text-zinc-500" /> Last Modified</span>
                  <span className="font-mono text-zinc-200">{formatDate(data.modifyTime)}</span>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center text-zinc-500 py-8 md:col-span-2 text-xs">
            No system information available.
          </div>
        )}
      </div>
    </div>
  );
}