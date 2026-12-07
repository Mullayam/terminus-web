import React, { memo } from "react";
import { Boxes, Command, History, Package, Settings, Share, X } from "lucide-react";
import { TabType, useTabStore } from "@/store/rightSidebarTabStore";
import { cn } from "@/lib/utils";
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

  return (
    <div className="h-full flex flex-col bg-[#0b0c10] text-zinc-100">
      {/* Compact SaaS Icon Tab Strip + Drawer Close */}
      <div className="flex items-center border-b border-white/[0.07] bg-white/[0.015] px-1 shrink-0">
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
                      className={cn(
                        "relative flex flex-1 items-center justify-center rounded-lg py-2 transition-all duration-150",
                        isActive
                          ? "bg-emerald-500/12 text-emerald-400"
                          : "text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.04]",
                      )}
                    >
                      <Icon className="h-4 w-4" />

                      {showBadge && (
                        <span className="absolute top-1 right-1 min-w-[14px] h-[14px] flex items-center justify-center rounded-full bg-sky-500 text-[#09090b] text-[9px] font-bold leading-none px-0.5">
                          {installedPacksCount}
                        </span>
                      )}

                      {showUpdateDot && (
                        <span className="absolute top-1 left-1.5 w-1.5 h-1.5 rounded-full bg-amber-400" />
                      )}

                      {isActive && (
                        <span className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-gradient-to-r from-emerald-400 to-sky-400" />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="bottom"
                    className="bg-[#111217] border-white/10 text-zinc-200 text-xs"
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

        <div className="h-4 w-px bg-white/[0.07] mx-1 shrink-0" />
        <button
          type="button"
          onClick={() => setRightSidebarOpen(false)}
          title="Close tools drawer"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-zinc-500 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 min-h-0 overflow-hidden bg-[#0b0c10]">
        {children}
      </div>
    </div>
  );
});

export default TabContainer;
