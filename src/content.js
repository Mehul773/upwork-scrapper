/**
 * content.js — injects the "Copy as JSON" buttons and handles the copy.
 *
 * Two mount points:
 *   - Detail page  → one floating button bottom-right.
 *   - Search list  → a small "JSON" button on each job card.
 *
 * Upwork is a single-page app, so we re-scan on DOM mutations (debounced).
 */
(function () {
  "use strict";

  const CLASS = "ujj-copy-btn";
  const json = (obj) => JSON.stringify(obj, null, 2);

  async function writeClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      // fallback for when the clipboard API is blocked
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.top = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        return ok;
      } catch (e) {
        return false;
      }
    }
  }

  function flash(btn, ok) {
    const original = btn.dataset.label;
    btn.textContent = ok ? "✓ Copied" : "✗ Failed";
    btn.classList.toggle("ujj-ok", ok);
    btn.classList.toggle("ujj-err", !ok);
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove("ujj-ok", "ujj-err");
    }, 1500);
  }

  function makeButton(label, mini, onClick) {
    const b = document.createElement("button");
    b.className = CLASS + (mini ? " ujj-mini" : "");
    b.type = "button";
    b.textContent = label;
    b.dataset.label = label;
    b.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const ok = await writeClipboard(onClick());
      flash(b, ok);
    });
    return b;
  }

  function isDetailPage() {
    // Upwork opens a job at BOTH /jobs/~<id> and /nx/search/jobs/details/~<id>,
    // so match either; fall back to "this page shows a single job's description + client block".
    return (
      /\/jobs\/(?:details\/)?~/.test(location.pathname) ||
      (!!document.querySelector('[data-test="Description"]') &&
        !!document.querySelector('[data-test="about-client-container"]'))
    );
  }

  function mountDetail() {
    if (!isDetailPage()) return;
    if (document.getElementById("ujj-fab")) return;
    const fab = makeButton("📋 Copy job as JSON", false, () => json(window.UpworkJobExtract.detail()));
    fab.id = "ujj-fab";
    document.body.appendChild(fab);
  }

  function mountCards() {
    const cards = document.querySelectorAll(
      '[data-test="JobTile"], article[data-test="job-tile-list"], section[data-test="JobsList"] article'
    );
    cards.forEach((card) => {
      if (card.querySelector("." + CLASS)) return;
      const btn = makeButton("📋 JSON", true, () => json(window.UpworkJobExtract.card(card)));
      const cs = getComputedStyle(card);
      if (cs.position === "static") card.style.position = "relative";
      card.appendChild(btn);
    });
  }

  function tick() {
    mountDetail();
    mountCards();
  }

  let timer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(tick, 400);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  tick();
})();
