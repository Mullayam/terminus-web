import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Folder, Loader2, Pencil } from 'lucide-react';
import { joinDir, normalizeDir } from '../hooks/useDirSuggestions';

/** Wait this long after a trailing "/" before asking the server. */
const FETCH_DEBOUNCE_MS = 450;
const MAX_SUGGESTIONS = 200;

interface Props {
    currentPath: string;
    loading: boolean;
    handleSetCurrentDir: (path: string) => void;
    /** Cached (memory/IndexedDB) relative dirs under `dir`, or null if none cached. */
    getCachedSuggestions: (dir: string) => Promise<string[] | null>;
    /** Fresh relative dirs under `dir` from the server; null = dir missing, undefined = unavailable. */
    fetchSuggestions: (dir: string) => Promise<string[] | null | undefined>;
}

interface Suggestion {
    /** Absolute path to navigate to. */
    full: string;
    /** Path relative to the typed directory, shown in the list. */
    rel: string;
    depth: number;
}

/** "/home/mul" -> { base: "/home", fragment: "mul" }; "/home/" -> { base: "/home", fragment: "" } */
function splitInput(input: string) {
    const idx = input.lastIndexOf('/');
    return {
        base: idx <= 0 ? '/' : input.slice(0, idx),
        fragment: input.slice(idx + 1),
    };
}

function parentDir(dir: string) {
    if (dir === '/') return null;
    const idx = dir.lastIndexOf('/');
    return idx <= 0 ? '/' : dir.slice(0, idx);
}

/** Filter a cached list (relative to `source`) for what the user typed. */
function buildSuggestions(source: string, dirs: string[], input: string): Suggestion[] {
    // Part of the input below `source`, e.g. source "/home", input "/home/mu" -> "mu"
    const query = input.slice(source === '/' ? 1 : source.length + 1);
    const q = query.toLowerCase();
    const querySegs = query.split('/');
    const typedBase = splitInput(input).base;
    const out: Suggestion[] = [];
    for (const rel of dirs) {
        if (!rel.toLowerCase().startsWith(q)) continue;
        const segs = rel.split('/');
        // Hide dot-folders unless the user typed the dot for that segment
        if (segs.some((s, i) => s.startsWith('.') && !(querySegs[i] ?? '').startsWith('.'))) continue;
        // Display relative to the directory the user is currently in
        const full = joinDir(source, rel);
        const shown = typedBase === '/' ? full.slice(1) : full.slice(typedBase.length + 1);
        out.push({ full, rel: shown, depth: shown.split('/').length });
        if (out.length >= MAX_SUGGESTIONS) break;
    }
    return out;
}

