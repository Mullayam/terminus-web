import { useEffect } from "react";

const SITE_URL = "https://terminus.enjoys.in";
const SITE_NAME = "Terminus Web by Enjoys";
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`;

interface SeoProps {
  /** Page title. Omit to leave `document.title` untouched (e.g. when the page sets its own). */
  title?: string;
  description?: string;
  /** Path (e.g. "/") used for canonical + og:url. Defaults to the current location. */
  path?: string;
  /** Absolute image URL for og:image / twitter:image. */
  image?: string;
  /** Keep this page out of search indexes (private / session-based routes). */
  noindex?: boolean;
}

type Slot = { selector: string; create: () => HTMLElement; attr: string };

function ensure({ selector, create }: Slot): HTMLElement {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  return el;
}

const meta = (key: "name" | "property", value: string): Slot => ({
  selector: `meta[${key}="${value}"]`,
  attr: "content",
  create: () => {
    const m = document.createElement("meta");
    m.setAttribute(key, value);
    return m;
  },
});

const canonicalSlot: Slot = {
  selector: 'link[rel="canonical"]',
  attr: "href",
  create: () => {
    const l = document.createElement("link");
    l.setAttribute("rel", "canonical");
    return l;
  },
};

/**
 * Lightweight per-route head manager (no extra dependency).
 *
 * The static tags in `index.html` are what crawlers and link-preview bots
 * (WhatsApp, Slack, Discord, LinkedIn, X…) read, since they do not run JS.
 * This component keeps the in-browser head in sync while navigating the SPA
 * and restores the previous values on unmount.
 */
export function Seo({ title, description, path, image, noindex }: SeoProps) {
  useEffect(() => {
    const url = SITE_URL + (path ?? window.location.pathname);
    const restore: Array<() => void> = [];

    const set = (slot: Slot, value: string | undefined) => {
      if (value === undefined) return;
      const el = ensure(slot);
      const prev = el.getAttribute(slot.attr);
      el.setAttribute(slot.attr, value);
      restore.push(() => {
        if (prev === null) el.removeAttribute(slot.attr);
        else el.setAttribute(slot.attr, prev);
      });
    };

    if (title !== undefined) {
      const prevTitle = document.title;
      document.title = title;
      restore.push(() => {
        document.title = prevTitle;
      });
      set(meta("name", "title"), title);
      set(meta("property", "og:title"), title);
      set(meta("name", "twitter:title"), title);
    }

    if (description !== undefined) {
      set(meta("name", "description"), description);
      set(meta("property", "og:description"), description);
      set(meta("name", "twitter:description"), description);
    }

    set(canonicalSlot, url);
    set(meta("property", "og:url"), url);
    set(meta("name", "twitter:url"), url);
    set(meta("property", "og:site_name"), SITE_NAME);
    set(meta("property", "og:image"), image ?? DEFAULT_IMAGE);
    set(meta("name", "twitter:image"), image ?? DEFAULT_IMAGE);

    if (noindex) {
      const robots = "noindex, nofollow, noarchive";
      set(meta("name", "robots"), robots);
      set(meta("name", "googlebot"), robots);
    }

    return () => restore.reverse().forEach((fn) => fn());
  }, [title, description, path, image, noindex]);

  return null;
}

export default Seo;
