import React, { useRef, useState } from 'react';
import { useStore } from '@/store';
import { io, Socket } from 'socket.io-client';
import { SocketEventConstants } from '@/lib/sockets/event-constants';


import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import SSHConnectionForm from '@/features/hosts/HostConnectionForm';
import { idb } from '@/lib/idb';

import { useSSHStore } from '@/store/sshStore';
import XTerminal from './components/Terminal';
import { FullScreenLoader } from '@/components/common/loader';
import InfoBadge from './components/InfoBadge';
import TerminalLayout from './components/layout/TerminalLayout';
import { FolderOpen, RefreshCcw } from 'lucide-react';
import { useDiagnosticsStore } from '@/store/diagnosticsStore';
import { DiagnosticsStatus } from './ai/diagnostics';
import { useTabStore } from '@/store/rightSidebarTabStore';
import { useIdleReconnect } from '@/hooks/useIdleReconnect';
import { useSessionDisconnect } from '@/hooks/useSessionDisconnect';
import { useSessionTheme } from '@/hooks/useSessionTheme';
import { __config } from '@/lib/config';
import { useTerminalStore } from '@/store/terminalStore';
import { useSidebarState, useSessionView } from '@/store/sidebarStore';
import SshTabFiles from './components/SshTabFiles';
import { connectPayloads } from './lib/connect-payloads';
import { openTerminalFolderInFiles } from './lib/files-link';
import { takePendingConnect, takePendingCwd } from './lib/pending-connects';
import { shQuote } from './panels/widget-utils';
import ServerStatus from '@/components/common/ServerStatus';
import { ReconnectBadge } from './components/ReconnectBadge';
import { useNavigate } from 'react-router-dom';
import { useSFTPStore } from '@/store/sftpStore';



import { formSchema, type FormValues, DEFAULT_FORM_VALUES } from '@/features/hosts/connectionSchema';
export { formSchema, type FormValues, DEFAULT_FORM_VALUES };

interface Props {
    sessionId: string;
}

/** Inline diagnostics counts for the status bar */
function StatusBarDiagnostics({ sessionId }: { sessionId: string }) {
    const diagnosticsEnabled = useTabStore((s) => s.settings.diagnostics);
    const diag = useDiagnosticsStore((s) => s.sessions[sessionId]);
    const clearSession = useDiagnosticsStore((s) => s.clearSession);
    const openDiagChat = useDiagnosticsStore((s) => s.openDiagChat);

    if (!diagnosticsEnabled || !diag) return null;
    if (diag.counts.errors === 0 && diag.counts.warnings === 0) return null;

    return (
        <DiagnosticsStatus
            counts={diag.counts}
            onClickErrors={() => openDiagChat('error')}
            onClickWarnings={() => openDiagChat('warning')}
            onClear={() => clearSession(sessionId)}
        />
    );
}

