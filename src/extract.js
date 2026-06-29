/**
 * extract.js — pulls an Upwork job out of the page DOM.
 *
 * Tuned against the REAL Upwork job DOM (June 2026). Upwork ships hashed CSS
 * class names, and the job page exposes very few `data-test` hooks — only two
 * are reliable: `Description` and `about-client-container`. Everything else is
 * derived from semantic structure (headings, the "Skills and Expertise"
 * heading) and from text. We ALWAYS also capture the container's innerText as
 * `fullText`, so the output stays useful even if Upwork moves things around.
 *
 * Every field returns null / [] when missing — extraction never throws.
 */
(function () {
  "use strict";

  const txt = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : null);
  const blockText = (el) =>
    el ? el.innerText.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim() : null;

  const first = (root, sels) => {
    for (const s of sels) {
      const el = root.querySelector(s);
      if (el) return el;
    }
    return null;
  };
  const firstText = (root, sels) => txt(first(root, sels));

  // smallest element that contains both a and b (tight job wrapper, skips nav/footer)
  function commonAncestor(a, b) {
    if (!a) return b;
    if (!b) return a;
    const seen = new Set();
    for (let p = a; p; p = p.parentElement) seen.add(p);
    for (let p = b; p; p = p.parentElement) if (seen.has(p)) return p;
    return document.body;
  }

  // Title: data-test/h1 if present, else the heading matching document.title, else doc title
  function getTitle(root) {
    const direct = firstText(root, ['[data-test="job-title"]', 'h1', 'a[data-test="job-tile-title-link"]']);
    if (direct) return direct;
    const docPrefix = (document.title || "").split(/\s+[-|]\s+/)[0].trim();
    const heads = [...root.querySelectorAll("h2,h3,h4,h5")].map((e) => e.textContent.trim()).filter(Boolean);
    const match = heads.find((h) => docPrefix && (h === docPrefix || docPrefix.startsWith(h) || h.startsWith(docPrefix)));
    return match || heads[0] || docPrefix || null;
  }

  // Skills: the "Skills and Expertise" heading → its section → chip/link texts
  function getSkills(root) {
    const head = [...root.querySelectorAll("h1,h2,h3,h4,h5,strong")].find((e) =>
      /skills and expertise/i.test(e.textContent)
    );
    if (!head) return [];
    const sec = head.closest("section,div") || root;
    const items = [...sec.querySelectorAll('a, [data-test="token"], li')]
      .map((e) => e.textContent.trim())
      .filter(
        (t) => t && t.length < 35 && !/skills and expertise|mandatory|nice-to-have|preferred|qualifications/i.test(t)
      );
    return [...new Set(items)];
  }

  // Budget: prefer a "$X - $Y" range (the job budget) over a lone "$" (avoids client spend); detect pay type
  function getBudget(text) {
    const t = text || "";
    const range = t.match(/\$[\d,.]+\s*[-–]\s*\$[\d,.]+/);
    const hourly = t.match(/\$[\d,.]+\s*\/?\s*hr/i);
    const paymentType = /Fixed-price/i.test(t) ? "Fixed-price" : /Hourly/i.test(t) ? "Hourly" : null;
    return { amount: range ? range[0].replace(/\s+/g, "") : hourly ? hourly[0].replace(/\s+/g, "") : null, paymentType };
  }

  function clientBlock(root) {
    const el = first(root, ['[data-test="about-client-container"]', '[data-test="ClientInfo"]']);
    if (!el) return null;
    const raw = blockText(el);
    return { raw, lines: raw ? raw.split("\n").map((l) => l.trim()).filter(Boolean) : [] };
  }

  function extractStructured(root, sectionText) {
    return {
      title: getTitle(root),
      ...getBudget(sectionText),
      experienceLevel: (sectionText.match(/\b(Entry level|Intermediate|Expert)\b/) || [])[0] || null,
      skills: getSkills(root),
      description: blockText(first(root, ['[data-test="Description"]', '[data-test="job-description-text"]'])),
      client: clientBlock(root),
    };
  }

  window.UpworkJobExtract = {
    /** Full job-detail page → one object. */
    detail() {
      const desc = first(document, ['[data-test="Description"]']);
      const client = first(document, ['[data-test="about-client-container"]']);
      const root = commonAncestor(desc, client) || first(document, ["main"]) || document.body;
      const sectionText = blockText(root) || "";
      return {
        source: "upwork",
        pageType: "job-detail",
        url: location.href,
        scrapedAt: new Date().toISOString(),
        structured: extractStructured(root, sectionText),
        fullText: sectionText,
      };
    },

    /** A single job card in the search-results list → one object. */
    card(cardEl) {
      const link = cardEl.querySelector('a[data-test="job-tile-title-link"], a[href*="/jobs/"]');
      const sectionText = blockText(cardEl) || "";
      return {
        source: "upwork",
        pageType: "job-search-result",
        url: link ? new URL(link.getAttribute("href"), location.origin).href : location.href,
        scrapedAt: new Date().toISOString(),
        structured: extractStructured(cardEl, sectionText),
        fullText: sectionText,
      };
    },
  };
})();
