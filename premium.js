(function() {
  var user = JSON.parse(localStorage.getItem("le_premium_user") || "null");
  if (!user) {
    window.location.href = "portal.html";
    return;
  }

  document.getElementById("sidePremName").textContent = user.name;
  document.getElementById("sidePremUser").textContent = user.username;
  document.getElementById("sidePremPass").textContent = user.password;
  document.getElementById("sidePremExpiry").textContent = user.expiryDate;
  document.getElementById("sidePremContact").textContent = user.phone + " | " + user.email;

  // Live Valid Access Countdown Timer
  var timerEl = document.getElementById("premCountdownTimer");
  var expiryTarget = null;
  if (user.expiryIso) {
    var parts = user.expiryIso.split("-");
    expiryTarget = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 23, 59, 59).getTime();
  } else if (user.expiryDate) {
    expiryTarget = new Date(user.expiryDate + " 23:59:59").getTime();
  }

  function updateAccessTimer() {
    if (!timerEl || !expiryTarget || isNaN(expiryTarget)) {
      if (timerEl) timerEl.textContent = "30 Days Active";
      return;
    }
    var diff = expiryTarget - Date.now();
    if (diff <= 0) {
      timerEl.textContent = "EXPIRED";
      timerEl.style.color = "#ef4444";
      localStorage.removeItem("le_premium_user");
      alert("Your 1-month Law Essence Gold Membership has expired. Please renew to continue access.");
      window.location.href = "portal.html";
      return;
    }
    var days = Math.floor(diff / (1000 * 60 * 60 * 24));
    var hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    var mins = Math.floor((diff / (1000 * 60)) % 60);
    var secs = Math.floor((diff / 1000) % 60);
    timerEl.textContent =
      days + "d " +
      String(hours).padStart(2, "0") + "h " +
      String(mins).padStart(2, "0") + "m " +
      String(secs).padStart(2, "0") + "s";
    if (days < 3) timerEl.style.color = "#facc15";
  }
  updateAccessTimer();
  setInterval(updateAccessTimer, 1000);

  document.getElementById("premLogoutBtn").addEventListener("click", function() {
    localStorage.removeItem("le_premium_user");
    window.location.href = "portal.html";
  });

  var vaultGrid = document.getElementById("premVaultGrid");
  if (vaultGrid && typeof ALL_LEGAL_NEWS !== "undefined") {
    var resources = ALL_LEGAL_NEWS.filter(function(item) {
      return item.section === "notes" || item.section === "research";
    });
    resources.sort(function(a, b) {
      return (b.isPremium ? 1 : 0) - (a.isPremium ? 1 : 0);
    });

    if (resources.length === 0) {
      vaultGrid.innerHTML = '<div class="prem-res-card"><strong>Premium Vault Ready</strong><p style="font-size:0.88rem;color:#555;margin-top:6px;">All uploaded Notes and Research PDFs appear here automatically for Gold Members.</p></div>';
    } else {
      vaultGrid.innerHTML = resources.map(function(r) {
        var href = r.pdfUrl ? r.pdfUrl : ("article.html?id=" + r.id);
        var starBadge = r.isPremium
          ? '<span style="background:#111;color:#d4af37;padding:2px 7px;border-radius:3px;font-size:0.72rem;font-weight:800;margin-left:6px;">&#9733; GOLD EXCLUSIVE</span>'
          : '';
        return '<div class="prem-res-card">' +
          '<span style="font-size:0.75rem;font-weight:800;color:#7a1c1c;text-transform:uppercase;">' + (r.section || "NOTES") + ' &bull; ' + r.date + '</span>' + starBadge +
          '<h3 style="font-size:1.05rem;margin:6px 0;">' + r.title + '</h3>' +
          '<p style="font-size:0.86rem;color:#444;margin-bottom:12px;">' + r.summary + '</p>' +
          '<a href="' + href + '" target="_blank" style="background:#111;color:#d4af37;padding:7px 14px;border-radius:4px;font-size:0.82rem;font-weight:700;display:inline-block;">Open Unlocked PDF &rarr;</a>' +
        '</div>';
      }).join("");
    }
  }

  var reqText = document.getElementById("reqSummaryText");
  var countEl = document.getElementById("premWordCount");
  function countWords(str) {
    var t = str.trim();
    return t ? t.split(/\s+/).length : 0;
  }

  reqText.addEventListener("input", function() {
    var w = countWords(reqText.value);
    countEl.textContent = w + " / 10,000 words";
    countEl.style.color = w > 10000 ? "#dc2626" : "#4b5563";
  });

  function encodeUtf8Base64(str) {
    return btoa(unescape(encodeURIComponent(str)));
  }

  document.getElementById("premDemandForm").addEventListener("submit", async function(e) {
    e.preventDefault();
    var summary = reqText.value.trim();
    var w = countWords(summary);
    if (w > 10000) {
      alert("Please limit your description to 10,000 words (currently " + w + " words).");
      return;
    }

    var btn = document.getElementById("premDemandSubmitBtn");
    var receipt = document.getElementById("premDemandReceipt");
    btn.disabled = true;
    btn.textContent = "Submitting Request...";

    try {
      var usersArr = typeof PREMIUM_USERS !== "undefined" ? PREMIUM_USERS.slice() : [];
      var reqsArr = typeof PREMIUM_REQUESTS !== "undefined" ? PREMIUM_REQUESTS.slice() : [];
      try {
        var freshRes = await fetch("premium-data.js?t=" + Date.now(), { cache: "no-store" });
        if (freshRes.ok) {
          var txt = await freshRes.text();
          var uMatch = txt.match(/const\s+PREMIUM_USERS\s*=\s*(\[[\s\S]*?\]);/);
          var rMatch = txt.match(/const\s+PREMIUM_REQUESTS\s*=\s*(\[[\s\S]*?\]);/);
          if (uMatch) usersArr = JSON.parse(uMatch[1]);
          if (rMatch) reqsArr = JSON.parse(rMatch[1]);
        }
      } catch (ignore) {}

      var reqId = "REQ-" + Date.now().toString().slice(-6);
      reqsArr.unshift({
        requestId: reqId,
        date: new Date().toLocaleString("en-IN"),
        username: user.username,
        name: user.name,
        phone: user.phone,
        email: user.email,
        type: document.getElementById("reqTypeSelect").value,
        jurisdiction: document.getElementById("reqJurisdiction").value,
        details: summary,
        unread: true
      });

      var fileCode = "const PREMIUM_USERS = " + JSON.stringify(usersArr, null, 2) + ";\n" +
                     "const PREMIUM_REQUESTS = " + JSON.stringify(reqsArr, null, 2) + ";\n";

      var saveRes = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upload",
          path: "premium-data.js",
          base64Content: encodeUtf8Base64(fileCode),
          message: "Premium request " + reqId + " by " + user.username
        })
      });
      if (!saveRes.ok) throw new Error("Failed to submit request.");

      document.getElementById("premDemandForm").reset();
      countEl.textContent = "0 / 10,000 words";
      receipt.style.display = "block";
      receipt.innerHTML =
        "<strong>REQUEST SUBMITTED SUCCESSFULLY! (Request ID: " + reqId + ")</strong>" +
        "<p style='margin-top:8px;'><strong>REMINDER: THIS ON-DEMAND LEGAL RESOURCE / COURT DOCUMENT WILL TAKE AT LEAST 3 DAYS AND MAXIMUM 10 DAYS TO GET COMPLETED BY OUR LEGAL TEAM.</strong></p>";
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Submit On-Demand Request →";
    }
  });
})();
