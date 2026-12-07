import React, { memo, useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Code,
  Download,
  Eraser,
  FileText,
  Flag,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Terminal,
  Trash2,
} from "lucide-react";
import {
  buildCmdFileUrl,
  fetchCommandFiles,
  fetchJsonFile,
  fetchTerminalCommandsManifest,
  setStoredContextEngineVersion,
  type TerminalCommandContext,
} from "@/lib/context-engine/contextEngineApi";
import {
  clearAllCommandData,
  getInstalledCategories,
  removeCommandCategory,
  saveCommandCategory,
} from "@/lib/context-engine/contextEngineStorage";
import { useCommandStore } from "@/store";
import { useTabStore } from "@/store/rightSidebarTabStore";
import {
  SaasDrawerCard,
  SaasDrawerEmptyState,
  SaasDrawerHeader,
  SaasDrawerSearch,
  SaasDrawerSection,
} from "@/components/common/SaasDrawer";

type InstallState = Record<string, "installing" | "installed" | "error">;

interface CmdFileData {
  name: string;
  description: string;
  category?: string;
  globalOptions?: { name: string; short?: string; description: string; type?: string }[];
  subcommands?: {
    name: string;
    description: string;
    options?: { name: string; short?: string; description: string }[];
    examples?: string[];
  }[];
}

interface FilePreview {
  fileName: string;
  categoryName: string;
  data: CmdFileData | null;
  loading: boolean;
  error: string | null;
}

const CategoryCard = memo(function CategoryCard({
  cat,
  state,
  isExpanded,
  onToggleExpand,
  onInstall,
  onUninstall,
  onFileClick,
}: {
  cat: TerminalCommandContext;
  state?: string;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onInstall: () => void;
  onUninstall: () => void;
  onFileClick: (fileName: string) => void;
}) {
  const isInstalled = state === "installed";
  const isInstalling = state === "installing";

  return (
    <SaasDrawerCard active={isInstalled} accent="emerald" className="p-0 overflow-hidden">
      <div className="flex items-center gap-2 px-2.5 py-2">
        <button
          type="button"
          onClick={onToggleExpand}
          className="text-zinc-500 hover:text-zinc-200 transition-colors shrink-0 text-[10px] font-mono"
        >
          {isExpanded ? "▾" : "▸"}
        </button>
        <Terminal className="w-3.5 h-3.5 shrink-0 text-sky-400" />
        <span className="text-xs font-medium text-[var(--drawer-fg,#f4f4f5)] truncate">{cat.category}</span>
        <span className="ml-auto mr-1 text-[10px] font-mono text-[var(--drawer-muted,#a1a1aa)] shrink-0">
          {cat.files.length} {cat.files.length === 1 ? "file" : "files"}
        </span>

        {isInstalled ? (
          <button
            type="button"
            onClick={onUninstall}
            className="p-1 rounded-md text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            title="Uninstall pack"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        ) : isInstalling ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
        ) : (
          <button
            type="button"
            onClick={onInstall}
            className="p-1 rounded-md text-emerald-400 hover:bg-emerald-500/15 transition-colors"
            title="Install pack"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isExpanded && (
        <div className="px-2.5 pb-2.5 pt-2 space-y-2 border-t border-white/[0.06] bg-black/20">
          {cat.context.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {cat.context.map((ctx, i) => (
                <span
                  key={i}
                  className="px-1.5 py-0.5 rounded-md text-[10px] bg-sky-500/10 text-sky-300 border border-sky-500/20"
                >
                  {ctx}
                </span>
              ))}
            </div>
          )}

          <div className="space-y-0.5">
            {cat.files.map((file, i) => (
              <button
                type="button"
                key={i}
                onClick={() => onFileClick(file)}
                className="flex items-center gap-1.5 text-[11px] w-full text-left rounded-md px-1.5 py-1 text-sky-300 hover:bg-white/[0.04] transition-colors"
              >
                <FileText className="w-3 h-3 shrink-0 text-zinc-500" />
                <span className="truncate underline underline-offset-2">{file}</span>
              </button>
            ))}
          </div>

          {isInstalled && (
            <div className="flex items-center gap-1 text-[10px] text-emerald-400">
              <CheckCircle2 className="w-3 h-3" />
              <span>Installed — active for ghost-text autocomplete</span>
            </div>
          )}
        </div>
      )}
    </SaasDrawerCard>
  );
});

