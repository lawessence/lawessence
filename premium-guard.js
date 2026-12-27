(function() {
  var premUser = JSON.parse(localStorage.getItem("le_premium_user") || "null");
  var isValidPrem = false;
  if (premUser && premUser.username) {
    var todayIso = new Date().toISOString().split("T")[0];
    if (!premUser.expiryIso || premUser.expiryIso >= todayIso) {
      isValidPrem = true;
    } else {
      localStorage.removeItem("le_premium_user");
    }
  }

  window.isLawEssencePremium = isValidPrem;

  if (isValidPrem) {
    var navList = document.querySelector(".nav-links");
    if (navList && !navList.querySelector('a[href="premium.html"]')) {
      var li = document.createElement("li");
      li.innerHTML = '<a href="premium.html" style="color:#d4af37;font-weight:800;">&#9733; Premium Hub</a>';
      navList.appendChild(li);
    }
    var loginSpan = document.querySelector('.nav-links a[href="portal.html"] span:last-child');
    if (loginSpan) loginSpan.textContent = premUser.username;
  }

  function enforcePremiumCards() {
    if (typeof ALL_LEGAL_NEWS === "undefined") return;
    var premMap = {};
    ALL_LEGAL_NEWS.forEach(function(item) {
      if (item.isPremium) {
        premMap[item.title.trim()] = item;
        if (item.pdfUrl) premMap[item.pdfUrl] = item;
        premMap["article.html?id=" + item.id] = item;
      }
    });

    var cards = document.querySelectorAll(".news-card, .note-card, .research-card, .resource-card, article");
    cards.forEach(function(card) {
      var titleEl = card.querySelector("h2, h3, .card-title");
      var linkEl = card.querySelector("a[href]");
      var titleTxt = titleEl ? titleEl.textContent.trim() : "";
      var hrefVal = linkEl ? linkEl.getAttribute("href") : "";
      var matched = premMap[titleTxt] || premMap[hrefVal];
      if (!matched) return;

      if (!card.querySelector(".le-prem-star-tag")) {
        var tag = document.createElement("span");
        tag.className = "le-prem-star-tag";
        tag.style.cssText = "display:inline-block;background:#111;color:#d4af37;border:1px solid #d4af37;padding:2px 8px;border-radius:4px;font-size:0.74rem;font-weight:800;margin-bottom:8px;";
        tag.innerHTML = isValidPrem ? "&#9733; GOLD UNLOCKED" : "&#9733; PREMIUM";
        card.insertBefore(tag, card.firstChild);
      }

      if (isValidPrem) {
        card.style.opacity = "1";
        card.style.filter = "none";
        card.style.borderLeft = "5px solid #d4af37";
      } else {
        card.style.opacity = "0.62";
        card.style.filter = "grayscale(75%)";
        card.style.borderLeft = "5px solid #d4af37";
        card.style.background = "#f8fafc";
        card.style.cursor = "pointer";

        var blockAccess = function(e) {
          e.preventDefault();
          e.stopPropagation();
          alert("You need to buy the premium subscription of Law Essence to access this content.");
          window.location.href = "portal.html";
        };
        card.addEventListener("click", blockAccess, true);
        if (linkEl) linkEl.addEventListener("click", blockAccess, true);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", enforcePremiumCards);
  } else {
    enforcePremiumCards();
  }
  setTimeout(enforcePremiumCards, 400);
})();
