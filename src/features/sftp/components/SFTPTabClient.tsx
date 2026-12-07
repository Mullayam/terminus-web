/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useCallback, useState } from 'react';
import { FilePane } from './FilePane';
import { SocketEventConstants } from '@/lib/sockets/event-constants';
import SSHConnectionForm from '@/features/hosts/HostConnectionForm';
import { useForm } from 'react-hook-form';
import { DEFAULT_FORM_VALUES, formSchema, FormValues } from '@/features/hosts/connectionSchema';
import { zodResolver } from '@hookform/resolvers/zod';
import { idb } from '@/lib/idb';
import { ShowProgressBar } from './DownloadProgress';
import { HostsObject } from '@/types/host';
import type { DownloadProgressType } from '@/types/sftp';
export type { DownloadProgressType };
import { Button } from '@/components/ui/button';
import { HostCard } from '@/features/hosts/HostCard';
import { Loader2, X } from 'lucide-react';
import { useSFTPStore } from '@/store/sftpStore';
import { SFTPContext } from '../sftp-context';
import { useSftpSocket } from '@/hooks/useSftpSocket';
import { HostImportExport } from '@/features/hosts/HostImportExport';
import { HostEditDialog } from '@/features/hosts/HostEditDialog';

export default function SFTPTabClient({ tabId }: { tabId: string }) {
    const form = useForm({
        resolver: zodResolver(formSchema),
        defaultValues: DEFAULT_FORM_VALUES,
    });

    const { updateSession } = useSFTPStore();
    const session = useSFTPStore((s) => s.sessions[tabId]);

    // Only truly local UI state (not per-tab data)
    const [hosts, setHosts] = useState<HostsObject[]>([]);
    const [hostId, setHostId] = useState<string | null>(null);
    const [editHost, setEditHost] = useState<HostsObject | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState<Record<string, DownloadProgressType>>({});

    // ── Centralised socket lifecycle via hook ────────────────
    const { socket, isReady, connect, listDir } = useSftpSocket(tabId, {
        onDownloadProgress: setDownloadProgress,
    });

    // Helper to patch this tab's session in the store
    const patch = useCallback(
        (p: Partial<typeof session>) => updateSession(tabId, p as any),
        [tabId, updateSession],
    );

    // Load hosts from IDB
    useEffect(() => {
        idb.getAllItems('hosts').then((data) => {
            if (data) setHosts(data as any);
        });
    }, []);

    const refreshHosts = useCallback(() => {
        idb.getAllItems('hosts').then((data) => {
            if (data) setHosts(data as any);
        });
    }, []);

    const handleSetCurrentDir = useCallback(
        (path?: string) => {
            patch({ loading: true });
            const dirPath = path || session?.homeDir || '';
            localStorage.setItem(`sftp_current_dir_${tabId}`, dirPath);
            if (session?.host) {
                localStorage.setItem(`sftp_host_dir_${session.host}`, dirPath);
            }
            listDir(dirPath);
        },
        [tabId, session?.homeDir, session?.host, patch, listDir],
    );

    const handleSetLoading = useCallback(
        (input: boolean) => patch({ loading: input }),
        [patch],
    );

    const handleSubmit = async (data: FormValues) => {
        if (data.saveCredentials) {
            const randomId = Math.random().toString(36).substring(2, 9);
            idb.has('hosts', hostId || '').then((exists) => {
                if (!exists) {
                    idb.addNestedItem('hosts', randomId, { id: randomId, ...data });
                } else {
                    idb.updateItem('hosts', hostId!, data as any);
                }
            });
        }

        // Store credentials in session for potential auto-reconnect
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
            status: 'connecting',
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

    const handleClickOnHostCard = (index: number) => {
        const data = hosts[index];
        if (!data) {
            idb.getAllItems('hosts').then((d) => {
                if (d) setHosts(d as any);
            });
            return;
        }
        setHostId(data.id);
        form.reset(data);
        handleSubmit(data as any);
    };

    // --- Read per-tab state from the store ---
    const isConnected = session?.isConnected ?? false;
    const isSftpConnected = session?.isSftpConnected ?? false;
    const isConnecting = session?.isConnecting ?? false;
    const loading = session?.loading ?? false;
    const isError = session?.isError ?? false;
    const currentDir = session?.currentDir ?? '';
    const remoteFiles = session?.remoteFiles ?? [];
    const sftpTitle = session?.title || session?.host || 'SFTP Host';

    // ── Connected view ──────────────────────────────────────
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

    // ── Connection form / host picker ───────────────────────
    return (
        <div className="w-full h-full relative saas-surface overflow-y-auto">
            {/* Connecting overlay */}
            {isConnecting && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#09090b]/85 backdrop-blur-md">
                    <div className="saas-card rounded-2xl px-8 py-6 text-center max-w-xs w-full mx-4">
                        <Loader2 className="h-8 w-8 text-sky-400 animate-spin mx-auto" />
                        <p className="mt-3 text-sm font-medium text-zinc-100">Connecting to SFTP server…</p>
                        <p className="mt-1 text-xs font-mono text-zinc-400">{session?.host || ''}</p>
                    </div>
                </div>
            )}

            {hosts.length > 0 && !showForm ? (
                <div className="max-w-7xl mx-auto p-6 space-y-5">
                    <div className="flex justify-between items-center border-b border-white/[0.07] pb-4">
                        <div>
                            <h2 className="text-base font-semibold text-zinc-100">Select Host for SFTP</h2>
                            <p className="text-xs text-zinc-500">Pick a saved host or configure a custom SFTP session</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <HostImportExport onImported={refreshHosts} />
                            <Button
                                size="sm"
                                onClick={() => setShowForm(true)}
                                disabled={isConnecting}
                                className="h-8 bg-sky-500 hover:bg-sky-400 text-zinc-950 font-medium text-xs"
                            >
                                New Connection
                            </Button>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {hosts.map((host, index) => (
                            <div key={index} className={isConnecting ? 'pointer-events-none opacity-50' : ''}>
                                <HostCard index={index} info={host} onClick={handleClickOnHostCard} onEdit={() => setEditHost(host)} onDeleted={refreshHosts} />
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <SSHConnectionForm<typeof form> isLoading={loading} form={form} handleSubmit={handleSubmit}>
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