export default function PathBreadcrumb({
    currentPath,
    loading,
    handleSetCurrentDir,
    getCachedSuggestions,
    fetchSuggestions,
}: Props) {
    const [editMode, setEditMode] = useState(false);
    const [tempPath, setTempPath] = useState(currentPath);
    const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [fetching, setFetching] = useState(false);
    // Index of the highlighted suggestion during keyboard navigation (-1 = none)
    const [activeIndex, setActiveIndex] = useState(-1);
    const inputRef = useRef<HTMLInputElement>(null);
    const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
    // Bumped on every keystroke so late async results for old input are ignored
    const seqRef = useRef(0);
    // True once the edit is committed/cancelled, so a late blur can't navigate again
    const closedRef = useRef(true);

    const splitedPath = useMemo(() => currentPath.split('/').filter(Boolean), [currentPath]);

    // Latest callbacks without re-running the effect when parents re-render
    const cacheRef = useRef(getCachedSuggestions);
    cacheRef.current = getCachedSuggestions;
    const fetchRef = useRef(fetchSuggestions);
    fetchRef.current = fetchSuggestions;

    useEffect(() => {
        if (!editMode) return;
        const seq = ++seqRef.current;
        const input = tempPath;
        if (!input.startsWith('/')) {
            setSuggestions([]);
            setFetching(false);
            return;
        }
        const { base } = splitInput(input);

        /** Show what we have cached: the typed dir, else its parent (depth-2 covers it). */
        const showCached = async () => {
            for (let dir: string | null = base, hops = 0; dir && hops < 2; dir = parentDir(dir), hops++) {
                const dirs = await cacheRef.current(dir);
                if (seq !== seqRef.current) return;
                if (dirs) {
                    setSuggestions(buildSuggestions(dir, dirs, input));
                    setShowSuggestions(true);
                    return;
                }
            }
            setSuggestions([]);
        };
        showCached();

        // Only hit the server once the user ends with "/" and pauses.
        if (!input.endsWith('/')) {
            setFetching(false);
            return;
        }
        const dir = normalizeDir(input);
        const timer = setTimeout(async () => {
            setFetching(true);
            setShowSuggestions(true);
            const dirs = await fetchRef.current(dir);
            if (seq !== seqRef.current) return;
            setFetching(false);
            if (dirs === undefined) return; // offline — keep cached view
            setSuggestions(dirs ? buildSuggestions(dir, dirs, input) : []);
        }, FETCH_DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [tempPath, editMode]);

    // Reset the highlight whenever the suggestion list changes
    useEffect(() => {
        setActiveIndex(-1);
    }, [suggestions]);

    // Keep the highlighted suggestion visible while navigating with the keyboard
    useEffect(() => {
        if (activeIndex >= 0) {
            itemRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
        }
    }, [activeIndex]);

    const close = () => {
        closedRef.current = true;
        seqRef.current++;
        setEditMode(false);
        setShowSuggestions(false);
        setFetching(false);
    };

    const navigate = (target: string) => {
        if (!target) return;
        const dest = target.startsWith('/') ? normalizeDir(target) : target;
        if (dest !== normalizeDir(currentPath)) handleSetCurrentDir(dest);
    };

    const handleEdit = () => {
        // Start with a trailing slash so the current dir's folders load right away
        setTempPath(currentPath === '/' || !currentPath ? '/' : `${normalizeDir(currentPath)}/`);
        closedRef.current = false;
        setEditMode(true);
        setTimeout(() => inputRef.current?.focus(), 0);
    };

    const handleInputBlur = () => {
        if (closedRef.current) return;
        close();
        navigate(tempPath);
    };

    const handleSuggestionPick = (s: Suggestion) => {
        setTempPath(s.full);
        close();
        navigate(s.full);
    };

    const handleInputKeyDown = (e: React.KeyboardEvent) => {
        const hasSuggestions = showSuggestions && suggestions.length > 0;

        if (e.key === 'ArrowDown' && hasSuggestions) {
            e.preventDefault();
            setActiveIndex((i) => (i + 1) % suggestions.length);
        } else if (e.key === 'ArrowUp' && hasSuggestions) {
            e.preventDefault();
            setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
        } else if (e.key === 'Tab' && hasSuggestions) {
            // Complete into the folder and load its children
            e.preventDefault();
            const s = suggestions[activeIndex >= 0 ? activeIndex : 0];
            setTempPath(`${s.full}/`);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const target = activeIndex >= 0 ? suggestions[activeIndex].full : tempPath;
            close();
            navigate(target);
        } else if (e.key === 'Escape') {
            e.preventDefault();
            if (showSuggestions) {
                setShowSuggestions(false);
                setActiveIndex(-1);
            } else {
                setTempPath(currentPath);
                close();
            }
        }
    };

    return (
        <div className="relative">

            <div className="flex items-center space-x-1 text-xs text-zinc-400">
                {!loading ? (
                    editMode ? (
                        <input
                            ref={inputRef}
                            value={tempPath}
                            onChange={(e) => {
                                setTempPath(e.target.value);
                                setShowSuggestions(true);
                            }}
                            onBlur={handleInputBlur}
                            onKeyDown={handleInputKeyDown}
                            spellCheck={false}
                            autoComplete="off"
                            className="border border-emerald-500/40 px-2.5 py-1 font-mono whitespace-nowrap rounded-lg w-80 sm:w-96 text-emerald-300 bg-[#09090b] outline-none ring-1 ring-emerald-500/20"
                        />
                    ) :
                        <div className='flex items-center gap-2'>
                            <div className='border border-white/[0.08] px-2.5 py-1 bg-[#09090b] rounded-lg font-mono whitespace-nowrap flex items-center gap-0.5'>
                                <span className="text-zinc-600">/</span>
                                {
                                    splitedPath.map((item: string, index: number) => {
                                        const fullPath = splitedPath.slice(0, index + 1).join('/');
                                        return (
                                            <React.Fragment key={fullPath}>
                                                <span
                                                    onClick={() => handleSetCurrentDir(`/${fullPath}`)}
                                                    className={`hover:underline cursor-pointer hover:text-emerald-400 transition-colors ${index === splitedPath.length - 1 ? 'font-semibold text-emerald-400' : 'text-zinc-300'
                                                        }`}
                                                >
                                                    {item}
                                                </span>
                                                <span className="text-zinc-600">/</span>

                                            </React.Fragment>
                                        );
                                    })
                                }
                            </div>

                            <button
                                type="button"
                                onClick={() => handleEdit()}
                                title="Edit remote path"
                                className="p-1.5 rounded-md text-zinc-500 hover:text-emerald-400 hover:bg-white/[0.05] transition-colors"
                            >
                                <Pencil className="w-3.5 h-3.5" />
                            </button>
                        </div>
                ) : (
                    <Skeleton className="h-7 w-80 sm:w-96 bg-white/[0.06]" />
                )}
            </div>

            {/* Autocomplete Suggestions */}
            {editMode && showSuggestions && (suggestions.length > 0 || fetching) && (
                <div className="scrollbar-green absolute z-50 mt-1.5 w-80 sm:w-96 bg-[#0f1014]/95 backdrop-blur-xl border border-white/[0.1] rounded-xl shadow-2xl text-emerald-400 p-1.5 max-h-72 overflow-y-auto">
                    {fetching && (
                        <div className="flex items-center gap-2 px-2 py-1 text-[11px] text-muted-foreground">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            {suggestions.length ? 'Refreshing folders…' : 'Loading folders…'}
                        </div>
                    )}
                    {suggestions.map((s, index) => {
                        const slash = s.rel.lastIndexOf('/');
                        const parent = slash >= 0 ? s.rel.slice(0, slash + 1) : '';
                        const name = s.rel.slice(slash + 1);
                        return (
                            <div
                                key={s.full}
                                ref={(el) => (itemRefs.current[index] = el)}
                                // mousedown + preventDefault keeps the input focused (no blur race)
                                onMouseDown={(e) => {
                                    e.preventDefault();
                                    handleSuggestionPick(s);
                                }}
                                onMouseEnter={() => setActiveIndex(index)}
                                title={s.full}
                                style={{ paddingLeft: `${0.5 + (s.depth - 1) * 1}rem` }}
                                className={`flex items-center gap-2 font-mono whitespace-nowrap overflow-hidden pr-2 py-1 rounded text-xs transition-colors duration-150 cursor-pointer ${index === activeIndex
                                    ? 'bg-[#2a2b36] text-green-300'
                                    : 'text-green-400 hover:bg-[#2a2b36] hover:text-green-300'
                                    }`}
                            >
                                <Folder className={`h-3.5 w-3.5 shrink-0 ${s.depth > 1 ? 'text-yellow-500/70' : 'text-yellow-400'}`} />
                                <span className="truncate">
                                    {parent && <span className="text-muted-foreground">{parent}</span>}
                                    {name}/
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
