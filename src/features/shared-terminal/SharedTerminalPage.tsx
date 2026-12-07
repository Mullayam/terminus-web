/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import "@xterm/xterm/css/xterm.css";
import React, { useEffect, useRef, useState } from "react";
import { Terminal } from "@xterm/xterm";

import { WebglAddon } from "@xterm/addon-webgl";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { ImageAddon } from "@xterm/addon-image";
import { CanvasAddon } from "@xterm/addon-canvas";
import { ClipboardAddon } from "@xterm/addon-clipboard";
import { LigaturesAddon } from "@xterm/addon-ligatures";
import { ISearchOptions, SearchAddon } from "@xterm/addon-search";
import { SerializeAddon } from "@xterm/addon-serialize";
import { Unicode11Addon } from "@xterm/addon-unicode11";

// import { AttachAddon } from '@xterm/addon-attach';

import { SocketEventConstants } from "@/lib/sockets/event-constants";


import { useSockets } from '@/hooks/use-sockets';
import { useParams } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { RefreshCcw } from "lucide-react";
import InfoBadge from "@/features/ssh/components/InfoBadge";
import { useTerminalStore } from "@/store/terminalStore";



// https://github.com/xtermjs/xterm.js/blob/master/demo/client.ts
const XTerminal = () => {

  const terminalRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const [permissions, setPermissions] = useState("400");
  // Live ref so the xterm onData closure (bound once) always reads the
  // current permission instead of the value captured at mount.
  const permissionsRef = useRef(permissions);
  useEffect(() => { permissionsRef.current = permissions; }, [permissions]);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const { socket } = useSockets()
  const { sessionid } = useParams();
  const [showSearch, setShowSearch] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchAddonRef = useRef<SearchAddon | null>(null);
  const { addLogLine, logs } = useTerminalStore()
  const handleSearchNext = () => {
    const query = searchInputRef.current?.value || '';
    searchAddonRef.current?.findNext(query, {
      decorations: getSearchOptions()
    });
  };

  const handleSearchPrev = () => {
    const query = searchInputRef.current?.value || '';
    searchAddonRef.current?.findPrevious(query, {
      decorations: getSearchOptions()

    });
  };
  function getSearchOptions(): ISearchOptions['decorations'] {
    return {
      matchBackground: "#FFA50080",         // semi-transparent orange
      matchBorder: "#FFA500",               // solid orange border
      matchOverviewRuler: "#FFA500",        // ruler stripe
      activeMatchBackground: "#FF8C00",     // darker orange
      activeMatchBorder: "#FFFFFF",         // white border for active
      activeMatchColorOverviewRuler: "#FF8C00",
    }
  }

  useEffect(() => {

    if (!terminalRef.current || !sessionid) return;
    socket.emit(SocketEventConstants.CreateTerminal, sessionid)
    const term = new Terminal({
      cursorBlink: true,
      cursorStyle: "block",
      allowProposedApi: true,
      cursorWidth: 1,
      rows: 40,
      cols: 150,
      fontFamily: "monospace",
      theme: {
        background: "#181818",
        cursor: "#f1fa8c",
      },
    });

    termRef.current = term;
    const fitAddon = new FitAddon();
    fitAddonRef.current = fitAddon;

    const searchAddon = new SearchAddon();
    term.loadAddon(new WebglAddon());
    term.loadAddon(new ImageAddon());
    term.loadAddon(new SerializeAddon());
    term.loadAddon(new Unicode11Addon());
    term.loadAddon(new CanvasAddon());
    term.loadAddon(new ClipboardAddon());
    term.loadAddon(new WebLinksAddon());
    term.loadAddon(fitAddon);
    term.loadAddon(searchAddon);

    term.open(terminalRef.current);

    new LigaturesAddon().activate(term);

    const t = logs[sessionid];
    if (t?.length) {
      term.write(t.join(""));
    }

    term.onData((input) => {
      if (permissionsRef.current === "400") {
        return toast({
          title: "Permission Denied",
          description: "You don't have permission to run this command",
          variant: "destructive",
        })
      }

      socket.emit(SocketEventConstants.terminal_input, input);
    });




    const handleResize = () => {
      fitAddon.fit();
    };

    socket.on(SocketEventConstants.terminal_output, (input: string) => {
      term.write(input);
      term.scrollToBottom();
      addLogLine(sessionid, input);
    });

    window.addEventListener("resize", handleResize);
    requestAnimationFrame(() => {
      if (fitAddonRef.current) {
        fitAddonRef.current.fit();
      }
    });

    socket.on(SocketEventConstants.session_not_found, (input: string) => {
      term.write(`\x1b[31m${input}\r\n\x1b[0m`);
      toast({
        title: "Session Not Found",
        description: "The session you are looking for is not found",
        variant: "destructive",
      })
    })
    socket.on(SocketEventConstants.session_info, (input: string) => {
      term.write(`\x1b[31m${input}\r\n\x1b[0m`);
      toast({
        title: "Session Info",
        description: input,
        variant: "destructive",
      })
    })
    socket.on(SocketEventConstants.SSH_DISCONNECTED, (input: string) => {
      term.write(`\x1b[31m${input}\r\n\x1b[0m`);
      toast({
        title: "Session Disconnected",
        description: input,
        variant: "destructive",
      })
    })
    socket.on(SocketEventConstants.SESSIONN_END, (input: string) => {
      term.write(`\x1b[31m${input}\r\n\x1b[0m`);
      toast({
        title: "Session Terminated",
        description: input,
        variant: "destructive",
      })
    })
    socket?.on(SocketEventConstants.SSH_PERMISSIONS, (input: string) => {
      const data = JSON.parse(input) as {
        socketId: string,
        permissions: string,
        sessionId: string
      };
      setPermissions(data.permissions)
      if (data.permissions === "777") {

        return toast({ title: "Permissions updated successfully", description: "You have full access to the terminal" })
      }
      toast({ title: "Permissions updated successfully", description: "You  can't write to the terminal" })
    })
    return () => {
      window.removeEventListener("resize", handleResize);
      socket.off(SocketEventConstants.terminal_output);
      socket.off(SocketEventConstants.session_not_found);
      socket.off(SocketEventConstants.session_info);
      socket.off(SocketEventConstants.SESSIONN_END);
      socket.off(SocketEventConstants.SSH_DISCONNECTED);
      socket.off(SocketEventConstants.SSH_PERMISSIONS);
      term.dispose();
      termRef.current = null;
    };
  }, [sessionid]);
  useEffect(() => {
    const handleKey = ({
      key,
      domEvent,
    }: {
      key: string;
      domEvent: KeyboardEvent;
    }) => {

      const isEnter = domEvent.key === "Enter";
      const isBackspace = domEvent.key === "Backspace";
      const isPrintable =
        domEvent.key.length === 1 &&
        !domEvent.ctrlKey &&
        !domEvent.metaKey &&
        !domEvent.altKey;
      if (domEvent.ctrlKey && domEvent.key === 'f') {
        domEvent.preventDefault();
        setShowSearch(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }


      if (domEvent.key === 'Escape') {
        searchAddonRef.current?.clearDecorations();
        searchAddonRef.current?.clearActiveDecoration();
        setShowSearch(false);
      }

    };


    const disposeOnKey = termRef.current?.onKey(handleKey);

    return () => {
      disposeOnKey?.dispose();
    };

  }, [])

  return (
    <React.Fragment>
      <div
        ref={terminalRef}
        id="terminal"
        style={{ width: "100%", height: "100%", border: "1px solid rgba(255,255,255,0.06)" }}
      />
      {showSearch && (
        <div className="absolute top-3 right-3 bg-[#0f1014]/95 backdrop-blur-xl shadow-2xl border border-white/[0.09] rounded-xl p-1.5 flex items-center gap-1.5 z-10">
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Find in terminal…"

            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearchNext();
              if (e.key === 'Escape') setShowSearch(false);
            }}
            className="px-2.5 py-1 border bg-[#09090b] text-xs font-mono text-emerald-400 border-white/[0.08] rounded-lg w-48 outline-none focus:border-emerald-500/40"
          />
          <button
            onClick={handleSearchNext}
            className="text-xs font-medium bg-emerald-500 hover:bg-emerald-400 text-zinc-950 px-2.5 py-1 rounded-lg transition-colors"
          >
            Next
          </button>
          <button
            onClick={handleSearchPrev}
            className="text-xs font-medium border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-zinc-200 px-2.5 py-1 rounded-lg transition-colors"
          >
            Prev
          </button>
        </div>
      )}
      <div className="flex justify-between items-center flex-wrap px-4 py-1.5 border-t border-white/[0.07] text-[11px] bg-[#09090b] text-zinc-400">
        <div className="flex flex-row items-center gap-3">
          <button
            onClick={() => socket.disconnect()}
            className="text-rose-400 hover:text-rose-300 border border-rose-500/25 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-0.5 rounded-md font-medium transition-colors"
          >
            Terminate Session
          </button>
        </div>
        <div className="flex flex-row items-center gap-3 font-mono text-zinc-500">
          <div>
            Session: <span className="text-zinc-300">{sessionid}</span>
          </div>
        </div>
        <div className="text-xs text-right flex flex-row items-center gap-2">
          {!socket?.connected && <RefreshCcw className='w-3.5 h-3.5 animate-spin text-amber-400' />}
          <InfoBadge status={socket.connected ? "connected" : 'disconnected'} />
        </div>
      </div>

    </React.Fragment>

  );
};

export default XTerminal;
