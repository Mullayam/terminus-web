import { memo, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { v4 as uuid } from "uuid";
import {
  FolderOpen,
  Key,
  LayoutGrid,
  List as ListIcon,
  Lock,
  Plus,
  Search,
  Server,
  ShieldCheck,
  Terminal,
  Zap,
} from "lucide-react";
import { useSSHStore } from "@/store/sshStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HostsObject } from "@/types/host";
import { cn } from "@/lib/utils";
import { HostCard } from "./HostCard";
import { HostImportExport } from "./HostImportExport";
import { HostEditDialog } from "./HostEditDialog";
import { WorkspacesMenu } from "./WorkspacesMenu";

type AuthFilter = "all" | "privateKey" | "password";
type ViewMode = "grid" | "list";

const StoredHosts = memo(function StoredHosts({
  hosts,
  handleClickOnHostCard,
  onHostsChanged,
}: {
  hosts: HostsObject[];
  handleClickOnHostCard: (index: number) => void;
  onHostsChanged?: () => void;
}) {
  const tabs = useSSHStore((s) => s.tabs);
  const sessions = useSSHStore((s) => s.sessions);
  const addTab = useSSHStore((s) => s.addTab);
  const setActiveTab = useSSHStore((s) => s.setActiveTab);

  const navigate = useNavigate();
  const [editHost, setEditHost] = useState<HostsObject | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [authFilter, setAuthFilter] = useState<AuthFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const handleNewConnectionClick = () => {
    const id = uuid();
    addTab({
      id,
      title: `Terminal ${tabs.length + 1}`,
      sessionId: id,
    });
    setActiveTab(id);
  };

  const stats = useMemo(() => {
    let keyCount = 0;
    let passwordCount = 0;
    for (const h of hosts) {
      if (h.authMethod === "privateKey") keyCount++;
      else passwordCount++;
    }
    let connectedCount = 0;
    const onlineHosts = new Set<string>();
    for (const id in sessions) {
      const s = sessions[id];
      if (s?.status === "connected") {
        connectedCount++;
        if (s.host) onlineHosts.add(s.host);
      }
    }
    return { keyCount, passwordCount, connectedCount, onlineHosts };
  }, [hosts, sessions]);

  const filteredHosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hosts
      .map((host, idx) => ({ host, idx }))
      .filter(({ host }) => {
        if (authFilter !== "all") {
          const isKey = host.authMethod === "privateKey";
          if (authFilter === "privateKey" && !isKey) return false;
          if (authFilter === "password" && isKey) return false;
        }
        if (!q) return true;
        return (
          host.host?.toLowerCase().includes(q) ||
          host.username?.toLowerCase().includes(q) ||
          host.localName?.toLowerCase().includes(q)
        );
      });
  }, [hosts, searchQuery, authFilter]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* SaaS Top Header */}
      <header className="h-14 shrink-0 px-6 border-b border-white/[0.07] bg-[#09090b]/90 backdrop-blur-md flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-400 shrink-0">
            <Terminal className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold text-zinc-100">SSH Hosts</h1>
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.06] text-zinc-400">
                {hosts.length}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 hidden sm:block truncate">
              Launch multi-tab SSH consoles from your encrypted local vault
            </p>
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
            className="h-8 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs gap-1.5 shadow-[0_0_20px_-6px_rgba(16,185,129,0.65)]"
          >
            <Plus className="w-3.5 h-3.5" />
            New Connection
          </Button>
        </div>
      </header>

      {/* Scrollable Inventory Body */}
      <div className="flex-1 overflow-y-auto saas-surface p-6 scrollbar-green">
        <div className="max-w-7xl mx-auto space-y-5 pb-8">
          {/* Open Sessions Pill Strip */}
          {tabs.length > 0 && (
            <div className="flex items-center justify-between gap-3 flex-wrap rounded-xl border border-white/[0.07] bg-[#0f1014]/85 px-4 py-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mr-1">
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  Active Tabs
                </span>
                {tabs.map((tab) => {
                  const st = sessions[tab.sessionId]?.status;
                  const dotColor =
                    st === "connected"
                      ? "bg-emerald-400"
                      : st === "connecting"
                        ? "bg-amber-400 animate-pulse"
                        : "bg-zinc-500";
                  return (
                    <button
                      type="button"
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className="inline-flex items-center gap-2 px-3 py-1 rounded-lg border border-white/[0.08] bg-white/[0.03] text-xs font-medium text-zinc-200 hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-300 transition-colors"
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                      <span className="font-mono">{tab.title}</span>
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] font-mono text-zinc-500 hidden md:inline">
                Press <kbd className="saas-kbd">Ctrl+J</kbd> for Quick Connect
              </span>
            </div>
          )}

          {/* Inventory Telemetry & Filter Toolbar */}
          {hosts.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#0f1014]/70 px-4 py-3">
              {/* Compact Metrics */}
              <div className="flex items-center gap-4 flex-wrap text-xs">
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <Server className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="font-semibold text-zinc-100">{hosts.length}</span>
                  <span>Saved</span>
                </div>
                <div className="h-3 w-px bg-white/[0.08]" />
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="font-semibold text-zinc-100">{stats.connectedCount}</span>
                  <span>Live</span>
                </div>
                <div className="h-3 w-px bg-white/[0.08]" />
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <Key className="w-3.5 h-3.5 text-amber-400" />
                  <span className="font-semibold text-zinc-100">{stats.keyCount}</span>
                  <span>SSH Keys</span>
                </div>
                <div className="h-3 w-px bg-white/[0.08]" />
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <Lock className="w-3.5 h-3.5 text-sky-400" />
                  <span className="font-semibold text-zinc-100">{stats.passwordCount}</span>
                  <span>Password</span>
                </div>
              </div>

              {/* Filter Tabs + View Switcher */}
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-white/[0.07] bg-black/30 p-0.5 text-[11px]">
                  {(
                    [
                      { key: "all", label: "All" },
                      { key: "privateKey", label: "Keys" },
                      { key: "password", label: "Passwords" },
                    ] as const
                  ).map((item) => (
                    <button
                      type="button"
                      key={item.key}
                      onClick={() => setAuthFilter(item.key)}
                      className={cn(
                        "px-2.5 py-1 rounded-md font-medium transition-colors",
                        authFilter === item.key
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "text-zinc-400 hover:text-zinc-200",
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center rounded-lg border border-white/[0.07] bg-black/30 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    title="Grid view"
                    className={cn(
                      "p-1.5 rounded-md transition-colors",
                      viewMode === "grid"
                        ? "bg-white/[0.08] text-zinc-100"
                        : "text-zinc-500 hover:text-zinc-300",
                    )}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    title="List view"
                    className={cn(
                      "p-1.5 rounded-md transition-colors",
                      viewMode === "list"
                        ? "bg-white/[0.08] text-zinc-100"
                        : "text-zinc-500 hover:text-zinc-300",
                    )}
                  >
                    <ListIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Host Cards or Empty State */}
          {hosts.length > 0 ? (
            filteredHosts.length > 0 ? (
              viewMode === "grid" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredHosts.map(({ host, idx }) => (
                    <HostCard
                      key={host.id || idx}
                      index={idx}
                      info={host}
                      view="grid"
                      isOnline={Boolean(host.host && stats.onlineHosts.has(host.host))}
                      onClick={handleClickOnHostCard}
                      onEdit={() => setEditHost(host)}
                      onDeleted={onHostsChanged}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredHosts.map(({ host, idx }) => (
                    <HostCard
                      key={host.id || idx}
                      index={idx}
                      info={host}
                      view="list"
                      isOnline={Boolean(host.host && stats.onlineHosts.has(host.host))}
                      onClick={handleClickOnHostCard}
                      onEdit={() => setEditHost(host)}
                      onDeleted={onHostsChanged}
                    />
                  ))}
                </div>
              )
            ) : (
              <div className="saas-card rounded-2xl py-16 px-6 text-center max-w-md mx-auto">
                <Search className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
                <p className="text-sm font-medium text-zinc-200">
                  No matching hosts found
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  Try adjusting your search query or auth filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setAuthFilter("all");
                  }}
                  className="mt-3 text-xs font-medium text-emerald-400 hover:underline"
                >
                  Reset filters
                </button>
              </div>
            )
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
              <div className="saas-card rounded-2xl p-8 max-w-xl w-full text-center space-y-6">
                <div className="mx-auto w-12 h-12 rounded-xl border border-emerald-500/30 bg-emerald-500/15 flex items-center justify-center text-emerald-400 shadow-[0_0_24px_-6px_rgba(16,185,129,0.5)]">
                  <Server className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-semibold text-zinc-100">
                    Add your first infrastructure host
                  </h2>
                  <p className="text-xs text-zinc-400 leading-relaxed max-w-md mx-auto">
                    Connect over SSH2 with password or private key authentication, or import an existing host vault JSON file.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 mb-1.5" />
                    <p className="text-xs font-medium text-zinc-200">Local Vault</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Stored in IndexedDB</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <Zap className="w-4 h-4 text-sky-400 mb-1.5" />
                    <p className="text-xs font-medium text-zinc-200">Split Panes</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Multi-session &amp; SFTP</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <Terminal className="w-4 h-4 text-amber-400 mb-1.5" />
                    <p className="text-xs font-medium text-zinc-200">Quick Connect</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Use <kbd className="saas-kbd">Ctrl+J</kbd></p>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 pt-1">
                  <Button
                    onClick={handleNewConnectionClick}
                    className="h-9 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs gap-1.5"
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
          <button
            type="button"
            className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/15 text-emerald-400"
          >
            SSH
          </button>
          <button
            type="button"
            onClick={() => navigate("/ssh/sftp")}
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
});

export default StoredHosts;
