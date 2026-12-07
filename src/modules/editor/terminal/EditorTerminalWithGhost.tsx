/**
 * @module editor/terminal/EditorTerminalWithGhost
 *
 * Full-featured Xterm terminal for the editor terminal panel with:
 *   - Ghost-text inline completion (Tab / ArrowRight to accept), ranked by fuzzy match + recency/frequency
 *   - Interactive keyboard-navigable Suggestion Popup (Ctrl+Space)
 *   - Draggable Context-Engine & built-in Argument / Flag Hint Bar (ArgHintBar)
 *   - In-terminal Find bar powered by @xterm/addon-search (Ctrl+F)
 *   - Quick Command & History Palette (Alt+K) to filter, insert, or run commands
 *   - Copy-on-select clipboard feedback + right-click copy/paste
 *   - StrictMode-safe FitAddon & deferred disposal
 *
 * Re-uses the same Socket.IO connection protocol as XtermTerminal.
 */
import {
    useEffect,
    useRef,
    useCallback,
    useState,
    useMemo,
    memo,
    forwardRef,
    useImperativeHandle,
} from "react";
import { Terminal, type ITheme } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { SearchAddon } from "@xterm/addon-search";
import { io, type Socket } from "socket.io-client";
import "@xterm/xterm/css/xterm.css";
import {
    Search,
    ChevronUp,
    ChevronDown,
    X,
    CornerDownLeft,
    Play,
    Terminal as TerminalIcon,
    Sparkles,
    History,
    Check,
} from "lucide-react";
import type { TerminalEvents } from "./XtermTerminal";
import { getAllCommandData } from "@/lib/context-engine/contextEngineStorage";
import { rankSuggestions, type UsageMap } from "@/features/ssh/ai/fuzzyRank";
import { BUILTIN_COMMAND_INDEX } from "@/features/ssh/ai/builtinCommands";
import ArgHintBar, { type CommandIndex, type ArgCommandInfo } from "@/features/ssh/ai/arg-hint-bar";

/* ── Types & Defaults ──────────────────────────────────────── */

export type TerminalStatus = "connecting" | "ready" | "error";

export interface EditorTerminalHandle {
    focus: () => void;
    clear: () => void;
    toggleSearch: () => void;
    toggleSuggestions: () => void;
    togglePalette: () => void;
    insertCommand: (cmd: string, run?: boolean) => void;
    reconnect: () => void;
}

export interface EditorTerminalWithGhostProps {
    socketUrl: string;
    sessionId: string;
    cwd: string;
    events?: TerminalEvents;
    visible?: boolean;
    fontSize?: number;
    fontFamily?: string;
    theme?: ITheme;
    onStatusChange?: (status: TerminalStatus) => void;
}

const DEFAULT_EVENTS = {
    input: "@@SSH_EMIT_INPUT",
    data: "@@SSH_EMIT_DATA",
    resize: "@@SSH_EMIT_RESIZE",
    ready: "@@SSH_READY",
};

const DEFAULT_THEME: ITheme = {
    background: "#090a0d",
    foreground: "#e4e4e7",
    cursor: "#34d399",
    cursorAccent: "#090a0d",
    selectionBackground: "#3f3f4688",
    black: "#27272a",
    red: "#fb7185",
    green: "#34d399",
    yellow: "#fbbf24",
    blue: "#60a5fa",
    magenta: "#c084fc",
    cyan: "#22d3ee",
    white: "#e4e4e7",
    brightBlack: "#52525b",
    brightRed: "#fda4af",
    brightGreen: "#6ee7b7",
    brightYellow: "#fcd34d",
    brightBlue: "#93c5fd",
    brightMagenta: "#d8b4fe",
    brightCyan: "#67e8f9",
    brightWhite: "#fafafa",
};

const HISTORY_KEY = "terminus-editor-terminal-history";
const USAGE_KEY = "terminus-editor-terminal-usage";

const QUICK_STARTERS: string[] = [
    "ls -la",
    "pwd",
    "git status",
    "git log --oneline -15",
    "git diff --stat",
    "docker ps -a",
    "docker compose ps",
    "df -h",
    "du -sh *",
    "free -h",
    "ps aux",
    "ss -tulpn",
    "tail -n 50 ",
    "grep -rn ",
    "find . -maxdepth 3 -name ",
    "systemctl status ",
];

/* ── Helpers ───────────────────────────────────────────────── */

function safeFit(fitAddon: FitAddon | null, container: HTMLElement | null): boolean {
    if (!fitAddon || !container) return false;
    if (container.clientWidth <= 0 || container.clientHeight <= 0) return false;
    try {
        fitAddon.fit();
        return true;
    } catch {
        return false;
    }
}

function loadUsageMap(): UsageMap {
    try {
        const raw = localStorage.getItem(USAGE_KEY);
        return raw ? (JSON.parse(raw) as UsageMap) : {};
    } catch {
        return {};
    }
}

function recordUsage(cmd: string, prev: UsageMap): UsageMap {
    const existing = prev[cmd];
    const next: UsageMap = {
        ...prev,
        [cmd]: { count: (existing?.count ?? 0) + 1, last: Date.now() },
    };
    try {
        // Keep top 400 entries so localStorage stays lean
        const entries = Object.entries(next)
            .sort((a, b) => b[1].last - a[1].last)
            .slice(0, 400);
        const trimmed = Object.fromEntries(entries);
        localStorage.setItem(USAGE_KEY, JSON.stringify(trimmed));
        return trimmed;
    } catch {
        return next;
    }
}

