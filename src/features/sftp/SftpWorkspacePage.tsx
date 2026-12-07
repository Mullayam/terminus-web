/* eslint-disable @typescript-eslint/no-explicit-any */
import { Suspense } from "react";
import { nanoid } from "./utils/nanoid";
import {
  FileCode2,
  FolderOpen,
  FolderUp,
  Layers,
  Plus,
  Terminal,
} from "lucide-react";

import SFTPTabClient from "./components/SFTPTabClient";
import { SFTPTabBar } from "./components/SFTPTabBar";
import { useSFTPStore } from "@/store/sftpStore";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import ServerStatus from "@/components/common/ServerStatus";

const SFTP = () => {
  const tabs = useSFTPStore((s) => s.tabs);
  const activeTabId = useSFTPStore((s) => s.activeTabId);
  const addTab = useSFTPStore((s) => s.addTab);
  const addSession = useSFTPStore((s) => s.addSession);
  const activeSession = useSFTPStore((s) =>
    s.activeTabId ? s.sessions[s.activeTabId] : null,
  );
  const navigate = useNavigate();

  const handleAddTab = () => {
    const id = nanoid();
    addTab({ id, title: `SFTP ${tabs.length + 1}` });
    addSession({
      tabId: id,
      host: "",
      username: "",
      status: "idle",
      isConnecting: false,
      isConnected: false,
      isSftpConnected: false,
      loading: false,
      isError: false,
      currentDir: "",
      homeDir: "",
      title: "",
      remoteFiles: [],
      authMethod: "password",
    });
  };

  if (tabs.length === 0) {
    return (
      <div className="flex flex-col h-full saas-surface text-zinc-400 relative overflow-hidden">
        <header className="h-14 shrink-0 px-6 border-b border-white/[0.07] bg-[#09090b]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-500/25 bg-sky-500/10 text-sky-400 shrink-0">
              <FolderOpen className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-zinc-100">SFTP Explorer</h1>
              <p className="text-[11px] text-zinc-500 hidden sm:block">
                Multi-tab remote filesystem workspace &amp; transfer engine
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={handleAddTab}
            className="h-8 bg-sky-500 hover:bg-sky-400 text-zinc-950 font-semibold text-xs gap-1.5 shadow-[0_0_20px_-6px_rgba(56,189,248,0.65)]"
          >
            <Plus className="h-3.5 w-3.5" />
            New SFTP Connection
          </Button>
        </header>

        <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
          <div className="saas-card rounded-2xl p-8 max-w-xl w-full text-center space-y-6">
            <div className="mx-auto w-12 h-12 rounded-xl border border-sky-500/30 bg-sky-500/15 flex items-center justify-center text-sky-400 shadow-[0_0_24px_-6px_rgba(56,189,248,0.5)]">
              <FolderOpen className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-zinc-100">
                Mount a Remote Filesystem
              </h2>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-md mx-auto">
                Open a saved host or configure credentials to browse directory trees, stream archives, and edit remote files directly in Monaco.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <FolderUp className="w-4 h-4 text-sky-400 mb-1.5" />
                <p className="text-xs font-medium text-zinc-200">Resumable Uploads</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">Chunked files &amp; folder drops</p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <FileCode2 className="w-4 h-4 text-emerald-400 mb-1.5" />
                <p className="text-xs font-medium text-zinc-200">Remote Monaco IDE</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">Live diff before saving</p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <Layers className="w-4 h-4 text-amber-400 mb-1.5" />
                <p className="text-xs font-medium text-zinc-200">Archive Stream</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">ZIP &amp; TAR.GZ extraction</p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
              <Button
                onClick={handleAddTab}
                className="h-9 gap-1.5 bg-sky-500 hover:bg-sky-400 text-zinc-950 font-semibold text-xs"
              >
                <Plus className="h-4 w-4" />
                New SFTP Connection
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/ssh/connect")}
                className="h-9 gap-1.5 border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.07] text-zinc-200 text-xs"
              >
                <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                Open SSH Hosts
              </Button>
            </div>
          </div>
        </div>

        {/* SSH / SFTP toggle — bottom bar */}
        <footer className="h-8 shrink-0 flex justify-between items-center px-4 border-t text-[11px] border-white/[0.07] bg-[#09090b] text-zinc-500">
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400/80" />
            SFTP Transfer Engine
          </span>
          <div className="flex items-center gap-0.5 rounded-md border border-white/[0.07] bg-white/[0.02] p-0.5">
            <button
              type="button"
              onClick={() => navigate("/ssh/connect")}
              className="px-2 py-0.5 rounded text-[11px] font-medium transition-colors text-zinc-400 hover:text-zinc-200"
            >
              SSH
            </button>
            <button
              type="button"
              className="px-2 py-0.5 rounded text-[11px] font-medium bg-sky-500/15 text-sky-400"
            >
              SFTP
            </button>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#09090b]">
      <SFTPTabBar onAddTab={handleAddTab} />
      <div className="flex-1 min-h-0 overflow-hidden">
        <Suspense
          fallback={<div className="text-zinc-400 text-xs p-6 font-mono">Loading SFTP session…</div>}
        >
          {tabs.map((tab) => (
            <div key={tab.id} className={tab.id === activeTabId ? "h-full" : "hidden"}>
              <SFTPTabClient tabId={tab.id} />
            </div>
          ))}
        </Suspense>
      </div>

      {/* Status bar */}
      <footer className="flex justify-between items-center flex-wrap px-4 py-1 border-t text-[11px] shrink-0 bg-[#09090b] text-zinc-400 border-white/[0.07] gap-2">
        <div className="flex flex-row items-center gap-3 font-mono">
          {activeSession?.host && (
            <span className="text-zinc-500">
              Host: <span className="text-zinc-200 font-medium">{activeSession.host}</span>
            </span>
          )}
          {activeSession?.username && (
            <span className="text-zinc-500">
              User: <span className="text-zinc-200 font-medium">{activeSession.username}</span>
            </span>
          )}
        </div>
        <div className="flex flex-row items-center gap-3 font-mono">
          {activeSession && (
            <span className="text-zinc-500">
              Socket:{" "}
              <span
                className={
                  activeSession.isConnected ? "text-emerald-400 font-medium" : "text-zinc-400"
                }
              >
                {activeSession.isConnected ? "Connected" : activeSession.status}
              </span>
            </span>
          )}
          {activeSession?.currentDir && (
            <span className="truncate max-w-[260px] text-zinc-500" title={activeSession.currentDir}>
              Path: <span className="text-zinc-200">{activeSession.currentDir}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <ServerStatus isConnected={activeSession?.status === "connected"} />
          <div className="flex items-center gap-0.5 rounded-md border border-white/[0.07] bg-white/[0.02] p-0.5 ml-1">
            <button
              type="button"
              onClick={() => navigate("/ssh/connect")}
              className="px-2 py-0.5 rounded text-[11px] font-medium transition-colors text-zinc-400 hover:text-zinc-200"
            >
              SSH
            </button>
            <button
              type="button"
              className="px-2 py-0.5 rounded text-[11px] font-medium bg-sky-500/15 text-sky-400"
            >
              SFTP
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default SFTP;