export default function TerminalTab({ sessionId }: Props) {
    const [isLoading, setIsLoading] = useState(false)
    const [hostId, setHostId] = useState<string | null>(null)
    const startTracking = useIdleReconnect()
    const { disconnect } = useSessionDisconnect()
    const { colors } = useSessionTheme();
    const navigate = useNavigate();
    const { setActiveTabData, activeTabData } = useStore()
    const { addSharedSession, addPermissions, deletePermission, deleteSharedSession } = useTerminalStore()
    const activeItem = useSessionView(sessionId);
    const hasFilesTab = useSidebarState((s) => !!s.filesTabs[sessionId]);
    const setView = useSidebarState((s) => s.setView);

    const { tabs, sessions, addSession, updateStatus, updateSftpStatus, activeTabId, loadSessionTheme, loadSessionFont, splitMode, splitTabId, reconnectSignals } = useSSHStore();
    const activeTabIdRef = useRef(activeTabId);
    activeTabIdRef.current = activeTabId;
    const socketRef = useRef<Socket | null>(null);
    /** True between a reconnect request and its SSH_READY/error reply. */
    const reconnectingRef = useRef(false);
    /** Pending `connect` handler, kept so a superseded attempt can be detached. */
    const pendingStartRef = useRef<(() => void) | null>(null);
    const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // This tab's own Files (SFTP) session, opened on demand from the sidebar / status bar.
    const filesOpen = useSFTPStore((s) => !!s.sessions[sessionId]?.isSftpConnected);

    // Split view: get the split session's socket
    const splitSession = splitMode !== 'none' && splitTabId && splitTabId !== sessionId ? sessions[splitTabId] : null;
    const splitSocket = splitSession?.socket ?? null;

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: DEFAULT_FORM_VALUES
    });


    const handleSubmit = async (data: FormValues) => {
        if (data.saveCredentials) {
            const randomId = Math.random().toString(36).substring(2, 9);
            idb.has("hosts", hostId || "").then((exists) => {
                if (!exists) {
                    idb.addNestedItem("hosts", randomId, {
                        id: randomId,
                        ...data,
                    });
                } else {
                    idb.updateItem("hosts", hostId!, data as any);
                }
            })

        }
        addSession({
            host: data.host,
            username: data.username,
            sessionId: sessionId,
            status: 'connecting',
            socket: socketRef.current,
            sftp_enabled: false
        })

        setActiveTabData(data);
        connectPayloads.set(sessionId, data);
        socketRef.current?.emit(SocketEventConstants.SSH_START_SESSION, JSON.stringify(data));
        setIsLoading(true);
        hostId && setHostId(null)

    }

    React.useEffect(() => {
        const session = sessions[sessionId]

        // Load persisted theme from IndexedDB for this session
        loadSessionTheme(sessionId);
        // Load persisted font settings from localStorage for this session
        loadSessionFont(sessionId);

        let socket = null
        if (session && session?.socket) {
            socket = session.socket
            socketRef.current = session.socket
        } else {
            socket = io(__config.API_URL, {
                query: { sessionId },
                autoConnect: true,
                forceNew: true,      // each SSH tab gets its own transport
                multiplex: false,
            });
            socketRef.current = socket;
            if (session) {
                session.socket = socket;
            }
        }

        const handleSSHReady = (data: string) => {
            console.log("Ready")
            reconnectingRef.current = false;
            if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
            updateStatus(sessionId, 'connected', data)
            setIsLoading(false);
            // Restored from a workspace: go back to the saved folder.
            const cwd = takePendingCwd(sessionId);
            if (cwd) setTimeout(() => socket.emit(SocketEventConstants.SSH_EMIT_INPUT, ` cd ${shQuote(cwd)}\r`), 400);
        };

        const handleSSHError = (data: string) => {
            reconnectingRef.current = false;
            if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
            updateStatus(sessionId, 'error', data)
            setIsLoading(false);
        };
        const handleSFTPStatus = (data: string) => {
            updateSftpStatus(sessionId, true)
        }
        const handleCLoseSession = () => disconnect(sessionId, activeTabIdRef.current ?? sessionId)


        const storeHandshakeLogs = (data: string) => {
            //  console.log(data)   
        }
        const handleDeleteSession = (socketId: string) => {
            const tabKey = activeTabIdRef.current ?? sessionId;
            deletePermission(tabKey, socketId)
            deleteSharedSession(tabKey, socketId)
        }
        const handleAddSession = ({ socketId, socketIds }: { socketId: string, socketIds: string[] }) => {
            const tabKey = activeTabIdRef.current ?? sessionId;
            addSharedSession(tabKey, socketIds)
            addPermissions(tabKey, socketId, '400')
        }
        const handleCollabUserJoined = (data: { socketId: string; userCount: number; ip?: string }) => {
            const tabKey = activeTabIdRef.current ?? sessionId;
            const current = useTerminalStore.getState().sessionInfo.shared_sessions[tabKey];
            const existing = current?.socketIds ?? [];
            if (!existing.includes(data.socketId)) {
                addSharedSession(tabKey, [...existing, data.socketId])
            }
            addPermissions(tabKey, data.socketId, '400')
        }
        const handleCollabUserLeft = (data: { socketId: string; userCount: number }) => {
            const tabKey = activeTabIdRef.current ?? sessionId;
            deleteSharedSession(tabKey, data.socketId)
        }
        socket.on(SocketEventConstants.session_info, handleAddSession)
        socket.on(SocketEventConstants.COLLAB_USER_JOINED, handleCollabUserJoined)
        socket.on(SocketEventConstants.COLLAB_USER_LEFT, handleCollabUserLeft)
        socket.on(SocketEventConstants.SSH_DISCONNECTED, handleDeleteSession);
        socket.on(SocketEventConstants.SSH_EMIT_LOGS, storeHandshakeLogs);
        socket.on(SocketEventConstants.SSH_READY, handleSSHReady);
        socket.on(SocketEventConstants.SFTP_READY, handleSFTPStatus);
        socket.on(SocketEventConstants.SSH_EMIT_ERROR, handleSSHError);
        socket.on('connect', () => console.log('Connected', socket.id));
        socket.on('disconnect', () => {
            // Keep the tab; surface a reconnect entry point instead of navigating away.
            updateStatus(sessionId, 'disconnected');
            setIsLoading(false);
        });
        socket.on('connect_error', (error) => console.error('Error:', error));



        return () => {
            socket.off(SocketEventConstants.SSH_DISCONNECTED, handleDeleteSession);
            socket.off(SocketEventConstants.SSH_EMIT_LOGS, storeHandshakeLogs);
            socket.off(SocketEventConstants.SSH_READY, handleSSHReady);
            socket.off(SocketEventConstants.SFTP_READY, handleSFTPStatus);
            socket.off(SocketEventConstants.SSH_EMIT_ERROR, handleSSHError);
            socket.off(SocketEventConstants.session_info, handleAddSession);
            socket.off(SocketEventConstants.COLLAB_USER_JOINED, handleCollabUserJoined);
            socket.off(SocketEventConstants.COLLAB_USER_LEFT, handleCollabUserLeft);
            socket.off("connect");
            socket.off("connect_error");
            socket.off("disconnect");
        }


    }, [sessionId]);

    // Refit xterm when switching back from SFTP/Widgets in the same tab
    React.useEffect(() => {
        if (activeItem === 'Terminal') {
            const raf = requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
            return () => cancelAnimationFrame(raf);
        }
    }, [activeItem]);

    // Opened by "restore workspace": connect right away, or pre-fill the form
    // when there's no saved login for the host. Runs after the socket effect.
    React.useEffect(() => {
        const pending = takePendingConnect(sessionId);
        if (!pending) return;
        if (pending.creds) void handleSubmit(pending.creds);
        else if (pending.prefill) form.reset({ ...DEFAULT_FORM_VALUES, ...pending.prefill });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sessionId]);

    /**
     * Fresh-shell reconnect: reuse the existing socket (reconnecting the
     * transport if needed) and re-run the SSH handshake with the cached
     * credentials. Falls back to SSH_RESUME when no credentials are cached
     * (e.g. after a page reload).
     */
    const doReconnect = React.useCallback(() => {
        const socket = socketRef.current;
        if (!socket) return;
        // Each call queues a session start. Without this guard a second shell
        // gets attached to the same socket and every keystroke echoes twice.
        if (reconnectingRef.current) return;
        reconnectingRef.current = true;

        const creds = connectPayloads.get(sessionId);
        updateStatus(sessionId, 'connecting');
        setIsLoading(true);
        // Signals the terminal to keep scrollback and show the restored banner.
        useTerminalStore.getState().markReconnected(sessionId);

        const emitStart = () => {
            pendingStartRef.current = null;
            if (creds) {
                socket.emit(SocketEventConstants.SSH_START_SESSION, JSON.stringify(creds));
            } else {
                socket.emit(SocketEventConstants.SSH_RESUME, sessionId);
            }
        };

        // Drop a handler left over from an earlier attempt that never connected.
        if (pendingStartRef.current) socket.off('connect', pendingStartRef.current);
        pendingStartRef.current = null;

        if (socket.connected) {
            emitStart();
        } else {
            pendingStartRef.current = emitStart;
            socket.once('connect', emitStart);
            socket.connect();
        }

        // Release the guard if the handshake never reports back.
        if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = setTimeout(() => { reconnectingRef.current = false; }, 20000);
    }, [sessionId, updateStatus]);

    // Latest doReconnect for closures bound once (idle tracker).
    const doReconnectRef = useRef(doReconnect);
    doReconnectRef.current = doReconnect;

    // Reconnect on demand: the topbar bumps this per-session signal.
    const reconnectSignal = reconnectSignals[sessionId] ?? 0;
    const lastReconnectRef = useRef(reconnectSignal);
    React.useEffect(() => {
        if (reconnectSignal !== lastReconnectRef.current) {
            lastReconnectRef.current = reconnectSignal;
            doReconnect();
        }
    }, [reconnectSignal, doReconnect]);

    // Idle-reconnect: if the socket dropped while idle, re-establish on the
    // next return to activity.
    React.useEffect(() => {
        const stop = startTracking(() => {
            if (!socketRef.current?.connected) doReconnectRef.current();
        });
        return stop;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    React.useEffect(() => {

        if (activeTabData !== null) {
            form.reset(activeTabData);
            setHostId(activeTabData.id)
            setActiveTabData(null);
            return
        }

    }, [])

    return (
        <div className="flex flex-col h-full overflow-hidden">
            {isLoading && <FullScreenLoader text={sessions[sessionId]?.host || 'starting session'} />}
            {sessions[sessionId]?.status === 'connected' && socketRef.current ?
                <>
                    <div className="relative flex-1 min-h-0 overflow-hidden">
                        <ReconnectBadge sessionId={sessionId} />
                        <TerminalLayout>
                            <div style={{ display: activeItem === 'Terminal' ? 'contents' : 'none' }}>
                                {splitMode !== 'none' && splitSocket ? (
                                    <div className={`flex ${splitMode === 'horizontal' ? 'flex-col' : 'flex-row'} w-full h-full`}>
                                        <div className="flex-1 min-w-0 min-h-0 overflow-hidden">
                                            <XTerminal sessionId={sessionId} socket={socketRef.current} />
                                        </div>
                                        <div className={`${splitMode === 'horizontal' ? 'h-[2px]' : 'w-[2px]'} shrink-0`} style={{ backgroundColor: `${colors.foreground}30` }} />
                                        <div className="flex-1 min-w-0 min-h-0 overflow-hidden">
                                            <XTerminal key={`split-${splitTabId}`} sessionId={splitTabId!} socket={splitSocket} />
                                        </div>
                                    </div>
                                ) : (
                                    <XTerminal sessionId={sessionId} socket={socketRef.current} />
                                )}
                            </div>
                            {(hasFilesTab || activeItem === 'SFTP') && (
                                <div className="w-full h-full min-w-0 min-h-0" style={{ display: activeItem === 'SFTP' ? 'block' : 'none' }}>
                                    <SshTabFiles sessionId={sessionId} />
                                </div>
                            )}
                        </TerminalLayout>
                    </div>
                    {tabs.length !== 0 && sessions[sessionId] && (
                        <>
                            <div className="flex justify-between items-center flex-wrap px-3.5 py-1 border-t text-[11px] shrink-0 gap-2" style={{ backgroundColor: `${colors.background}ee`, color: colors.foreground, borderColor: `${colors.foreground}18` }}>

                                <div className="flex flex-row items-center gap-3 font-mono">
                                    <span className="opacity-80">Host: <a href={`http://${sessions[sessionId].host}`}
                                        target="_blank" rel="noopener noreferrer" className="hover:underline font-semibold" >
                                        {sessions[sessionId].host}</a></span>
                                    <span className="opacity-40">·</span>
                                    <span className="opacity-80">User: <span className="font-semibold">{sessions[sessionId].username}</span></span>
                                    <span className="opacity-40">·</span>
                                    <span className="opacity-80">SFTP: <span className={filesOpen ? 'text-sky-400 font-medium' : 'opacity-70'}>{filesOpen ? 'Open' : 'Closed'}</span></span>
                                    <StatusBarDiagnostics sessionId={sessionId} />
                                </div>
                                <div className="flex flex-row items-center gap-3 font-mono">
                                    <div className="flex items-center gap-1.5 opacity-80">
                                        <span>Socket:</span>
                                        {socketRef.current?.connected ? <span
                                            className="size-2 inline-block rounded-full bg-emerald-400"
                                        /> : <span
                                            className="size-2 inline-block rounded-full bg-rose-400"
                                        />}
                                    </div>
                                    <button
                                        type="button"
                                        title="Copy session UUID"
                                        className="cursor-pointer rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[10px] opacity-80 hover:opacity-100 transition-opacity"
                                        onClick={() => window.navigator.clipboard.writeText(sessionId)}
                                    >
                                        {sessionId.slice(0, 8)}…
                                    </button>
                                </div>
                                <div className="flex items-center gap-2">
                                    {!socketRef.current?.connected && <RefreshCcw className='w-3.5 h-3.5 animate-spin text-amber-400' />}
                                    <ServerStatus isConnected={socketRef.current?.connected} />

                                    <div className="flex items-center gap-0.5 rounded-md border border-white/[0.08] bg-white/[0.03] p-0.5 ml-1">
                                        {activeItem === 'Terminal' && (
                                            <button
                                                onClick={() => void openTerminalFolderInFiles(sessionId)}
                                                title="Open the terminal's current folder in Files"
                                                className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors opacity-70 hover:opacity-100"
                                                style={{ color: colors.foreground }}
                                            >
                                                <FolderOpen className="w-3 h-3" /> Folder
                                            </button>
                                        )}
                                        {(['Terminal', 'SFTP'] as const).map((v) => (
                                            <button
                                                key={v}
                                                onClick={() => setView(sessionId, v)}
                                                title={v === 'SFTP' ? "Browse this host's files in this tab" : 'Back to the terminal'}
                                                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${activeItem === v ? '' : 'opacity-60 hover:opacity-100'}`}
                                                style={{ background: activeItem === v ? colors.foreground + '22' : undefined, color: colors.foreground }}
                                            >
                                                {v === 'Terminal' ? 'SSH' : 'SFTP'}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                            </div>
                        </>
                    )
                    }
                </>
                : (
                    <div className='flex items-center justify-center relative h-full overflow-hidden'>
                        <SSHConnectionForm<typeof form> form={form} handleSubmit={handleSubmit} isLoading={false} />
                        {/* SSH / SFTP toggle — bottom bar */}
                        <div className="absolute bottom-0 inset-x-0 flex justify-end items-center flex-wrap px-4 py-1 border-t text-[11px] shrink-0 border-white/[0.07] bg-[#09090b]/95 text-zinc-400 z-10">
                            <div className="flex items-center gap-0.5 rounded-md border border-white/[0.07] bg-white/[0.02] p-0.5">
                                <button className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/15 text-emerald-400">
                                    SSH
                                </button>
                                <button
                                    onClick={() => navigate('/ssh/sftp')}
                                    className="px-2 py-0.5 rounded text-[11px] font-medium transition-colors text-zinc-400 hover:text-zinc-200"
                                >
                                    SFTP
                                </button>
                            </div>
                        </div>
                    </div>
                )}
        </div>
    );
}
