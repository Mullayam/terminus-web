import { Copy, Plus, PlusCircle, Power, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSFTPStore } from '@/store/sftpStore';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { nanoid } from '../utils/nanoid';

interface SFTPTabBarProps {
  onAddTab: () => void;
}

export function SFTPTabBar({ onAddTab }: SFTPTabBarProps) {
  const { tabs, sessions, activeTabId, setActiveTab, removeTab, addTab, addSession } = useSFTPStore();

  /** Disconnect socket + remove tab + clean up session */
  const handleDisconnectAndClose = (e: React.MouseEvent | undefined, tabId: string) => {
    e?.stopPropagation();
    removeTab(tabId);
  };

  /** Duplicate: open a new tab pre-connected with same host/creds */
  const handleDuplicate = (tabId: string) => {
    const session = sessions[tabId];
    if (!session) return;
    const newId = nanoid();
    addTab({ id: newId, title: session.host || `SFTP ${tabs.length + 1}` });
    addSession({
      tabId: newId,
      host: session.host,
      username: session.username,
      status: 'idle',
      password: session.password,
      authMethod: session.authMethod,
      isConnecting: false,
      isConnected: false,
      isSftpConnected: false,
      loading: false,
      isError: false,
      currentDir: '',
      homeDir: '',
      title: session.host || '',
      remoteFiles: [],
    });
  };

  /** Create new session (blank form) */
  const handleNewSession = () => {
    onAddTab();
  };

  return (
    <div className="h-11 flex items-center px-3 border-b border-white/[0.07] bg-[#09090b] shrink-0">
      <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const session = sessions[tab.id];
          const isConnected = session?.isSftpConnected;
          const isActive = tab.id === activeTabId;
          return (
            <ContextMenu key={tab.id} modal>
              <ContextMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'px-2.5 h-7 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 shrink-0 border',
                    isActive
                      ? 'border-sky-500/30 bg-sky-500/12 text-sky-400 shadow-[0_0_14px_-6px_rgba(56,189,248,0.5)]'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]'
                  )}
                >
                  {isConnected && (
                    <span className="size-1.5 rounded-full bg-emerald-400 shrink-0" />
                  )}
                  <span className="truncate max-w-[140px]">
                    {session?.host || tab.title}
                  </span>
                  {tabs.length > 0 && (
                    <span
                      onClick={(e) => handleDisconnectAndClose(e, tab.id)}
                      className="ml-1 text-zinc-500 cursor-pointer hover:text-rose-400 transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </span>
                  )}
                </Button>
              </ContextMenuTrigger>
              <ContextMenuContent
                className="w-52 bg-[#0f1014]/95 backdrop-blur-xl border-white/[0.09]"
                onCloseAutoFocus={(e) => e.preventDefault()}
              >
                {isConnected && (
                  <>
                    <ContextMenuItem
                      onClick={() => handleDuplicate(tab.id)}
                      className="cursor-pointer"
                    >
                      <Copy className="h-4 w-4 mr-2" />
                      Duplicate Tab
                    </ContextMenuItem>
                    <ContextMenuSeparator className="bg-gray-700/50" />
                  </>
                )}
                <ContextMenuItem
                  onClick={handleNewSession}
                  className="cursor-pointer"
                >
                  <PlusCircle className="h-4 w-4 mr-2" />
                  New Connection
                </ContextMenuItem>
                <ContextMenuSeparator className="bg-gray-700/50" />
                <ContextMenuItem
                  onClick={() => handleDisconnectAndClose(undefined, tab.id)}
                  className="text-red-400 focus:text-red-300 focus:bg-red-500/10 cursor-pointer"
                >
                  <Power className="h-4 w-4 mr-2" />
                  Disconnect & Close
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          );
        })}

        {tabs.length < 8 && (
          <Button
            variant="outline"
            size="icon"
            onClick={onAddTab}
            title="New SFTP tab"
            className="h-7 w-7 rounded-lg border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
