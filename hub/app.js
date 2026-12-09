(() => {
  const TAB_KEYS = {
    "1": "overview",
    "2": "web3d",
    "3": "appai",
    "4": "media",
    "5": "babi",
    "6": "design"
  };

  const tabButtons = Array.from(document.querySelectorAll(".tab-btn[data-tab]"));
  const panels = Array.from(document.querySelectorAll(".view-panel[data-panel]"));
  const frame3d = document.getElementById("frame-3d");
  const ph3d = document.getElementById("ph-3d");
  const frameApp = document.getElementById("frame-app");
  const phApp = document.getElementById("ph-app");
  const storyVideo = document.getElementById("story-video");
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const lblFullscreen = document.getElementById("lbl-fullscreen");
  const presenterBar = document.querySelector(".presenter-bar");

  /** Keep embedded Web 3D / App AI stage height exact regardless of topbar wrap height. */
  function syncStageHeight() {
    const activePanel = document.querySelector(".view-panel.active");
    const stageBar = activePanel ? activePanel.querySelector(".stage-bar") : null;
    const chromeH =
      (presenterBar ? presenterBar.offsetHeight : 58) +
      (stageBar ? stageBar.offsetHeight : 0);
    document.documentElement.style.setProperty("--chrome-h", `${chromeH}px`);
  }

  /** Lazy-load an embedded live app iframe on first visit and hide its placeholder once loaded. */
  function ensureIframeLoaded(frameEl, placeholderEl) {
    if (!frameEl || frameEl.getAttribute("src")) return;
    const src = frameEl.getAttribute("data-src");
    if (!src) return;
    frameEl.addEventListener(
      "load",
      () => {
        if (placeholderEl) placeholderEl.classList.add("hidden");
      },
      { once: true }
    );
    frameEl.setAttribute("src", src);
  }

  /** Force-reload an already mounted iframe (e.g. reset 3D camera or App state). */
  function reloadIframe(frameEl, placeholderEl) {
    if (!frameEl) return;
    const src = frameEl.getAttribute("data-src");
    if (!src) return;
    if (placeholderEl) placeholderEl.classList.remove("hidden");
    frameEl.addEventListener(
      "load",
      () => {
        if (placeholderEl) placeholderEl.classList.add("hidden");
      },
      { once: true }
    );
    frameEl.setAttribute("src", src);
  }

  /** Switch the active presenter panel and update URL hash without leaving history clutter. */
  function activateTab(tabName, updateHash = true) {
    const exists = panels.some((p) => p.dataset.panel === tabName);
    const target = exists ? tabName : "overview";

    tabButtons.forEach((btn) => {
      const isMatch = btn.dataset.tab === target;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-pressed", String(isMatch));
      if (isMatch && typeof btn.scrollIntoView === "function") {
        btn.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    });

    panels.forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.panel === target);
    });

    // Pause video cleanly when navigating away so stage audio never leaks
    if (target !== "media" && storyVideo && !storyVideo.paused) {
      storyVideo.pause();
    }

    if (target === "web3d") ensureIframeLoaded(frame3d, ph3d);
    if (target === "appai") ensureIframeLoaded(frameApp, phApp);

    requestAnimationFrame(syncStageHeight);

    if (updateHash) {
      history.replaceState(null, "", `#${target}`);
    }
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tab));
  });

  document.querySelectorAll("[data-jump]").forEach((el) => {
    el.addEventListener("click", () => activateTab(el.getAttribute("data-jump")));
  });

  const btnReload3d = document.getElementById("btn-reload-3d");
  if (btnReload3d) {
    btnReload3d.addEventListener("click", () => reloadIframe(frame3d, ph3d));
  }

  const btnReloadApp = document.getElementById("btn-reload-app");
  if (btnReloadApp) {
    btnReloadApp.addEventListener("click", () => reloadIframe(frameApp, phApp));
  }

  function syncFullscreenLabel() {
    if (!lblFullscreen) return;
    lblFullscreen.textContent = document.fullscreenElement ? "Thoát toàn màn" : "Toàn màn hình";
  }

  if (btnFullscreen) {
    btnFullscreen.addEventListener("click", async () => {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch (_) {
        // Fullscreen may be blocked inside embedded sandboxes; ignore cleanly
      }
      syncFullscreenLabel();
    });
    document.addEventListener("fullscreenchange", syncFullscreenLabel);
  }

  // Keyboard shortcuts for smooth stage switching (1..6, F for fullscreen)
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (TAB_KEYS[e.key]) {
      e.preventDefault();
      activateTab(TAB_KEYS[e.key]);
      return;
    }

    if (e.key === "f" || e.key === "F") {
      if (btnFullscreen) btnFullscreen.click();
    }
  });

  window.addEventListener("resize", syncStageHeight);

  // Restore tab from URL hash if bookmarked (e.g., #web3d, #babi)
  const initialHash = window.location.hash.replace("#", "").trim();
  if (initialHash) {
    activateTab(initialHash, false);
  }
  syncStageHeight();
})();
