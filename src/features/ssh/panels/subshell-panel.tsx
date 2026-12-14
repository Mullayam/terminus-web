import "@xterm/xterm/css/xterm.css";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, Square, SquareTerminal, Trash2 } from "lucide-react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { ClipboardAddon } from "@xterm/addon-clipboard";
import { useSSHStore } from "@/store/sshStore";
import { useSessionTheme } from "@/hooks/useSessionTheme";
import { SocketEventConstants } from "@/lib/sockets/event-constants";
import { FloatingPanel } from "./floating-panel";
import { IconBtn } from "./widget-parts";
import { execOnce, shQuote } from "./widget-utils";
import type { PanelProps } from "./panels";

const MAX_HISTORY = 100;
const DEFAULT_WIDTH = 480;
const WIDE_WIDTH = 680;
const DEFAULT_HEIGHT = 270;
const WIDE_HEIGHT = 420;

function formatPromptPath(cwd: string, home: string): string {
  if (!cwd) return "~";
  if (home && cwd === home) return "~";
  if (home && cwd.startsWith(`${home}/`)) return `~${cwd.slice(home.length)}`;
  return cwd;
}

/**
 * Check if a command is a standalone `cd` invocation (no chaining/pipes/redirects)
 * so we can track `cwd` across stateless SSH exec calls.
 */
function parseStandaloneCd(cmd: string): string | null {
  const trimmed = cmd.trim();
  if (trimmed === "cd") return "";
  if (!/^cd\s+/.test(trimmed)) return null;
  // Ignore compound commands like `cd /tmp && ls` — let the shell run them as-is.
  if (/[;&|\n]/.test(trimmed)) return null;
  return trimmed.slice(2).trim();
}

