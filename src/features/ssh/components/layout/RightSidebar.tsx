import { memo, useEffect, useMemo } from "react";
import { useTabStore } from "@/store/rightSidebarTabStore";
import { useCommandStore } from "@/store";
import { useSessionTheme } from "@/hooks/useSessionTheme";
import { getInstalledCategories } from "@/lib/context-engine/contextEngineStorage";
import { buildDrawerThemeVars, SaasDrawerContainer } from "@/components/common/SaasDrawer";

import { CommandList } from "./CommandList";
import CommandHistory from "./CommandHistory";
import CommandPacks from "./CommandPacks";
import WidgetCenter from "@/features/ssh/panels/widget-center";
import TerminalShare from "./SharePanel";
import TabContainer from "./TabContainer";
import SettingsTab from "./SettingsTab";

interface RightSidebarProps {
  onClose?: () => void;
  isRightSidebarOpen?: boolean;
}

const RightSidebarTabBody = memo(function RightSidebarTabBody() {
  const activeTab = useTabStore((s) => s.activeTab);

  switch (activeTab) {
    case "commands":
      return <CommandList />;
    case "history":
      return <CommandHistory />;
    case "widgets":
      return <WidgetCenter />;
    case "extensions":
      return <CommandPacks />;
    case "sharing":
      return <TerminalShare />;
    case "settings":
      return <SettingsTab />;
    default:
      return <CommandList />;
  }
});

export const RightSidebar = memo(function RightSidebar({
  isRightSidebarOpen: propOpen,
}: RightSidebarProps) {
  const storeOpen = useTabStore((s) => s.rightSidebarOpen);
  const checkForUpdate = useTabStore((s) => s.checkForUpdate);
  const setInstalledPacksCount = useTabStore((s) => s.setInstalledPacksCount);
  const { colors } = useSessionTheme();
  const themeStyle = useMemo(() => buildDrawerThemeVars(colors as Record<string, string>), [colors]);

  const isOpen = propOpen ?? storeOpen;

  // Hydrate ghost-text commands & context-engine pack badge once on mount
  // without keeping heavy tab UI mounted when closed.
  useEffect(() => {
    useCommandStore.getState().hydrate();
    checkForUpdate();
    getInstalledCategories()
      .then((cats) => setInstalledPacksCount(cats.length))
      .catch(() => {});
  }, [checkForUpdate, setInstalledPacksCount]);

  return (
    <SaasDrawerContainer
      open={isOpen}
      side="right"
      widthClass="w-96 max-w-[92vw]"
      unmountOnClose
      style={themeStyle}
      aria-label="Workspace tools drawer"
    >
      <TabContainer>
        <RightSidebarTabBody />
      </TabContainer>
    </SaasDrawerContainer>
  );
});
