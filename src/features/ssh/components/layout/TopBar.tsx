import { Columns2, Copy, FolderOpen, Home, Menu, Plus, PlusCircle, Power, RotateCcw, Rows2, Square, SquareTerminal, X, Bot, Activity, Container } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';

import { HostDialog } from '@/features/hosts/HostDialog';
import { memo, Fragment, useCallback, useState } from 'react';
import { v4 as uuid } from 'uuid';


import { useSSHStore } from '@/store/sshStore';
import { useTerminalStore } from '@/store/terminalStore';
import { useActiveSessionId, useSessionView, useSidebarState } from '@/store/sidebarStore';
import { closeFilesTab } from '@/features/ssh/lib/files-link';
import { WorkspacesMenu } from '@/features/hosts/WorkspacesMenu';
import AlertBadge from '@/features/ssh/panels/alert-badge';
import { useSessionTheme } from '@/hooks/useSessionTheme';
import { useAIChatStore } from '@/store/aiChatStore';
import { useMonitorStore } from '@/store/monitorStore';
import { useDockerStore } from '@/store/dockerStore';
import { useTabStore } from '@/store/rightSidebarTabStore';
import { XtermTheme } from '@/shared/themes/xtermThemes';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
export interface Tab {
  id: number;
  title: string;
}

interface TopBarProps {
  onToggleSidebar?: () => void;
  onToggleRightSidebar?: () => void;
  isRightSidebarOpen?: boolean;
}

