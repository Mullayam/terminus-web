import { memo, useCallback } from "react";
import {
  AlertCircle,
  Bell,
  Blocks,
  Command,
  FileCode,
  GitCompare,
  LayoutGrid,
  Lightbulb,
  Palette,
  PanelsTopLeft,
  RotateCcw,
  Save,
  Settings,
  Sparkles,
  SquareTerminal,
  Type,
  Zap,
} from "lucide-react";
import { useTabStore, DEFAULT_SETTINGS } from "@/store/rightSidebarTabStore";
import { XtermTheme, ThemeName, themeNames } from "@/shared/themes/xtermThemes";
import { useSSHStore } from "@/store/sshStore";
import { useSessionTheme } from "@/hooks/useSessionTheme";
import { useSessionFont } from "@/hooks/useSessionFont";
import { cn } from "@/lib/utils";
import {
  SaasDrawerCard,
  SaasDrawerHeader,
  SaasDrawerSection,
  SaasDrawerToggleRow,
} from "@/components/common/SaasDrawer";

const FONT_WEIGHTS = [
  { label: "Thin", value: "100" },
  { label: "Light", value: "300" },
  { label: "Normal", value: "400" },
  { label: "Medium", value: "500" },
  { label: "Semi", value: "600" },
  { label: "Bold", value: "700" },
  { label: "Extra", value: "800" },
  { label: "Black", value: "900" },
];

type ToggleKey =
  | "notifications"
  | "autoSave"
  | "autocomplete"
  | "suggestionBox"
  | "diagnostics"
  | "commandPalette"
  | "commandExplain"
  | "commandBlocks"
  | "diffBeforeSave"
  | "widgets"
  | "quickCommands";

