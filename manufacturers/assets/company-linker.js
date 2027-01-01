/*!
 * company-linker.js - links company names in news text to their directory profiles.
 *
 * Usage (on an article page):
 *   <script src="assets/company-linker.js"
 *           data-aliases="data/aliases.json"
 *           data-base=""             path from this page to manufacturers/
 *           data-mode="first"        "first": first mention per company (default); "all": every mention
 *           data-root="article.news" optional selector(s) to scan; default: article.news, [data-company-link]
 *           defer></script>
 *
 * Behaviour:
 *   - longest alias first, so the full name wins over a short form
 *   - skips text already inside links (a), headings (h1-h6), buttons, scripts/styles and [data-no-company-link]
 *   - treats ZWNJ (half-space), spaces and plain joining as equivalent; treats Arabic/Persian
 *     yeh variants (ي ى ئ / ی), kaf (ك / ک), teh marbuta (ة / ه) and alef variants as equivalent
 *   - requires word boundaries, so a name is not linked inside a longer word
 *   - window.CompanyLinker = { run(options), ready } for manual use
 */
(function () {
  "use strict";
  var script = document.currentScript;
  var ZWNJ = "\u200c";

  function normChar(ch) {
    switch (ch) {
      case "ي": case "ى": case "ئ": return "ی";
      case "ك": return "ک";
      case "ة": return "ه";
      case "أ": case "إ": case "آ": return "ا";
      default: return ch.toLowerCase();
    }
  }
  function isSep(ch) { return ch === ZWNJ || /\s/.test(ch); }
  function isWordChar(ch) { return /[\p{L}\p{N}]/u.test(ch) && ch !== ZWNJ; }

  function normAlias(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) { var c = s[i]; if (!isSep(c)) out += normChar(c); }
    return out;
  }

  function buildIndex(aliases) {
    var list = [];
    (aliases.companies || []).forEach(function (c) {
      (c.aliases || []).forEach(function (a) {
        var n = normAlias(a);
        if (n.length >= 3) list.push({ n: n, slug: c.slug, name: c.name_fa });
      });
    });
    list.sort(function (a, b) { return b.n.length - a.n.length; });
    return list;
  }

  var SKIP = "a, h1, h2, h3, h4, h5, h6, button, script, style, textarea, input, select, noscript, [data-no-company-link]";

  function textNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = node.parentElement;
        if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var out = [], n;
    while ((n = walker.nextNode())) out.push(n);
    return out;
  }

  // Match alias a at original index i of text. Returns end index (exclusive) or -1.
  function matchAt(text, i, a) {
    var ai = 0, ti = i;
    while (ai < a.length) {
      if (ti >= text.length) return -1;
      var c = text[ti];
      if (isSep(c)) { ti++; continue; }
      if (normChar(c) !== a[ai]) return -1;
      ai++; ti++;
    }
    return ti;
  }

  function linkRoot(root, index, opts, linked) {
    var base = opts.base || "";
    textNodes(root).forEach(function (node) {
      var text = node.nodeValue;
      var frag = null, last = 0, i = 0;
      while (i < text.length) {
        var hit = null;
        if (!isSep(text[i]) && !(i > 0 && isWordChar(text[i - 1]))) {
          for (var k = 0; k < index.length; k++) {
            var a = index[k];
            if (opts.mode !== "all" && linked[a.slug]) continue;
            var end = matchAt(text, i, a.n);
            if (end > 0) {
              var after = text[end];
              if (after !== undefined && isWordChar(after)) continue;
              hit = { end: end, slug: a.slug, name: a.name };
              break;
            }
          }
        }
        if (hit) {
          frag = frag || document.createDocumentFragment();
          if (i > last) frag.appendChild(document.createTextNode(text.slice(last, i)));
          var link = document.createElement("a");
          link.href = base + "company/" + hit.slug + ".html";
          link.className = "company-link";
          link.setAttribute("data-company", hit.slug);
          link.title = "پروفایل " + hit.name + " در بانک شرکت‌های تجهیزات پزشکی ایران";
          link.textContent = text.slice(i, hit.end);
          frag.appendChild(link);
          linked[hit.slug] = (linked[hit.slug] || 0) + 1;
          last = hit.end; i = hit.end;
        } else {
          i++;
        }
      }
      if (frag) {
        if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
      }
    });
  }

  function run(options) {
    var opts = options || {};
    var aliases = opts.aliases || window.COMPANY_ALIASES;
    if (!aliases) return Promise.resolve({});
    var index = buildIndex(aliases);
    var sel = opts.root || "article.news, [data-company-link]";
    var linked = {};
    document.querySelectorAll(sel).forEach(function (root) { linkRoot(root, index, opts, linked); });
    document.documentElement.setAttribute("data-company-links", String(Object.keys(linked).length));
    return Promise.resolve(linked);
  }

  function auto() {
    if (!script || script.getAttribute("data-manual") !== null) return;
    var opts = {
      base: script.getAttribute("data-base") || "",
      mode: script.getAttribute("data-mode") || "first",
      root: script.getAttribute("data-root") || null
    };
    var url = script.getAttribute("data-aliases") || "data/aliases.json";
    window.CompanyLinker.ready = fetch(url).then(function (r) { return r.json(); }).then(function (al) {
      opts.aliases = al;
      return run(opts);
    }).catch(function (e) { console.warn("company-linker:", e); });
  }

  window.CompanyLinker = { run: run, ready: null };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto); else auto();
})();
