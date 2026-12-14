import React, { memo } from "react";
import { LayoutGrid, X } from "lucide-react";
import { TopBar } from "./TopBar";
import { RightSidebar } from "./RightSidebar";
import { AIChatPanel } from "../../ai/ai-chat";
import ResourceMonitor from "../../panels/resource-monitor";
import DockerWidget from "../../panels/docker-widget";
import ComposeWidget from "../../panels/compose-widget";
import KubernetesWidget from "../../panels/kubernetes-widget";
import CustomWidget from "../../panels/custom-widget";
import { useSessionTheme } from "@/hooks/useSessionTheme";
import { useSSHStore } from "@/store/sshStore";
import { useTabStore } from "@/store/rightSidebarTabStore";
import { useAIChatStore } from "@/store/aiChatStore";
import { useMonitorStore } from "@/store/monitorStore";
import { useDockerStore } from "@/store/dockerStore";
import { useComposeStore } from "@/store/composeStore";
import { useKubernetesStore } from "@/store/kubernetesStore";
import { useWidgetStore } from "@/store/widgetStore";
import { usePanelStore } from "@/store/panelStore";
import { PANELS } from "../../panels/panels";
import SubShellPanel from "../../panels/subshell-panel";
import WatcherRunner from "../../panels/watcher-runner";

/**
 * Isolated drawer and floating-overlay layer rendered as a sibling of `{children}`.
 * All drawer/panel/widget store subscriptions stay here so toggling any drawer,
 * switching drawer tabs, or opening widgets never re-renders the live xterm canvas.
 */
const TerminalOverlaysLayer = memo(function TerminalOverlaysLayer() {
  const isAIChatOpen = useAIChatStore((s) => s.isOpen);
  const setRightSidebarOpen = useTabStore((s) => s.setRightSidebarOpen);
  const rightSidebarOpen = useTabStore((s) => s.rightSidebarOpen);
  const isMonitorOpen = useMonitorStore((s) => s.isOpen);
  const closeMonitor = useMonitorStore((s) => s.close);
  const isDockerOpen = useDockerStore((s) => s.isOpen);
  const closeDocker = useDockerStore((s) => s.close);
  const isComposeOpen = useComposeStore((s) => s.isOpen);
  const closeCompose = useComposeStore((s) => s.close);
  const isKubernetesOpen = useKubernetesStore((s) => s.isOpen);
  const closeKubernetes = useKubernetesStore((s) => s.close);
  const openPanels = usePanelStore((s) => s.open);
  const closePanel = usePanelStore((s) => s.close);
  const widgetDefs = useWidgetStore((s) => s.defs);
  const openWidgetIds = useWidgetStore((s) => s.openIds);
  const loadWidgets = useWidgetStore((s) => s.load);
  const closeWidget = useWidgetStore((s) => s.close);
  const dashboard = useWidgetStore((s) => s.dashboard);
  const toggleDashboard = useWidgetStore((s) => s.toggleDashboard);
  const widgetsEnabled = useTabStore((s) => s.settings.widgets);
  const { colors } = useSessionTheme();
  const sessionId = useSSHStore(
    (s) => s.tabs.find((t) => t.id === s.activeTabId)?.sessionId,
  );

  // Close right tools drawer automatically when AI chat drawer opens
  React.useEffect(() => {
    if (isAIChatOpen && rightSidebarOpen) {
      setRightSidebarOpen(false);
    }
  }, [isAIChatOpen, rightSidebarOpen, setRightSidebarOpen]);

  React.useEffect(() => {
    loadWidgets();
  }, [loadWidgets]);

  return (
    <>
      <RightSidebar />
      {sessionId && <AIChatPanel sessionId={sessionId} />}
      {sessionId && isMonitorOpen && (
        <ResourceMonitor sessionId={sessionId} onClose={closeMonitor} />
      )}
      {sessionId && isDockerOpen && (
        <DockerWidget sessionId={sessionId} onClose={closeDocker} />
      )}
      {sessionId && isComposeOpen && (
        <ComposeWidget sessionId={sessionId} onClose={closeCompose} />
      )}
      {sessionId && isKubernetesOpen && (
        <KubernetesWidget sessionId={sessionId} onClose={closeKubernetes} />
      )}
      <WatcherRunner />
      {sessionId &&
        PANELS.map(
          (p) =>
            openPanels[p.id] && (
              <p.Component
                key={`${p.id}-${sessionId}`}
                sessionId={sessionId}
                onClose={() => closePanel(p.id)}
              />
            ),
        )}
      {sessionId && openPanels.subshell && (
        <SubShellPanel
          key={`subshell-${sessionId}`}
          sessionId={sessionId}
          onClose={() => closePanel("subshell")}
        />
      )}
      {sessionId &&
        widgetsEnabled &&
        !dashboard &&
        openWidgetIds.map((id, i) => {
          const def = widgetDefs.find((d) => d.id === id);
          return def ? (
            <CustomWidget
              key={id}
              def={def}
              sessionId={sessionId}
              index={i}
              onClose={() => closeWidget(id)}
            />
          ) : null;
        })}
      {sessionId && widgetsEnabled && dashboard && (
        <div
          className="fixed inset-0 z-[55] flex flex-col bg-[#09090b]/95 backdrop-blur-xl"
          style={{ borderColor: `${colors.foreground}22` }}
        >
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/[0.08]">
            <LayoutGrid size={16} className="text-sky-400" />
            <span className="text-sm font-semibold text-zinc-100">Widget Dashboard</span>
            <span className="text-xs font-mono text-zinc-500">
              {openWidgetIds.length} widget{openWidgetIds.length === 1 ? "" : "s"}
            </span>
            <div className="flex-1" />
            <button
              type="button"
              onClick={toggleDashboard}
              title="Exit dashboard"
              className="flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.04] px-2.5 py-1 text-xs text-zinc-200 hover:bg-white/[0.08] transition-colors"
            >
              <X size={14} /> Exit
            </button>
          </div>
          {openWidgetIds.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-zinc-500">
              No open widgets. Open some from the Widget Center to fill the dashboard.
            </div>
          ) : (
            <div
              className="scrollbar-green flex-1 overflow-auto p-4 grid gap-4 content-start"
              style={{
                gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
                gridAutoRows: "minmax(220px, auto)",
              }}
            >
              {openWidgetIds.map((id, i) => {
                const def = widgetDefs.find((d) => d.id === id);
                return def ? (
                  <CustomWidget
                    key={id}
                    def={def}
                    sessionId={sessionId}
                    index={i}
                    docked
                    onClose={() => closeWidget(id)}
                  />
                ) : null;
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
});

export default function TerminalLayout({ children }: { children: React.ReactNode }) {
  const bg = useSessionTheme().colors.background;

  return (
    <div className="flex h-full text-white overflow-hidden" style={{ backgroundColor: bg }}>
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopBar />
        <div className="relative flex flex-1 min-h-0 overflow-hidden">
          <div className="w-full h-full flex min-h-0 overflow-hidden">{children}</div>
          <TerminalOverlaysLayer />
        </div>
      </div>
    </div>
  );
}
