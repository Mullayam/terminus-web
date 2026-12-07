import React, { memo } from "react";
import { Boxes, Command, History, Package, Settings, Share, X } from "lucide-react";
import { TabType, useTabStore } from "@/store/rightSidebarTabStore";
import { useSessionTheme } from "@/hooks/useSessionTheme";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const tabs = [
  { id: "commands" as TabType, name: "Commands", icon: Command },
  { id: "history" as TabType, name: "History", icon: History },
  { id: "widgets" as TabType, name: "Widgets", icon: Boxes },
  { id: "extensions" as TabType, name: "Command Packs", icon: Package },
  { id: "sharing" as TabType, name: "Sharing", icon: Share },
  { id: "settings" as TabType, name: "Settings", icon: Settings },
];

interface TabContainerProps {
  children: React.ReactNode;
}

const TabContainer = memo(function TabContainer({ children }: TabContainerProps) {
  const activeTab = useTabStore((s) => s.activeTab);
  const setActiveTab = useTabStore((s) => s.setActiveTab);
  const installedPacksCount = useTabStore((s) => s.installedPacksCount);
  const updateAvailable = useTabStore((s) => s.updateAvailable);
  const setRightSidebarOpen = useTabStore((s) => s.setRightSidebarOpen);
  const { colors } = useSessionTheme();

  return (
    <div className="h-full flex flex-col bg-[var(--drawer-bg,#0b0c10)] text-[var(--drawer-fg,#f4f4f5)]">
      {/* Compact SaaS Icon Tab Strip + Drawer Close */}
      <div className="flex items-center border-b border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.02))] px-1 shrink-0">
        <TooltipProvider delayDuration={180}>
          <div className="flex flex-1 items-center gap-0.5 py-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const showBadge = tab.id === "extensions" && installedPacksCount > 0;
              const showUpdateDot = tab.id === "extensions" && updateAvailable;

              return (
                <Tooltip key={tab.id}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className="relative flex flex-1 items-center justify-center rounded-lg py-2 transition-all duration-150"
                      style={
                        isActive
                          ? {
                              backgroundColor: `${colors.green}1f`,
                              color: colors.green,
                            }
                          : {
                              color: `${colors.foreground}77`,
                            }
                      }
                    >
                      <Icon className="h-4 w-4" />

                      {showBadge && (
                        <span
                          className="absolute top-1 right-1 min-w-[14px] h-[14px] flex items-center justify-center rounded-full text-[9px] font-bold leading-none px-0.5"
                          style={{
                            backgroundColor: colors.blue,
                            color: colors.background,
                          }}
                        >
                          {installedPacksCount}
                        </span>
                      )}

                      {showUpdateDot && (
                        <span
                          className="absolute top-1 left-1.5 w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: colors.yellow }}
                        />
                      )}

                      {isActive && (
                        <span
                          className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full"
                          style={{
                            background: `linear-gradient(to right, ${colors.green}, ${colors.cyan})`,
                          }}
                        />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="bottom"
                    className="text-xs border"
                    style={{
                      backgroundColor: colors.background,
                      borderColor: `${colors.foreground}24`,
                      color: colors.foreground,
                    }}
                  >
                    {tab.name}
                    {showBadge && ` (${installedPacksCount})`}
                    {showUpdateDot && " — Update available"}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </TooltipProvider>

        <div className="h-4 w-px bg-[var(--drawer-border,rgba(255,255,255,0.08))] mx-1 shrink-0" />
        <button
          type="button"
          onClick={() => setRightSidebarOpen(false)}
          title="Close tools drawer"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--drawer-muted,#a1a1aa)] hover:text-[var(--drawer-fg,#f4f4f5)] hover:bg-[var(--drawer-surface-hover,rgba(255,255,255,0.06))] transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 min-h-0 overflow-hidden bg-[var(--drawer-bg,#0b0c10)]">
        {children}
      </div>
    </div>
  );
});

export default TabContainer;
