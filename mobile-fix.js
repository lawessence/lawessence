/* Fix Existing Mobile Side Menu, Live Search & Compact Mobile News Cards */
(function initMobileAndSeoEnhancements() {
  // 1. Remove duplicate button if cached
  var dupBtn = document.getElementById("leMobileMenuToggle");
  if (dupBtn) dupBtn.remove();

  // 2. Clean Mobile CSS: Hide news summary on phone + ensure existing side drawer & search stay clickable above overlays
  var style = document.createElement("style");
  style.textContent =
    "@media (max-width: 768px) {" +
      ".update-body p, .news-card p, .article-summary, .update-card p { display: none !important; }" +
      ".update-body h3 { font-size: 0.98rem !important; line-height: 1.35 !important; margin-bottom: 0 !important; }" +
      ".update-body { padding: 12px 14px !important; }" +
      ".updates-grid { gap: 14px !important; }" +
      ".navbar { z-index: 1000 !important; }" +
      ".nav-right, .mobile-drawer, .side-menu { z-index: 1001 !important; }" +
      ".nav-search { position: relative !important; z-index: 1002 !important; }" +
      ".nav-search input { font-size: 16px !important; }" +
      ".search-results-box { z-index: 1003 !important; max-height: 280px !important; overflow-y: auto !important; }" +
    "}";
  document.head.appendChild(style);

  // 3. Re-bind existing mobile menu toggle if another script overwrote or missed it
  setTimeout(function() {
    var existingToggles = document.querySelectorAll(".menu-toggle, .hamburger, .nav-toggle, #mobileMenuBtn, .mobile-menu-btn, button[aria-label*='menu' i]");
    var navRight = document.querySelector(".nav-right");
    existingToggles.forEach(function(btn) {
      if (btn.dataset.leWired) return;
      btn.dataset.leWired = "1";
      btn.style.pointerEvents = "auto";
      btn.style.cursor = "pointer";
      btn.addEventListener("click", function(e) {
        if (navRight) {
          var isVisible = window.getComputedStyle(navRight).display !== "none";
          if (!isVisible && !navRight.classList.contains("open") && !navRight.classList.contains("active")) {
            navRight.classList.add("open", "active");
            navRight.style.display = "flex";
          } else if (navRight.style.display === "flex") {
            navRight.classList.remove("open", "active");
            navRight.style.display = "";
          }
        }
      });
    });
  }, 150);

  // 4. Live Search Fix for Touch/Mobile Keyboards (works on all pages)
  function bindLiveSearch() {
    var searchInput = document.getElementById("siteSearchInput");
    var resultsBox = document.getElementById("searchResultsBox");
    var searchBtn = document.querySelector(".nav-search button");
    if (!searchInput || !resultsBox || searchInput.dataset.leSearchWired) return;
    searchInput.dataset.leSearchWired = "1";

    function runSearch() {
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
        resultsBox.innerHTML = '<div style="padding:10px 12px;color:#555;font-size:0.86rem;background:#fff;">No results found for "' + q.replace(/</g, "&lt;") + '"</div>';
        return;
      }
      resultsBox.innerHTML = matches.map(function(m) {
        return '<a href="' + m.href + '" style="display:block;padding:10px 12px;border-bottom:1px solid #eee;text-decoration:none;color:#111;background:#fff;">' +
          '<div style="font-size:0.72rem;font-weight:700;color:#7a1c1c;">' + m.meta + '</div>' +
          '<div style="font-size:0.88rem;font-weight:700;line-height:1.3;">' + m.title + '</div>' +
        '</a>';
      }).join("");
    }

    searchInput.addEventListener("input", runSearch);
    searchInput.addEventListener("keyup", runSearch);
    searchInput.addEventListener("search", runSearch);
    if (searchBtn) {
      searchBtn.addEventListener("click", function(e) {
        e.preventDefault();
        runSearch();
      });
    }
  }

  bindLiveSearch();
  setTimeout(bindLiveSearch, 250);

  // 5. Auto alt-text & lazy loading for SEO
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