export const TopBar = memo(function TopBar({
  onToggleRightSidebar,
  isRightSidebarOpen: propRightOpen,
}: TopBarProps) {
  const [open, setOpen] = useState(false);
  const { colors } = useSessionTheme();
  const toggleAIChat = useAIChatStore((s) => s.toggle);
  const closeAIChat = useAIChatStore((s) => s.close);
  const isAIChatOpen = useAIChatStore((s) => s.isOpen);
  const toggleMonitor = useMonitorStore((s) => s.toggle);
  const isMonitorOpen = useMonitorStore((s) => s.isOpen);
  const toggleDocker = useDockerStore((s) => s.toggle);
  const isDockerOpen = useDockerStore((s) => s.isOpen);
  const storeRightOpen = useTabStore((s) => s.rightSidebarOpen);
  const setRightSidebarOpen = useTabStore((s) => s.setRightSidebarOpen);
  const isRightSidebarOpen = propRightOpen ?? storeRightOpen;

  const handleToggleDrawer = useCallback(() => {
    if (onToggleRightSidebar) {
      onToggleRightSidebar();
      return;
    }
    const next = !useTabStore.getState().rightSidebarOpen;
    setRightSidebarOpen(next);
    if (next && useAIChatStore.getState().isOpen) {
      closeAIChat();
    }
  }, [onToggleRightSidebar, setRightSidebarOpen, closeAIChat]);
  const {
    sessions,
    tabs,
    activeTabId,
    updateStatus,
    removeSession,
    removeTab,
    setActiveTab,
    clearActiveTab,
    addSession,
    addTab,
    splitMode,
    splitTabId,
    setSplit,
    clearSplit,
    sessionActivity,
    sessionThemes,
    requestReconnect,
  } = useSSHStore();

  const { removeLog } = useTerminalStore()
  const activeItem = useSessionView(useActiveSessionId())
  const views = useSidebarState((s) => s.views)
  const filesTabs = useSidebarState((s) => s.filesTabs)
  const setView = useSidebarState((s) => s.setView)

  /**
   * Handle the event when a tab is removed.
   *
   * If the tab corresponds to an active SSH session, it will be disconnected.
   * @param {string} tabId - The id of the tab to be removed.
   */
  const handleRemoveTab = (tabId: string) => {
    const closingTab = tabs.find((tab) => tab.id === tabId);
    const closingSession = closingTab ? sessions[closingTab.sessionId] : undefined;

    // Disconnect & clean up the session
    if (closingSession?.sessionId) {
      closingSession.socket?.disconnect();
      updateStatus(closingSession.sessionId, 'disconnected');
      removeSession(closingSession.sessionId);
      removeLog(closingSession.sessionId);
    }

    // Remove the tab (also updates activeTabId)
    removeTab(tabId);
  };

  /** Reconnect a tab's session with a fresh shell (right-click menu). */
  const handleReconnect = (tabId: string) => {
    const tab = tabs.find((t) => t.id === tabId);
    if (!tab) return;
    // Ensure the owning tab is mounted so it receives the reconnect signal.
    setActiveTab(tabId);
    requestReconnect(tab.sessionId);
  };

  /** Duplicate: open a new tab that connects to the same host */
  const handleDuplicate = (tabId: string) => {
    const tab = tabs.find((t) => t.id === tabId);
    if (!tab) return;
    const session = sessions[tab.sessionId];
    if (!session) return;

    const newId = uuid();
    const baseHost = session.host;
    const existingTitles = tabs.map((t) => t.title);
    let title = baseHost;
    if (existingTitles.includes(baseHost)) {
      let max = 0;
      const re = new RegExp(`^${baseHost.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\((\\d+)\\)$`);
      existingTitles.forEach((t) => {
        if (t === baseHost) max = Math.max(max, 0);
        const m = t.match(re);
        if (m) max = Math.max(max, parseInt(m[1]));
      });
      title = `${baseHost}(${max + 1})`;
    }

    addSession({
      sessionId: newId,
      host: session.host,
      username: session.username,
      status: 'connecting',
      sftp_enabled: false,
    });
    addTab({ id: newId, title, sessionId: newId });
  };

  /** Open the host dialog for a fresh connection */
  const handleNewSession = () => setOpen(true);
  return (
    <div className="flex flex-col border-b border-white/[0.07] shrink-0" style={{ backgroundColor: `${colors.background}ee` }}>
      <div className="h-11 flex items-center justify-between px-3 gap-2">
        <div className="flex-1 flex items-center gap-1.5 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-lg hover:bg-white/[0.06]"
            onClick={clearActiveTab}
            title="SSH Hosts Grid"
          >
            <Home className="h-3.5 w-3.5 text-zinc-400" />
          </Button>
          <WorkspacesMenu />
          <div className="h-4 w-px bg-white/[0.08] mx-1" />
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => {
              const tabSession = sessions[tab.sessionId];
              const isCurrent = tab.id === (activeTabId || "");
              const filesOpen = !!filesTabs[tab.sessionId];
              const showingFiles = isCurrent && views[tab.sessionId] === 'SFTP';
              // The SSH tab is highlighted only while its terminal is showing.
              const isActive = isCurrent && !showingFiles;
              const isSplit = tab.id === splitTabId && splitMode !== 'none';
              // Background output arrived while this tab was not visible.
              const hasActivity = !!sessionActivity[tab.sessionId] && !isCurrent && !isSplit;
              const tabTheme = XtermTheme[sessionThemes[tab.sessionId] || 'custom'] || XtermTheme.custom;
              const activityColor = (tabTheme as any).brightYellow || (tabTheme as any).yellow || '#f59e0b';
              return (
              <Fragment key={tab.id}>
              <ContextMenu modal>
                <ContextMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { setActiveTab(tab.id); setView(tab.sessionId, 'Terminal'); }}
                    title={`${tab.title} — terminal`}
                    className={cn(
                      "px-2.5 h-7 rounded-lg text-xs font-medium transition-all shrink-0 border",
                      isActive
                        ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-400 shadow-[0_0_14px_-6px_rgba(16,185,129,0.5)]"
                        : isSplit
                          ? "text-sky-400 bg-sky-500/10 border-sky-500/30"
                          : hasActivity
                            ? "border-transparent hover:opacity-90"
                            : "border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]"
                    )}
                    style={hasActivity ? { color: activityColor, backgroundColor: `${activityColor}1a` } : undefined}
                  >
                    {tabSession?.status === 'connected' && (
                      hasActivity ? (
                        <span className="relative flex size-2 mr-1.5 shrink-0">
                          <span
                            className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping"
                            style={{ backgroundColor: activityColor }}
                          />
                          <span
                            className="relative inline-flex rounded-full size-2"
                            style={{ backgroundColor: activityColor }}
                          />
                        </span>
                      ) : (
                        <span className="size-1.5 rounded-full bg-green-500 mr-1.5 shrink-0" />
                      )
                    )}
                    {filesOpen && <SquareTerminal className="h-3.5 w-3.5 mr-1.5 shrink-0 opacity-80" />}
                    {tab.title}
                    <AlertBadge sessionId={tab.sessionId} />
                    {tabs.length > 1 && (
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveTab(tab.id);
                        }}
                        className="ml-2 text-red-500 cursor-pointer hover:text-red-400">
                        <X className="h-3 w-3" />
                      </span>
                    )}
                  </Button>
                </ContextMenuTrigger>
                <ContextMenuContent
                  className="w-52 bg-[#1a1b26] border-gray-700"
                  onCloseAutoFocus={(e) => e.preventDefault()}
                >
                  <ContextMenuItem
                    onClick={() => handleReconnect(tab.id)}
                    className="cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Reconnect
                  </ContextMenuItem>
                  <ContextMenuSeparator className="bg-gray-700/50" />
                  {tabSession?.status === 'connected' && (
                    <>
                      <ContextMenuItem
                        onClick={() => handleDuplicate(tab.id)}
                        className="cursor-pointer"
                      >
                        <Copy className="h-4 w-4 mr-2" />
                        Duplicate Tab
                      </ContextMenuItem>
                      <ContextMenuSeparator className="bg-gray-700/50" />
                    </>
                  )}
                  {/* Split options — only for non-active connected tabs when 2+ tabs exist */}
                  {tabSession?.status === 'connected' && tab.id !== activeTabId && tabs.length >= 2 && (
                    <>
                      <ContextMenuItem
                        onClick={() => setSplit('vertical', tab.id)}
                        className="cursor-pointer"
                      >
                        <Columns2 className="h-4 w-4 mr-2" />
                        Split Right
                      </ContextMenuItem>
                      <ContextMenuItem
                        onClick={() => setSplit('horizontal', tab.id)}
                        className="cursor-pointer"
                      >
                        <Rows2 className="h-4 w-4 mr-2" />
                        Split Down
                      </ContextMenuItem>
                      <ContextMenuSeparator className="bg-gray-700/50" />
                    </>
                  )}
                  {/* Unsplit option when split is active */}
                  {splitMode !== 'none' && (
                    <>
                      <ContextMenuItem
                        onClick={clearSplit}
                        className="cursor-pointer"
                      >
                        <Square className="h-4 w-4 mr-2" />
                        Unsplit
                      </ContextMenuItem>
                      <ContextMenuSeparator className="bg-gray-700/50" />
                    </>
                  )}
                  <ContextMenuItem
                    onClick={handleNewSession}
                    className="cursor-pointer"
                  >
                    <PlusCircle className="h-4 w-4 mr-2" />
                    New Connection
                  </ContextMenuItem>
                  <ContextMenuSeparator className="bg-gray-700/50" />
                  <ContextMenuItem
                    onClick={() => handleRemoveTab(tab.id)}
                    className="text-red-400 focus:text-red-300 focus:bg-red-500/10 cursor-pointer"
                  >
                    <Power className="h-4 w-4 mr-2" />
                    Disconnect & Close
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
              {/* SFTP companion tab: same session, its Files view */}
              {filesOpen && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setActiveTab(tab.id); setView(tab.sessionId, 'SFTP'); }}
                  title={`${tab.title} — files (SFTP)`}
                  className={cn(
                    "px-3 h-8 transition-colors",
                    showingFiles ? "text-sky-400 bg-[#24253a]" : "text-gray-400 hover:text-gray-300",
                  )}
                >
                  <FolderOpen className="h-3.5 w-3.5 mr-1.5 shrink-0" />
                  {tab.title}
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      closeFilesTab(tab.sessionId);
                    }}
                    title="Close SFTP tab"
                    className="ml-2 text-red-500 cursor-pointer hover:text-red-400">
                    <X className="h-3 w-3" />
                  </span>
                </Button>
              )}
              </Fragment>
              );
            })}

            {tabs.length < 8 && (
              <Button variant={"outline"}
                onClick={() => setOpen(true)}
                className={"p-3 h-8  rounded-full transition-colors text-gray-400 hover:text-gray-300"}>
                <Plus className="h-4 w-4" />
              </Button>
            )}

            {/* Active split indicator + unsplit button */}
            {splitMode !== 'none' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearSplit}
                className="h-8 px-2 text-blue-400 hover:text-blue-300 gap-1"
                title="Click to unsplit"
              >
                {splitMode === 'vertical' ? <Columns2 className="h-3.5 w-3.5" /> : <Rows2 className="h-3.5 w-3.5" />}
                <X className="h-3 w-3" />
              </Button>
            )}

          </div>
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              onClick={() => {}}
              className="hidden sm:inline-flex items-center gap-1 rounded-md border border-white/[0.07] bg-white/[0.02] px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors mr-1"
            >
              Shortcuts <kbd className="saas-kbd ml-0.5">?</kbd>
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 bg-[#0f1014]/95 backdrop-blur-xl border-white/[0.09] text-zinc-200 rounded-xl shadow-2xl p-3">
            <p className="text-xs font-semibold text-zinc-300 mb-2.5">Keyboard Shortcuts</p>
            <div className="space-y-1.5 text-xs text-zinc-400">
              <div className="flex items-center justify-between"><span>Find in terminal</span><kbd className="saas-kbd">Ctrl + F</kbd></div>
              <div className="flex items-center justify-between"><span>Close find</span><kbd className="saas-kbd">Esc</kbd></div>
              <div className="flex items-center justify-between"><span>Quick hosts</span><kbd className="saas-kbd">Ctrl + J</kbd></div>
              <div className="flex items-center justify-between"><span>Command palette</span><kbd className="saas-kbd">Ctrl + K</kbd></div>
              <div className="flex items-center justify-between"><span>Explain command</span><kbd className="saas-kbd">Ctrl + Shift + E</kbd></div>
              <div className="flex items-center justify-between"><span>Resource monitor</span><kbd className="saas-kbd">Ctrl + Shift + M</kbd></div>
              <div className="flex items-center justify-between"><span>Docker control</span><kbd className="saas-kbd">Ctrl + Shift + D</kbd></div>
            </div>
          </PopoverContent>
        </Popover>
        {activeItem === "Terminal" && <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleMonitor}
            className={cn(
              "h-7 px-2.5 rounded-lg gap-1.5 transition-colors border",
              isMonitorOpen
                ? "text-emerald-400 bg-emerald-500/12 border-emerald-500/30"
                : "border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]"
            )}
            title="Resource Monitor (Ctrl+Shift+M)"
          >
            <Activity className="h-3.5 w-3.5" />
            <span className="text-xs hidden xl:inline">Monitor</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleDocker}
            className={cn(
              "h-7 px-2.5 rounded-lg gap-1.5 transition-colors border",
              isDockerOpen
                ? "text-sky-400 bg-sky-500/12 border-sky-500/30"
                : "border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]"
            )}
            title="Docker (Ctrl+Shift+D)"
          >
            <Container className="h-3.5 w-3.5" />
            <span className="text-xs hidden xl:inline">Docker</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleAIChat}
            className={cn(
              "h-7 px-2.5 rounded-lg gap-1.5 transition-colors border",
              isAIChatOpen
                ? "text-cyan-400 bg-cyan-500/12 border-cyan-500/30"
                : "border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]"
            )}
            title="AI Chat (Ctrl+I)"
          >
            <Bot className="h-3.5 w-3.5" />
            <span className="text-xs hidden xl:inline">AI</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-7 w-7 rounded-lg transition-colors border",
              isRightSidebarOpen
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                : "border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]"
            )}
            onClick={handleToggleDrawer}
            title="Toggle tools & settings drawer"
          >
            <Menu className="h-3.5 w-3.5" />
          </Button>
        </div>}

        <HostDialog open={open} setOpen={setOpen} />
      </div>
    </div>
  );
});