/**
 * @module lib/idb/seenAlerts
 *
 * Content-hash deduplication for UI alerts and announcement dialogs backed by IndexedDB.
 *
 * Computes a deterministic SHA-256 hash over an alert's kind + title + body so:
 *   - Identical alerts are never shown again once stored in IndexedDB (`dismissed_alerts`).
 *   - Any update to the alert body or new alert produces a distinct hash and is shown automatically.
 */
import { idb, type DismissedAlertRecord } from "./index";

const FALLBACK_PREFIX = "terminus-alert-seen:";

function normalizeAlertInput(kind: string, title: string, body: string): string {
    const clean = (s: string) => s.replace(/\s+/g, " ").trim();
    return `${clean(kind)}::${clean(title)}::${clean(body)}`;
}

/** Deterministic hex hash fallback (FNV-1a 64-bit split) when SubtleCrypto is unavailable. */
function fnvHex(input: string): string {
    let h1 = 0x811c9dc5;
    let h2 = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
        const ch = input.charCodeAt(i);
        h1 ^= ch;
        h1 = Math.imul(h1, 0x01000193);
        h2 ^= (ch ^ (i & 0xff));
        h2 = Math.imul(h2, 0x01000193);
    }
    return (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0");
}

/** Compute a stable SHA-256 hex digest identifying the alert's content. */
export async function computeAlertHash(
    kind: string,
    title: string,
    body: string,
): Promise<string> {
    const normalized = normalizeAlertInput(kind, title, body);
    try {
        if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
            const bytes = new TextEncoder().encode(normalized);
            const digest = await crypto.subtle.digest("SHA-256", bytes);
            return Array.from(new Uint8Array(digest))
                .map((b) => b.toString(16).padStart(2, "0"))
                .join("");
        }
    } catch {
        /* Fall back to synchronous hash in non-secure contexts */
    }
    return fnvHex(normalized);
}

/** Check whether an alert with this content hash already exists in IndexedDB. */
export async function hasSeenAlertHash(hash: string): Promise<boolean> {
    try {
        if (await idb.has("dismissed_alerts", hash)) {
            return true;
        }
    } catch {
        /* ignore IDB open issues */
    }
    try {
        return localStorage.getItem(`${FALLBACK_PREFIX}${hash}`) === "1";
    } catch {
        return false;
    }
}

/** Record an alert content hash in IndexedDB so the same body is not shown again. */
export async function markAlertHashSeen(
    entry: Omit<DismissedAlertRecord, "seenAt">,
): Promise<void> {
    try {
        localStorage.setItem(`${FALLBACK_PREFIX}${entry.hash}`, "1");
    } catch {
        /* ignore */
    }
    try {
        await idb.putItem("dismissed_alerts", {
            ...entry,
            seenAt: Date.now(),
        });
    } catch {
        /* ignore */
    }
}
