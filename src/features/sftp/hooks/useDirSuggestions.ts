import { useCallback, useEffect, useRef } from "react";
import type { Socket } from "socket.io-client";
import { idb } from "@/lib/idb";
import { SocketEventConstants } from "@/lib/sockets/event-constants";

/** How many levels below the typed directory are suggested. */
const SUGGEST_DEPTH = 2;
const REQUEST_TIMEOUT_MS = 10_000;
const TABLE = "sftp_dir_suggestions" as const;

/** "/home/user/" -> "/home/user", "/" stays "/". */
export function normalizeDir(p: string): string {
  if (!p) return "/";
  const trimmed = p.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

export function joinDir(base: string, rel: string): string {
  return base === "/" ? `/${rel}` : `${base}/${rel}`;
}

interface TreeNode {
  name: string;
  path: string;
  children: TreeNode[] | null;
}

/** Collect directory paths relative to the root, e.g. ["projects", "projects/app"]. */
function flattenRelative(root: TreeNode): string[] {
  const out: string[] = [];
  const walk = (nodes: TreeNode[] | null, prefix: string) => {
    if (!Array.isArray(nodes)) return;
    for (const n of nodes) {
      if (!n?.name) continue;
      const rel = prefix ? `${prefix}/${n.name}` : n.name;
      out.push(rel);
      walk(n.children, rel);
    }
  };
  walk(root.children, "");
  return out.sort((a, b) => a.localeCompare(b));
}

const sameList = (a: string[], b: string[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

/**
 * Path-bar folder suggestions for one SFTP host.
 *
 * - `getCached(dir)`: instant answer from memory, then IndexedDB.
 * - `fetchFresh(dir)`: asks the server for directories two levels deep under
 *   `dir`, then writes IndexedDB only when the list changed. When the
 *   directory no longer exists (or is unreadable), the cached entry is deleted
 *   and `null` is returned.
 */
export function useDirSuggestions(socket: Socket | null | undefined, hostKey: string | undefined) {
  const memory = useRef(new Map<string, string[]>());
  const inflight = useRef(new Map<string, Promise<string[] | null | undefined>>());

  // A different host means a different filesystem.
  useEffect(() => {
    memory.current.clear();
    inflight.current.clear();
  }, [hostKey]);

  const keyFor = useCallback((dir: string) => `${hostKey}::${dir}`, [hostKey]);

  const getCached = useCallback(
    async (rawDir: string): Promise<string[] | null> => {
      if (!hostKey) return null;
      const dir = normalizeDir(rawDir);
      const hit = memory.current.get(dir);
      if (hit) return hit;
      try {
        const rec = await idb.getRawDb().table(TABLE).get(keyFor(dir));
        if (rec?.dirs) {
          memory.current.set(dir, rec.dirs);
          return rec.dirs;
        }
      } catch {
        /* IDB unavailable — suggestions just won't be cached */
      }
      return null;
    },
    [hostKey, keyFor],
  );

  /**
   * Resolves to the fresh list, `null` if the directory doesn't exist, or
   * `undefined` if the server couldn't be asked (offline / timeout) — in that
   * case the cache is left untouched.
   */
  const fetchFresh = useCallback(
    (rawDir: string): Promise<string[] | null | undefined> => {
      const dir = normalizeDir(rawDir);
      if (!socket || !hostKey) return Promise.resolve(undefined);
      const pending = inflight.current.get(dir);
      if (pending) return pending;

      const requestId = `dirsug-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      const promise = new Promise<string[] | null | undefined>((resolve) => {
        const finish = (v: string[] | null | undefined) => {
          clearTimeout(timer);
          socket.off(SocketEventConstants.SFTP_DIR_TREE, onTree);
          inflight.current.delete(dir);
          resolve(v);
        };
        const onTree = async (data: { root: TreeNode | null; requestId?: string; error?: string }) => {
          if (data?.requestId !== requestId) return;
          const store = idb.getRawDb().table(TABLE);
          // Missing / unreadable directory → drop the stale entry.
          if (data.error || !data.root || data.root.children === null) {
            memory.current.delete(dir);
            store.delete(keyFor(dir)).catch(() => {});
            return finish(null);
          }
          const dirs = flattenRelative(data.root);
          const prev = memory.current.get(dir) ?? (await store.get(keyFor(dir)).catch(() => null))?.dirs;
          memory.current.set(dir, dirs);
          if (!prev || !sameList(prev, dirs)) {
            store
              .put({ id: keyFor(dir), hostKey, dirPath: dir, dirs, updatedAt: Date.now() })
              .catch(() => {});
          }
          finish(dirs);
        };
        const timer = setTimeout(() => finish(undefined), REQUEST_TIMEOUT_MS);
        socket.on(SocketEventConstants.SFTP_DIR_TREE, onTree);
        socket.emit(SocketEventConstants.SFTP_GET_DIR_TREE, {
          dirPath: dir,
          depth: SUGGEST_DEPTH,
          requestId,
        });
      });
      inflight.current.set(dir, promise);
      return promise;
    },
    [socket, hostKey, keyFor],
  );

  return { getCached, fetchFresh };
}
