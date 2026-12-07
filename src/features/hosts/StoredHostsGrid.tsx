import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { v4 as uuid } from 'uuid';
import { FolderOpen, Plus, Search, Server, Terminal } from 'lucide-react';
import { useSSHStore } from '@/store/sshStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { HostsObject } from '@/types/host';
import { HostCard } from './HostCard';
import { HostImportExport } from './HostImportExport';
import { HostEditDialog } from './HostEditDialog';
import { WorkspacesMenu } from './WorkspacesMenu';

const StoredHosts = ({
  hosts,
  handleClickOnHostCard,
  onHostsChanged,
}: {
  hosts: HostsObject[];
  handleClickOnHostCard: (index: number) => void;
  onHostsChanged?: () => void;
}) => {
  const { tabs, sessions, addTab, setActiveTab } = useSSHStore();
  const navigate = useNavigate();
  const [editHost, setEditHost] = useState<HostsObject | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleNewConnectionClick = () => {
    const id = uuid();
    addTab({
      id,
      title: `Terminal ${tabs.length + 1}`,
      sessionId: id,
    });
    setActiveTab(id);
  };

  const filteredHosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return hosts.map((host, idx) => ({ host, idx }));
    return hosts
      .map((host, idx) => ({ host, idx }))
      .filter(
        ({ host }) =>
          host.host?.toLowerCase().includes(q) ||
          host.username?.toLowerCase().includes(q) ||
          host.localName?.toLowerCase().includes(q),
      );
  }, [hosts, searchQuery]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* SaaS Page Header */}
      <header className="h-14 shrink-0 px-6 border-b border-white/[0.07] bg-[#09090b]/90 backdrop-blur-md flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <h1 className="text-sm font-semibold text-zinc-100">SSH Hosts</h1>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.06] text-zinc-400">
              {hosts.length}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hosts.length > 0 && (
            <div className="relative hidden sm:block w-56 md:w-64">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hosts, user, IP…"
                className="h-8 pl-8 text-xs bg-white/[0.03] border-white/[0.08] focus:border-emerald-500/50 text-zinc-200 placeholder:text-zinc-600"
              />
            </div>
          )}
          <WorkspacesMenu variant="page" />
          <HostImportExport onImported={onHostsChanged} />
          <Button
            size="sm"
            onClick={handleNewConnectionClick}
            className="h-8 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-medium text-xs gap-1.5 shadow-[0_0_20px_-6px_rgba(16,185,129,0.65)]"
          >
            <Plus className="w-3.5 h-3.5" />
            New Connection
          </Button>
        </div>
      </header>

      {/* Scrollable Inventory Body */}
      <div className="flex-1 overflow-y-auto saas-surface p-6 scrollbar-green">
        <div className="max-w-7xl mx-auto space-y-6 pb-8">
          {/* Open Sessions Pill Bar */}
          {tabs.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 mr-1">
                Active Tabs
              </span>
              {tabs.map((tab) => {
                const st = sessions[tab.sessionId]?.status;
                const dotColor =
                  st === 'connected'
                    ? 'bg-emerald-400'
                    : st === 'connecting'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-zinc-500';
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-lg border border-white/[0.07] bg-[#121318] text-xs font-medium text-zinc-200 hover:border-emerald-500/40 hover:text-emerald-300 transition-colors"
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                    <span className="font-mono">{tab.title}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Host Cards or Empty State */}
          {hosts.length > 0 ? (
            filteredHosts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredHosts.map(({ host, idx }) => (
                  <HostCard
                    key={host.id || idx}
                    index={idx}
                    info={host}
                    onClick={handleClickOnHostCard}
                    onEdit={() => setEditHost(host)}
                    onDeleted={onHostsChanged}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <Search className="w-8 h-8 text-zinc-600 mb-3" />
                <p className="text-sm font-medium text-zinc-300">
                  No hosts match &ldquo;{searchQuery}&rdquo;
                </p>
                <button
                  onClick={() => setSearchQuery('')}
                  className="mt-2 text-xs text-emerald-400 hover:underline"
                >
                  Clear search filter
                </button>
              </div>
            )
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
              <div className="saas-card rounded-2xl p-8 max-w-md w-full text-center space-y-4">
                <div className="mx-auto w-12 h-12 rounded-xl border border-emerald-500/25 bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                  <Server className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-semibold text-zinc-100">
                    No Saved Hosts Yet
                  </h2>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Create a new SSH connection or import your existing host vault to start managing servers from your browser.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 pt-2">
                  <Button
                    onClick={handleNewConnectionClick}
                    className="h-9 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-medium text-xs gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    New Connection
                  </Button>
                  <HostImportExport onImported={onHostsChanged} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Unified Thin Bottom Status Bar */}
      <footer className="h-8 shrink-0 px-4 border-t border-white/[0.07] bg-[#09090b] flex items-center justify-between text-[11px] text-zinc-500">
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/80" />
          Local encrypted host vault
        </span>
        <div className="flex items-center gap-1 rounded-md border border-white/[0.07] bg-white/[0.02] p-0.5">
          <button className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/15 text-emerald-400">
            SSH
          </button>
          <button
            onClick={() => navigate('/ssh/sftp')}
            className="px-2 py-0.5 rounded text-[11px] font-medium text-zinc-400 hover:text-zinc-200 flex items-center gap-1 transition-colors"
          >
            <FolderOpen className="w-3 h-3" />
            SFTP
          </button>
        </div>
      </footer>

      <HostEditDialog
        host={editHost}
        onClose={() => setEditHost(null)}
        onSaved={onHostsChanged}
      />
    </div>
  );
};

export default StoredHosts;
