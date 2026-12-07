/**
 * @module monaco-editor/chat/components/ChatPanel
 *
 * Main AI Chat panel component for the editor sidebar.
 *
 * Features:
 * - SSH-style searchable grouped Model Picker modal (with provider groups,
 *   model capability tags, and manual refresh)
 * - Conversation switcher & persistence
 * - Message input with send / stop
 * - Streaming response display
 * - Code block apply/reject with diff preview
 * - Keyboard shortcut: Enter to send, Shift+Enter for newline
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Send,
  Square,
  Plus,
  Trash2,
  ChevronDown,
  ChevronsUpDown,
  MessageSquare,
  Sparkles,
  AlertCircle,
  Loader2,
  RefreshCw,
  Search,
  Check,
} from "lucide-react";
import { useChatStore } from "../store";
import { ChatMessageView } from "./ChatMessage";
import { DiffPreview } from "./DiffPreview";
import { deriveModelTags } from "@/features/ssh/ai/ai-chat/modelTags";
import type { ChatProvider } from "../types";

/* ── Props ─────────────────────────────────────────────────── */

export interface ChatPanelProps {
  /** Base API URL */
  baseUrl: string;
  /** Host identifier (session / tab id) */
  hostId?: string;
  /** Current file language */
  language: string;
  /** Current file content */
  fileContent: string;
  /** Current filename */
  filename?: string;
  /** Current selected text */
  selectedText?: string;
  /** Cursor position */
  cursorPosition?: { lineNumber: number; column: number };
  /** Called when user accepts a code change */
  onApplyCode?: (code: string, language: string) => void;
}

/* ── Component ─────────────────────────────────────────────── */

