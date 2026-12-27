(function initPremiumSubTabsAndSearch() {
  var btnSub = document.getElementById("btnSubTabSubscribers");
  var btnReq = document.getElementById("btnSubTabRequests");
  var panSub = document.getElementById("subPanelSubscribers");
  var panReq = document.getElementById("subPanelRequests");
  var searchInp = document.getElementById("premUserSearchInput");
  var clearBtn = document.getElementById("clearPremSearchBtn");

  if (btnSub && btnReq) {
    btnSub.addEventListener("click", function() {
      btnSub.classList.add("active"); btnReq.classList.remove("active");
      panSub.style.display = "block"; panReq.style.display = "none";
    });
    btnReq.addEventListener("click", function() {
      btnReq.classList.add("active"); btnSub.classList.remove("active");
      panReq.style.display = "block"; panSub.style.display = "none";
    });
  }
  if (searchInp) searchInp.addEventListener("input", renderPremiumAdmin);
  if (clearBtn) clearBtn.addEventListener("click", function() { searchInp.value = ""; renderPremiumAdmin(); });
})();

function renderPremiumAdmin() {
  var tbody = document.getElementById("premiumUsersTableBody"), host = "api." + "whatsapp.com";
  var subBadge = document.getElementById("subCountBadge"), reqBadge = document.getElementById("reqCountBadge");
  if (subBadge) subBadge.textContent = premiumUsersList.length;
  if (reqBadge) reqBadge.textContent = premiumReqsList.length;

  var q = ((document.getElementById("premUserSearchInput") || {}).value || "").trim().toLowerCase();
  var filteredUsers = premiumUsersList.filter(function(u) {
    if (!q) return true;
    return (u.name || "").toLowerCase().indexOf(q) !== -1 ||
           (u.username || "").toLowerCase().indexOf(q) !== -1 ||
           (u.phone || "").toLowerCase().indexOf(q) !== -1 ||
           (u.email || "").toLowerCase().indexOf(q) !== -1;
  });

  if (tbody) {
    tbody.innerHTML = filteredUsers.length === 0
      ? '<tr><td colspan="5">' + (q ? 'No subscribers match "' + q + '".' : 'No premium subscribers yet.') + '</td></tr>'
      : filteredUsers.map(function(u) {
          var digits = (u.phone || "").replace(/[^0-9]/g, ""); if (digits.length === 10) digits = "91" + digits;
          var msg = "Hello " + u.name + ", welcome to Law Essence Gold Membership! Your User ID is " + u.username + " and Password is " + u.password + " (Valid until " + u.expiryDate + ").";
          var waUrl = "https://" + host + "/send?phone=" + digits + "&text=" + encodeURIComponent(msg);
          return '<tr><td><strong>' + u.name + '</strong><br/><span style="font-size:0.8rem;color:#555;">Age: ' + u.age + ' &bull; ' + u.feePaid + '</span></td><td><strong style="color:#7a1c1c;">' + u.username + '</strong><br/>Pass: ' + u.password + '</td><td>' + u.phone + '<br/>' + u.email + '</td><td>' + u.expiryDate + '</td><td><a href="' + waUrl + '" target="_blank" rel="noopener" class="btn-wa">WhatsApp &rarr;</a></td></tr>';
        }).join("");
  }
  var reqBox = document.getElementById("premiumRequestsContainer");
  if (reqBox) {
    reqBox.innerHTML = premiumReqsList.length === 0 ? '<p style="color:#555;">No on-demand requests submitted yet.</p>' : premiumReqsList.map(function(r, idx) {
      var digits = (r.phone || "").replace(/[^0-9]/g, ""); if (digits.length === 10) digits = "91" + digits;
      var waUrl = "https://" + host + "/send?phone=" + digits + "&text=" + encodeURIComponent("Hello " + r.name + ", we received your Law Essence Gold request (" + r.requestId + " - " + r.type + "). It will be completed within 3 to 10 days.");
      return '<div class="concern-ticket ' + (r.unread ? 'unread' : '') + '"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:6px;"><div><strong style="color:#7a1c1c;">' + r.requestId + '</strong> &bull; <strong>' + r.name + '</strong> (' + r.username + ')</div><div style="font-size:0.82rem;color:#555;">' + r.date + '</div></div><div style="font-size:0.86rem;margin-bottom:8px;"><strong>Type:</strong> ' + r.type + ' | <strong>Scope:</strong> ' + r.jurisdiction + '</div><div style="background:#fff;border:1px solid #ddd;padding:10px;border-radius:4px;white-space:pre-wrap;font-size:0.9rem;max-height:220px;overflow-y:auto;">' + r.details + '</div><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;"><a href="' + waUrl + '" target="_blank" rel="noopener" class="btn-wa">WhatsApp Subscriber &rarr;</a><button type="button" class="btn-danger" onclick="deletePremReq(' + idx + ')">Mark Completed &amp; Remove</button></div></div>';
    }).join("");
  }
}