function mergePackIntoCommandIndex(
    base: CommandIndex,
    rawData: unknown,
): { index: CommandIndex; strings: string[] } {
    const strings: string[] = [];
    const data = rawData as Record<string, any> | any[];
    if (!data) return { index: base, strings };

    if (!Array.isArray(data) && typeof data === "object" && typeof data.name === "string") {
        const name = data.name.trim();
        if (name) {
            strings.push(name);
            const existing = base[name] ?? { name, options: [], subcommands: {} };
            const optSet = new Set<string>(existing.options);
            const subs: Record<string, { options: string[] }> = { ...existing.subcommands };

            if (Array.isArray(data.options)) {
                for (const opt of data.options) {
                    const flag = typeof opt === "string" ? opt : opt?.name;
                    if (flag) {
                        optSet.add(flag);
                        strings.push(`${name} ${flag}`);
                    }
                }
            }

            if (Array.isArray(data.subcommands)) {
                for (const sub of data.subcommands) {
                    const subName = typeof sub === "string" ? sub : sub?.name;
                    if (!subName) continue;
                    strings.push(`${name} ${subName}`);
                    const subOpts = new Set<string>(subs[subName]?.options ?? []);
                    if (Array.isArray(sub?.options)) {
                        for (const opt of sub.options) {
                            const flag = typeof opt === "string" ? opt : opt?.name;
                            if (flag) {
                                subOpts.add(flag);
                                strings.push(`${name} ${subName} ${flag}`);
                            }
                        }
                    }
                    if (Array.isArray(sub?.examples)) {
                        for (const ex of sub.examples) {
                            if (typeof ex === "string") strings.push(ex);
                        }
                    }
                    subs[subName] = { options: Array.from(subOpts) };
                }
            }

            const entry: ArgCommandInfo = {
                name,
                options: Array.from(optSet),
                subcommands: subs,
            };
            base[name] = entry;
        }
    } else if (Array.isArray(data)) {
        for (const item of data) {
            if (typeof item === "string") strings.push(item);
            else if (item?.command) strings.push(item.command);
            else if (item?.name) strings.push(item.name);
        }
    }

    return { index: base, strings };
}

function getCursorPixelPos(term: Terminal) {
    const core = (term as any)._core;
    const dims = core?._renderService?.dimensions;
    if (!dims) return null;
    const screen = term.element?.querySelector(".xterm-screen") as HTMLElement | null;
    const offsetX = screen?.offsetLeft ?? 0;
    const offsetY = screen?.offsetTop ?? 0;
    const buf = term.buffer.active;
    return {
        x: buf.cursorX * dims.css.cell.width + offsetX,
        y: buf.cursorY * dims.css.cell.height + offsetY,
        cellHeight: dims.css.cell.height,
    };
}

function applyGhostLayout(el: HTMLElement, term: Terminal): boolean {
    const core = (term as any)._core;
    const dims = core?._renderService?.dimensions;
    if (!dims) return false;
    const screen = term.element?.querySelector(".xterm-screen") as HTMLElement | null;
    const offsetX = screen?.offsetLeft ?? 0;
    const offsetY = screen?.offsetTop ?? 0;
    const cellWidth = dims.css.cell.width;
    const cellHeight = dims.css.cell.height;
    const buf = term.buffer.active;
    el.style.transform = `translate3d(${offsetX}px,${buf.cursorY * cellHeight + offsetY}px,0)`;
    el.style.textIndent = `${buf.cursorX * cellWidth}px`;
    el.style.width = `${term.cols * cellWidth}px`;
    el.style.lineHeight = `${cellHeight}px`;
    return true;
}

/* ── Component ─────────────────────────────────────────────── */

