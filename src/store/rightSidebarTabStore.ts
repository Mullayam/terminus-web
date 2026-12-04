import { create } from 'zustand';
import { ThemeName } from '@/pages/ssh-v/components/themes';
import {
  fetchContextEngineVersion,
  getStoredContextEngineVersion,
  setStoredContextEngineVersion,
  isNewerVersion,
} from '@/lib/context-engine';

export type TabType = 'commands' | 'history' | 'sharing' | 'settings' | 'extensions' | 'widgets';

interface Command {
  id: string;
  name: string;
  description: string;
  category: string;
  shortcut?: string;
  lastUsed?: Date;
}

interface SharingSession {
  id: string;
  name: string;
  status: 'active' | 'paused' | 'ended';
  participants: number;
  createdAt: Date;
}

interface Settings {
  theme: ThemeName;
  notifications: boolean;
  autoSave: boolean;
  autocomplete: boolean;
  suggestionBox: boolean;
  diagnostics: boolean;
  /** Ctrl+K natural-language command palette */
  commandPalette: boolean;
  /** Ctrl+Shift+E AI explanation of a command before it runs */
  commandExplain: boolean;
  /** Warp-style command blocks panel */
  commandBlocks: boolean;
  /** Show a Monaco diff before writing an SFTP file */
  diffBeforeSave: boolean;
  /** Show open custom widgets (floating panels / dashboard grid) */
  widgets: boolean;
  /** Show the docked quick-command buttons bar */
  quickCommands: boolean;
  fontSize: 'small' | 'medium' | 'large';
}

interface TabState {
  activeTab: TabType;
  commands: Command[];
  sharingSessions: SharingSession[];
  settings: Settings;
  leftSidebarOpen: boolean;
  rightSidebarOpen: boolean;
  /* context-engine version tracking */
  installedPacksCount: number;
  contextEngineVersion: string | null;   // locally stored version
  latestContextEngineVersion: string | null; // from CDN
  updateAvailable: boolean;
  setActiveTab: (tab: TabType) => void;
  executeCommand: (commandId: string) => void;
  createSharingSession: (name: string) => void;
  updateSettings: (settings: Partial<Settings>) => void;
  toggleLeftSidebar: () => void;
  toggleRightSidebar: () => void;
  setRightSidebarOpen: (open: boolean) => void;
  setInstalledPacksCount: (count: number) => void;
  /** Check CDN for newer version; call once on mount. */
  checkForUpdate: () => Promise<void>;
  /** Mark current latest as stored (after user acknowledges). */
  dismissUpdate: () => void;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'custom',
  notifications: true,
  autoSave: true,
  autocomplete: true,
  suggestionBox: true,
  diagnostics: false,
  commandPalette: true,
  commandExplain: true,
  commandBlocks: true,
  diffBeforeSave: true,
  widgets: true,
  quickCommands: true,
  fontSize: 'medium',
};

const LS_SETTINGS = 'terminus-terminal-settings';

/** Saved settings merged over defaults, so new keys get their default value. */
function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return { ...DEFAULT_SETTINGS, ...parsed };
    }
  } catch { /* ignore corrupt state */ }
  return { ...DEFAULT_SETTINGS };
}

function persistSettings(settings: Settings) {
  try { localStorage.setItem(LS_SETTINGS, JSON.stringify(settings)); } catch { /* ignore */ }
}

export const useTabStore = create<TabState>((set, get) => ({
  activeTab: 'commands',
  leftSidebarOpen: true,
  rightSidebarOpen: false,
  /* context-engine version tracking */
  installedPacksCount: 0,
  contextEngineVersion: getStoredContextEngineVersion(),
  latestContextEngineVersion: null,
  updateAvailable: false,
  commands: [
    {
      id: '1',
      name: 'Clear Terminal',
      description: 'Clear all terminal output and start fresh',
      category: 'Terminal',
      shortcut: 'Ctrl+L',
      lastUsed: new Date(Date.now() - 1000 * 60 * 30) // 30 minutes ago
    },
    {
      id: '2',
      name: 'New Tab',
      description: 'Open a new terminal tab',
      category: 'Navigation',
      shortcut: 'Ctrl+T',
      lastUsed: new Date(Date.now() - 1000 * 60 * 60) // 1 hour ago
    },
    {
      id: '3',
      name: 'Split Terminal',
      description: 'Split the current terminal into two panes',
      category: 'Layout',
      shortcut: 'Ctrl+Shift+D',
      lastUsed: new Date(Date.now() - 1000 * 60 * 60 * 2) // 2 hours ago
    },
    {
      id: '4',
      name: 'Search History',
      description: 'Search through command history',
      category: 'Search',
      shortcut: 'Ctrl+R'
    },
    {
      id: '5',
      name: 'Copy Selection',
      description: 'Copy the selected text to clipboard',
      category: 'Edit',
      shortcut: 'Ctrl+C'
    },
    {
      id: '6',
      name: 'Paste',
      description: 'Paste from clipboard',
      category: 'Edit',
      shortcut: 'Ctrl+V'
    }
  ],
  sharingSessions: [
    {
      id: '1',
      name: 'Debug Session with Team',
      status: 'active',
      participants: 3,
      createdAt: new Date(Date.now() - 1000 * 60 * 15) // 15 minutes ago
    },
    {
      id: '2',
      name: 'Code Review Session',
      status: 'paused',
      participants: 2,
      createdAt: new Date(Date.now() - 1000 * 60 * 60) // 1 hour ago
    }
  ],
  settings: loadSettings(),
  setActiveTab: (tab) => set({ activeTab: tab }),
  executeCommand: (commandId) => {
    const commands = get().commands;
    const updatedCommands = commands.map(cmd => 
      cmd.id === commandId ? { ...cmd, lastUsed: new Date() } : cmd
    );
    set({ commands: updatedCommands });
  },
  createSharingSession: (name) => {
    const newSession: SharingSession = {
      id: Date.now().toString(),
      name,
      status: 'active',
      participants: 1,
      createdAt: new Date()
    };
    set(state => ({ 
      sharingSessions: [newSession, ...state.sharingSessions] 
    }));
  },
  updateSettings: (newSettings) => {
    set(state => {
      const settings = { ...state.settings, ...newSettings };
      persistSettings(settings);
      return { settings };
    });
  },
  toggleLeftSidebar: () => set(state => ({ leftSidebarOpen: !state.leftSidebarOpen })),
  toggleRightSidebar: () => set(state => ({ rightSidebarOpen: !state.rightSidebarOpen })),
  setRightSidebarOpen: (open) => set({ rightSidebarOpen: open }),
  setInstalledPacksCount: (count) => set({ installedPacksCount: count }),
  checkForUpdate: async () => {
    try {
      const latest = await fetchContextEngineVersion();
      const stored = get().contextEngineVersion;
      set({
        latestContextEngineVersion: latest,
        updateAvailable: stored ? isNewerVersion(latest, stored) : false,
      });
    } catch {
      // silently ignore fetch failures
    }
  },
  dismissUpdate: () => {
    const latest = get().latestContextEngineVersion;
    if (latest) {
      setStoredContextEngineVersion(latest);
      set({ contextEngineVersion: latest, updateAvailable: false });
    }
  },
}));