export const ChatPanel: React.FC<ChatPanelProps> = ({
  baseUrl,
  hostId,
  language,
  fileContent,
  filename,
  selectedText,
  cursorPosition,
  onApplyCode,
}) => {
  const [input, setInput] = useState("");
  const [showConversations, setShowConversations] = useState(false);
  const [showModelModal, setShowModelModal] = useState(false);
  const [modelSearch, setModelSearch] = useState("");
  const [showDiff, setShowDiff] = useState<{
    original: string;
    modified: string;
    language: string;
    blockIndex: number;
    messageId: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);

  // Zustand store
  const {
    providers,
    loadingProviders,
    selectedProviderId,
    selectedModelId,
    conversations,
    activeConversationId,
    isStreaming,
    error,
    setBaseUrl,
    setContext,
    loadProviders,
    selectProvider,
    selectModel,
    newConversation,
    setActiveConversation,
    sendMessage,
    stopStreaming,
    deleteConversation,
    setCodeBlockAccepted,
    clearError,
    getActiveConversation,
    getMessages,
  } = useChatStore();

  // Initialize base URL, host context, and load providers
  useEffect(() => {
    setBaseUrl(baseUrl);
    if (hostId && filename) {
      setContext(hostId, filename);
    }
    loadProviders();
  }, [baseUrl, hostId, filename, setBaseUrl, setContext, loadProviders]);

  // Close model modal on outside click or Escape
  useEffect(() => {
    if (!showModelModal) return;
    const onPointerDown = (e: PointerEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowModelModal(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowModelModal(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showModelModal]);

  // Auto-scroll to bottom on new messages
  const messages = getMessages();
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, messages[messages.length - 1]?.content]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, [activeConversationId]);

  const selectedProvider = providers.find((p) => p.id === selectedProviderId);
  const selectedModel =
    selectedProvider?.models.find((m) => m.id === selectedModelId) ??
    selectedProvider?.models[0];

  const availableProviders = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    return providers
      .filter((p) => p.available !== false && p.models.length > 0)
      .map((p) => ({
        ...p,
        models: q
          ? p.models.filter(
              (m) =>
                m.name.toLowerCase().includes(q) ||
                m.id.toLowerCase().includes(q) ||
                p.name.toLowerCase().includes(q),
            )
          : p.models,
      }))
      .filter((p) => p.models.length > 0);
  }, [providers, modelSearch]);

  const handleSelectProviderModel = useCallback(
    (provider: ChatProvider, modelId: string) => {
      selectProvider(provider.id);
      selectModel(modelId);
      setShowModelModal(false);
      setModelSearch("");
    },
    [selectProvider, selectModel],
  );

  // ── Send message ──
  const handleSend = useCallback(() => {
    const text = input.trim();
    if (!text || isStreaming) return;

    sendMessage({
      question: text,
      language,
      context: selectedText || fileContent,
      filename,
      selection: selectedText,
      cursorPosition,
    });

    setInput("");
  }, [input, isStreaming, sendMessage, language, fileContent, filename, selectedText, cursorPosition]);

  // ── Handle keydown ──
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  // ── Apply code from code block ──
  const handleApplyCode = useCallback(
    (code: string, codeLang: string, blockIndex: number, messageId: string) => {
      setShowDiff({
        original: fileContent,
        modified: code,
        language: codeLang || language,
        blockIndex,
        messageId,
      });
    },
    [fileContent, language],
  );

  const handleAcceptDiff = useCallback(
    (modifiedContent: string) => {
      if (showDiff) {
        onApplyCode?.(modifiedContent, showDiff.language);
        setCodeBlockAccepted(showDiff.messageId, showDiff.blockIndex, true);
        setShowDiff(null);
      }
    },
    [showDiff, onApplyCode, setCodeBlockAccepted],
  );

  const handleRejectDiff = useCallback(() => {
    if (showDiff) {
      setCodeBlockAccepted(showDiff.messageId, showDiff.blockIndex, false);
      setShowDiff(null);
    }
  }, [showDiff, setCodeBlockAccepted]);

  const tagColorMap: Record<string, string> = {
    magenta: "bg-fuchsia-500/15 text-fuchsia-300",
    yellow: "bg-amber-500/15 text-amber-300",
    green: "bg-emerald-500/15 text-emerald-300",
    cyan: "bg-cyan-500/15 text-cyan-300",
    blue: "bg-sky-500/15 text-sky-300",
  };

  return (
    <div
      className="flex flex-col h-full overflow-hidden"
      style={{
        background: "var(--editor-sidebar-bg, #0f1014)",
        color: "var(--editor-fg, #e4e4e7)",
      }}
    >
      {/* ── Header: Model Picker Modal + Refresh + Conversations ─── */}
      <div
        className="px-3 py-2.5 shrink-0 space-y-2"
        style={{ borderBottom: "1px solid var(--editor-border, rgba(255,255,255,0.08))" }}
      >
        {/* Model Picker Row (matches SSH AI Chat ModelPicker) */}
        <div className="relative flex items-center gap-1.5" ref={pickerRef}>
          {loadingProviders && providers.length === 0 ? (
            <div className="flex items-center gap-2 text-zinc-400 text-[11px] flex-1 py-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              Loading AI models…
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowModelModal((v) => !v)}
              className="flex-1 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors text-left min-w-0"
              style={{
                background: "var(--editor-hover-bg, rgba(255,255,255,0.04))",
                border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                color: "var(--editor-fg, #e4e4e7)",
              }}
              title="Select AI model"
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-3 h-3 shrink-0" style={{ color: "var(--editor-accent, #10b981)" }} />
                <span className="truncate">
                  {selectedModel?.name ??
                    (providers.length > 0 ? "Select model…" : "No models available")}
                </span>
                {selectedProvider && (
                  <span className="text-[10px] opacity-50 shrink-0 hidden sm:inline">
                    · {selectedProvider.name}
                  </span>
                )}
              </span>
              <ChevronsUpDown className="w-3.5 h-3.5 opacity-60 shrink-0" />
            </button>
          )}

          <button
            type="button"
            onClick={() => loadProviders()}
            disabled={loadingProviders}
            className="p-1.5 rounded-lg transition-colors opacity-70 hover:opacity-100 hover:bg-white/[0.06] disabled:opacity-30 shrink-0"
            title="Refresh AI providers & models"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingProviders ? "animate-spin" : ""}`} />
          </button>

          {/* Model Selector Modal Popover */}
          {showModelModal && (
            <div
              className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl shadow-[0_20px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl flex flex-col overflow-hidden"
              style={{
                background: "var(--editor-sidebar-bg, #0b0c10)",
                border: "1px solid var(--editor-border, rgba(255,255,255,0.1))",
                maxHeight: 320,
              }}
            >
              <div
                className="flex items-center gap-2 px-2.5 py-2 shrink-0"
                style={{ borderBottom: "1px solid var(--editor-border, rgba(255,255,255,0.07))" }}
              >
                <Search className="w-3.5 h-3.5 opacity-50 shrink-0" />
                <input
                  autoFocus
                  type="text"
                  value={modelSearch}
                  onChange={(e) => setModelSearch(e.target.value)}
                  placeholder="Search models or providers…"
                  className="w-full bg-transparent text-[11px] outline-none placeholder:opacity-50"
                  style={{ color: "var(--editor-fg, #e4e4e7)" }}
                />
              </div>

              <div className="overflow-y-auto py-1 flex-1">
                {availableProviders.length === 0 ? (
                  <div className="px-3 py-4 text-center text-[11px] opacity-55">
                    {loadingProviders ? "Loading models…" : "No models available"}
                  </div>
                ) : (
                  availableProviders.map((provider) => (
                    <div key={provider.id} className="mb-1 last:mb-0">
                      <div className="px-3 py-1 text-[9.5px] font-semibold uppercase tracking-wider opacity-45">
                        {provider.name}
                      </div>
                      {provider.models.map((model) => {
                        const isActive =
                          selectedModelId === model.id && selectedProviderId === provider.id;
                        const tags = deriveModelTags({
                          name: model.name,
                          id: model.id,
                          contextWindow: model.maxTokens,
                          supportsTools: model.supportsTools,
                        });
                        return (
                          <button
                            key={`${provider.id}-${model.id}`}
                            type="button"
                            onClick={() => handleSelectProviderModel(provider, model.id)}
                            className="w-full text-left px-3 py-1.5 text-[11px] transition-colors flex items-center justify-between gap-2 hover:bg-white/[0.06]"
                            style={{
                              background: isActive ? "rgba(16, 185, 129, 0.12)" : undefined,
                              color: isActive ? "#6ee7b7" : "var(--editor-fg, #d4d4d8)",
                            }}
                          >
                            <span className="flex items-center gap-1.5 min-w-0 flex-1">
                              {isActive && <Check className="w-3 h-3 shrink-0 text-emerald-400" />}
                              <span className="truncate">{model.name}</span>
                            </span>
                            {tags.length > 0 && (
                              <span className="flex items-center gap-1 shrink-0">
                                {tags.map((t) => (
                                  <span
                                    key={t.label}
                                    className={`px-1.5 py-0.5 rounded text-[8.5px] font-medium uppercase leading-none ${
                                      tagColorMap[t.color] ?? "bg-white/10 text-zinc-300"
                                    }`}
                                  >
                                    {t.label}
                                  </span>
                                ))}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Conversation switcher */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowConversations((o) => !o)}
            className="flex items-center gap-1.5 text-[11px] opacity-70 hover:opacity-100 transition-opacity truncate"
          >
            <MessageSquare className="w-3 h-3 shrink-0" />
            <span className="truncate">{getActiveConversation()?.title ?? "New Chat"}</span>
            <ChevronDown className={`w-3 h-3 shrink-0 transition-transform ${showConversations ? "rotate-180" : ""}`} />
          </button>
          <div className="flex-1" />
          <button
            onClick={() => newConversation()}
            className="p-1 rounded-md hover:bg-white/[0.08] opacity-70 hover:opacity-100 transition-all"
            title="New conversation"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Conversations dropdown */}
        {showConversations && conversations.length > 0 && (
          <div
            className="rounded-lg max-h-[128px] overflow-y-auto p-1"
            style={{
              background: "var(--editor-bg, #090a0d)",
              border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
            }}
          >
            {conversations.map((conv) => (
              <div
                key={conv.id}
                className="flex items-center gap-2 px-2 py-1 rounded-md cursor-pointer hover:bg-white/[0.06]"
                style={{
                  background: conv.id === activeConversationId ? "rgba(255,255,255,0.08)" : undefined,
                }}
              >
                <button
                  className="flex-1 text-left text-[11px] truncate"
                  onClick={() => {
                    setActiveConversation(conv.id);
                    setShowConversations(false);
                  }}
                >
                  {conv.title}
                </button>
                <button
                  onClick={() => deleteConversation(conv.id)}
                  className="p-0.5 rounded hover:bg-white/10 opacity-60 hover:text-rose-400 hover:opacity-100 transition-colors shrink-0"
                  title="Delete"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Error banner ─────────────────────────────────── */}
      {error && (
        <div className="flex items-center gap-2 px-3 py-1.5 bg-rose-500/10 border-b border-rose-500/25 shrink-0">
          <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span className="text-[11px] text-rose-300 flex-1 truncate">{error}</span>
          <button
            onClick={clearError}
            className="text-[10px] text-rose-400 hover:text-rose-300"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── Diff preview overlay ─────────────────────────── */}
      {showDiff && (
        <div
          className="px-2 py-1 shrink-0"
          style={{ borderBottom: "1px solid var(--editor-border, rgba(255,255,255,0.08))" }}
        >
          <DiffPreview
            original={showDiff.original}
            modified={showDiff.modified}
            language={showDiff.language}
            filename={filename}
            height={200}
            onAccept={handleAcceptDiff}
            onReject={handleRejectDiff}
          />
        </div>
      )}

      {/* ── Messages ─────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden chat-scroll">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-5 text-center">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-3">
              <Sparkles className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="text-[13px] font-semibold mb-1">
              AI Code Assistant
            </span>
            <span className="text-[11px] opacity-60 max-w-[220px] leading-relaxed">
              Ask questions about <span className="font-mono">{filename || "this file"}</span>, explain logic, or request refactors with live diff preview.
            </span>
          </div>
        ) : (
          messages.map((msg) => (
            <ChatMessageView
              key={msg.id}
              message={msg}
              onApplyCode={
                msg.role === "assistant" && msg.codeBlocks
                  ? (code, lang, blockIdx) =>
                      handleApplyCode(code, lang, blockIdx, msg.id)
                  : undefined
              }
              onRejectCode={
                msg.role === "assistant" && msg.codeBlocks
                  ? (blockIdx) =>
                      setCodeBlockAccepted(msg.id, blockIdx, false)
                  : undefined
              }
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ── Input area ───────────────────────────────────── */}
      <div
        className="px-3 py-2.5 shrink-0"
        style={{ borderTop: "1px solid var(--editor-border, rgba(255,255,255,0.08))" }}
      >
        {selectedText && (
          <div className="flex items-center gap-1.5 mb-2 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
            <span className="text-[10px] font-medium text-emerald-400 shrink-0">Selection:</span>
            <span className="text-[10px] opacity-70 font-mono truncate flex-1">
              {selectedText.slice(0, 60)}{selectedText.length > 60 ? "…" : ""}
            </span>
          </div>
        )}

        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              providers.length === 0
                ? "Select or load an AI model…"
                : "Ask about this file… (Enter to send)"
            }
            disabled={providers.length === 0}
            rows={1}
            className="flex-1 resize-none text-[12px] rounded-xl px-3 py-2 outline-none min-h-[38px] max-h-[120px] overflow-y-auto"
            style={{
              background: "var(--editor-input-bg, #090a0d)",
              border: "1px solid var(--editor-border, rgba(255,255,255,0.1))",
              color: "var(--editor-fg, #e4e4e7)",
              height: "auto",
              minHeight: "38px",
            }}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = "auto";
              target.style.height = `${Math.min(target.scrollHeight, 120)}px`;
            }}
          />

          {isStreaming ? (
            <button
              onClick={stopStreaming}
              className="flex items-center justify-center w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 hover:bg-rose-500/25 transition-colors shrink-0"
              title="Stop generating"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!input.trim() || providers.length === 0}
              className="flex items-center justify-center w-9 h-9 rounded-xl text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors shrink-0"
              style={{ background: "var(--editor-accent, #10b981)" }}
              title="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between mt-1.5 opacity-55">
          <span className="text-[10px]">
            Shift+Enter for newline
          </span>
          {filename && (
            <span className="text-[10px] font-mono truncate max-w-[140px]">
              {filename}
            </span>
          )}
        </div>
      </div>

      {/* Scrollbar styling */}
      <style>{`
        .chat-scroll::-webkit-scrollbar { width: 5px; }
        .chat-scroll::-webkit-scrollbar-track { background: transparent; }
        .chat-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.16); border-radius: 3px; }
        .chat-scroll::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.28); }
      `}</style>
    </div>
  );
};

ChatPanel.displayName = "ChatPanel";
