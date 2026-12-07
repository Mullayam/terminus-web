/**
 * @module EditorAnnouncementDialog
 *
 * Content-hashed "What's New" announcement dialog backed by IndexedDB.
 * Computes a SHA-256 hash over the announcement title + body:
 *   - If that hash exists in `idb.dismissed_alerts`, it is skipped.
 *   - If the body changes or a new announcement ships, its new hash triggers it once.
 */
import { useEffect, useRef, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { ExternalLink, Github, Linkedin, Megaphone } from "lucide-react";
import {
    computeAlertHash,
    hasSeenAlertHash,
    markAlertHashSeen,
} from "@/lib/idb/seenAlerts";

/* ── Version & copy (update each release) ──────────────────── */

const APP_VERSION = "1.1.0";
const ALERT_KIND = "editor-announcement";

const ANNOUNCEMENT = {
    headline: `What's New in v${APP_VERSION}`,
    body: `Terminus Editor now ships with a full VS Code-style extension host, 
global dialog & notification system, SFTP file-tree with drag-and-drop, 
AI-assisted completions, inline commands, split editors, theme marketplace, 
and a context-engine for smarter code intelligence. 
Extensions can be installed from Open VSX or by dropping a .vsix file. 
Plus new SSH terminal intelligence — AI command explanations (Alt+Shift+E), 
a live resource monitor (Alt+Shift+M), and smart filesystem autocomplete.`,
    links: [
        {
            label: "GitHub",
            url: "https://github.com/Mullayam/terminus-web",
            icon: Github,
        },
        {
            label: "LinkedIn",
            url: "https://www.linkedin.com/in/mullayam06/",
            icon: Linkedin,
        },
        {
            label: "Changelog",
            url: "https://github.com/Mullayam/terminus-web/releases",
            icon: ExternalLink,
        },
    ],
};

/* ── Component ─────────────────────────────────────────────── */

export function EditorAnnouncementDialog() {
    const [open, setOpen] = useState(false);
    const [dontShowAgain, setDontShowAgain] = useState(true);
    const hashRef = useRef<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | null = null;

        (async () => {
            const hash = await computeAlertHash(
                ALERT_KIND,
                ANNOUNCEMENT.headline,
                ANNOUNCEMENT.body,
            );
            if (cancelled) return;
            hashRef.current = hash;

            const alreadySeen = await hasSeenAlertHash(hash);
            if (cancelled || alreadySeen) return;

            timer = setTimeout(() => {
                if (!cancelled) setOpen(true);
            }, 900);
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
            title: ANNOUNCEMENT.headline,
            body: ANNOUNCEMENT.body,
        });
    };

    const handleClose = () => {
        if (dontShowAgain) persistHash();
        setOpen(false);
    };

    const handleGotIt = () => {
        persistHash();
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
            <DialogContent
                className="sm:max-w-[480px] p-0 gap-0 overflow-hidden rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
                style={{
                    background: "var(--editor-sidebar-bg, #0b0c10)",
                    color: "var(--editor-fg, #e4e4e7)",
                    border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                }}
            >
                {/* Header */}
                <div className="px-5 pt-5 pb-3" style={{ borderBottom: "1px solid var(--editor-border, rgba(255,255,255,0.08))" }}>
                    <DialogHeader className="space-y-1">
                        <DialogTitle className="text-base font-semibold flex items-center gap-2" style={{ color: "var(--editor-fg, #e4e4e7)" }}>
                            <Megaphone className="h-4 w-4" style={{ color: "var(--editor-accent, #10b981)" }} />
                            {ANNOUNCEMENT.headline}
                        </DialogTitle>
                        <DialogDescription className="text-xs opacity-65" style={{ color: "var(--editor-fg, #a1a1aa)" }}>
                            Terminus Editor — v{APP_VERSION}
                        </DialogDescription>
                    </DialogHeader>
                </div>

                {/* Body */}
                <div className="px-5 py-4 space-y-4">
                    <p className="text-sm leading-relaxed opacity-85" style={{ color: "var(--editor-fg, #d4d4d8)" }}>
                        {ANNOUNCEMENT.body}
                    </p>

                    {/* Links */}
                    <div className="flex flex-wrap gap-2">
                        {ANNOUNCEMENT.links.map(({ label, url, icon: Icon }) => (
                            <a
                                key={label}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
                                style={{
                                    background: "var(--editor-hover-bg, rgba(255,255,255,0.05))",
                                    color: "var(--editor-fg, #e4e4e7)",
                                    border: "1px solid var(--editor-border, rgba(255,255,255,0.08))",
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--editor-accent, #10b981)"; }}
                                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--editor-border, rgba(255,255,255,0.08))"; }}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                {label}
                            </a>
                        ))}
                    </div>
                </div>

                {/* Footer */}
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
                        onClick={handleGotIt}
                        className="text-xs font-medium h-8 px-4 rounded-lg text-white transition-colors"
                        style={{ background: "var(--editor-accent, #10b981)" }}
                    >
                        Got it!
                    </button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