export const EditorTerminalWithGhost = memo(
    forwardRef<EditorTerminalHandle, EditorTerminalWithGhostProps>(function EditorTerminalWithGhost(
        props,
        ref,
    ) {
        const {
            socketUrl,
            sessionId,
            cwd,
            events: userEvents,
            visible = true,
            fontSize = 14,
            fontFamily = "'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Consolas', monospace",
            theme: themeProp,
            onStatusChange,
        } = props;

        const containerRef = useRef<HTMLDivElement>(null);
        const termRef = useRef<Terminal | null>(null);
        const fitAddonRef = useRef<FitAddon | null>(null);
        const searchAddonRef = useRef<SearchAddon | null>(null);
        const socketRef = useRef<Socket | null>(null);
        const ghostRef = useRef<HTMLSpanElement>(null);
        const searchInputRef = useRef<HTMLInputElement>(null);
        const paletteInputRef = useRef<HTMLInputElement>(null);
        const onStatusChangeRef = useRef(onStatusChange);
        onStatusChangeRef.current = onStatusChange;

        /* ── Command intelligence state ─────────────────────── */
        const [commandBuffer, setCommandBuffer] = useState("");
        const [historyList, setHistoryList] = useState<string[]>([]);
        const [packSuggestions, setPackSuggestions] = useState<string[]>(QUICK_STARTERS);
        const [commandIndex, setCommandIndex] = useState<CommandIndex>(() => ({
            ...BUILTIN_COMMAND_INDEX,
        }));
        const [usageMap, setUsageMap] = useState<UsageMap>(() => loadUsageMap());
        const commandBufferRef = useRef("");

        /* ── Suggestion popup state ─────────────────────────── */
        const [showSuggestionBox, setShowSuggestionBox] = useState(false);
        const [selectedSugIdx, setSelectedSugIdx] = useState(0);
        const [suggestionPos, setSuggestionPos] = useState({ top: 8, left: 8 });
        const showSuggestionBoxRef = useRef(false);
        showSuggestionBoxRef.current = showSuggestionBox;

        /* ── Search bar state ───────────────────────────────── */
        const [showSearch, setShowSearch] = useState(false);
        const [searchQuery, setSearchQuery] = useState("");
        const [searchCase, setSearchCase] = useState(false);
        const [searchRegex, setSearchRegex] = useState(false);

        /* ── Quick palette (Alt+K) ──────────────────────────── */
        const [showPalette, setShowPalette] = useState(false);
        const [paletteQuery, setPaletteQuery] = useState("");
        const [paletteIdx, setPaletteIdx] = useState(0);

        /* ── Clipboard toast ────────────────────────────────── */
        const [copiedToast, setCopiedToast] = useState(false);

        const events = useMemo(() => ({ ...DEFAULT_EVENTS, ...userEvents }), [userEvents]);
        const eventsRef = useRef(events);
        eventsRef.current = events;

        const historySet = useMemo(() => new Set(historyList), [historyList]);

        const allSuggestions = useMemo(
            () => Array.from(new Set([...historyList, ...packSuggestions])),
            [historyList, packSuggestions],
        );

        /* ── Load history & Context Engine command packs ──────── */
        useEffect(() => {
            let active = true;
            const load = async () => {
                const hist: string[] = [];
                try {
                    const saved = localStorage.getItem(HISTORY_KEY);
                    if (saved) hist.push(...JSON.parse(saved));
                } catch {
                    /* ignore */
                }

                const packStrings: string[] = [...QUICK_STARTERS];
                const mergedIndex: CommandIndex = { ...BUILTIN_COMMAND_INDEX };

                try {
                    const cmdData = await getAllCommandData();
                    for (const item of cmdData) {
                        const res = mergePackIntoCommandIndex(mergedIndex, item.data);
                        packStrings.push(...res.strings);
                    }
                } catch {
                    /* ignore */
                }

                if (!active) return;
                setHistoryList(Array.from(new Set(hist)));
                setPackSuggestions(Array.from(new Set(packStrings)));
                setCommandIndex(mergedIndex);
            };
            load();
            return () => {
                active = false;
            };
        }, []);

        /* ── Ranked suggestions & prefix ghost text ───────────── */
        const rankedMatches = useMemo(() => {
            if (!commandBuffer.trim()) {
                return rankSuggestions("", allSuggestions, usageMap, historySet).slice(0, 20);
            }
            return rankSuggestions(commandBuffer, allSuggestions, usageMap, historySet).slice(0, 20);
        }, [commandBuffer, allSuggestions, usageMap, historySet]);

        const rankedMatchesRef = useRef(rankedMatches);
        rankedMatchesRef.current = rankedMatches;

        const selectedSugIdxRef = useRef(selectedSugIdx);
        selectedSugIdxRef.current = selectedSugIdx;

        useEffect(() => {
            setSelectedSugIdx(0);
        }, [commandBuffer, showSuggestionBox]);

        const ghostCompletion = useMemo(() => {
            const buf = commandBuffer;
            if (!buf.trim()) return null;
            const lower = buf.toLowerCase();
            // Pick best fuzzy/usage-ranked candidate that cleanly extends current prefix
            const prefixMatch = rankedMatches.find(
                (s) => s.toLowerCase().startsWith(lower) && s.length > buf.length,
            );
            if (!prefixMatch) return null;
            return { full: prefixMatch, ghost: prefixMatch.slice(buf.length) };
        }, [commandBuffer, rankedMatches]);

        const ghostCompletionRef = useRef(ghostCompletion);
        ghostCompletionRef.current = ghostCompletion;

        /* ── Helpers to mutate live prompt buffer + socket ────── */
        const commitHistoryAndUsage = useCallback((rawCmd: string) => {
            const cmd = rawCmd.trim();
            if (!cmd) return;
            setHistoryList((prev) => {
                const updated = Array.from(new Set([cmd, ...prev])).slice(0, 500);
                try {
                    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
                } catch {
                    /* ignore */
                }
                return updated;
            });
            setUsageMap((prev) => recordUsage(cmd, prev));
        }, []);

        const replaceBufferWithCommand = useCallback((cmd: string, run = false) => {
            const socket = socketRef.current;
            if (!socket) return;
            const currentLen = commandBufferRef.current.length;
            if (currentLen > 0) {
                socket.emit(eventsRef.current.input, "\x7f".repeat(currentLen));
            }
            socket.emit(eventsRef.current.input, cmd);
            if (run) {
                socket.emit(eventsRef.current.input, "\r");
                commitHistoryAndUsage(cmd);
                commandBufferRef.current = "";
                setCommandBuffer("");
            } else {
                commandBufferRef.current = cmd;
                setCommandBuffer(cmd);
            }
            setShowSuggestionBox(false);
            setShowPalette(false);
            termRef.current?.focus();
        }, [commitHistoryAndUsage]);

        const insertHintToken = useCallback((token: string) => {
            const socket = socketRef.current;
            if (!socket) return;
            const buf = commandBufferRef.current;
            const needsLeadingSpace = buf.length > 0 && !/\s$/.test(buf);
            // If user already started typing this flag/subcommand, replace the partial tail cleanly
            const tokens = buf.trimStart().split(/\s+/);
            const last = !/\s$/.test(buf) ? tokens[tokens.length - 1] ?? "" : "";
            let nextBuf: string;
            if (last && token.toLowerCase().startsWith(last.toLowerCase())) {
                const remainder = token.slice(last.length) + " ";
                socket.emit(eventsRef.current.input, remainder);
                nextBuf = buf + remainder;
            } else {
                const chunk = (needsLeadingSpace ? " " : "") + token + " ";
                socket.emit(eventsRef.current.input, chunk);
                nextBuf = buf + chunk;
            }
            commandBufferRef.current = nextBuf;
            setCommandBuffer(nextBuf);
            termRef.current?.focus();
        }, []);

        /* ── Search logic ────────────────────────────────────── */
        const runSearch = useCallback(
            (direction: "next" | "prev") => {
                const addon = searchAddonRef.current;
                if (!addon || !searchQuery) return;
                const opts = { caseSensitive: searchCase, regex: searchRegex, incremental: false };
                if (direction === "next") addon.findNext(searchQuery, opts);
                else addon.findPrevious(searchQuery, opts);
            },
            [searchQuery, searchCase, searchRegex],
        );

        useEffect(() => {
            if (!showSearch || !searchQuery) {
                searchAddonRef.current?.clearDecorations();
                return;
            }
            searchAddonRef.current?.findNext(searchQuery, {
                caseSensitive: searchCase,
                regex: searchRegex,
                incremental: true,
            });
        }, [showSearch, searchQuery, searchCase, searchRegex]);

        /* ── Imperative ref API for EditorTerminalPanel toolbar ─ */
        useImperativeHandle(
            ref,
            () => ({
                focus: () => termRef.current?.focus(),
                clear: () => {
                    termRef.current?.clear();
                    if (socketRef.current?.connected) {
                        socketRef.current.emit(eventsRef.current.input, "\x0c");
                    }
                    termRef.current?.focus();
                },
                toggleSearch: () => {
                    setShowSearch((prev) => {
                        const next = !prev;
                        if (next) setTimeout(() => searchInputRef.current?.focus(), 20);
                        else termRef.current?.focus();
                        return next;
                    });
                },
                toggleSuggestions: () => {
                    setShowSuggestionBox((s) => !s);
                    termRef.current?.focus();
                },
                togglePalette: () => {
                    setShowPalette((prev) => {
                        const next = !prev;
                        if (next) {
                            setPaletteQuery("");
                            setPaletteIdx(0);
                            setTimeout(() => paletteInputRef.current?.focus(), 20);
                        } else {
                            termRef.current?.focus();
                        }
                        return next;
                    });
                },
                insertCommand: (cmd: string, run = false) => {
                    replaceBufferWithCommand(cmd, run);
                },
                reconnect: () => {
                    onStatusChangeRef.current?.("connecting");
                    socketRef.current?.disconnect();
                    socketRef.current?.connect();
                    termRef.current?.focus();
                },
            }),
            [replaceBufferWithCommand],
        );

        /* ── Bootstrap terminal + socket ─────────────────────── */
        useEffect(() => {
            const containerEl = containerRef.current;
            if (!containerEl) return;

            let disposed = false;
            onStatusChangeRef.current?.("connecting");

            const term = new Terminal({
                cursorBlink: true,
                cursorStyle: "bar",
                cursorWidth: 2,
                fontFamily,
                fontSize,
                lineHeight: 1.25,
                theme: themeProp ?? DEFAULT_THEME,
                allowProposedApi: true,
                scrollback: 5000,
                convertEol: true,
            });
            termRef.current = term;

            const fitAddon = new FitAddon();
            const searchAddon = new SearchAddon();
            fitAddonRef.current = fitAddon;
            searchAddonRef.current = searchAddon;
            term.loadAddon(fitAddon);
            term.loadAddon(searchAddon);
            term.loadAddon(new WebLinksAddon());
            term.open(containerEl);

            requestAnimationFrame(() => {
                if (disposed) return;
                if (safeFit(fitAddon, containerEl)) {
                    socketRef.current?.emit(eventsRef.current.resize, {
                        cols: term.cols,
                        rows: term.rows,
                    });
                }
            });

            let sshReady = false;
            const writeLog = (msg: string, color: string = "36") => {
                if (!disposed) term.write(`\x1b[${color}m${msg}\x1b[0m\r\n`);
            };
            const timestamp = () => new Date().toLocaleTimeString("en-US", { hour12: false });

            writeLog(`[${timestamp()}] Connecting terminal (${cwd})…`, "90");

            const spinnerFrames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
            let spinnerIdx = 0;
            const spinnerInterval = setInterval(() => {
                if (sshReady || disposed) return;
                const frame = spinnerFrames[spinnerIdx % spinnerFrames.length];
                term.write(`\r\x1b[36m ${frame} Establishing SSH shell...\x1b[0m`);
                spinnerIdx++;
            }, 85);

            const socket = io(socketUrl, {
                query: { sessionId, cwd },
                autoConnect: true,
                reconnection: true,
                reconnectionAttempts: 10,
                reconnectionDelay: 1000,
            });
            socketRef.current = socket;

            const pendingData: string[] = [];

            const attachLiveStream = () => {
                for (const data of pendingData) term.write(data);
                pendingData.length = 0;
                socket.off(eventsRef.current.data);
                socket.on(eventsRef.current.data, (payload: string) => {
                    if (!disposed) term.write(payload);
                });
            };

            socket.on("connect", () => {
                if (disposed) return;
                socket.emit(eventsRef.current.resize, { cols: term.cols, rows: term.rows });
            });

            socket.on("connect_error", () => {
                if (!disposed) onStatusChangeRef.current?.("error");
            });

            socket.on("disconnect", () => {
                if (!disposed && sshReady) onStatusChangeRef.current?.("connecting");
            });

            socket.on(eventsRef.current.ready, (isReady: boolean) => {
                if (disposed) return;
                if (isReady && !sshReady) {
                    sshReady = true;
                    clearInterval(spinnerInterval);
                    term.write(`\r\x1b[K`);
                    writeLog(`[${timestamp()}] ✓ SSH shell ready`, "32");
                    onStatusChangeRef.current?.("ready");
                    attachLiveStream();
                }
            });

            socket.on(eventsRef.current.data, (payload: string) => {
                if (!sshReady) pendingData.push(payload);
            });

            // Accurate prompt buffer tracking while ignoring ANSI escape arrows/sequences
            const dataDisp = term.onData((input) => {
                socket.emit(eventsRef.current.input, input);

                if (input === "\r" || input === "\n") {
                    commitHistoryAndUsage(commandBufferRef.current);
                    commandBufferRef.current = "";
                    setCommandBuffer("");
                    setShowSuggestionBox(false);
                } else if (input === "\x7f" || input === "\b") {
                    commandBufferRef.current = commandBufferRef.current.slice(0, -1);
                    setCommandBuffer(commandBufferRef.current);
                } else if (input === "\x03" || input === "\x15") {
                    // Ctrl+C or Ctrl+U clears typed buffer
                    commandBufferRef.current = "";
                    setCommandBuffer("");
                    setShowSuggestionBox(false);
                } else if (input === "\x17") {
                    // Ctrl+W deletes last word
                    commandBufferRef.current = commandBufferRef.current.replace(/\S+\s*$/, "");
                    setCommandBuffer(commandBufferRef.current);
                } else if (input.startsWith("\x1b")) {
                    // Arrow Up/Down or ANSI escape — don't pollute buffer with escape bytes
                    if (input === "\x1b[A" || input === "\x1b[B") {
                        commandBufferRef.current = "";
                        setCommandBuffer("");
                    }
                } else {
                    // Printable single char or pasted chunk
                    const printable = input.replace(/[\x00-\x1f\x7f]/g, "");
                    if (printable) {
                        commandBufferRef.current += printable;
                        setCommandBuffer(commandBufferRef.current);
                    }
                }
            });

            const resizeDisp = term.onResize((size) => {
                socket.emit(eventsRef.current.resize, size);
            });

            // Copy-on-select convenience
            let copyToastTimer: ReturnType<typeof setTimeout> | null = null;
            const handleMouseUp = async () => {
                const selection = term.getSelection()?.trim();
                if (!selection) return;
                try {
                    await navigator.clipboard.writeText(selection);
                    setCopiedToast(true);
                    if (copyToastTimer) clearTimeout(copyToastTimer);
                    copyToastTimer = setTimeout(() => setCopiedToast(false), 1400);
                } catch {
                    /* ignore */
                }
            };
            containerEl.addEventListener("mouseup", handleMouseUp);

            // Right-click smart copy / paste
            const handleContextMenu = async (e: MouseEvent) => {
                e.preventDefault();
                const selection = term.getSelection()?.trim();
                if (selection) {
                    try {
                        await navigator.clipboard.writeText(selection);
                        term.clearSelection();
                        setCopiedToast(true);
                        if (copyToastTimer) clearTimeout(copyToastTimer);
                        copyToastTimer = setTimeout(() => setCopiedToast(false), 1400);
                    } catch {
                        /* ignore */
                    }
                } else {
                    try {
                        const text = await navigator.clipboard.readText();
                        if (text) term.paste(text);
                    } catch {
                        /* ignore */
                    }
                }
            };
            containerEl.addEventListener("contextmenu", handleContextMenu);

            const readyTimeout = setTimeout(() => {
                if (!sshReady && !disposed) {
                    sshReady = true;
                    clearInterval(spinnerInterval);
                    term.write(`\r\x1b[K`);
                    writeLog(`[${timestamp()}] Shell active (direct stream)`, "33");
                    onStatusChangeRef.current?.("ready");
                    attachLiveStream();
                }
            }, 15000);

            const resizeObserver = new ResizeObserver(() => {
                if (!disposed) safeFit(fitAddon, containerEl);
            });
            resizeObserver.observe(containerEl);

            return () => {
                disposed = true;
                clearInterval(spinnerInterval);
                clearTimeout(readyTimeout);
                if (copyToastTimer) clearTimeout(copyToastTimer);
                resizeObserver.disconnect();
                containerEl.removeEventListener("mouseup", handleMouseUp);
                containerEl.removeEventListener("contextmenu", handleContextMenu);
                dataDisp.dispose();
                resizeDisp.dispose();
                socket.removeAllListeners();
                socket.disconnect();
                socketRef.current = null;
                fitAddonRef.current = null;
                searchAddonRef.current = null;
                termRef.current = null;
                try {
                    term.element?.remove();
                } catch {
                    /* ignore */
                }
                // Defer disposal so xterm Viewport rAF/timers settle without crashing StrictMode
                setTimeout(() => {
                    try {
                        term.dispose();
                    } catch {
                        /* ignore */
                    }
                }, 0);
            };
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [socketUrl, sessionId, cwd]);

        /* ── Ghost-text positioning ──────────────────────────── */
        useEffect(() => {
            const term = termRef.current;
            const ghost = ghostRef.current;
            if (!term || !ghost || !ghostCompletion) return;

            const sync = () => {
                applyGhostLayout(ghost, term);
            };

            const raf = requestAnimationFrame(sync);
            const disposable = term.onCursorMove(sync);
            return () => {
                cancelAnimationFrame(raf);
                disposable.dispose();
            };
        }, [ghostCompletion]);

        /* ── Suggestion popup smart positioning ──────────────── */
        useEffect(() => {
            const term = termRef.current;
            const container = containerRef.current;
            if (!term || !container || !showSuggestionBox) return;
            const pos = getCursorPixelPos(term);
            if (!pos) return;
            const popupWidth = 320;
            const popupMaxHeight = 200;
            const maxLeft = Math.max(8, container.clientWidth - popupWidth - 10);
            const clampedLeft = Math.min(pos.x, maxLeft);
            const fitsBelow = pos.y + pos.cellHeight + popupMaxHeight < container.clientHeight;
            const top = fitsBelow
                ? pos.y + pos.cellHeight + 4
                : Math.max(8, pos.y - popupMaxHeight - 4);
            setSuggestionPos({ top, left: clampedLeft });
        }, [showSuggestionBox, commandBuffer]);

        /* ── Keyboard shortcuts inside terminal container ────── */
        useEffect(() => {
            const container = containerRef.current;
            if (!container) return;

            const handler = (e: KeyboardEvent) => {
                // Ctrl+F → toggle search bar (keep xterm focus clean)
                if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "f") {
                    e.preventDefault();
                    e.stopPropagation();
                    setShowSearch((prev) => {
                        const next = !prev;
                        if (next) setTimeout(() => searchInputRef.current?.focus(), 20);
                        else termRef.current?.focus();
                        return next;
                    });
                    return;
                }

                // Alt+K → Quick command & history palette (browser-safe shortcut)
                if (e.altKey && !e.ctrlKey && e.key.toLowerCase() === "k") {
                    e.preventDefault();
                    e.stopPropagation();
                    setShowPalette((prev) => {
                        const next = !prev;
                        if (next) {
                            setPaletteQuery("");
                            setPaletteIdx(0);
                            setTimeout(() => paletteInputRef.current?.focus(), 20);
                        } else {
                            termRef.current?.focus();
                        }
                        return next;
                    });
                    return;
                }

                // Ctrl+Space → toggle suggestion box
                if (e.code === "Space" && e.ctrlKey) {
                    e.preventDefault();
                    e.stopPropagation();
                    setShowSuggestionBox((s) => !s);
                    return;
                }

                // Suggestion popup keyboard navigation
                if (showSuggestionBoxRef.current) {
                    const list = rankedMatchesRef.current;
                    if (e.key === "ArrowDown" && list.length > 0) {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedSugIdx((i) => (i + 1) % list.length);
                        return;
                    }
                    if (e.key === "ArrowUp" && list.length > 0) {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedSugIdx((i) => (i - 1 + list.length) % list.length);
                        return;
                    }
                    if ((e.key === "Enter" || e.key === "Tab") && list.length > 0) {
                        e.preventDefault();
                        e.stopPropagation();
                        const chosen = list[selectedSugIdxRef.current] ?? list[0];
                        if (chosen) replaceBufferWithCommand(chosen, false);
                        return;
                    }
                    if (e.key === "Escape") {
                        e.preventDefault();
                        e.stopPropagation();
                        setShowSuggestionBox(false);
                        return;
                    }
                }

                // Escape closes search/palette
                if (e.key === "Escape") {
                    setShowSuggestionBox(false);
                    setShowSearch(false);
                    setShowPalette(false);
                    termRef.current?.focus();
                    return;
                }

                // Tab or ArrowRight accepts inline ghost completion
                const cur = ghostCompletionRef.current;
                if (!cur) return;
                if (e.key === "Tab" || (e.key === "ArrowRight" && commandBufferRef.current.length > 0)) {
                    e.preventDefault();
                    e.stopPropagation();
                    const remaining = cur.ghost;
                    if (remaining && socketRef.current) {
                        socketRef.current.emit(eventsRef.current.input, remaining);
                        commandBufferRef.current = cur.full;
                        setCommandBuffer(cur.full);
                    }
                }
            };

            container.addEventListener("keydown", handler, true);
            return () => container.removeEventListener("keydown", handler, true);
        }, [replaceBufferWithCommand]);

        /* ── Reactive visibility / fontSize / theme ──────────── */
        useEffect(() => {
            if (visible) {
                requestAnimationFrame(() => safeFit(fitAddonRef.current, containerRef.current));
                const id = setTimeout(() => termRef.current?.focus(), 50);
                return () => clearTimeout(id);
            }
        }, [visible]);

        useEffect(() => {
            if (termRef.current && themeProp) {
                termRef.current.options.theme = themeProp;
            }
        }, [themeProp]);

        useEffect(() => {
            if (termRef.current) {
                termRef.current.options.fontSize = fontSize;
                requestAnimationFrame(() => safeFit(fitAddonRef.current, containerRef.current));
            }
        }, [fontSize]);

        /* ── Derived palette list ─────────────────────────────── */
        const paletteItems = useMemo(() => {
            return rankSuggestions(paletteQuery, allSuggestions, usageMap, historySet).slice(0, 24);
        }, [paletteQuery, allSuggestions, usageMap, historySet]);

        const term = termRef.current;
        const theme = themeProp ?? DEFAULT_THEME;
        const bg = theme.background ?? "#090a0d";
        const fg = theme.foreground ?? "#e4e4e7";
        const accent = theme.green ?? theme.blue ?? "#34d399";
        const border = "rgba(255,255,255,0.1)";

        return (
            <div
                ref={containerRef}
                style={{
                    width: "100%",
                    height: "100%",
                    overflow: "hidden",
                    position: "relative",
                    background: bg,
                }}
            >
                {/* Live Flag & Subcommand Hint Bar */}
                {!showSearch && !showPalette && (
                    <ArgHintBar
                        buffer={commandBuffer}
                        commandIndex={commandIndex}
                        bg={bg}
                        fg={fg}
                        accent={accent}
                        border={border}
                        onInsert={insertHintToken}
                    />
                )}

                {/* Find in Terminal Bar (Ctrl+F) */}
                {showSearch && (
                    <div
                        className="absolute top-2 right-2 z-40 flex items-center gap-1 rounded-xl px-2 py-1 shadow-2xl backdrop-blur-xl"
                        style={{
                            background: `${bg}ee`,
                            border: `1px solid ${border}`,
                            color: fg,
                        }}
                        onKeyDown={(e) => {
                            if (e.key === "Escape") {
                                e.stopPropagation();
                                setShowSearch(false);
                                termRef.current?.focus();
                            }
                        }}
                    >
                        <Search className="w-3.5 h-3.5 opacity-60 shrink-0" />
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    runSearch(e.shiftKey ? "prev" : "next");
                                }
                            }}
                            placeholder="Find in terminal…"
                            className="bg-transparent text-xs outline-none w-40 px-1"
                            style={{ color: fg }}
                        />
                        <button
                            type="button"
                            onClick={() => setSearchCase((c) => !c)}
                            title="Match Case"
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
                                searchCase ? "bg-emerald-500/20 text-emerald-300" : "opacity-55 hover:opacity-100"
                            }`}
                        >
                            Aa
                        </button>
                        <button
                            type="button"
                            onClick={() => setSearchRegex((r) => !r)}
                            title="Use Regular Expression"
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
                                searchRegex ? "bg-emerald-500/20 text-emerald-300" : "opacity-55 hover:opacity-100"
                            }`}
                        >
                            .*
                        </button>
                        <button
                            type="button"
                            onClick={() => runSearch("prev")}
                            title="Previous Match (Shift+Enter)"
                            className="p-1 rounded hover:bg-white/10 opacity-75 hover:opacity-100"
                        >
                            <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => runSearch("next")}
                            title="Next Match (Enter)"
                            className="p-1 rounded hover:bg-white/10 opacity-75 hover:opacity-100"
                        >
                            <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setShowSearch(false);
                                termRef.current?.focus();
                            }}
                            title="Close (Esc)"
                            className="p-1 rounded hover:bg-white/10 opacity-75 hover:opacity-100"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                )}

                {/* Ghost text inline completion */}
                {ghostCompletion && (
                    <span
                        ref={ghostRef}
                        aria-hidden
                        style={{
                            position: "absolute",
                            left: 0,
                            top: 0,
                            willChange: "transform",
                            pointerEvents: "none",
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-all",
                            fontFamily: term?.options.fontFamily ?? fontFamily,
                            fontSize: term?.options.fontSize ?? fontSize,
                            lineHeight: "normal",
                            color: "rgba(255,255,255,0.28)",
                            zIndex: 10,
                            userSelect: "none",
                        }}
                    >
                        {ghostCompletion.ghost}
                    </span>
                )}

                {/* Ranked Fuzzy Suggestion Popup (Ctrl+Space) */}
                {showSuggestionBox && rankedMatches.length > 0 && (
                    <div
                        className="absolute z-50 rounded-xl shadow-[0_18px_50px_rgba(0,0,0,0.65)] overflow-hidden backdrop-blur-xl"
                        style={{
                            top: suggestionPos.top,
                            left: suggestionPos.left,
                            width: 320,
                            maxHeight: 204,
                            background: `${bg}f4`,
                            border: `1px solid ${border}`,
                            color: fg,
                        }}
                    >
                        <div
                            className="px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-wider flex items-center justify-between"
                            style={{ borderBottom: `1px solid ${border}`, opacity: 0.7 }}
                        >
                            <span className="flex items-center gap-1">
                                <Sparkles className="w-3 h-3" style={{ color: accent }} />
                                Suggestions ({rankedMatches.length})
                            </span>
                            <span className="font-mono text-[9px]">↑↓ · Tab/Enter</span>
                        </div>
                        <div className="overflow-y-auto p-1" style={{ maxHeight: 168 }}>
                            {rankedMatches.map((cmd, i) => {
                                const isActive = i === selectedSugIdx;
                                const isHistory = historySet.has(cmd);
                                return (
                                    <div
                                        key={`${cmd}-${i}`}
                                        className="flex items-center justify-between gap-2 px-2 py-1 text-xs font-mono cursor-pointer rounded-lg transition-colors"
                                        style={{
                                            background: isActive ? "rgba(255,255,255,0.09)" : "transparent",
                                            color: isActive ? accent : fg,
                                        }}
                                        onMouseEnter={() => setSelectedSugIdx(i)}
                                        onClick={() => replaceBufferWithCommand(cmd, false)}
                                    >
                                        <span className="truncate">{cmd}</span>
                                        <span
                                            className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.06] shrink-0 uppercase"
                                            style={{ opacity: 0.65 }}
                                        >
                                            {isHistory ? "Hist" : "CLI"}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Quick Command & History Palette (Alt+K) */}
                {showPalette && (
                    <div
                        className="absolute inset-0 z-50 flex items-start justify-center pt-3 px-3 bg-black/45 backdrop-blur-[2px]"
                        onMouseDown={(e) => {
                            if (e.target === e.currentTarget) {
                                setShowPalette(false);
                                termRef.current?.focus();
                            }
                        }}
                    >
                        <div
                            className="w-full max-w-lg rounded-xl overflow-hidden shadow-2xl"
                            style={{
                                background: `${bg}f7`,
                                border: `1px solid ${border}`,
                                color: fg,
                            }}
                        >
                            <div
                                className="flex items-center gap-2 px-3 py-2"
                                style={{ borderBottom: `1px solid ${border}` }}
                            >
                                <TerminalIcon className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
                                <input
                                    ref={paletteInputRef}
                                    type="text"
                                    value={paletteQuery}
                                    onChange={(e) => {
                                        setPaletteQuery(e.target.value);
                                        setPaletteIdx(0);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "ArrowDown" && paletteItems.length > 0) {
                                            e.preventDefault();
                                            setPaletteIdx((i) => (i + 1) % paletteItems.length);
                                        } else if (e.key === "ArrowUp" && paletteItems.length > 0) {
                                            e.preventDefault();
                                            setPaletteIdx((i) => (i - 1 + paletteItems.length) % paletteItems.length);
                                        } else if (e.key === "Enter" && paletteItems.length > 0) {
                                            e.preventDefault();
                                            const item = paletteItems[paletteIdx] ?? paletteItems[0];
                                            if (item) replaceBufferWithCommand(item, e.shiftKey);
                                        } else if (e.key === "Escape") {
                                            e.preventDefault();
                                            setShowPalette(false);
                                            termRef.current?.focus();
                                        }
                                    }}
                                    placeholder="Search history & commands… (Enter: insert · Shift+Enter: run)"
                                    className="flex-1 bg-transparent text-xs font-mono outline-none"
                                    style={{ color: fg }}
                                />
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowPalette(false);
                                        termRef.current?.focus();
                                    }}
                                    className="p-0.5 rounded hover:bg-white/10 opacity-65 hover:opacity-100"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                            <div className="max-h-40 overflow-y-auto p-1">
                                {paletteItems.length === 0 ? (
                                    <div className="py-4 text-center text-xs opacity-50">No matching commands</div>
                                ) : (
                                    paletteItems.map((cmd, idx) => {
                                        const active = idx === paletteIdx;
                                        const isHist = historySet.has(cmd);
                                        return (
                                            <div
                                                key={`${cmd}-${idx}`}
                                                onMouseEnter={() => setPaletteIdx(idx)}
                                                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-mono cursor-pointer transition-colors"
                                                style={{
                                                    background: active ? "rgba(255,255,255,0.08)" : "transparent",
                                                }}
                                            >
                                                {isHist ? (
                                                    <History className="w-3 h-3 shrink-0 opacity-50" />
                                                ) : (
                                                    <Sparkles className="w-3 h-3 shrink-0" style={{ color: accent }} />
                                                )}
                                                <span
                                                    className="flex-1 truncate"
                                                    onClick={() => replaceBufferWithCommand(cmd, false)}
                                                >
                                                    {cmd}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => replaceBufferWithCommand(cmd, false)}
                                                    title="Insert to prompt"
                                                    className="p-1 rounded hover:bg-white/10 opacity-65 hover:opacity-100"
                                                >
                                                    <CornerDownLeft className="w-3 h-3" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => replaceBufferWithCommand(cmd, true)}
                                                    title="Run now"
                                                    className="p-1 rounded hover:bg-emerald-500/20 text-emerald-400"
                                                >
                                                    <Play className="w-3 h-3" />
                                                </button>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Copy feedback toast */}
                {copiedToast && (
                    <div
                        className="absolute bottom-2.5 right-3 z-40 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 shadow-lg backdrop-blur-md pointer-events-none"
                    >
                        <Check className="w-3 h-3" />
                        Copied
                    </div>
                )}
            </div>
        );
    }),
);

export default EditorTerminalWithGhost;