const PreviewHeader = memo(function PreviewHeader({
  fileName,
  onBack,
}: {
  fileName: string;
  onBack: () => void;
}) {
  return (
    <SaasDrawerHeader
      icon={
        <button
          type="button"
          onClick={onBack}
          className="flex items-center justify-center text-zinc-300 hover:text-white"
          title="Back to Command Packs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
      }
      title={fileName}
      subtitle="Command pack manifest preview"
    />
  );
});

const FilePreviewPanel = memo(function FilePreviewPanel({
  preview,
  onBack,
  onDownload,
}: {
  preview: FilePreview;
  onBack: () => void;
  onDownload: (data: CmdFileData) => void;
}) {
  const [downloaded, setDownloaded] = useState(false);

  if (preview.loading) {
    return (
      <div className="flex flex-col h-full bg-[#0b0c10]">
        <PreviewHeader fileName={preview.fileName} onBack={onBack} />
        <div className="flex items-center justify-center h-32">
          <Loader2 className="w-5 h-5 animate-spin text-sky-400" />
        </div>
      </div>
    );
  }

  if (preview.error || !preview.data) {
    return (
      <div className="flex flex-col h-full bg-[#0b0c10]">
        <PreviewHeader fileName={preview.fileName} onBack={onBack} />
        <div className="p-4">
          <SaasDrawerEmptyState
            title="Unable to load command file"
            description={preview.error ?? "No data returned"}
          />
        </div>
      </div>
    );
  }

  const { data } = preview;
  const globalOpts = data.globalOptions ?? [];
  const subCmds = data.subcommands ?? [];
  const totalEntries = globalOpts.length + subCmds.length;

  return (
    <div className="flex flex-col h-full bg-[#0b0c10]">
      <PreviewHeader fileName={preview.fileName} onBack={onBack} />

      <div className="px-3.5 py-3 border-b border-white/[0.06] space-y-2">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-sky-400" />
          <span className="text-sm font-semibold text-zinc-100">{data.name}</span>
        </div>
        <p className="text-xs text-zinc-400">{data.description}</p>

        <button
          type="button"
          disabled={downloaded || totalEntries === 0}
          onClick={() => {
            onDownload(data);
            setDownloaded(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50 transition-colors"
        >
          {downloaded ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" /> Added {totalEntries} commands
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" /> Add {totalEntries} commands to list
            </>
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 themed-scrollbar">
        {globalOpts.length > 0 && (
          <SaasDrawerSection
            title="Global Options"
            icon={<Flag className="w-3 h-3 text-amber-400" />}
            count={globalOpts.length}
          >
            {globalOpts.map((opt, i) => (
              <div
                key={i}
                className="flex items-start gap-2 px-2.5 py-1.5 rounded-lg border border-white/[0.06] bg-white/[0.02] text-[11px]"
              >
                <code className="shrink-0 font-mono font-semibold text-amber-300">
                  {opt.name}
                  {opt.short ? ` (${opt.short})` : ""}
                </code>
                <span className="text-zinc-400">{opt.description}</span>
              </div>
            ))}
          </SaasDrawerSection>
        )}

        {subCmds.length > 0 && (
          <SaasDrawerSection
            title="Subcommands"
            icon={<Code className="w-3 h-3 text-emerald-400" />}
            count={subCmds.length}
          >
            {subCmds.map((sub, i) => (
              <div
                key={i}
                className="px-2.5 py-1.5 rounded-lg border border-white/[0.06] bg-white/[0.02] text-[11px] space-y-1"
              >
                <code className="font-mono font-semibold text-emerald-300">
                  {data.name} {sub.name}
                </code>
                <p className="text-zinc-400">{sub.description}</p>
                {sub.examples && sub.examples.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {sub.examples.slice(0, 3).map((ex, j) => (
                      <code
                        key={j}
                        className="px-1.5 py-0.5 rounded bg-black/30 text-[10px] font-mono text-zinc-400"
                      >
                        {ex}
                      </code>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </SaasDrawerSection>
        )}

        {totalEntries === 0 && (
          <SaasDrawerEmptyState
            title="Empty command manifest"
            description="No global options or subcommands were found in this file."
          />
        )}
      </div>
    </div>
  );
});

const CommandPacks = memo(function CommandPacks() {
  const syncPacks = useCommandStore((s) => s.syncPacks);
  const addToAllCommands = useCommandStore((s) => s.addToAllCommands);

  const setInstalledPacksCount = useTabStore((s) => s.setInstalledPacksCount);
  const checkForUpdate = useTabStore((s) => s.checkForUpdate);
  const contextEngineVersion = useTabStore((s) => s.contextEngineVersion);
  const latestContextEngineVersion = useTabStore((s) => s.latestContextEngineVersion);
  const updateAvailable = useTabStore((s) => s.updateAvailable);
  const dismissUpdate = useTabStore((s) => s.dismissUpdate);

  const [categories, setCategories] = useState<TerminalCommandContext[]>([]);
  const [installedCats, setInstalledCats] = useState<Set<string>>(new Set());
  const [installState, setInstallState] = useState<InstallState>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [filePreview, setFilePreview] = useState<FilePreview | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [manifest, installedList] = await Promise.all([
        fetchTerminalCommandsManifest(),
        getInstalledCategories(),
      ]);
      setCategories(manifest.context ?? []);
      setInstalledCats(new Set(installedList.map((c) => c.id)));
      const state: InstallState = {};
      installedList.forEach((c) => {
        state[c.id] = "installed";
      });
      setInstallState(state);
      setInstalledPacksCount(installedList.length);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load command packs");
    } finally {
      setLoading(false);
    }
  }, [setInstalledPacksCount]);

  useEffect(() => {
    loadData();
    checkForUpdate().then(() => {
      const {
        contextEngineVersion: stored,
        latestContextEngineVersion: latest,
        installedPacksCount,
      } = useTabStore.getState();
      if (!stored && latest && installedPacksCount > 0) {
        setStoredContextEngineVersion(latest);
      }
    });
  }, [loadData, checkForUpdate]);

  const handleInstall = useCallback(
    async (cat: TerminalCommandContext) => {
      setInstallState((s) => ({ ...s, [cat.category]: "installing" }));
      try {
        const files = await fetchCommandFiles(cat.files);
        await saveCommandCategory(
          {
            id: cat.category,
            category: cat.category,
            context: cat.context,
            files: cat.files,
          },
          files,
        );
        await syncPacks();
        setInstalledCats((s) => {
          const n = new Set(s).add(cat.category);
          setInstalledPacksCount(n.size);
          return n;
        });
        setInstallState((s) => ({ ...s, [cat.category]: "installed" }));
        if (latestContextEngineVersion && !contextEngineVersion) {
          setStoredContextEngineVersion(latestContextEngineVersion);
        }
      } catch {
        setInstallState((s) => ({ ...s, [cat.category]: "error" }));
      }
    },
    [syncPacks, setInstalledPacksCount, latestContextEngineVersion, contextEngineVersion],
  );

  const handleUninstall = useCallback(
    async (id: string) => {
      await removeCommandCategory(id);
      await syncPacks();
      setInstalledCats((s) => {
        const n = new Set(s);
        n.delete(id);
        setInstalledPacksCount(n.size);
        return n;
      });
      setInstallState((s) => {
        const n = { ...s };
        delete n[id];
        return n;
      });
    },
    [syncPacks, setInstalledPacksCount],
  );

  const toggleExpand = useCallback((id: string) => {
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }, []);

  const handleFileClick = useCallback(async (fileName: string, categoryName: string) => {
    setFilePreview({ fileName, categoryName, data: null, loading: true, error: null });
    try {
      const data = (await fetchJsonFile(buildCmdFileUrl(fileName))) as CmdFileData;
      setFilePreview({ fileName, categoryName, data, loading: false, error: null });
    } catch (e: any) {
      setFilePreview({
        fileName,
        categoryName,
        data: null,
        loading: false,
        error: e?.message ?? "Failed to load",
      });
    }
  }, []);

  const handleDownloadToCommands = useCallback(
    (data: CmdFileData) => {
      const parentName = data.name;
      const cmds: { name: string; command: string }[] = [];

      if (data.globalOptions) {
        for (const opt of data.globalOptions) {
          cmds.push({ name: opt.description, command: `${parentName} ${opt.name}` });
        }
      }
      if (data.subcommands) {
        for (const sub of data.subcommands) {
          cmds.push({ name: sub.description, command: `${parentName} ${sub.name}` });
        }
      }
      for (const cmd of cmds) {
        addToAllCommands(cmd);
      }
    },
    [addToAllCommands],
  );

  const filtered = search
    ? categories.filter(
        (c) =>
          c.category.toLowerCase().includes(search.toLowerCase()) ||
          (c.context ?? []).some((ctx) => ctx.toLowerCase().includes(search.toLowerCase())),
      )
    : categories;

  const installedList = filtered.filter((c) => installedCats.has(c.category));
  const availableList = filtered.filter((c) => !installedCats.has(c.category));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40 bg-[#0b0c10]">
        <Loader2 className="w-5 h-5 animate-spin text-sky-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-[#0b0c10] h-full">
        <SaasDrawerEmptyState
          title="Could not load command packs"
          description={error}
          action={
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/15 px-3 py-1.5 text-xs text-sky-300 hover:bg-sky-500/25"
            >
              <RefreshCw className="w-3 h-3" /> Retry
            </button>
          }
        />
      </div>
    );
  }

  if (filePreview) {
    return (
      <FilePreviewPanel
        preview={filePreview}
        onBack={() => setFilePreview(null)}
        onDownload={handleDownloadToCommands}
      />
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[var(--drawer-bg,#0b0c10)] text-[var(--drawer-fg,#f4f4f5)]">
      <SaasDrawerHeader
        icon={<Package className="h-3.5 w-3.5" style={{ color: "var(--drawer-cyan, #38bdf8)" }} />}
        title="Command Packs"
        subtitle="Ghost-text CLI completions"
        badge={
          contextEngineVersion ? (
            <span className="rounded-md border border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.04))] px-1.5 py-px font-mono text-[10px] text-[var(--drawer-muted,#a1a1aa)]">
              v{contextEngineVersion}
            </span>
          ) : undefined
        }
        actions={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={async () => {
                await clearAllCommandData();
                await syncPacks();
                setInstalledCats(new Set());
                setInstallState({});
                setInstalledPacksCount(0);
              }}
              className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
              title="Purge all installed packs"
            >
              <Eraser className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={loadData}
              className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors"
              title="Refresh packs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        }
      />

      {updateAvailable && latestContextEngineVersion && (
        <div className="mx-3.5 mt-2.5 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-zinc-200">
          <Package className="w-3.5 h-3.5 shrink-0 text-amber-400" />
          <span>
            Update available:{" "}
            <strong className="text-amber-300">v{latestContextEngineVersion}</strong>
          </span>
          <button
            type="button"
            onClick={dismissUpdate}
            className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}

      <SaasDrawerSearch
        value={search}
        onChange={setSearch}
        placeholder="Search command packs..."
      />

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 themed-scrollbar">
        {installedList.length > 0 && (
          <SaasDrawerSection title="Installed" count={installedList.length}>
            {installedList.map((cat) => (
              <CategoryCard
                key={cat.category}
                cat={cat}
                state={installState[cat.category]}
                isExpanded={expanded.has(cat.category)}
                onToggleExpand={() => toggleExpand(cat.category)}
                onInstall={() => handleInstall(cat)}
                onUninstall={() => handleUninstall(cat.category)}
                onFileClick={(f) => handleFileClick(f, cat.category)}
              />
            ))}
          </SaasDrawerSection>
        )}

        {availableList.length > 0 && (
          <SaasDrawerSection title="Available" count={availableList.length}>
            {availableList.map((cat) => (
              <CategoryCard
                key={cat.category}
                cat={cat}
                state={installState[cat.category]}
                isExpanded={expanded.has(cat.category)}
                onToggleExpand={() => toggleExpand(cat.category)}
                onInstall={() => handleInstall(cat)}
                onUninstall={() => handleUninstall(cat.category)}
                onFileClick={(f) => handleFileClick(f, cat.category)}
              />
            ))}
          </SaasDrawerSection>
        )}

        {filtered.length === 0 && (
          <SaasDrawerEmptyState
            icon={<Package className="h-4 w-4" />}
            title="No command packs found"
            description="Try a different keyword or clear your search filter."
          />
        )}
      </div>
    </div>
  );
});

export default CommandPacks;
