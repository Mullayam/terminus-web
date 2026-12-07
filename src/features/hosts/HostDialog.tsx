/* eslint-disable @typescript-eslint/no-explicit-any */

import * as React from "react"
import { Plus, Search, Server } from "lucide-react"
import { v4 as uuidv4 } from 'uuid';

import { idb } from "@/lib/idb"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useSSHStore } from "@/store/sshStore";
import { useCustomEvent } from "@/hooks/use-events";

interface HostsList {
    id: string;
    host: string;
    username: string;
    authMethod: string;
    password: string;
    privateKeyText: string;
    saveCredentials: boolean;
    localName: string;
}

export function HostDialog({ open, setOpen }: { open: boolean, setOpen: React.Dispatch<React.SetStateAction<boolean>> }) {
    const [hosts, setHosts] = React.useState<HostsList[]>([])
    const { addTab, tabs } = useSSHStore()
    const { emit } = useCustomEvent("NEW_SSH_CLIENT")

    const [searchQuery, setSearchQuery] = React.useState('');

    React.useEffect(() => {
        idb.getAllItems("hosts").then((data: any[]) => {
            if (data) {
                setHosts(data)
            }
        })
        const down = (e: KeyboardEvent) => {
            if (e.key.toLowerCase() === "j" && e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
                e.preventDefault()
                e.stopPropagation()
                setOpen((open) => !open)
            }
        }

        document.addEventListener("keydown", down, true)
        return () => document.removeEventListener("keydown", down, true)
    }, [setOpen])

    const addNewTab = () => {
        const id = uuidv4();
        addTab({
            id,
            title: `Terminal ${tabs.length + 1}`,
            sessionId: id,
        });
        setOpen(false)
    };

    const filteredHosts = hosts.filter((host) => {
        const q = searchQuery.toLowerCase();
        return (
            host.host?.toLowerCase().includes(q) ||
            host.localName?.toLowerCase().includes(q) ||
            host.username?.toLowerCase().includes(q)
        )
    });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="overflow-hidden p-0 shadow-2xl border border-white/[0.09] bg-[#0f1014]/95 backdrop-blur-xl text-zinc-200 sm:max-w-[520px] rounded-2xl">
                <DialogHeader className="sr-only">
                    <DialogTitle>Quick Connect Host Switcher</DialogTitle>
                </DialogHeader>

                {/* Raycast-style Search Input Header */}
                <div className="flex items-center border-b border-white/[0.07] px-3.5 py-2.5 gap-2.5">
                    <Search className="w-4 h-4 text-zinc-500 shrink-0" />
                    <input
                        type="text"
                        autoFocus
                        placeholder="Search saved hosts or ssh user@address…"
                        className="flex-1 bg-transparent text-sm outline-none text-zinc-100 placeholder:text-zinc-500"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <button
                        onClick={addNewTab}
                        title="Open blank connection form"
                        className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.04] hover:bg-emerald-500/15 hover:border-emerald-500/30 hover:text-emerald-400 px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        New
                    </button>
                </div>

                {/* Hosts List */}
                <div className="p-2 max-h-[340px] overflow-y-auto scrollbar-green">
                    <div className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                        {hosts.length > 0 ? "Quick Connect" : "No saved hosts"}
                    </div>

                    {filteredHosts.length > 0 ? (
                        <div className="space-y-1">
                            {filteredHosts.map((host) => {
                                const originalIndex = hosts.indexOf(host);
                                return (
                                    <button
                                        key={host.id}
                                        type="button"
                                        onClick={() => {
                                            emit(originalIndex);
                                            setOpen(false);
                                        }}
                                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-white/[0.05] rounded-xl cursor-pointer transition-colors text-left group"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-8 h-8 rounded-lg border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center text-emerald-400 shrink-0">
                                                <Server className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium text-zinc-100 truncate">
                                                    {host.localName || host.host}
                                                </p>
                                                <p className="text-xs font-mono text-zinc-500 truncate">
                                                    {host.username}@{host.host}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="text-[11px] text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity font-medium">
                                            Connect ↵
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="py-8 text-center text-xs text-zinc-500">
                            No matching hosts found. Click <span className="text-zinc-300 font-medium">+ New</span> to connect manually.
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
