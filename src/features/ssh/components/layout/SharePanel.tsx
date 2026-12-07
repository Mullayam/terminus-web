import { memo, useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Globe, Copy, Check, ShieldBan, UserX, Eye, Pencil, Shield } from "lucide-react";
import { CollabClientEvent } from "@/modules/collab-terminal/types/events";
import { useSSHStore } from "@/store/sshStore";
import { useTerminalStore } from "@/store/terminalStore";
import { toast } from "@/hooks/use-toast";
import {
  SaasDrawerCard,
  SaasDrawerEmptyState,
  SaasDrawerHeader,
} from "@/components/common/SaasDrawer";

type SocketPermission = "400" | "700" | "777";

const PERMISSION_LABELS: Record<string, { label: string; description: string; color: string }> = {
  "400": { label: "Read-only", description: "Can see output, cannot type", color: "text-amber-400" },
  "700": { label: "Write", description: "Can type, subject to auto-lock", color: "text-emerald-400" },
  "777": { label: "Admin", description: "Full access, immune to all locks", color: "text-sky-400" },
};

const TerminalShare = memo(function TerminalShare() {
  const activeTabId = useSSHStore((s) => s.activeTabId);
  const socket = useSSHStore((s) => (s.activeTabId ? s.sessions[s.activeTabId]?.socket : undefined));
  const sharedSessionInfo = useTerminalStore((s) =>
    activeTabId ? s.sessionInfo?.shared_sessions[activeTabId] : undefined,
  );
  const addPermissions = useTerminalStore((s) => s.addPermissions);
  const deleteSharedSession = useTerminalStore((s) => s.deleteSharedSession);
  const deletePermission = useTerminalStore((s) => s.deletePermission);

  const [isCopied, setIsCopied] = useState(false);
  const [selectedSocketId, setSelectedSocketId] = useState<string | null>(null);

  const mySocketId = socket?.id;
  const otherUsers = sharedSessionInfo?.socketIds.filter((id) => id !== mySocketId) ?? [];

  const handleCopySessionLink = useCallback(() => {
    if (!activeTabId) return;
    const link = `${window.location.origin}/collab/terminal/${activeTabId}`;
    navigator.clipboard.writeText(link);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  }, [activeTabId]);

  const handleCreateShareTerminalClick = useCallback(() => {
    handleCopySessionLink();
    toast({
      title: "Shared Terminal URL Copied",
      description: "Paste URL in browser tab",
    });
  }, [handleCopySessionLink]);

  const handleSetReadOnly = useCallback(
    (socketId: string) => {
      if (!activeTabId) return;
      socket?.emit(CollabClientEvent.CHANGE_PERMISSION, {
        sessionId: activeTabId,
        targetSocketId: socketId,
        permission: "400",
      });
      addPermissions(activeTabId, socketId, "400");
      toast({ title: "User set to read-only (400)" });
    },
    [activeTabId, socket, addPermissions],
  );

  const handleKick = useCallback(
    (socketId: string) => {
      if (!activeTabId) return;
      socket?.emit(CollabClientEvent.KICK_USER, {
        sessionId: activeTabId,
        targetSocketId: socketId,
        message: "Removed by admin.",
      });
      deleteSharedSession(activeTabId, socketId);
      deletePermission(activeTabId, socketId);
      if (selectedSocketId === socketId) setSelectedSocketId(null);
      toast({ title: "User kicked (can rejoin)" });
    },
    [activeTabId, socket, deleteSharedSession, deletePermission, selectedSocketId],
  );

  const handleBlock = useCallback(
    (socketId: string) => {
      if (!activeTabId) return;
      socket?.emit(CollabClientEvent.BLOCK_USER, {
        sessionId: activeTabId,
        targetSocketId: socketId,
        message: "Blocked by admin.",
      });
      deleteSharedSession(activeTabId, socketId);
      deletePermission(activeTabId, socketId);
      if (selectedSocketId === socketId) setSelectedSocketId(null);
      toast({ title: "User blocked (cannot rejoin)", variant: "destructive" });
    },
    [activeTabId, socket, deleteSharedSession, deletePermission, selectedSocketId],
  );

  const getUserPermission = (socketId: string): string => {
    return sharedSessionInfo?.permissions?.[socketId] || "400";
  };

  const updateSessionPermission = (socketId: string, permissions: SocketPermission) => {
    if (!activeTabId) return;
    socket?.emit(CollabClientEvent.CHANGE_PERMISSION, {
      sessionId: activeTabId,
      targetSocketId: socketId,
      permission: permissions,
    });
    addPermissions(activeTabId, socketId, permissions);
    const label = PERMISSION_LABELS[permissions]?.label || permissions;
    toast({ title: `Permission updated to ${permissions} — ${label}` });
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[var(--drawer-bg,#0b0c10)] text-[var(--drawer-fg,#f4f4f5)]">
      <SaasDrawerHeader
        icon={<Globe className="h-3.5 w-3.5" style={{ color: "var(--drawer-accent, #10b981)" }} />}
        title="Terminal Sharing"
        subtitle="Live multiplayer session access"
        badge={
          <span className="rounded-md border border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.04))] px-1.5 py-px font-mono text-[10px] text-[var(--drawer-muted,#a1a1aa)]">
            {otherUsers.length}
          </span>
        }
        actions={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCopySessionLink}
            disabled={!activeTabId}
            className="h-7 gap-1.5 rounded-md border border-[var(--drawer-border,rgba(255,255,255,0.08))] bg-[var(--drawer-surface,rgba(255,255,255,0.03))] px-2 text-[11px] text-[var(--drawer-fg,#f4f4f5)] hover:bg-[var(--drawer-surface-hover,rgba(255,255,255,0.07))]"
          >
            {isCopied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            <span>{isCopied ? "Copied" : "Copy URL"}</span>
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 themed-scrollbar">
        {otherUsers.length > 0 ? (
          otherUsers.map((session) => {
            const perm = getUserPermission(session);
            const permInfo = PERMISSION_LABELS[perm] || PERMISSION_LABELS["400"];
            const isSelected = selectedSocketId === session;

            return (
              <SaasDrawerCard
                key={session}
                active={isSelected}
                accent="sky"
                onClick={() => setSelectedSocketId(isSelected ? null : session)}
                className="p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="text-xs text-zinc-300 font-mono truncate flex-1">{session}</code>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSocketId(isSelected ? null : session);
                    }}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors ${
                      isSelected
                        ? "bg-sky-500 text-zinc-950"
                        : "bg-white/[0.06] hover:bg-white/[0.1] text-zinc-300"
                    }`}
                  >
                    Permissions
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {perm === "400" ? (
                    <Eye size={11} className="text-amber-400" />
                  ) : perm === "777" ? (
                    <Shield size={11} className="text-sky-400" />
                  ) : (
                    <Pencil size={11} className="text-emerald-400" />
                  )}
                  <span className={`text-[11px] font-medium ${permInfo.color}`}>{permInfo.label}</span>
                  <span className="text-[10px] text-zinc-500 truncate">{permInfo.description}</span>
                </div>

                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSetReadOnly(session);
                    }}
                    className="flex-1 rounded-lg border border-amber-500/20 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 py-1 px-2 text-xs font-medium transition-colors"
                  >
                    Read-only
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleKick(session);
                    }}
                    className="flex-1 rounded-lg border border-orange-500/20 bg-orange-500/10 hover:bg-orange-500/20 text-orange-300 py-1 px-2 text-xs font-medium transition-colors flex items-center justify-center gap-1"
                  >
                    <UserX size={11} />
                    Kick
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleBlock(session);
                    }}
                    className="flex-1 rounded-lg border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 py-1 px-2 text-xs font-medium transition-colors flex items-center justify-center gap-1"
                  >
                    <ShieldBan size={11} />
                    Block
                  </button>
                </div>
              </SaasDrawerCard>
            );
          })
        ) : (
          <SaasDrawerEmptyState
            icon={<Globe className="h-5 w-5 text-emerald-400" />}
            title="No active guests"
            description="Copy the collaboration link to invite teammates with live read/write ACLs."
            action={
              <Button
                type="button"
                variant="outline"
                onClick={handleCreateShareTerminalClick}
                className="h-8 rounded-lg border-emerald-500/30 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-medium"
              >
                Copy Share Link
              </Button>
            }
          />
        )}

        {selectedSocketId && otherUsers.includes(selectedSocketId) && (
          <SaasDrawerCard className="p-3 space-y-2">
            <label className="text-xs font-medium text-zinc-400">Change permission</label>
            <Select
              value={getUserPermission(selectedSocketId)}
              onValueChange={(value) => updateSessionPermission(selectedSocketId, value as SocketPermission)}
            >
              <SelectTrigger className="w-full h-8 bg-white/[0.04] text-xs text-zinc-200 border-white/[0.08]">
                <SelectValue placeholder="Select permission" />
              </SelectTrigger>
              <SelectContent className="bg-[#111217] border-white/[0.09]">
                <SelectItem value="400" className="text-xs">
                  <span className="flex items-center gap-1.5">
                    <Eye size={11} className="text-amber-400" />
                    Read-only
                  </span>
                </SelectItem>
                <SelectItem value="700" className="text-xs">
                  <span className="flex items-center gap-1.5">
                    <Pencil size={11} className="text-emerald-400" />
                    Write
                  </span>
                </SelectItem>
                <SelectItem value="777" className="text-xs">
                  <span className="flex items-center gap-1.5">
                    <Shield size={11} className="text-sky-400" />
                    Admin
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </SaasDrawerCard>
        )}
      </div>
    </div>
  );
});

export default TerminalShare;
