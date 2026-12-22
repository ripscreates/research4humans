(function () {
  "use strict";

  const STORAGE_KEY = "r4h_reading_mode";

  function getSavedMode() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "eli5" || saved === "academic") return saved;
    } catch (_) {}
    return "academic";
  }

  function applyMode(mode, persist) {
    const clean = mode === "eli5" ? "eli5" : "academic";
    document.documentElement.setAttribute("data-reading-mode", clean);
    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, clean);
      } catch (_) {}
    }

    document.querySelectorAll("[data-set-mode]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.setMode === clean));
    });

    document.querySelectorAll("[data-eli5]").forEach((node) => {
      if (!node.dataset.academic) {
        node.dataset.academic = node.innerHTML;
      }
      node.innerHTML = clean === "eli5" ? node.dataset.eli5 : node.dataset.academic;
    });

    window.dispatchEvent(new CustomEvent("r4h:modechange", { detail: { mode: clean } }));
  }

  function wireLiveRoutes() {
    const host = window.location.hostname || "";
    const isLocal = host === "127.0.0.1" || host === "localhost" || window.location.protocol === "file:";
    if (isLocal) return;

    document.querySelectorAll("[data-r4h-route]").forEach((link) => {
      const route = link.getAttribute("data-r4h-route");
      if (route) link.setAttribute("href", route);
    });
  }

  window.R4HMode = {
    get: () => document.documentElement.getAttribute("data-reading-mode") || "academic",
    set: (mode) => applyMode(mode, true),
  };

  function init() {
    wireLiveRoutes();
    const initial = getSavedMode();
    applyMode(initial, false);

    document.querySelectorAll("[data-set-mode]").forEach((btn) => {
      btn.addEventListener("click", () => applyMode(btn.dataset.setMode, true));
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
