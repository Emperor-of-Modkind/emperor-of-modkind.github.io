// Shared title bar behavior: theme toggle, mobile navigation menu, copy buttons,
// seamless tab navigation, and dual-axis kingdom parallax backdrop.
import { initParallax, setParallaxTab, refreshParallaxScroll } from "./parallax.js";

const THEME_KEY = "emm-site-theme";
const PAGE_CACHE = new Map();

const TAB_ROUTES = [
  { page: "index.html", index: 0, init: null },
  { page: "wiki.html", index: 1, init: () => import("./wiki.js").then((m) => m.initWiki()) },
  { page: "patch-notes.html", index: 2, init: () => import("./patch-notes.js").then((m) => m.initPatchNotes()) },
  { page: "downloads.html", index: 3, init: () => import("./downloads.js").then((m) => m.initDownloads()) },
];

function resolveTabRoute(urlLike) {
  let url;
  try {
    url = new URL(urlLike, window.location.href);
  } catch {
    return null;
  }
  if (url.origin !== window.location.origin) return null;

  const parts = url.pathname.split("/").filter(Boolean);
  // Don't hijack /open/ redirect page
  if (parts.includes("open")) return null;

  const last = parts[parts.length - 1] || "index.html";
  const normalized = last.endsWith(".html") ? last : "index.html";
  return TAB_ROUTES.find((route) => route.page === normalized) || null;
}

function getPreferredTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === "dark") {
    root.setAttribute("data-theme", "dark");
  } else {
    root.removeAttribute("data-theme");
  }

  const toggle = document.querySelector("[data-theme-toggle]");
  if (toggle) {
    const isDark = theme === "dark";
    toggle.setAttribute("aria-pressed", String(isDark));
    toggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
  }
}

function bindCopyButtons(root = document) {
  root.querySelectorAll("[data-copy-target]").forEach((btn) => {
    if (btn.dataset.copyBound === "1") return;
    btn.dataset.copyBound = "1";
    btn.addEventListener("click", async () => {
      const block = btn.closest(".code-block");
      const code = block?.querySelector("pre")?.textContent?.trim() ?? "";
      if (!code) return;
      const icon = btn.querySelector("i");
      const prevLabel = btn.getAttribute("aria-label") || "Copy command";
      try {
        await navigator.clipboard.writeText(code);
        if (icon) icon.className = "fa-solid fa-check";
        btn.setAttribute("aria-label", "Copied");
        btn.classList.add("is-copied");
        setTimeout(() => {
          if (icon) icon.className = "fa-regular fa-copy";
          btn.setAttribute("aria-label", prevLabel);
          btn.classList.remove("is-copied");
        }, 1600);
      } catch {
        if (icon) icon.className = "fa-solid fa-xmark";
        btn.setAttribute("aria-label", "Copy failed");
        setTimeout(() => {
          if (icon) icon.className = "fa-regular fa-copy";
          btn.setAttribute("aria-label", prevLabel);
        }, 1600);
      }
    });
  });
}

