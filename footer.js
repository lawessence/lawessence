(function() {
  var iconLink = document.createElement("link");
  iconLink.rel = "icon";
  iconLink.type = "image/png";
  iconLink.href = "logo.png?v=3";
  document.head.appendChild(iconLink);

  var cssLink = document.querySelector('link[href*="style.css"]');
  if (cssLink) {
    cssLink.href = "style.css?v=42";
  }

  var navbar = document.querySelector(".navbar");
  var navRight = document.querySelector(".nav-right");
  if (navbar && navRight) {
    var toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "mobile-menu-btn";
    toggleBtn.setAttribute("aria-label", "Open Menu");
    toggleBtn.innerHTML = "&#9776;";
    navbar.insertBefore(toggleBtn, navbar.firstChild);

    var searchShortcutBtn = document.createElement("button");
    searchShortcutBtn.type = "button";
    searchShortcutBtn.className = "mobile-search-btn";
    searchShortcutBtn.setAttribute("aria-label", "Search");
    searchShortcutBtn.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">' +
      '<path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>' +
      '</svg>';
    navbar.insertBefore(searchShortcutBtn, navRight);

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "mobile-close-btn";
    closeBtn.setAttribute("aria-label", "Close Menu");
    closeBtn.innerHTML = "&times; Close";
    navRight.insertBefore(closeBtn, navRight.firstChild);

    var backdrop = document.createElement("div");
    backdrop.className = "mobile-nav-backdrop";
    document.body.appendChild(backdrop);

    function syncMobileVisibility() {
      var isMobile = window.innerWidth <= 900;
      toggleBtn.style.setProperty("display", isMobile ? "inline-flex" : "none", "important");
      searchShortcutBtn.style.setProperty("display", isMobile ? "inline-flex" : "none", "important");
      closeBtn.style.setProperty("display", isMobile ? "block" : "none", "important");
      if (!isMobile) {
        navRight.classList.remove("drawer-open");
        backdrop.classList.remove("show");
        document.body.style.overflow = "";
      }
    }
    syncMobileVisibility();
    window.addEventListener("resize", syncMobileVisibility);

    function openDrawer(focusSearch) {
      navRight.classList.add("drawer-open");
      backdrop.classList.add("show");
      document.body.style.overflow = "hidden";
      if (focusSearch) {
        var searchInput = document.getElementById("siteSearchInput");
        if (searchInput) {
          setTimeout(function() { searchInput.focus(); }, 200);
        }
      }
    }
    function closeDrawer() {
      navRight.classList.remove("drawer-open");
      backdrop.classList.remove("show");
      document.body.style.overflow = "";
    }

    toggleBtn.addEventListener("click", function() { openDrawer(false); });
    searchShortcutBtn.addEventListener("click", function() { openDrawer(true); });
    closeBtn.addEventListener("click", closeDrawer);
    backdrop.addEventListener("click", closeDrawer);
  }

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
