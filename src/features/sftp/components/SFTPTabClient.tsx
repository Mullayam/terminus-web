/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useState } from "react";
import { FilePane } from "./FilePane";
import { SocketEventConstants } from "@/lib/sockets/event-constants";
import SSHConnectionForm from "@/features/hosts/HostConnectionForm";
import { useForm } from "react-hook-form";
import { DEFAULT_FORM_VALUES, formSchema, FormValues } from "@/features/hosts/connectionSchema";
import { zodResolver } from "@hookform/resolvers/zod";
import { idb } from "@/lib/idb";
import { ShowProgressBar } from "./DownloadProgress";
import { HostsObject } from "@/types/host";
import type { DownloadProgressType } from "@/types/sftp";
export type { DownloadProgressType };
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HostCard } from "@/features/hosts/HostCard";
import { FolderOpen, Loader2, Plus, Search, X } from "lucide-react";
import { useSFTPStore } from "@/store/sftpStore";
import { SFTPContext } from "../sftp-context";
import { useSftpSocket } from "@/hooks/useSftpSocket";
import { HostImportExport } from "@/features/hosts/HostImportExport";
import { HostEditDialog } from "@/features/hosts/HostEditDialog";
import { cn } from "@/lib/utils";

export default function SFTPTabClient({ tabId }: { tabId: string }) {
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: DEFAULT_FORM_VALUES,
  });

  const updateSession = useSFTPStore((s) => s.updateSession);
  const session = useSFTPStore((s) => s.sessions[tabId]);

  const [hosts, setHosts] = useState<HostsObject[]>([]);
  const [hostId, setHostId] = useState<string | null>(null);
  const [editHost, setEditHost] = useState<HostsObject | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [authFilter, setAuthFilter] = useState<"all" | "privateKey" | "password">("all");
  const [downloadProgress, setDownloadProgress] = useState<Record<string, DownloadProgressType>>(
    {},
  );

  const { socket, connect, listDir } = useSftpSocket(tabId, {
    onDownloadProgress: setDownloadProgress,
  });

  const patch = useCallback(
    (p: Partial<typeof session>) => updateSession(tabId, p as any),
    [tabId, updateSession],
  );

  useEffect(() => {
    idb.getAllItems("hosts").then((data) => {
      if (data) setHosts(data as any);
    });
  }, []);

  const refreshHosts = useCallback(() => {
    idb.getAllItems("hosts").then((data) => {
      if (data) setHosts(data as any);
    });
  }, []);

  const handleSetCurrentDir = useCallback(
    (path?: string) => {
      patch({ loading: true });
      const dirPath = path || session?.homeDir || "";
      localStorage.setItem(`sftp_current_dir_${tabId}`, dirPath);
      if (session?.host) {
        localStorage.setItem(`sftp_host_dir_${session.host}`, dirPath);
      }
      listDir(dirPath);
    },
    [tabId, session?.homeDir, session?.host, patch, listDir],
  );

  const handleSetLoading = useCallback((input: boolean) => patch({ loading: input }), [patch]);

  const handleSubmit = async (data: FormValues) => {
    if (data.saveCredentials) {
      const randomId = Math.random().toString(36).substring(2, 9);
      idb.has("hosts", hostId || "").then((exists) => {
        if (!exists) {
          idb.addNestedItem("hosts", randomId, { id: randomId, ...data });
        } else {
          idb.updateItem("hosts", hostId!, data as any);
        }
      });
    }

    updateSession(tabId, {
      password: data.password,
      authMethod: data.authMethod,
      username: data.username,
      host: data.host,
    });
    patch({
      loading: true,
      isConnecting: true,
      isError: false,
      status: "connecting",
      host: data.host,
      username: data.username,
      title: data.host,
      authMethod: data.authMethod,
    });
    connect(JSON.stringify(data));
  };

  const downloadCancel = useCallback(
    (filename: string) => {
      socket?.emit(SocketEventConstants.CANCEL_DOWNLOADING, filename);
      setDownloadProgress({});
    },
    [socket],
  );

  const handleClickOnHostCard = useCallback(
    (index: number) => {
      const data = hosts[index];
      if (!data) {
        idb.getAllItems("hosts").then((d) => {
          if (d) setHosts(d as any);
        });
        return;
      }
      setHostId(data.id);
      form.reset(data);
      handleSubmit(data as any);
    },
    [hosts, form],
  );

  const filteredHosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hosts
      .map((host, index) => ({ host, index }))
      .filter(({ host }) => {
        if (authFilter !== "all") {
          const isKey = host.authMethod === "privateKey";
          if (authFilter === "privateKey" && !isKey) return false;
          if (authFilter === "password" && isKey) return false;
        }
        if (!q) return true;
        return (
          host.host?.toLowerCase().includes(q) ||
          host.username?.toLowerCase().includes(q) ||
          host.localName?.toLowerCase().includes(q)
        );
      });
  }, [hosts, searchQuery, authFilter]);

  const isConnected = session?.isConnected ?? false;
  const isSftpConnected = session?.isSftpConnected ?? false;
  const isConnecting = session?.isConnecting ?? false;
  const loading = session?.loading ?? false;
  const isError = session?.isError ?? false;
  const currentDir = session?.currentDir ?? "";
  const remoteFiles = session?.remoteFiles ?? [];
  const sftpTitle = session?.title || session?.host || "SFTP Host";

  if (isConnected && isSftpConnected && socket) {
    return (
      <SFTPContext.Provider value={{ socket, isConnected: true, tabId }}>
        <div className="flex flex-col h-full">
          <FilePane
            title={sftpTitle}
            files={remoteFiles}
            path={currentDir}
            hasError={isError}
            handleSetCurrentDir={handleSetCurrentDir}
            handleSetLoading={handleSetLoading}
            loading={loading}
          />
          {Object.keys(downloadProgress).length > 0 && (
            <div className="p-2">
              {Object.entries(downloadProgress).map(([key, file]) => (
                <ShowProgressBar
                  key={key}
                  download={file}
                  onCancel={() => downloadCancel(file.name)}
                  index={Object.keys(downloadProgress).indexOf(key)}
                />
              ))}
            </div>
          )}
        </div>
      </SFTPContext.Provider>
    );
  }

  return (
    <div className="w-full h-full relative saas-surface overflow-y-auto scrollbar-green">
      {isConnecting && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#09090b]/85 backdrop-blur-md">
          <div className="saas-card rounded-2xl px-8 py-6 text-center max-w-xs w-full mx-4">
            <Loader2 className="h-8 w-8 text-sky-400 animate-spin mx-auto" />
            <p className="mt-3 text-sm font-medium text-zinc-100">Connecting to SFTP server…</p>
            <p className="mt-1 text-xs font-mono text-zinc-400">{session?.host || ""}</p>
          </div>
        </div>
      )}

      {hosts.length > 0 && !showForm ? (
        <div className="max-w-7xl mx-auto p-6 space-y-5">
          {/* Picker Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/10 text-sky-400 shrink-0">
                <FolderOpen className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-zinc-100">
                    Select Host for SFTP
                  </h2>
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.06] text-zinc-400">
                    {hosts.length}
                  </span>
                </div>
                <p className="text-xs text-zinc-500">
                  Pick a saved host from your vault or mount a custom endpoint
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative w-52">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter hosts…"
                  className="h-8 pl-8 text-xs bg-white/[0.03] border-white/[0.08] focus:border-sky-500/50 text-zinc-200 placeholder:text-zinc-600"
                />
              </div>

              <div className="inline-flex items-center rounded-lg border border-white/[0.07] bg-black/30 p-0.5 text-[11px]">
                {(
                  [
                    { key: "all", label: "All" },
                    { key: "privateKey", label: "Keys" },
                    { key: "password", label: "Passwords" },
                  ] as const
                ).map((item) => (
                  <button
                    type="button"
                    key={item.key}
                    onClick={() => setAuthFilter(item.key)}
                    className={cn(
                      "px-2.5 py-1 rounded-md font-medium transition-colors",
                      authFilter === item.key
                        ? "bg-sky-500/15 text-sky-400"
                        : "text-zinc-400 hover:text-zinc-200",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <HostImportExport onImported={refreshHosts} />
              <Button
                size="sm"
                onClick={() => setShowForm(true)}
                disabled={isConnecting}
                className="h-8 bg-sky-500 hover:bg-sky-400 text-zinc-950 font-semibold text-xs gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Custom Connection
              </Button>
            </div>
          </div>

          {filteredHosts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredHosts.map(({ host, index }) => (
                <div
                  key={host.id || index}
                  className={isConnecting ? "pointer-events-none opacity-50" : ""}
                >
                  <HostCard
                    index={index}
                    info={host}
                    accent="sky"
                    actionLabel="Mount SFTP"
                    onClick={handleClickOnHostCard}
                    onEdit={() => setEditHost(host)}
                    onDeleted={refreshHosts}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="saas-card rounded-2xl py-14 px-6 text-center max-w-md mx-auto">
              <Search className="w-7 h-7 text-zinc-600 mx-auto mb-2.5" />
              <p className="text-sm font-medium text-zinc-200">No hosts match filters</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setAuthFilter("all");
                }}
                className="mt-2 text-xs text-sky-400 hover:underline"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      ) : (
        <SSHConnectionForm<typeof form>
          mode="sftp"
          isLoading={loading}
          form={form}
          handleSubmit={handleSubmit}
        >
          {hosts.length > 0 && (
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-zinc-400"
              onClick={() => setShowForm(false)}
              disabled={isConnecting}
              title="Back to saved hosts"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </SSHConnectionForm>
      )}

      <HostEditDialog host={editHost} onClose={() => setEditHost(null)} onSaved={refreshHosts} />
    </div>
  );
}