function updateActiveNav(route) {
  document.querySelectorAll("[data-nav-links] .nav-link").forEach((link) => {
    const linkRoute = resolveTabRoute(link.href);
    if (linkRoute && route && linkRoute.page === route.page) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function closeMobileMenu() {
  const menuBtn = document.querySelector("[data-menu-toggle]");
  const navLinks = document.querySelector("[data-nav-links]");
  if (menuBtn && navLinks && navLinks.classList.contains("is-open")) {
    navLinks.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
  }
}

let activeNavToken = 0;

async function navigateToUrl(targetUrl, { push = true } = {}) {
  const url = new URL(targetUrl, window.location.href);
  const targetRoute = resolveTabRoute(url);
  if (!targetRoute) {
    window.location.href = url.href;
    return;
  }

  const token = ++activeNavToken;

  // Immediately pan the kingdom and update active tab indicator for responsive feel
  setParallaxTab(targetRoute.index);
  updateActiveNav(targetRoute);
  closeMobileMenu();

  const cacheKey = `${url.origin}${url.pathname}`;
  let html = PAGE_CACHE.get(cacheKey);
  if (!html) {
    try {
      const res = await fetch(cacheKey, { credentials: "same-origin" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      html = await res.text();
      PAGE_CACHE.set(cacheKey, html);
    } catch {
      window.location.href = url.href;
      return;
    }
  }

  // If another navigation started while fetching, abort this stale swap
  if (token !== activeNavToken) return;

  const parsed = new DOMParser().parseFromString(html, "text/html");
  const nextMain = parsed.querySelector("main");
  const currentMain = document.querySelector("main");
  if (!nextMain || !currentMain) {
    window.location.href = url.href;
    return;
  }

  const importedMain = document.importNode(nextMain, true);
  importedMain.classList.add("is-page-entering");
  importedMain.addEventListener(
    "animationend",
    () => importedMain.classList.remove("is-page-entering"),
    { once: true }
  );
  currentMain.replaceWith(importedMain);

  if (parsed.title) {
    document.title = parsed.title;
  }
  const nextDesc = parsed.querySelector('meta[name="description"]')?.getAttribute("content");
  const currentDesc = document.querySelector('meta[name="description"]');
  if (nextDesc && currentDesc) {
    currentDesc.setAttribute("content", nextDesc);
  }

  if (push) {
    window.history.pushState({ tabIndex: targetRoute.index }, "", url.href);
  }

  if (url.hash) {
    const targetEl = document.getElementById(url.hash.slice(1));
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "instant", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  } else {
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  bindCopyButtons(importedMain);

  if (typeof targetRoute.init === "function") {
    try {
      await targetRoute.init();
    } catch (err) {
      console.error(`Failed to initialize ${targetRoute.page}:`, err);
    }
  }

  refreshParallaxScroll();
}

function initTabRouter() {
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const link = event.target.closest?.("a[href]");
    if (!link) return;
    if (link.target && link.target !== "_self") return;
    if (link.hasAttribute("download")) return;

    const href = link.getAttribute("href");
    if (!href || href.startsWith("#")) return;

    const targetUrl = new URL(link.href, window.location.href);
    const targetRoute = resolveTabRoute(targetUrl);
    if (!targetRoute) return;

    const samePath =
      targetUrl.origin === window.location.origin &&
      targetUrl.pathname === window.location.pathname &&
      targetUrl.search === window.location.search;

    if (samePath) {
      if (targetUrl.hash) return; // Allow native same-page hash scrolling
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
      closeMobileMenu();
      return;
    }

    event.preventDefault();
    navigateToUrl(targetUrl, { push: true });
  });

  window.addEventListener("popstate", () => {
    const targetRoute = resolveTabRoute(window.location.href);
    if (targetRoute) {
      navigateToUrl(window.location.href, { push: false });
    }
  });
}

let lightboxDialog = null;

function ensureLightbox() {
  if (lightboxDialog && lightboxDialog.isConnected) return lightboxDialog;

  const dialog = document.createElement("dialog");
  dialog.className = "lightbox-dialog";
  dialog.setAttribute("closedby", "any");
  dialog.setAttribute("aria-label", "Screenshot preview");
  dialog.innerHTML = `
    <div class="lightbox-shell">
      <div class="lightbox-header">
        <p class="lightbox-caption" data-lightbox-caption></p>
        <button type="button" class="icon-btn icon-only lightbox-close" data-lightbox-close aria-label="Close preview">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>
      <div class="lightbox-body">
        <img src="" alt="" data-lightbox-img />
      </div>
    </div>
  `;

  dialog.querySelector("[data-lightbox-close]")?.addEventListener("click", () => {
    dialog.close();
  });

  // Fallback light-dismiss on backdrop click for browsers without closedby="any"
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  document.body.appendChild(dialog);
  lightboxDialog = dialog;
  return dialog;
}

function initLightbox() {
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest?.("[data-lightbox-src]");
    if (!trigger) return;

    const src = trigger.getAttribute("data-lightbox-src");
    if (!src) return;

    const dialog = ensureLightbox();
    const img = dialog.querySelector("[data-lightbox-img]");
    const caption = dialog.querySelector("[data-lightbox-caption]");
    if (img) {
      img.src = src;
      img.alt = trigger.getAttribute("data-lightbox-alt") || "";
    }
    if (caption) {
      caption.textContent = trigger.getAttribute("data-lightbox-caption") || "";
    }

    if (!dialog.open) {
      dialog.showModal();
    }
  });
}

export function initNav() {
  applyTheme(getPreferredTheme());
  const currentRoute = resolveTabRoute(window.location.href);
  initParallax(currentRoute ? currentRoute.index : 0);

  const themeToggle = document.querySelector("[data-theme-toggle]");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
      const next = current === "dark" ? "light" : "dark";
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  }

  // Mobile nav menu toggle
  const menuBtn = document.querySelector("[data-menu-toggle]");
  const navLinks = document.querySelector("[data-nav-links]");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  bindCopyButtons(document);
  initLightbox();
  initTabRouter();
}

initNav();