export const SubShellPanel = memo(function SubShellPanel({ sessionId, onClose }: PanelProps) {
  const socket = useSSHStore((s) => s.sessions[sessionId]?.socket);
  const status = useSSHStore((s) => s.sessions[sessionId]?.status);
  const host = useSSHStore((s) => s.sessions[sessionId]?.host ?? "");
  const username = useSSHStore((s) => s.sessions[sessionId]?.username ?? "");
  const { colors } = useSessionTheme();
  const fg = colors.foreground;
  const connected = status === "connected" && !!socket;

  const [wide, setWide] = useState(false);
  const [running, setRunning] = useState(false);
  const [cwdDisplay, setCwdDisplay] = useState("~");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);

  const socketRef = useRef(socket);
  socketRef.current = socket;
  const connectedRef = useRef(connected);
  connectedRef.current = connected;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Mutable shell state kept in refs so xterm's onData closure stays stable.
  const homeRef = useRef("");
  const cwdRef = useRef("");
  const prevCwdRef = useRef("");
  const lineRef = useRef("");
  const cursorRef = useRef(0);
  const historyRef = useRef<string[]>([]);
  const historyIdxRef = useRef(-1);
  const draftRef = useRef("");
  const runningRef = useRef(false);
  const activeStreamIdRef = useRef<string | null>(null);
  const lastChunkEndedWithNewlineRef = useRef(true);
  const lastExitCodeRef = useRef<number | null>(null);

  const getPromptText = useCallback(() => {
    const shortPath = formatPromptPath(cwdRef.current, homeRef.current);
    return `${shortPath} $ `;
  }, []);

  const writePrompt = useCallback((exitCode?: number | null) => {
    const term = termRef.current;
    if (!term) return;
    const shortPath = formatPromptPath(cwdRef.current, homeRef.current);
    const code = exitCode === undefined ? lastExitCodeRef.current : exitCode;
    const sigilColor = code != null && code !== 0 ? "\x1b[31m" : "\x1b[32m";
    term.write(`\x1b[36m${shortPath}\x1b[0m ${sigilColor}$\x1b[0m `);
  }, []);

  const replaceInputLine = useCallback((nextLine: string, nextCursor = nextLine.length) => {
    const term = termRef.current;
    if (!term) return;
    const promptLen = getPromptText().length;
    const totalOffset = promptLen + cursorRef.current;
    const cols = Math.max(1, term.cols);
    const rowsUp = Math.floor(totalOffset / cols);
    if (rowsUp > 0) term.write(`\x1b[${rowsUp}A`);
    term.write("\r\x1b[J");
    writePrompt();
    term.write(nextLine);
    const targetPos = Math.max(0, Math.min(nextCursor, nextLine.length));
    const back = nextLine.length - targetPos;
    if (back > 0) {
      // Reposition cursor when editing in the middle of the line.
      const endRows = Math.floor((promptLen + nextLine.length) / cols);
      const targetRows = Math.floor((promptLen + targetPos) / cols);
      const up = endRows - targetRows;
      const targetCol = (promptLen + targetPos) % cols;
      if (up > 0) term.write(`\x1b[${up}A`);
      term.write(`\r${targetCol > 0 ? `\x1b[${targetCol}C` : ""}`);
    }
    lineRef.current = nextLine;
    cursorRef.current = targetPos;
  }, [getPromptText, writePrompt]);

  const stopActiveStream = useCallback((announce = true) => {
    const streamId = activeStreamIdRef.current;
    if (!streamId) return;
    activeStreamIdRef.current = null;
    runningRef.current = false;
    setRunning(false);
    socketRef.current?.emit(SocketEventConstants.SSH_EXEC_STREAM_STOP, { streamId });
    if (announce && termRef.current) {
      termRef.current.write("^C\r\n");
      lastExitCodeRef.current = 130;
      lineRef.current = "";
      cursorRef.current = 0;
      writePrompt(130);
    }
  }, [writePrompt]);

  const clearTerminal = useCallback(() => {
    const term = termRef.current;
    if (!term) return;
    term.clear();
    if (!runningRef.current) {
      const current = lineRef.current;
      const cur = cursorRef.current;
      lineRef.current = "";
      cursorRef.current = 0;
      writePrompt();
      if (current) replaceInputLine(current, cur);
    }
    term.focus();
  }, [replaceInputLine, writePrompt]);

  const runCommand = useCallback((rawCmd: string) => {
    const term = termRef.current;
    if (!term) return;
    const cmd = rawCmd.trim();
    if (!cmd) {
      writePrompt(null);
      return;
    }

    if (cmd === "clear" || cmd === "cls") {
      term.clear();
      lastExitCodeRef.current = 0;
      writePrompt(0);
      return;
    }

    if (cmd === "exit" || cmd === "quit") {
      onCloseRef.current();
      return;
    }

    const sock = socketRef.current;
    if (!sock || !connectedRef.current) {
      term.write("\x1b[31mNot connected to SSH session.\x1b[0m\r\n");
      lastExitCodeRef.current = 1;
      writePrompt(1);
      return;
    }

    const cdTarget = parseStandaloneCd(cmd);
    let execCmd: string;
    const isCd = cdTarget !== null;

    if (isCd) {
      const base = cwdRef.current ? `cd ${shQuote(cwdRef.current)} && ` : "";
      if (cdTarget === "") {
        execCmd = `${base}cd && printf '__SUBSHELL_PWD__:%s\\n' "$PWD" 2>&1`;
      } else if (cdTarget === "-") {
        if (!prevCwdRef.current) {
          term.write("\x1b[31mcd: OLDPWD not set\x1b[0m\r\n");
          lastExitCodeRef.current = 1;
          writePrompt(1);
          return;
        }
        execCmd = `cd ${shQuote(prevCwdRef.current)} && printf '__SUBSHELL_PWD__:%s\\n' "$PWD" 2>&1`;
      } else {
        execCmd = `${base}cd ${cdTarget} 2>&1 && printf '__SUBSHELL_PWD__:%s\\n' "$PWD"`;
      }
    } else {
      const prefix = cwdRef.current ? `cd ${shQuote(cwdRef.current)} && ` : "";
      execCmd = `${prefix}{\n${cmd}\n} 2>&1`;
    }

    const streamId = `subsh-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    activeStreamIdRef.current = streamId;
    runningRef.current = true;
    lastChunkEndedWithNewlineRef.current = true;
    setRunning(true);

    let cdBuffer = "";

    const cleanup = () => {
      sock.off(SocketEventConstants.SSH_EXEC_STREAM_DATA, onData);
      sock.off(SocketEventConstants.SSH_EXEC_STREAM_END, onEnd);
    };

    const onData = (p: { streamId?: string; chunk?: string }) => {
      if (p?.streamId !== streamId || activeStreamIdRef.current !== streamId) return;
      if (typeof p.chunk !== "string") return;
      if (isCd) {
        cdBuffer += p.chunk;
        return;
      }
      if (p.chunk.length > 0) {
        lastChunkEndedWithNewlineRef.current = p.chunk.endsWith("\n") || p.chunk.endsWith("\r");
        term.write(p.chunk);
      }
    };

    const onEnd = (p: { streamId?: string; code?: number | null; error?: string }) => {
      if (p?.streamId !== streamId) return;
      cleanup();
      if (activeStreamIdRef.current !== streamId) return;
      activeStreamIdRef.current = null;
      runningRef.current = false;
      setRunning(false);

      const exitCode = typeof p.code === "number" ? p.code : null;
      lastExitCodeRef.current = exitCode;

      if (isCd) {
        const lines = cdBuffer.replace(/\r/g, "").split("\n").filter(Boolean);
        const pwdLine = lines.find((l) => l.startsWith("__SUBSHELL_PWD__:"));
        if (pwdLine && (exitCode === 0 || exitCode === null)) {
          const nextPath = pwdLine.slice("__SUBSHELL_PWD__:".length).trim();
          if (nextPath) {
            prevCwdRef.current = cwdRef.current;
            cwdRef.current = nextPath;
            setCwdDisplay(formatPromptPath(nextPath, homeRef.current));
          }
        } else {
          const errText = lines.filter((l) => !l.startsWith("__SUBSHELL_PWD__:")).join("\n");
          if (errText) term.write(`${errText}\r\n`);
        }
      } else {
        if (p.error) {
          term.write(`\x1b[31m${p.error}\x1b[0m\r\n`);
        } else if (!lastChunkEndedWithNewlineRef.current) {
          term.write("\r\n");
        }
        if (exitCode != null && exitCode !== 0) {
          term.write(`\x1b[2m[exit ${exitCode}]\x1b[0m\r\n`);
        }
      }

      writePrompt(exitCode);
    };

    sock.on(SocketEventConstants.SSH_EXEC_STREAM_DATA, onData);
    sock.on(SocketEventConstants.SSH_EXEC_STREAM_END, onEnd);
    sock.emit(SocketEventConstants.SSH_EXEC_STREAM, { streamId, cmd: execCmd });
  }, [writePrompt]);

  // Mount mini xterm once per opened panel instance.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const term = new Terminal({
      convertEol: true,
      cursorBlink: true,
      cursorStyle: "block",
      scrollback: 2000,
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: 12,
      lineHeight: 1.3,
      theme: colors,
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.loadAddon(new WebLinksAddon());
    term.loadAddon(new ClipboardAddon());

    term.open(el);
    fitAddon.fit();
    term.focus();

    // Let Ctrl/Cmd+C copy when text is selected instead of sending SIGINT.
    term.attachCustomKeyEventHandler((e) => {
      if (e.type === "keydown" && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c" && term.hasSelection()) {
        navigator.clipboard?.writeText(term.getSelection()).catch(() => {});
        term.clearSelection();
        return false;
      }
      return true;
    });

    termRef.current = term;
    fitRef.current = fitAddon;

    term.write("\x1b[2mSub-shell (exec channel — main terminal stays untouched)\x1b[0m\r\n");

    let cancelled = false;
    const initCwd = async () => {
      if (socketRef.current && connectedRef.current) {
        const out = await execOnce(socketRef.current, 'printf "%s\\n%s" "$HOME" "$PWD"', 4000);
        if (cancelled) return;
        const [home, pwd] = out.split("\n").map((s) => s.trim());
        if (home) homeRef.current = home;
        if (pwd) {
          cwdRef.current = pwd;
          setCwdDisplay(formatPromptPath(pwd, home));
        }
      }
      if (!cancelled) writePrompt(0);
    };
    void initCwd();

    const dataSub = term.onData((data) => {
      if (runningRef.current) {
        if (data === "\x03") stopActiveStream(true);
        return;
      }

      // Handle special keys & escape sequences.
      if (data === "\r" || data === "\n") {
        const cmd = lineRef.current;
        term.write("\r\n");
        lineRef.current = "";
        cursorRef.current = 0;
        historyIdxRef.current = -1;
        draftRef.current = "";
        const trimmed = cmd.trim();
        if (trimmed && historyRef.current[0] !== trimmed) {
          historyRef.current.unshift(trimmed);
          if (historyRef.current.length > MAX_HISTORY) historyRef.current.pop();
        }
        runCommand(cmd);
        return;
      }

      if (data === "\x03") {
        term.write("^C\r\n");
        lineRef.current = "";
        cursorRef.current = 0;
        historyIdxRef.current = -1;
        writePrompt(130);
        return;
      }

      if (data === "\x0c") {
        clearTerminal();
        return;
      }

      if (data === "\x7f" || data === "\b") {
        const cur = cursorRef.current;
        if (cur > 0) {
          const line = lineRef.current;
          const next = line.slice(0, cur - 1) + line.slice(cur);
          replaceInputLine(next, cur - 1);
        }
        return;
      }

      if (data === "\x1b[3~") {
        const cur = cursorRef.current;
        const line = lineRef.current;
        if (cur < line.length) {
          replaceInputLine(line.slice(0, cur) + line.slice(cur + 1), cur);
        }
        return;
      }

      if (data === "\x1b[D") {
        if (cursorRef.current > 0) {
          replaceInputLine(lineRef.current, cursorRef.current - 1);
        }
        return;
      }

      if (data === "\x1b[C") {
        if (cursorRef.current < lineRef.current.length) {
          replaceInputLine(lineRef.current, cursorRef.current + 1);
        }
        return;
      }

      if (data === "\x1b[H" || data === "\x01") {
        replaceInputLine(lineRef.current, 0);
        return;
      }

      if (data === "\x1b[F" || data === "\x05") {
        replaceInputLine(lineRef.current, lineRef.current.length);
        return;
      }

      if (data === "\x15") {
        replaceInputLine("", 0);
        return;
      }

      if (data === "\x17") {
        const cur = cursorRef.current;
        const before = lineRef.current.slice(0, cur).replace(/\S+\s*$/, "");
        const after = lineRef.current.slice(cur);
        replaceInputLine(before + after, before.length);
        return;
      }

      if (data === "\x1b[A") {
        const hist = historyRef.current;
        if (hist.length === 0) return;
        if (historyIdxRef.current === -1) draftRef.current = lineRef.current;
        const nextIdx = Math.min(hist.length - 1, historyIdxRef.current + 1);
        historyIdxRef.current = nextIdx;
        replaceInputLine(hist[nextIdx]);
        return;
      }

      if (data === "\x1b[B") {
        if (historyIdxRef.current === -1) return;
        const nextIdx = historyIdxRef.current - 1;
        historyIdxRef.current = nextIdx;
        replaceInputLine(nextIdx === -1 ? draftRef.current : historyRef.current[nextIdx]);
        return;
      }

      // Ignore unhandled escape/control sequences; flatten pasted newlines safely.
      if (data.startsWith("\x1b")) return;
      // eslint-disable-next-line no-control-regex
      const printable = data.replace(/[\r\n]+/g, " ").replace(/[\x00-\x1f\x7f]/g, "");
      if (!printable) return;

      const cur = cursorRef.current;
      const line = lineRef.current;
      const next = line.slice(0, cur) + printable + line.slice(cur);
      replaceInputLine(next, cur + printable.length);
    });

    const ro = new ResizeObserver(() => {
      try { fitAddon.fit(); } catch { /* ignore during unmount */ }
    });
    ro.observe(el);

    return () => {
      cancelled = true;
      ro.disconnect();
      dataSub.dispose();
      stopActiveStream(false);
      term.dispose();
      termRef.current = null;
      fitRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep mini xterm theme synchronized with active session theme.
  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.theme = colors;
    }
  }, [colors]);

  // Refit after compact/expanded size transition.
  useEffect(() => {
    const timer = setTimeout(() => {
      try { fitRef.current?.fit(); } catch { /* ignore */ }
    }, 200);
    return () => clearTimeout(timer);
  }, [wide]);

  // Abort in-flight stream if session drops.
  useEffect(() => {
    if (!connected && runningRef.current) {
      stopActiveStream(false);
      termRef.current?.write("\r\n\x1b[31m[session disconnected]\x1b[0m\r\n");
      writePrompt(1);
    }
  }, [connected, stopActiveStream, writePrompt]);

  const subtitle = host ? `${username ? `${username}@` : ""}${host}` : undefined;

  return (
    <FloatingPanel
      title="Sub-Shell"
      icon={<SquareTerminal size={15} />}
      subtitle={subtitle}
      onClose={onClose}
      width={wide ? WIDE_WIDTH : DEFAULT_WIDTH}
      offset={{ right: 24, top: 72 }}
      actions={
        <div className="flex items-center gap-0.5">
          {running && (
            <IconBtn
              fg={colors.red}
              title="Stop running command (Ctrl+C)"
              onClick={() => stopActiveStream(true)}
            >
              <Square size={13} />
            </IconBtn>
          )}
          <IconBtn fg={fg} title="Clear terminal (Ctrl+L)" onClick={clearTerminal}>
            <Trash2 size={13} />
          </IconBtn>
          <IconBtn
            fg={fg}
            title={wide ? "Compact size" : "Expand size"}
            onClick={() => setWide((w) => !w)}
          >
            {wide ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </IconBtn>
        </div>
      }
      footer={
        <>
          <span className="truncate font-mono" style={{ color: `${fg}99` }}>
            {cwdDisplay}
          </span>
          <span className="ml-auto shrink-0 flex items-center gap-1.5">
            {running ? (
              <span style={{ color: colors.yellow }}>Running · Ctrl+C to stop</span>
            ) : connected ? (
              <span style={{ color: colors.green }}>Ready</span>
            ) : (
              <span style={{ color: colors.red }}>Disconnected</span>
            )}
          </span>
        </>
      }
    >
      <div
        onClick={() => termRef.current?.focus()}
        style={{
          height: wide ? WIDE_HEIGHT : DEFAULT_HEIGHT,
          background: colors.background,
          padding: "6px 8px",
          transition: "height 0.18s ease",
          cursor: "text",
        }}
      >
        <div ref={containerRef} className="h-full w-full" />
      </div>
    </FloatingPanel>
  );
});

export default SubShellPanel;
