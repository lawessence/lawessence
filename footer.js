(function() {
  var iconLink = document.createElement("link");
  iconLink.rel = "icon";
  iconLink.type = "image/png";
  iconLink.href = "logo.png?v=3";
  document.head.appendChild(iconLink);

  // Override style.css mobile rules with !important + hide news summaries on phone
  var mobileStyle = document.createElement("style");
  mobileStyle.textContent =
    "@media (max-width: 900px) {" +
      ".update-body p, .news-card p, .article-summary, .update-card p { display: none !important; }" +
      ".update-body h3 { font-size: 0.98rem !important; line-height: 1.35 !important; margin-bottom: 0 !important; }" +
      ".update-body { padding: 12px 14px !important; }" +
      ".updates-grid { gap: 14px !important; }" +
      ".nav-right.le-drawer-ready { display: flex !important; position: fixed !important; top: 0 !important; left: -320px !important; width: 280px !important; height: 100vh !important; background: #000000 !important; border-right: 3px solid #7a1c1c !important; flex-direction: column !important; align-items: stretch !important; justify-content: flex-start !important; padding: 14px 18px 32px !important; gap: 12px !important; z-index: 99999 !important; overflow-y: auto !important; transition: left 0.25s ease !important; box-sizing: border-box !important; visibility: visible !important; opacity: 1 !important; transform: none !important; }" +
      ".nav-right.le-drawer-ready.le-drawer-open { left: 0px !important; }" +
      ".search-results-box { position: static !important; width: 100% !important; max-height: 260px !important; overflow-y: auto !important; margin-top: 6px !important; }" +
    "}";
  document.head.appendChild(mobileStyle);

  var navbar = document.querySelector(".navbar");
  var navRight = document.querySelector(".nav-right");
  var brandNav = document.querySelector(".brand-nav");

  if (navbar && navRight) {
    var toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "mobile-menu-btn";
    toggleBtn.setAttribute("aria-label", "Open Menu");
    toggleBtn.innerHTML = "&#9776;";
    toggleBtn.style.cssText = "background:transparent;border:1.5px solid #444;color:#fff;font-size:1.25rem;width:36px;height:36px;align-items:center;justify-content:center;border-radius:5px;cursor:pointer;flex-shrink:0;padding:0;";
    navbar.insertBefore(toggleBtn, navbar.firstChild);

    var searchShortcutBtn = document.createElement("button");
    searchShortcutBtn.type = "button";
    searchShortcutBtn.className = "mobile-search-btn";
    searchShortcutBtn.setAttribute("aria-label", "Search");
    searchShortcutBtn.style.cssText = "background:transparent;border:1.5px solid #444;color:#fff;width:36px;height:36px;align-items:center;justify-content:center;border-radius:5px;cursor:pointer;flex-shrink:0;padding:0;appearance:none;-webkit-appearance:none;";
    searchShortcutBtn.innerHTML =
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="display:block;">' +
      '<circle cx="11" cy="11" r="7"></circle>' +
      '<line x1="20" y1="20" x2="16.2" y2="16.2"></line>' +
      '</svg>';
    navbar.insertBefore(searchShortcutBtn, navRight);

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "mobile-close-btn";
    closeBtn.setAttribute("aria-label", "Close Menu");
    closeBtn.innerHTML = "&times; Close Menu";
    closeBtn.style.cssText = "width:100%;text-align:right;background:transparent;border:none;border-bottom:1px solid #2b2b2b;color:#fff;font-size:1rem;font-weight:700;padding:10px 6px;margin-bottom:10px;cursor:pointer;";
    navRight.insertBefore(closeBtn, navRight.firstChild);

    var backdrop = document.createElement("div");
    backdrop.className = "mobile-nav-backdrop";
    backdrop.style.cssText = "display:none;position:fixed;inset:0;background:rgba(0,0,0,0.65);z-index:90000;";
    document.body.appendChild(backdrop);

    var isDrawerOpen = false;
    var navPlaceholder = document.createComment("nav-right-home");

    function applyResponsiveLayout() {
      var isMobile = window.innerWidth <= 900;
      var ul = navRight.querySelector(".nav-links");
      var listItems = navRight.querySelectorAll(".nav-links li");
      var links = navRight.querySelectorAll(".nav-links a");
      var searchBox = navRight.querySelector(".nav-search");
      var searchInp = navRight.querySelector(".nav-search input");

      if (isMobile) {
        if (navRight.parentNode === navbar) {
          navbar.insertBefore(navPlaceholder, navRight);
          document.body.appendChild(navRight);
        }
        navRight.classList.add("le-drawer-ready");
        if (isDrawerOpen) navRight.classList.add("le-drawer-open");
        else navRight.classList.remove("le-drawer-open");

        navbar.style.cssText = "background:#000;color:#fff;display:flex;flex-direction:row;flex-wrap:nowrap;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border-bottom:3px solid #c41e3a;position:sticky;top:0;z-index:1000;width:100%;box-sizing:border-box;";
        toggleBtn.style.display = "inline-flex";
        searchShortcutBtn.style.display = "inline-flex";
        closeBtn.style.display = "block";
        if (brandNav) {
          brandNav.style.cssText = "display:inline-flex;align-items:center;justify-content:center;gap:8px;margin:0 auto;font-family:'Cinzel',Georgia,serif;font-weight:700;font-size:1.18rem;letter-spacing:1.2px;color:#fff;white-space:nowrap;";
        }
        if (ul) ul.style.cssText = "list-style:none;display:flex;flex-direction:column;align-items:stretch;gap:10px;width:100%;margin:0;padding:0;";
        listItems.forEach(function(li) { li.style.width = "100%"; });
        links.forEach(function(a) {
          var isActive = a.classList.contains("active");
          a.style.cssText = "display:flex;align-items:center;justify-content:flex-start;gap:10px;width:100%;padding:12px 16px;font-size:1rem;font-weight:600;border-radius:5px;border:1px solid " + (isActive ? "#7a1c1c" : "#262626") + ";background:" + (isActive ? "#7a1c1c" : "#141414") + ";color:#ffffff;box-sizing:border-box;";
        });
        if (searchBox) searchBox.style.cssText = "position:relative;display:flex;flex-direction:column;width:100%;margin-top:8px;";
        if (searchInp) searchInp.style.cssText = "width:100%;padding:11px 36px 11px 14px;border-radius:5px;border:1.5px solid #333;background:#141414;color:#fff;font-size:16px;box-sizing:border-box;";
      } else {
        isDrawerOpen = false;
        navRight.classList.remove("le-drawer-ready", "le-drawer-open");
        if (navPlaceholder.parentNode === navbar && navRight.parentNode !== navbar) {
          navbar.insertBefore(navRight, navPlaceholder);
          navPlaceholder.remove();
        }
        navbar.style.cssText = "";
        toggleBtn.style.display = "none";
        searchShortcutBtn.style.display = "none";
        closeBtn.style.display = "none";
        if (brandNav) brandNav.style.cssText = "";
        navRight.style.cssText = "";
        if (ul) ul.style.cssText = "";
        listItems.forEach(function(li) { li.style.cssText = ""; });
        links.forEach(function(a) { a.style.cssText = ""; });
        if (searchBox) searchBox.style.cssText = "";
        if (searchInp) searchInp.style.cssText = "";
        backdrop.style.display = "none";
        document.body.style.overflow = "";
      }
    }

    function openDrawer(focusSearch) {
      isDrawerOpen = true;
      navRight.classList.add("le-drawer-ready", "le-drawer-open");
      backdrop.style.display = "block";
      document.body.style.overflow = "hidden";
      if (focusSearch) {
        var searchInput = document.getElementById("siteSearchInput");
        if (searchInput) {
          setTimeout(function() { searchInput.focus(); }, 260);
        }
      }
    }

    function closeDrawer() {
      isDrawerOpen = false;
      navRight.classList.remove("le-drawer-open");
      backdrop.style.display = "none";
      document.body.style.overflow = "";
    }

    applyResponsiveLayout();
    window.addEventListener("resize", applyResponsiveLayout);
    toggleBtn.addEventListener("click", function(e) { e.stopPropagation(); openDrawer(false); });
    searchShortcutBtn.addEventListener("click", function(e) { e.stopPropagation(); openDrawer(true); });
    closeBtn.addEventListener("click", closeDrawer);
    backdrop.addEventListener("click", closeDrawer);
  }

  // Live search on mobile & all pages
  var sInput = document.getElementById("siteSearchInput");
  var sResults = document.getElementById("searchResultsBox");
  var sBtn = document.querySelector(".nav-search button");
  if (sInput && sResults) {
    function handleLiveSearch() {
      var q = sInput.value.trim().toLowerCase();
      if (!q) {
        sResults.innerHTML = "";
        sResults.style.display = "none";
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
      sResults.style.display = "block";
      if (matches.length === 0) {
        sResults.innerHTML = '<div style="padding:10px 12px;color:#555;font-size:0.86rem;background:#fff;">No results found for "' + q.replace(/</g, "&lt;") + '"</div>';
        return;
      }
      sResults.innerHTML = matches.map(function(m) {
        return '<a href="' + m.href + '" style="display:block;padding:10px 12px;border-bottom:1px solid #eee;text-decoration:none;color:#111;background:#fff;">' +
          '<div style="font-size:0.72rem;font-weight:700;color:#7a1c1c;">' + m.meta + '</div>' +
          '<div style="font-size:0.88rem;font-weight:700;line-height:1.3;">' + m.title + '</div>' +
        '</a>';
      }).join("");
    }
    sInput.addEventListener("input", handleLiveSearch);
    sInput.addEventListener("keyup", handleLiveSearch);
    sInput.addEventListener("search", handleLiveSearch);
    if (sBtn) sBtn.addEventListener("click", function(e) { e.preventDefault(); handleLiveSearch(); });
  }

  // Auto alt-text & lazy loading for SEO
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

  var path = window.location.pathname.toLowerCase();
  if (path.indexOf("portal") !== -1) return;

  var footerEl = document.getElementById("siteFooter") || document.querySelector("footer");
  if (!footerEl) {
    footerEl = document.createElement("footer");
    document.body.appendChild(footerEl);
  }

  var igSvg = '<svg viewBox="0 0 24 24"><path fill="#E1306C" d="M12 2.2c3.2 0 3.6 0 4.9.1 ' +
    '1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.2.1 1.3.1 1.6.1 4.8s0 ' +
    '3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.2.4-' +
    '1.3.1-1.6.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-' +
    '.9-1.4-.2-.4-.4-1.1-.4-2.2-.1-1.3-.1-1.6-.1-4.9s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.' +
    '5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.2-.4 1.3-.1 1.6-.1 4.9-.1M12 0C8.7 0 8.3 0 ' +
    '7.1.1 5.8.1 4.9.3 4.1.6c-.8.3-1.5.7-2.2 1.4C1.2 2.7.8 3.4.5 4.2.2 5 .1 5.9 0 7.1 0 ' +
    '8.3 0 8.7 0 12s0 3.7.1 4.9c.1 1.3.2 2.1.5 2.9.3.8.7 1.5 1.4 2.2.7.7 1.3 1.1 2.2 1.4.' +
    '8.3 1.6.5 2.9.5 1.2.1 1.6.1 4.9.1s3.7 0 4.9-.1c1.3-.1 2.1-.2 2.9-.5.8-.3 1.5-.7 2.2-' +
    '1.4.7-.7 1.1-1.3 1.4-2.2.3-.8.5-1.6.5-2.9.1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.1-1.3-.2-' +
    '2.1-.5-2.9-.3-.8-.7-1.5-1.4-2.2-.7-.7-1.3-1.1-2.2-1.4-.8-.3-1.6-.5-2.9-.5C15.7 0 15.3 ' +
    '0 12 0zm0 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zM12 16a4 4 0 1 1 0-8 4 4 0 0 ' +
    '1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z"/></svg>';

  var waSvg = '<svg viewBox="0 0 24 24"><path fill="#25D366" d="M12.04 2C6.58 2 2.13 6.45 ' +
    '2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 ' +
    '5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-' +
    '1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-' +
    '4.36-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.78-.36.19 0 ' +
    '.39 0 .56.01.18.01.42-.07.66.5.24.58.82 2.01.89 2.16.07.14.12.31.02.5-.1.19-.14.31-' +
    '.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 ' +
    '1.27 2.3 1.41.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 ' +
    '1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.69-.17 1.37z"/></svg>';

  var mailSvg = '<svg viewBox="0 0 24 24"><path fill="#EA4335" d="M20 4H4c-1.1 0-2 .9-2 ' +
    '2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/></svg>';

  var tgSvg = '<svg viewBox="0 0 24 24"><path fill="#26A5E4" d="M11.944 0A12 12 0 0 0 0 ' +
    '12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 ' +
    '7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 ' +
    '1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-' +
    '1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 ' +
    '3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-' +
    '5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-' +
    '.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-' +
    '1.386 4.025-1.627 4.476-1.635z"/></svg>';

  var xSvg = '<svg viewBox="0 0 24 24"><path fill="#000000" d="M18.244 2.25h3.308l-7.227 ' +
    '8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 ' +
    '6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';

  var slash = "/";
  var igUrl = "https://instagram.com" + slash + "lawessence_" + slash;
  var waUrl = "https://wa.me" + slash + "919410779900";
  var mailUrl = "mailto:" + "moderation.team.lawessence@gmail.com";
  var tgUrl = "https://t.me" + slash + "lawessence";
  var xUrl = "https://x.com" + slash + "lawessence_";

  footerEl.innerHTML =
    '<p class="copyright">&copy; 2026 Law Essence. All rights reserved.</p>' +
    '<div class="social-strip">' +
      '<a href="' + igUrl + '" target="_blank" rel="noopener" title="Instagram (@lawessence_)">' + igSvg + '</a>' +
      '<a href="' + waUrl + '" target="_blank" rel="noopener" title="WhatsApp (+91-9410779900)">' + waSvg + '</a>' +
      '<a href="' + mailUrl + '" title="Email (moderation.team.lawessence@gmail.com)">' + mailSvg + '</a>' +
      '<a href="' + tgUrl + '" target="_blank" rel="noopener" title="Telegram (@lawessence)">' + tgSvg + '</a>' +
      '<a href="' + xUrl + '" target="_blank" rel="noopener" title="X (@lawessence_)">' + xSvg + '</a>' +
    '</div>';
})();

(function loadCentralSeo() {
  var s = document.createElement("script");
  s.src = "seo.js?v=4";
  document.body.appendChild(s);
})();
