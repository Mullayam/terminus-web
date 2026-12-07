import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { v4 as uuid } from "uuid";
import {
  ArrowRight,
  Camera,
  Code2,
  FolderOpen,
  LayoutTemplate,
  Plus,
  Puzzle,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { idb } from "@/lib/idb";
import type { HostsObject } from "@/types/host";
import { useSSHStore } from "@/store/sshStore";
import { useSFTPStore } from "@/store/sftpStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import { Button } from "@/components/ui/button";
import { WorkspacesMenu } from "@/features/hosts/WorkspacesMenu";
import { HostCard } from "@/features/hosts/HostCard";

export type { HostsObject };

const SelectService = () => {
  const navigate = useNavigate();
  const [hosts, setHosts] = useState<HostsObject[]>([]);

  const sshTabs = useSSHStore((s) => s.tabs);
  const sshSessions = useSSHStore((s) => s.sessions);
  const addTab = useSSHStore((s) => s.addTab);
  const setActiveTab = useSSHStore((s) => s.setActiveTab);

  const sftpTabs = useSFTPStore((s) => s.tabs);
  const sftpSessions = useSFTPStore((s) => s.sessions);
  const workspaces = useWorkspaceStore((s) => s.workspaces);

  useEffect(() => {
    idb
      .getAllItems("hosts")
      .then((data) => {
        if (data) setHosts(data as HostsObject[]);
      })
      .catch(() => {});
  }, []);

  const connectedSshCount = Object.values(sshSessions).filter(
    (s) => s.status === "connected",
  ).length;
  const connectedSftpCount = Object.values(sftpSessions).filter(
    (s) => s.isSftpConnected,
  ).length;

  const handleQuickNewSsh = () => {
    const id = uuid();
    addTab({ id, title: `Terminal ${sshTabs.length + 1}`, sessionId: id });
    setActiveTab(id);
    navigate("/ssh/connect", { state: { keepActiveTab: true } });
  };

  const handleQuickHostClick = (index: number) => {
    const host = hosts[index];
    if (!host) return;
    navigate("/ssh/connect", { state: { openHost: host } });
  };

  const telemetryCards = [
    {
      label: "Saved Hosts",
      value: hosts.length,
      sub: hosts.length === 1 ? "Configured server" : "Configured servers",
      icon: Server,
      accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      label: "SSH Sessions",
      value: sshTabs.length,
      sub: `${connectedSshCount} active tunnel${connectedSshCount === 1 ? "" : "s"}`,
      icon: Terminal,
      accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      label: "SFTP Explorers",
      value: sftpTabs.length,
      sub: `${connectedSftpCount} mounted filesystem${connectedSftpCount === 1 ? "" : "s"}`,
      icon: FolderOpen,
      accent: "text-sky-400 bg-sky-500/10 border-sky-500/20",
    },
    {
      label: "Workspaces",
      value: workspaces.length,
      sub: "Saved session snapshots",
      icon: LayoutTemplate,
      accent: "text-violet-400 bg-violet-500/10 border-violet-500/20",
    },
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Top SaaS Header Bar */}
      <header className="h-14 shrink-0 px-6 border-b border-white/[0.07] bg-[#09090b]/90 backdrop-blur-md flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span className="font-medium text-zinc-400">Terminus Cloud</span>
            <span>/</span>
            <span className="text-zinc-100 font-semibold">Console Overview</span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
            <ShieldCheck className="w-3 h-3" />
            E2E Encrypted Runtime
          </span>
        </div>

        <div className="flex items-center gap-2">
          <WorkspacesMenu variant="page" />
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/ssh/sftp")}
            className="h-8 border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-zinc-200 text-xs gap-1.5"
          >
            <FolderOpen className="w-3.5 h-3.5 text-sky-400" />
            Open SFTP
          </Button>
          <Button
            size="sm"
            onClick={handleQuickNewSsh}
            className="h-8 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-medium text-xs gap-1.5 shadow-[0_0_20px_-6px_rgba(16,185,129,0.7)]"
          >
            <Plus className="w-3.5 h-3.5" />
            New Connection
          </Button>
        </div>
      </header>

      {/* Main Scrollable Console Canvas */}
      <div className="flex-1 overflow-y-auto saas-surface scrollbar-green">
        <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
          {/* Welcome Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100">
                Infrastructure Workspace
              </h1>
              <p className="text-sm text-zinc-400 max-w-2xl">
                Connect to remote Linux servers, manage SFTP filesystems visually, and collaborate across real-time cloud terminals.
              </p>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-xs text-zinc-500">
              <span>Quick Switch</span>
              <kbd className="saas-kbd">Ctrl</kbd>
              <span>+</span>
              <kbd className="saas-kbd">J</kbd>
            </div>
          </div>

          {/* Live Telemetry Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {telemetryCards.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="saas-card rounded-xl p-4 flex items-start justify-between gap-3 transition-colors hover:border-white/[0.14]"
                >
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                      {item.label}
                    </p>
                    <p className="text-2xl font-semibold tracking-tight text-zinc-100 mt-1 font-mono">
                      {item.value}
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">{item.sub}</p>
                  </div>
                  <div
                    className={`h-9 w-9 rounded-lg border flex items-center justify-center shrink-0 ${item.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Primary Launchers — SSH Web Terminal & SSH SFTP */}
          <div className="grid gap-5 md:grid-cols-2">
            <NavLink to="/ssh/connect" className="group block">
              <div className="relative h-full rounded-2xl border border-white/[0.08] bg-[#0f1014]/90 p-6 transition-all duration-200 hover:border-emerald-500/40 hover:bg-[#13151b] hover:-translate-y-0.5 shadow-xl shadow-black/40 overflow-hidden">
                <div className="absolute -top-px inset-x-12 h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent opacity-60 group-hover:opacity-100 transition-opacity" />
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3.5">
                    <div className="h-11 w-11 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                      <Terminal className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
                        SSH Web Terminal
                      </h2>
                      <p className="text-xs text-zinc-400">
                        Access your server through a web-based terminal
                      </p>
                    </div>
                  </div>
                  <span className="h-8 w-8 rounded-lg border border-white/[0.07] bg-white/[0.03] flex items-center justify-center text-zinc-400 group-hover:text-emerald-400 group-hover:border-emerald-500/30 transition-colors">
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>

                <p className="text-sm text-zinc-400 leading-relaxed mb-5">
                  Securely connect to your remote servers using our intuitive web-based SSH terminal. No additional software required.
                </p>

                <div className="flex flex-wrap gap-1.5 pt-3 border-t border-white/[0.06]">
                  {["xterm.js WebGL", "Split Panes", "AI Diagnostics", "Docker & K8s"].map(
                    (tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-zinc-400"
                      >
                        {tag}
                      </span>
                    ),
                  )}
                </div>
              </div>
            </NavLink>

            <NavLink to="/ssh/sftp" className="group block">
              <div className="relative h-full rounded-2xl border border-white/[0.08] bg-[#0f1014]/90 p-6 transition-all duration-200 hover:border-sky-500/40 hover:bg-[#13151b] hover:-translate-y-0.5 shadow-xl shadow-black/40 overflow-hidden">
                <div className="absolute -top-px inset-x-12 h-px bg-gradient-to-r from-transparent via-sky-500/50 to-transparent opacity-60 group-hover:opacity-100 transition-opacity" />
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3.5">
                    <div className="h-11 w-11 rounded-xl border border-sky-500/30 bg-sky-500/10 flex items-center justify-center text-sky-400">
                      <FolderOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
                        SSH SFTP
                      </h2>
                      <p className="text-xs text-zinc-400">
                        Secure file transfer over SSH
                      </p>
                    </div>
                  </div>
                  <span className="h-8 w-8 rounded-lg border border-white/[0.07] bg-white/[0.03] flex items-center justify-center text-zinc-400 group-hover:text-sky-400 group-hover:border-sky-500/30 transition-colors">
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>

                <p className="text-sm text-zinc-400 leading-relaxed mb-5">
                  Transfer files securely between your local machine and remote servers using our user-friendly SFTP interface.
                </p>

                <div className="flex flex-wrap gap-1.5 pt-3 border-t border-white/[0.06]">
                  {["Visual Directory Tree", "Resumable Uploads", "Monaco Code IDE", "ZIP / TAR"].map(
                    (tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-zinc-400"
                      >
                        {tag}
                      </span>
                    ),
                  )}
                </div>
              </div>
            </NavLink>
          </div>

          {/* Saved Hosts Quick Access (if user has saved hosts) */}
          {hosts.length > 0 && (
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Server className="w-4 h-4 text-emerald-400" />
                  <h2 className="text-sm font-semibold text-zinc-200">
                    Saved Infrastructure Hosts
                  </h2>
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-400">
                    {hosts.length}
                  </span>
                </div>
                <NavLink
                  to="/ssh/connect"
                  className="text-xs font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                >
                  Manage all hosts <ArrowRight className="w-3 h-3" />
                </NavLink>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {hosts.slice(0, 6).map((host, idx) => (
                  <HostCard
                    key={host.id || idx}
                    index={idx}
                    info={host}
                    onClick={handleQuickHostClick}
                  />
                ))}
              </div>
            </section>
          )}

          {/* What's New Changelog Card */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#0f1014]/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-3 bg-white/[0.015]">
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-lg border border-emerald-500/25 bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                    What&apos;s New
                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                      v3.0
                    </span>
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Latest editor features and improvements
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 grid gap-6 md:grid-cols-3">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-medium text-zinc-200">
                  <Puzzle className="w-4 h-4 text-sky-400" />
                  38 Built-in Plugins
                </div>
                <ul className="text-xs text-zinc-400 space-y-1.5 ml-6 list-disc marker:text-zinc-600">
                  <li>Rainbow Indent, Bracket Pair Lines</li>
                  <li>Bookmarks, Smart Select, Cursor History</li>
                  <li>Comment Anchors with gutter icons</li>
                  <li>Text Transform (13 modes)</li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-medium text-zinc-200">
                  <Code2 className="w-4 h-4 text-emerald-400" />
                  Plugin Manager
                </div>
                <ul className="text-xs text-zinc-400 space-y-1.5 ml-6 list-disc marker:text-zinc-600">
                  <li>Enable/disable plugins at runtime</li>
                  <li>Settings persist across sessions</li>
                  <li>Search &amp; toggle from sidebar</li>
                  <li>Plugin count badge</li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-medium text-zinc-200">
                  <Camera className="w-4 h-4 text-violet-400" />
                  New Tools
                </div>
                <ul className="text-xs text-zinc-400 space-y-1.5 ml-6 list-disc marker:text-zinc-600">
                  <li>Code Screenshot (PNG export)</li>
                  <li>Paste as JSON / CSV→JSON</li>
                  <li>Toggle Comment Style</li>
                  <li>Parameter Hints &amp; Lightbulb</li>
                </ul>
              </div>
            </div>
          </section>

          <footer className="pt-3 pb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 border-t border-white/[0.06]">
            <span>
              Powered &amp; created by{" "}
              <a
                href="https://enjoys.in"
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-300 hover:text-emerald-400 font-medium transition-colors"
              >
                Enjoys Inc
              </a>
            </span>
            <span>
              Maintained by{" "}
              <a
                href="https://github.com/Mullayam"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 hover:underline font-medium"
              >
                Mullayam
              </a>
              {" · "}
              <a
                href="https://github.com/Mullayam/terminus-web"
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                GitHub
              </a>
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
};

export default SelectService;
