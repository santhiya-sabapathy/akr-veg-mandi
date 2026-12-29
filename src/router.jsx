import { createContext, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { MOTION_OK, scrollToY } from "./animations/scrollAnimations";
import { ADMIN_URL, OLD_LINKS, pathOf, routeFor } from "./routes";

// Each page's code is only downloaded when it is needed.
const LOAD = {
  home: () => import("./pages/HomePage"),
  about: () => import("./pages/AboutPage"),
  products: () => import("./pages/ProductsPage"),
  farmers: () => import("./pages/FarmersPage"),
  contact: () => import("./pages/ContactPage"),
  admin: () => import("./admin/AdminPanel"),
  missing: () => import("./pages/NotFoundPage"),
};

const read = () => ({ ...routeFor(location.pathname), search: location.search });
const loadPage = async (id) => (await LOAD[id]()).default;

const Ctx = createContext(null);
export const useRoute = () => useContext(Ctx);

let go; // set while the provider is mounted
let entry = 0; // this history entry, for remembering how far each page was scrolled
const scrolled = new Map();

const remember = () => scrolled.set(entry, scrollY);
const KEY = "akrScroll"; // survives a reload, or a phone closing the tab while WhatsApp is open

/** Changes the address. quiet: stay where we are on the page, as when a filter changes. */
export function navigate(to, { replace = false, quiet = false } = {}) {
  remember();
  if (!replace) entry = Date.now();
  history[replace ? "replaceState" : "pushState"]({ entry }, "", to);
  go?.({ quiet });
}

/** Sends old one-page links to the page that replaced them. */
function forwardOldLink() {
  const id = location.pathname === "/" && OLD_LINKS[location.hash.slice(1)];
  if (id) history.replaceState({ entry }, "", pathOf(id));
  return !!id;
}

/** Call once before the first render, so the first page appears whole. */
export async function firstRoute() {
  forwardOldLink();
  if (ADMIN_URL && read().id === "admin") {
    location.replace(ADMIN_URL);
    await new Promise(() => {}); // nothing to show while the browser leaves
  }
  history.scrollRestoration = "manual";
  entry = history.state?.entry ?? Date.now();
  history.replaceState({ entry }, "");
  let y = 0;
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY));
    if (kept?.entry === entry) y = kept.y;
  } catch {
    /* start at the top */
  }
  const route = read();
  return { route, Page: await loadPage(route.id), y };
}

export function RouterProvider({ first, children }) {
  const [now, setNow] = useState(first);

  useEffect(() => {
    let latest = 0;
    let shown = first.route.id;
    go = async ({ quiet = false, y = 0 } = {}) => {
      const turn = ++latest, route = read();
      let Page;
      try {
        Page = await loadPage(route.id);
      } catch {
        return location.reload(); // the site was updated since this tab was opened
      }
      if (turn !== latest) return;
      const same = shown === route.id;
      shown = route.id;
      const swap = () => {
        flushSync(() => setNow({ route, Page }));
        if (!quiet) scrollToY(y);
        if (!same) document.getElementById("main")?.focus({ preventScroll: true });
      };
      if (same || !document.startViewTransition || !matchMedia(MOTION_OK).matches) return swap();
      document.startViewTransition(swap).ready.catch(() => {}); // skipped transitions still swap the page
    };

    const onClick = (e) => {
      const a = e.target.closest?.("a[href]");
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute("download")) return;
      const url = new URL(a.href);
      if (url.origin !== location.origin || url.hash || routeFor(url.pathname).id === "missing") return;
      e.preventDefault();
      navigate(url.pathname + url.search, { replace: url.pathname + url.search === location.pathname + location.search });
    };
    // Start fetching a page as soon as someone points at its link.
    const onAim = (e) => {
      const a = e.target.closest?.('a[href^="/"]');
      if (a && !a.target) LOAD[routeFor(new URL(a.href).pathname).id]().catch(() => {});
    };
    const onPop = () => {
      remember();
      entry = history.state?.entry ?? Date.now();
      go({ y: scrolled.get(entry) ?? 0 });
    };
    const onHash = () => forwardOldLink() && go();
    const onLeave = () => {
      try {
        sessionStorage.setItem(KEY, JSON.stringify({ entry, y: scrollY }));
      } catch {
        /* the page will reopen at the top */
      }
    };
    if (first.y) scrollToY(first.y);
    addEventListener("pagehide", onLeave);
    document.addEventListener("click", onClick);
    document.addEventListener("pointerover", onAim, { passive: true });
    addEventListener("popstate", onPop);
    addEventListener("hashchange", onHash);
    return () => {
      latest = Infinity;
      go = undefined;
      removeEventListener("pagehide", onLeave);
      document.removeEventListener("click", onClick);
      document.removeEventListener("pointerover", onAim);
      removeEventListener("popstate", onPop);
      removeEventListener("hashchange", onHash);
    };
  }, [first]);

  return <Ctx.Provider value={now}>{children}</Ctx.Provider>;
}
