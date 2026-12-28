/* Mobile Navigation, Live Mobile Search, Compact Mobile News Cards & Core SEO */
(function initMobileAndSeoEnhancements() {
  // 1. Inject Mobile CSS: Hide news summary on phones + clean mobile drawer & search bar
  var style = document.createElement("style");
  style.textContent =
    "@media (max-width: 768px) {" +
      ".update-body p, .news-card p, .article-summary, .update-card p { display: none !important; }" +
      ".update-body h3 { font-size: 0.98rem !important; line-height: 1.35 !important; margin-bottom: 0 !important; }" +
      ".update-body { padding: 12px 14px !important; }" +
      ".updates-grid { gap: 14px !important; }" +
      ".navbar { flex-wrap: wrap !important; padding: 10px 14px !important; position: relative !important; }" +
      "#leMobileMenuToggle { display: inline-flex !important; align-items: center; justify-content: center; background: #111; color: #fff; border: 1.5px solid #d4af37; border-radius: 5px; width: 40px; height: 38px; font-size: 1.25rem; cursor: pointer; margin-left: auto; }" +
      ".nav-right { display: none !important; width: 100% !important; flex-direction: column !important; align-items: stretch !important; background: #111111 !important; padding: 14px !important; margin-top: 10px !important; border-top: 1.5px solid #d4af37 !important; border-radius: 6px !important; gap: 12px !important; z-index: 999 !important; }" +
      ".nav-right.le-open { display: flex !important; }" +
      ".nav-links { flex-direction: column !important; width: 100% !important; gap: 6px !important; }" +
      ".nav-links li a { display: flex !important; padding: 10px 12px !important; border-radius: 4px !important; background: #1c1c1c !important; }" +
      ".nav-search { width: 100% !important; position: relative !important; }" +
      ".nav-search input { width: 100% !important; font-size: 16px !important; }" +
      ".search-results-box { position: static !important; width: 100% !important; max-height: 280px !important; overflow-y: auto !important; margin-top: 6px !important; }" +
    "}" +
    "@media (min-width: 769px) { #leMobileMenuToggle { display: none !important; } }";
  document.head.appendChild(style);

  // 2. Wire Mobile Hamburger Menu Button
  var navbar = document.querySelector(".navbar");
  var navRight = document.querySelector(".nav-right");
  if (navbar && navRight && !document.getElementById("leMobileMenuToggle")) {
    var burger = document.createElement("button");
    burger.id = "leMobileMenuToggle";
    burger.type = "button";
    burger.setAttribute("aria-label", "Toggle Navigation Menu");
    burger.innerHTML = "&#9776;";
    navbar.insertBefore(burger, navRight);

    burger.addEventListener("click", function(e) {
      e.stopPropagation();
      var isOpen = navRight.classList.toggle("le-open");
      burger.innerHTML = isOpen ? "&#10005;" : "&#9776;";
    });
  }

  // 3. Ensure Live Search Works Reliably on Touch/Mobile Keyboards
  var searchInput = document.getElementById("siteSearchInput");
  var resultsBox = document.getElementById("searchResultsBox");
  var searchBtn = document.querySelector(".nav-search button");

  function runUniversalSearch() {
    if (!searchInput || !resultsBox) return;
    var q = searchInput.value.trim().toLowerCase();
    if (!q) {
      resultsBox.innerHTML = "";
      resultsBox.style.display = "none";
      return;
    }

    var pool = [];
    if (typeof ALL_LEGAL_NEWS !== "undefined") {
      ALL_LEGAL_NEWS.forEach(function(item) {
        pool.push({
          title: item.title || "",
          meta: (item.section || "news").toUpperCase() + " • " + (item.date || ""),
          href: item.pdfUrl ? item.pdfUrl : ("article.html?id=" + encodeURIComponent(item.id)),
          text: ((item.title || "") + " " + (item.category || "") + " " + (item.summary || "")).toLowerCase()
        });
      });
    }
    if (typeof OFFICIAL_NOTICES !== "undefined") {
      OFFICIAL_NOTICES.forEach(function(n) {
        pool.push({
          title: n.title || "",
          meta: "NOTICE • " + (n.date || ""),
          href: n.pdfUrl || n.link || "updates.html",
          text: ((n.title || "") + " " + (n.summary || "")).toLowerCase()
        });
      });
    }

    var matches = pool.filter(function(entry) { return entry.text.indexOf(q) !== -1; }).slice(0, 8);
    resultsBox.style.display = "block";
    if (matches.length === 0) {
      resultsBox.innerHTML = '<div style="padding:10px 12px;color:#555;font-size:0.86rem;">No results found for "' + q.replace(/</g, "&lt;") + '"</div>';
      return;
    }
    resultsBox.innerHTML = matches.map(function(m) {
      return '<a href="' + m.href + '" style="display:block;padding:10px 12px;border-bottom:1px solid #eee;text-decoration:none;color:#111;">' +
        '<div style="font-size:0.72rem;font-weight:700;color:#7a1c1c;">' + m.meta + '</div>' +
        '<div style="font-size:0.88rem;font-weight:700;line-height:1.3;">' + m.title + '</div>' +
      '</a>';
    }).join("");
  }

  if (searchInput && resultsBox) {
    searchInput.addEventListener("input", runUniversalSearch);
    searchInput.addEventListener("keyup", runUniversalSearch);
    searchInput.addEventListener("search", runUniversalSearch);
    if (searchBtn) {
      searchBtn.addEventListener("click", function(e) {
        e.preventDefault();
        runUniversalSearch();
      });
    }
  }

  // 4. Extra SEO: Auto-add descriptive alt text to images & lazy-loading for faster Core Web Vitals
  document.querySelectorAll("img").forEach(function(img) {
    if (!img.getAttribute("alt")) {
      var card = img.closest("article, .card, .update-card");
      var h = card ? card.querySelector("h3, h2") : null;
      img.setAttribute("alt", h ? (h.textContent.trim() + " — Law Essence") : "Law Essence Legal Portal");
    }
    if (!img.closest(".navbar, .hero")) {
      img.setAttribute("loading", "lazy");
    }
  });
})();