const SettingsTab = memo(function SettingsTab() {
  const settings = useTabStore((s) => s.settings);
  const updateSettings = useTabStore((s) => s.updateSettings);
  const activeTabId = useSSHStore((s) => s.activeTabId);
  const setSessionTheme = useSSHStore((s) => s.setSessionTheme);
  const setSessionFont = useSSHStore((s) => s.setSessionFont);
  const { themeName } = useSessionTheme();
  const font = useSessionFont();

  const handleThemeChange = useCallback(
    (theme: ThemeName) => {
      if (activeTabId) setSessionTheme(activeTabId, theme);
    },
    [activeTabId, setSessionTheme],
  );

  const handleFontSizeChange = useCallback(
    (fontSize: number) => {
      if (activeTabId) setSessionFont(activeTabId, { fontSize });
    },
    [activeTabId, setSessionFont],
  );

  const handleFontWeightChange = useCallback(
    (fontWeight: string) => {
      if (activeTabId) setSessionFont(activeTabId, { fontWeight });
    },
    [activeTabId, setSessionFont],
  );

  const handleFontWeightBoldChange = useCallback(
    (fontWeightBold: string) => {
      if (activeTabId) setSessionFont(activeTabId, { fontWeightBold });
    },
    [activeTabId, setSessionFont],
  );

  const handleToggleSetting = useCallback(
    (key: ToggleKey, next?: boolean) => {
      const current = useTabStore.getState().settings[key];
      updateSettings({ [key]: typeof next === "boolean" ? next : !current });
    },
    [updateSettings],
  );

  const handleReset = useCallback(() => {
    if (activeTabId) {
      setSessionTheme(activeTabId, "custom");
      setSessionFont(activeTabId, { fontSize: 15, fontWeight: "400", fontWeightBold: "700" });
    }
    updateSettings({ ...DEFAULT_SETTINGS });
  }, [activeTabId, setSessionTheme, setSessionFont, updateSettings]);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[var(--drawer-bg,#0b0c10)] text-[var(--drawer-fg,#f4f4f5)]">
      <SaasDrawerHeader
        icon={<Settings className="h-3.5 w-3.5" style={{ color: "var(--drawer-accent, #10b981)" }} />}
        title="Workspace Settings"
        subtitle="Theme, typography & terminal overlays"
        actions={
          <button
            type="button"
            onClick={handleReset}
            title="Reset theme, colors, font & overlays to defaults"
            className="flex h-7 items-center gap-1 rounded-md border border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.03))] px-2 text-[11px] font-medium text-[var(--drawer-fg,#f4f4f5)] hover:bg-[var(--drawer-surface-hover,rgba(255,255,255,0.07))] transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto p-3.5 space-y-5 themed-scrollbar">
        <SaasDrawerSection
          title="Appearance"
          icon={<Palette className="h-3.5 w-3.5 text-violet-400" />}
        >
          <SaasDrawerCard className="p-3 space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-[var(--drawer-muted,#a1a1aa)] mb-2">
                Terminal Theme
              </label>
              <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1 themed-scrollbar">
                {themeNames.map((theme) => {
                  const palette = XtermTheme[theme];
                  const isSelected = themeName === theme;

                  return (
                    <button
                      type="button"
                      key={theme}
                      onClick={() => handleThemeChange(theme)}
                      className={cn(
                        "flex items-center gap-2 px-2 py-1.5 rounded-lg border transition-colors text-xs",
                        isSelected
                          ? "border-[var(--drawer-accent-border,rgba(16,185,129,0.5))] bg-[var(--drawer-accent-soft,rgba(16,185,129,0.12))] text-[var(--drawer-fg,#f4f4f5)] font-medium"
                          : "border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.025))] text-[var(--drawer-fg,#f4f4f5)] opacity-85 hover:opacity-100",
                      )}
                    >
                      <div
                        className="flex gap-px shrink-0 rounded overflow-hidden border border-[var(--drawer-border,rgba(255,255,255,0.15))]"
                        style={{ backgroundColor: palette.background }}
                      >
                        <span className="block w-2.5 h-2.5" style={{ backgroundColor: palette?.red }} />
                        <span className="block w-2.5 h-2.5" style={{ backgroundColor: palette?.green }} />
                        <span className="block w-2.5 h-2.5" style={{ backgroundColor: palette?.yellow }} />
                        <span className="block w-2.5 h-2.5" style={{ backgroundColor: palette?.blue }} />
                      </div>
                      <span className="capitalize truncate text-[11px]">{theme}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] font-medium text-[var(--drawer-muted,#a1a1aa)] mb-1.5">
                <span>Font Size</span>
                <span className="font-mono text-[var(--drawer-fg,#f4f4f5)]">{font.fontSize}px</span>
              </div>
              <input
                type="range"
                min={8}
                max={28}
                step={1}
                value={font.fontSize}
                onChange={(e) => handleFontSizeChange(Number(e.target.value))}
                className="w-full h-1.5 bg-[var(--drawer-border,rgba(255,255,255,0.12))] rounded-lg appearance-none cursor-pointer"
                style={{ accentColor: "var(--drawer-accent, #10b981)" }}
              />
              <div className="flex justify-between text-[10px] font-mono text-[var(--drawer-muted,#a1a1aa)] mt-1">
                <span>8px</span>
                <span>28px</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--drawer-muted,#a1a1aa)] mb-1.5">
                Font Weight
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {FONT_WEIGHTS.map((w) => {
                  const isSelected = font.fontWeight === w.value;
                  return (
                    <button
                      type="button"
                      key={w.value}
                      onClick={() => handleFontWeightChange(w.value)}
                      className={cn(
                        "py-1 px-1.5 rounded-md border transition-colors text-[10px]",
                        isSelected
                          ? "border-[var(--drawer-accent-border,rgba(16,185,129,0.5))] bg-[var(--drawer-accent-soft,rgba(16,185,129,0.12))] text-[var(--drawer-fg,#f4f4f5)] font-medium"
                          : "border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.025))] text-[var(--drawer-muted,#a1a1aa)] hover:text-[var(--drawer-fg,#f4f4f5)]",
                      )}
                    >
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--drawer-muted,#a1a1aa)] mb-1.5">
                Font Weight Bold
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {FONT_WEIGHTS.map((w) => {
                  const isSelected = font.fontWeightBold === w.value;
                  return (
                    <button
                      type="button"
                      key={w.value}
                      onClick={() => handleFontWeightBoldChange(w.value)}
                      className={cn(
                        "py-1 px-1.5 rounded-md border transition-colors text-[10px]",
                        isSelected
                          ? "border-[var(--drawer-accent-border,rgba(16,185,129,0.5))] bg-[var(--drawer-accent-soft,rgba(16,185,129,0.12))] text-[var(--drawer-fg,#f4f4f5)] font-medium"
                          : "border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.025))] text-[var(--drawer-muted,#a1a1aa)] hover:text-[var(--drawer-fg,#f4f4f5)]",
                      )}
                    >
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </SaasDrawerCard>
        </SaasDrawerSection>

        <SaasDrawerSection
          title="Terminal"
          icon={<SquareTerminal className="h-3.5 w-3.5 text-sky-400" />}
        >
          <SaasDrawerToggleRow
            icon={<Type size={14} />}
            title="Autocomplete"
            description="Ghost text & suggestions"
            checked={settings.autocomplete}
            onToggle={() => handleToggleSetting("autocomplete")}
          />
          <SaasDrawerToggleRow
            icon={<Command size={14} />}
            title="Command Palette"
            description="Ctrl+K natural-language commands"
            checked={settings.commandPalette}
            onToggle={() => handleToggleSetting("commandPalette")}
          />
          <SaasDrawerToggleRow
            icon={<Lightbulb size={14} />}
            title="Explain Command"
            description="Ctrl+Shift+E AI explanation before running"
            checked={settings.commandExplain}
            onToggle={() => handleToggleSetting("commandExplain")}
          />
          <SaasDrawerToggleRow
            icon={<AlertCircle size={14} />}
            title="Diagnostics"
            description="Error & warning detection"
            checked={settings.diagnostics}
            onToggle={() => handleToggleSetting("diagnostics")}
          />
          <SaasDrawerToggleRow
            icon={<Bell size={14} />}
            title="Notifications"
            description="Show terminal notifications"
            checked={settings.notifications}
            onToggle={() => handleToggleSetting("notifications")}
          />
        </SaasDrawerSection>

        <SaasDrawerSection
          title="Overlays"
          icon={<PanelsTopLeft className="h-3.5 w-3.5 text-amber-400" />}
        >
          <SaasDrawerToggleRow
            icon={<LayoutGrid size={14} />}
            title="Widgets"
            description="Open widget panels & dashboard grid"
            checked={settings.widgets}
            onToggle={() => handleToggleSetting("widgets")}
          />
          <SaasDrawerToggleRow
            icon={<Zap size={14} />}
            title="Quick Commands"
            description="Docked command buttons bar"
            checked={settings.quickCommands}
            onToggle={() => handleToggleSetting("quickCommands")}
          />
          <SaasDrawerToggleRow
            icon={<Sparkles size={14} />}
            title="Suggestion Box"
            description="AI suggestions & ghost text"
            checked={settings.suggestionBox}
            onToggle={() => handleToggleSetting("suggestionBox")}
          />
          <SaasDrawerToggleRow
            icon={<Blocks size={14} />}
            title="Command Blocks"
            description="Capture, re-run & fix commands"
            checked={settings.commandBlocks}
            onToggle={() => handleToggleSetting("commandBlocks")}
          />
        </SaasDrawerSection>

        <SaasDrawerSection
          title="Editor"
          icon={<FileCode className="h-3.5 w-3.5 text-emerald-400" />}
        >
          <SaasDrawerToggleRow
            icon={<Save size={14} />}
            title="Auto Save"
            description="Save automatically after edits"
            checked={settings.autoSave}
            onToggle={() => handleToggleSetting("autoSave")}
          />
          <SaasDrawerToggleRow
            icon={<GitCompare size={14} />}
            title="Diff Before Save"
            description="Review SFTP changes before writing"
            checked={settings.diffBeforeSave}
            onToggle={() => handleToggleSetting("diffBeforeSave")}
          />
        </SaasDrawerSection>

        <div className="pt-2 border-t border-[var(--drawer-border,rgba(255,255,255,0.08))] text-[11px] text-[var(--drawer-muted,#a1a1aa)] flex flex-wrap items-center justify-between gap-1">
          <span>
            Powered &amp; created by{" "}
            <a
              href="https://enjoys.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline underline-offset-2 text-[var(--drawer-fg,#f4f4f5)]"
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
              className="font-medium underline underline-offset-2 text-[var(--drawer-accent,#10b981)]"
            >
              Mullayam
            </a>
          </span>
        </div>
      </div>
    </div>
  );
});

export default SettingsTab;
