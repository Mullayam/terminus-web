import React, { memo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Boxes,
  FolderOpen,
  Globe,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Server,
  SquareTerminal,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSSHStore } from "@/store/sshStore";
import { useSFTPStore } from "@/store/sftpStore";
import { useActiveSessionId, useSessionView, useSidebarState } from "@/store/sidebarStore";
import { useTabStore } from "@/store/rightSidebarTabStore";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface SaasWorkspaceShellProps {
  children: React.ReactNode;
}

/**
 * Isolated memoized left navigation rail / expandable drawer.
 * All workspace store subscriptions live here so state changes in tabs,
 * connections, or right drawers never trigger parent shell or terminal re-renders.
 *
 * Ordering:
 *   - Console Overview
 *   - Terminal
 *   - SFTP in tab (when active connected session)
 *   - Widgets (when active connected session)
 *   ────
 *   - SFTP only
 */
const SaasLeftNavDrawer = memo(function SaasLeftNavDrawer() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);

  // Primitive/granular selectors keep render frequency minimal.
  const sshTabCount = useSSHStore((s) => s.tabs.length);
  const sshActiveTabId = useSSHStore((s) => s.activeTabId);
  const clearActiveTab = useSSHStore((s) => s.clearActiveTab);
  const connectedSshCount = useSSHStore((s) => {
    let count = 0;
    for (const id in s.sessions) {
      if (s.sessions[id]?.status === "connected") count++;
    }
    return count;
  });

  const sftpTabCount = useSFTPStore((s) => s.tabs.length);

  const activeSessionId = useActiveSessionId();
  const activeView = useSessionView(activeSessionId);
  const setView = useSidebarState((s) => s.setView);
  const isActiveSessionConnected = useSSHStore((s) =>
    activeSessionId ? s.sessions[activeSessionId]?.status === "connected" : false,
  );

  const setRightTab = useTabStore((s) => s.setActiveTab);
  const setRightSidebarOpen = useTabStore((s) => s.setRightSidebarOpen);
  const rightSidebarOpen = useTabStore((s) => s.rightSidebarOpen);
  const rightActiveTab = useTabStore((s) => s.activeTab);

  const inConnectRoute = pathname.startsWith("/ssh/connect");
  const activeConnectedSession = Boolean(
    inConnectRoute && activeSessionId && isActiveSessionConnected,
  );

  const isOverview = pathname === "/ssh" || pathname === "/ssh/";
  const isSsh = pathname.startsWith("/ssh/connect");
  const isSftp = pathname === "/ssh/sftp" || pathname === "/ssh/sftp/";

  const widgetsActive = rightSidebarOpen && rightActiveTab === "widgets";

  const renderWithTooltip = (
    key: string,
    label: string,
    shortcut: string | undefined,
    element: React.ReactNode,
  ) => {
    if (expanded) return <React.Fragment key={key}>{element}</React.Fragment>;
    return (
      <Tooltip key={key}>
        <TooltipTrigger asChild>{element}</TooltipTrigger>
        <TooltipContent
          side="right"
          className="bg-[#111217] border-white/10 text-zinc-200 text-xs flex items-center gap-2"
        >
          <span>{label}</span>
          {shortcut && <span className="text-[10px] font-mono text-zinc-500">{shortcut}</span>}
        </TooltipContent>
      </Tooltip>
    );
  };

  return (
    <TooltipProvider delayDuration={150}>
      <aside
        aria-label="Workspace navigation"
        className={cn(
          "shrink-0 flex flex-col justify-between py-3 border-r border-white/[0.07] bg-[#09090b] z-30 select-none transition-[width] duration-200 ease-out overflow-hidden",
          expanded ? "w-[216px] px-2.5" : "w-[58px] items-center px-1.5",
        )}
      >
        {/* Top: Brand + Primary SaaS Sections */}
        <div className={cn("flex flex-col gap-1.5 w-full", !expanded && "items-center")}>
          <div
            className={cn(
              "flex items-center mb-1.5",
              expanded ? "justify-between px-1" : "justify-center",
            )}
          >
            {renderWithTooltip(
              "brand",
              "Terminus.sh — Product Home",
              undefined,
              <Link
                to="/"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/20 via-emerald-500/10 to-transparent text-emerald-400 shadow-[0_0_20px_-6px_rgba(16,185,129,0.5)] hover:border-emerald-400/50 transition-all"
              >
                <Terminal className="h-4 w-4" />
              </Link>,
            )}

            {expanded && (
              <div className="min-w-0 flex-1 ml-2.5">
                <div className="text-xs font-semibold tracking-tight text-zinc-100 truncate">
                  Terminus.sh
                </div>
                <div className="text-[10px] font-mono text-zinc-500 truncate">
                  Cloud Workspace
                </div>
              </div>
            )}

            {expanded && (
              <button
                type="button"
                onClick={() => setExpanded(false)}
                title="Collapse sidebar"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.05] transition-colors"
              >
                <PanelLeftClose className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className={cn("h-px bg-white/[0.07] mb-1", expanded ? "w-full" : "w-6")} />

          {expanded && (
            <span className="px-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Workspace
            </span>
          )}

          {/* 1. Console Overview */}
          {renderWithTooltip(
            "overview",
            "Console Overview",
            "/ssh",
            <button
              type="button"
              onClick={() => navigate("/ssh")}
              className={cn(
                "relative flex items-center rounded-xl transition-all duration-150",
                expanded
                  ? "h-9 w-full justify-between px-2.5 gap-2.5"
                  : "h-10 w-10 justify-center",
                isOverview
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-[0_0_16px_-6px_rgba(16,185,129,0.4)]"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] border border-transparent",
              )}
            >
              {isOverview && (
                <span className="absolute -left-1.5 top-2 bottom-2 w-[3px] rounded-r-full bg-emerald-400" />
              )}
              <span className="flex items-center gap-2.5 min-w-0">
                <LayoutDashboard className="h-[17px] w-[17px] shrink-0" />
                {expanded && <span className="text-xs font-medium truncate">Console Overview</span>}
              </span>
            </button>,
          )}

          {/* 2. Terminal */}
          {renderWithTooltip(
            "ssh",
            activeConnectedSession ? "SSH Hosts Grid" : "Terminal & Hosts",
            "/ssh/connect",
            <button
              type="button"
              onClick={() => {
                if (isSsh && sshActiveTabId) {
                  clearActiveTab();
                } else {
                  navigate("/ssh/connect");
                }
              }}
              className={cn(
                "relative flex items-center rounded-xl transition-all duration-150",
                expanded
                  ? "h-9 w-full justify-between px-2.5 gap-2.5"
                  : "h-10 w-10 justify-center",
                isSsh && activeView !== "SFTP"
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-[0_0_16px_-6px_rgba(16,185,129,0.4)]"
                  : isSsh
                    ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] border border-transparent",
              )}
            >
              {isSsh && (
                <span className="absolute -left-1.5 top-2 bottom-2 w-[3px] rounded-r-full bg-emerald-400" />
              )}
              <span className="flex items-center gap-2.5 min-w-0">
                <Terminal className="h-[17px] w-[17px] shrink-0" />
                {expanded && (
                  <span className="text-xs font-medium truncate">
                    {activeConnectedSession ? "SSH Hosts Grid" : "Terminal"}
                  </span>
                )}
              </span>
              {sshTabCount > 0 && (
                <span
                  className={cn(
                    "flex items-center justify-center rounded-full font-semibold bg-emerald-500 text-zinc-950",
                    expanded
                      ? "min-w-[18px] h-[18px] px-1 text-[10px]"
                      : "absolute -top-1 -right-1 min-w-[16px] h-4 px-1 text-[10px] ring-2 ring-[#09090b]",
                  )}
                >
                  {sshTabCount}
                </span>
              )}
            </button>,
          )}

          {/* 3 & 4. SFTP in tab + Widgets — directly below Terminal when session connected */}
          {activeConnectedSession && activeSessionId && (
            <>
              {renderWithTooltip(
                "tab-sftp",
                activeView === "SFTP" ? "Switch Tab to SSH Terminal" : "Open SFTP in Tab",
                undefined,
                <button
                  type="button"
                  onClick={() =>
                    setView(activeSessionId, activeView === "SFTP" ? "Terminal" : "SFTP")
                  }
                  className={cn(
                    "flex items-center rounded-xl border transition-all",
                    expanded
                      ? "h-9 w-full px-2.5 gap-2.5 justify-start"
                      : "h-10 w-10 justify-center",
                    activeView === "SFTP"
                      ? "border-sky-500/30 bg-sky-500/15 text-sky-400"
                      : "border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05]",
                  )}
                >
                  {activeView === "SFTP" ? (
                    <SquareTerminal className="h-[17px] w-[17px] shrink-0" />
                  ) : (
                    <FolderOpen className="h-[17px] w-[17px] shrink-0" />
                  )}
                  {expanded && (
                    <span className="text-xs font-medium truncate">
                      {activeView === "SFTP" ? "Back to Terminal" : "SFTP in Tab"}
                    </span>
                  )}
                </button>,
              )}

              {renderWithTooltip(
                "widget-center",
                "Widgets",
                undefined,
                <button
                  type="button"
                  onClick={() => {
                    setRightTab("widgets");
                    setRightSidebarOpen(!widgetsActive);
                  }}
                  className={cn(
                    "flex items-center rounded-xl border transition-all",
                    expanded
                      ? "h-9 w-full px-2.5 gap-2.5 justify-start"
                      : "h-10 w-10 justify-center",
                    widgetsActive
                      ? "border-amber-500/30 bg-amber-500/15 text-amber-400"
                      : "border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05]",
                  )}
                >
                  <Boxes className="h-[17px] w-[17px] shrink-0" />
                  {expanded && <span className="text-xs font-medium truncate">Widgets</span>}
                </button>,
              )}
            </>
          )}

          {/* Divider before standalone SFTP Only */}
          <div className={cn("h-px bg-white/[0.08] my-1", expanded ? "w-full" : "w-6")} />

          {expanded && (
            <span className="px-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Standalone
            </span>
          )}

          {/* 5. SFTP Only */}
          {renderWithTooltip(
            "sftp",
            "SFTP Only (Explorer)",
            "/ssh/sftp",
            <button
              type="button"
              onClick={() => navigate("/ssh/sftp")}
              className={cn(
                "relative flex items-center rounded-xl transition-all duration-150",
                expanded
                  ? "h-9 w-full justify-between px-2.5 gap-2.5"
                  : "h-10 w-10 justify-center",
                isSftp
                  ? "bg-sky-500/15 text-sky-400 border border-sky-500/30 shadow-[0_0_16px_-6px_rgba(56,189,248,0.4)]"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] border border-transparent",
              )}
            >
              {isSftp && (
                <span className="absolute -left-1.5 top-2 bottom-2 w-[3px] rounded-r-full bg-sky-400" />
              )}
              <span className="flex items-center gap-2.5 min-w-0">
                <FolderOpen className="h-[17px] w-[17px] shrink-0" />
                {expanded && <span className="text-xs font-medium truncate">SFTP Only</span>}
              </span>
              {sftpTabCount > 0 && (
                <span
                  className={cn(
                    "flex items-center justify-center rounded-full font-semibold bg-sky-500 text-zinc-950",
                    expanded
                      ? "min-w-[18px] h-[18px] px-1 text-[10px]"
                      : "absolute -top-1 -right-1 min-w-[16px] h-4 px-1 text-[10px] ring-2 ring-[#09090b]",
                  )}
                >
                  {sftpTabCount}
                </span>
              )}
            </button>,
          )}
        </div>

        {/* Bottom: Expand Toggle, Connection Health, Public Home */}
        <div className={cn("flex flex-col gap-1.5 w-full", !expanded && "items-center")}>
          {!expanded &&
            renderWithTooltip(
              "expand-rail",
              "Expand Navigation Drawer",
              undefined,
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.05] transition-colors"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>,
            )}

          {renderWithTooltip(
            "conn-health",
            connectedSshCount > 0
              ? `${connectedSshCount} Active SSH Session${connectedSshCount === 1 ? "" : "s"}`
              : "No active SSH tunnels",
            undefined,
            <div
              className={cn(
                "flex items-center rounded-xl border border-white/[0.06] bg-white/[0.02] text-zinc-400",
                expanded ? "h-9 w-full px-2.5 gap-2.5" : "h-9 w-9 justify-center",
              )}
            >
              <div className="relative shrink-0">
                <Server className="h-4 w-4" />
                <span
                  className={cn(
                    "absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-[#09090b]",
                    connectedSshCount > 0 ? "bg-emerald-400" : "bg-zinc-600",
                  )}
                />
              </div>
              {expanded && (
                <span className="text-[11px] font-mono text-zinc-400 truncate">
                  {connectedSshCount > 0
                    ? `${connectedSshCount} tunnel${connectedSshCount === 1 ? "" : "s"} live`
                    : "0 active tunnels"}
                </span>
              )}
            </div>,
          )}

          {renderWithTooltip(
            "home-site",
            "Back to Public Site",
            undefined,
            <Link
              to="/"
              className={cn(
                "flex items-center rounded-xl text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.05] transition-colors",
                expanded ? "h-9 w-full px-2.5 gap-2.5" : "h-9 w-9 justify-center",
              )}
            >
              <Globe className="h-4 w-4 shrink-0" />
              {expanded && <span className="text-xs truncate">Public Site</span>}
            </Link>,
          )}
        </div>
      </aside>
    </TooltipProvider>
  );
});

/**
 * Persistent SaaS workspace rail/drawer + main canvas frame across:
 *   /ssh          — Console Overview
 *   /ssh/connect  — SSH Hosts Hub & Live Multi-Tab Terminal
 *   /ssh/sftp     — Multi-Tab SFTP File Manager
 *
 * Automatically stays out of full-screen editor/preview child routes.
 */
export function SaasWorkspaceShell({ children }: SaasWorkspaceShellProps) {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#09090b] text-zinc-100">
      <SaasLeftNavDrawer />
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#09090b]">
        {children}
      </main>
    </div>
  );
}
