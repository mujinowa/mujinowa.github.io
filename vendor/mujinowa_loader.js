// mujinowa Non-Freezing Loading Progress Controller (`site/vendor/mujinowa_loader.js`)
// Strict Anti-Slop compliance: zero backdrop-filter, zero rounded pill > 4px (50% ring only), zero emojis.

export function initMujinowaLoader(THREE, initialLabel = "3Dモデル・音響を読み込み中") {
  const root = document.getElementById("mj-loader");
  const fill = document.getElementById("mj-loader-fill");
  const text = document.getElementById("mj-loader-status");
  let currentPct = 8;
  let finished = false;

  function setProgress(pct, label) {
    if (finished) return;
    currentPct = Math.max(currentPct, Math.min(100, Math.round(pct)));
    if (fill) fill.style.width = `${currentPct}%`;
    if (text) text.textContent = `${label || initialLabel}  ${currentPct}%`;
  }

  setProgress(8, initialLabel);

  if (THREE && THREE.DefaultLoadingManager) {
    const mgr = THREE.DefaultLoadingManager;
    const prevStart = mgr.onStart;
    const prevProg = mgr.onProgress;
    const prevLoad = mgr.onLoad;

    mgr.onStart = function (url, loaded, total) {
      setProgress(12, initialLabel);
      if (typeof prevStart === "function") prevStart.call(this, url, loaded, total);
    };
    mgr.onProgress = function (url, loaded, total) {
      const ratio = total > 0 ? loaded / total : 0.5;
      setProgress(12 + ratio * 76, initialLabel);
      if (typeof prevProg === "function") prevProg.call(this, url, loaded, total);
    };
    mgr.onLoad = function () {
      setProgress(92, "シェーダ・空間を初期化中");
      if (typeof prevLoad === "function") prevLoad.call(this);
    };
  }

  function yieldFrame(label, pct) {
    if (typeof pct === "number") setProgress(pct, label);
    return new Promise((resolve) => {
      requestAnimationFrame(() => setTimeout(resolve, 0));
    });
  }

  function finish() {
    if (finished) return;
    finished = true;
    if (fill) fill.style.width = "100%";
    if (text) text.textContent = "準備完了  100%";
    if (root) {
      root.classList.add("is-done");
      setTimeout(() => {
        if (root && root.parentNode) root.style.display = "none";
      }, 280);
    }
  }

  // Safety fallback so a slow optional asset never traps the player
  setTimeout(() => {
    if (!finished) finish();
  }, 8500);

  return { setProgress, yieldFrame, finish };
}
