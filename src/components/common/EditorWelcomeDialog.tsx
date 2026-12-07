/**
 * @module EditorWelcomeDialog
 *
 * Content-hashed first-time welcome dialog backed by IndexedDB.
 * Computes a SHA-256 hash over the welcome title + tips body:
 *   - If that hash already exists in `idb.dismissed_alerts`, it is skipped.
 *   - If tips content changes, its new hash shows once automatically.
 */
import React, { useEffect, useRef, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Info,
    Puzzle,
    Sparkles,
    Settings,
    PanelLeft,
    AlertTriangle,
    ChevronRight,
} from "lucide-react";
import {
    computeAlertHash,
    hasSeenAlertHash,
    markAlertHashSeen,
} from "@/lib/idb/seenAlerts";

const ALERT_KIND = "editor-welcome";
const WELCOME_TITLE = "Welcome to Terminus Editor";

interface WelcomeTip {
    icon: React.ReactNode;
    title: string;
    description: string;
}

const tips: WelcomeTip[] = [
    {
        icon: <Info className="h-4 w-4 shrink-0 text-sky-400" />,
        title: "Not a full VS Code",
        description:
            "This is a lightweight web-based editor. Use the built-in Extension & Plugin system to enable language-specific features similar to VS Code.",
    },
    {
        icon: <Puzzle className="h-4 w-4 shrink-0 text-violet-400" />,
        title: "Extensions & Plugins",
        description:
            "You can manually install extensions and plugins for any language from the Extensions panel in the right sidebar, or drag & drop a .vsix file.",
    },
    {
        icon: <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />,
        title: "AI Assistance (Free Tier)",
        description:
            "AI completions are available at 10 requests/min using an open-source free tier. AI can make mistakes — always review suggestions before accepting.",
    },
    {
        icon: <Settings className="h-4 w-4 shrink-0 text-emerald-400" />,
        title: "Check Settings",
        description:
            "Visit Settings to toggle features, change themes, fonts, auto-save, diagnostics, and more. Most options are accessible from the status bar too.",
    },
    {
        icon: <PanelLeft className="h-4 w-4 shrink-0 text-cyan-400" />,
        title: "Explore Sidebars",
        description:
            "The left sidebar has a file tree. The right sidebar contains Outline, Problems, Info, and the Extensions panel — explore them to discover all editor capabilities.",
    },
    {
        icon: <AlertTriangle className="h-4 w-4 shrink-0 text-orange-400" />,
        title: "AI Disclaimer",
        description:
            "We do not recommend blindly following AI suggestions. The AI is a free open-source tier and may produce incorrect results. Always verify generated code.",
    },
];

const TIPS_BODY = tips.map((t) => `${t.title}: ${t.description}`).join("\n");

export function EditorWelcomeDialog() {
    const [open, setOpen] = useState(false);
    const [dontShowAgain, setDontShowAgain] = useState(true);
    const hashRef = useRef<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | null = null;

        (async () => {
            const hash = await computeAlertHash(ALERT_KIND, WELCOME_TITLE, TIPS_BODY);
            if (cancelled) return;
            hashRef.current = hash;

            const alreadySeen = await hasSeenAlertHash(hash);
            if (cancelled || alreadySeen) return;

            timer = setTimeout(() => {
                if (!cancelled) setOpen(true);
            }, 600);
        })();

        return () => {
            cancelled = true;
            if (timer) clearTimeout(timer);
        };
    }, []);

    const persistHash = () => {
        const hash = hashRef.current;
        if (!hash) return;
        void markAlertHashSeen({
            hash,
            kind: ALERT_KIND,
            title: WELCOME_TITLE,
            body: TIPS_BODY,
        });
    };

    const handleDismiss = () => {
        if (dontShowAgain) persistHash();
        setOpen(false);
    };

    const handleGetStarted = () => {
        persistHash();
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={(val) => { if (!val) handleDismiss(); else setOpen(true); }}>
            <DialogContent
                className="sm:max-w-[520px] p-0 gap-0 overflow-hidden rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
                style={{
                    background: "var(--editor-sidebar-bg, #0b0c10)",
                    color: "var(--editor-fg, #e4e4e7)",
                    border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                }}
            >
                {/* ── Header ── */}
                <div className="px-5 pt-5 pb-3" style={{ borderBottom: "1px solid var(--editor-border, rgba(255,255,255,0.08))" }}>
                    <DialogHeader className="space-y-1">
                        <DialogTitle className="text-base font-semibold flex items-center gap-2" style={{ color: "var(--editor-fg, #e4e4e7)" }}>
                            <Sparkles className="h-4 w-4" style={{ color: "var(--editor-accent, #10b981)" }} />
                            {WELCOME_TITLE}
                        </DialogTitle>
                        <DialogDescription className="text-xs opacity-65" style={{ color: "var(--editor-fg, #a1a1aa)" }}>
                            A few things to get you started
                        </DialogDescription>
                    </DialogHeader>
                </div>

                {/* ── Body ── */}
                <div className="px-5 py-4 space-y-2.5 max-h-[60vh] overflow-y-auto">
                    {tips.map((tip, i) => (
                        <div
                            key={i}
                            className="group flex items-start gap-3 rounded-xl p-2.5 transition-colors"
                            style={{
                                background: "var(--editor-hover-bg, rgba(255,255,255,0.03))",
                                border: "1px solid var(--editor-border, rgba(255,255,255,0.05))",
                            }}
                        >
                            <div className="mt-0.5">{tip.icon}</div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium leading-tight" style={{ color: "var(--editor-fg, #e4e4e7)" }}>{tip.title}</p>
                                <p className="text-xs mt-0.5 leading-relaxed opacity-65" style={{ color: "var(--editor-fg, #a1a1aa)" }}>
                                    {tip.description}
                                </p>
                            </div>
                            <ChevronRight className="h-3.5 w-3.5 mt-0.5 shrink-0 opacity-30" style={{ color: "var(--editor-fg, #a1a1aa)" }} />
                        </div>
                    ))}
                </div>

                {/* ── Footer ── */}
                <DialogFooter className="px-5 py-3 flex-row items-center justify-between sm:justify-between" style={{ borderTop: "1px solid var(--editor-border, rgba(255,255,255,0.08))" }}>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                        <Checkbox
                            checked={dontShowAgain}
                            onCheckedChange={(v) => setDontShowAgain(!!v)}
                            className="h-3.5 w-3.5"
                        />
                        <span className="text-xs opacity-65" style={{ color: "var(--editor-fg, #a1a1aa)" }}>Don't show again</span>
                    </label>
                    <button
                        onClick={handleGetStarted}
                        className="text-xs font-medium h-8 px-4 rounded-lg text-white transition-colors"
                        style={{ background: "var(--editor-accent, #10b981)" }}
                    >
                        Got it, let's go!
                    </button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
