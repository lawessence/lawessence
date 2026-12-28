var ADMIN_USERNAME = "@moderationteam", ADMIN_PASSWORD = "Sem@123";
var DEFAULT_NEWS_BODY = "CASE OVERVIEW:\nWrite the primary ruling here.\n\nKEY OBSERVATIONS:\n1. Observation 1\n\nIMPACT:\nExplain significance.";
var OFFICIAL_PORTAL_URL = "https://" + "lawessence.pages.dev";
var branchesList = typeof LAW_ESSENCE_BRANCHES !== "undefined" ? LAW_ESSENCE_BRANCHES.slice() : [{ name: "Nainital", code: "ntl" }];
var premiumUsersList = typeof PREMIUM_USERS !== "undefined" ? PREMIUM_USERS.slice() : [];
var premiumReqsList = typeof PREMIUM_REQUESTS !== "undefined" ? PREMIUM_REQUESTS.slice() : [];
var inquiriesList = typeof ALL_INQUIRIES !== "undefined" ? ALL_INQUIRIES.slice() : [];
var noticesList = typeof OFFICIAL_NOTICES !== "undefined" ? OFFICIAL_NOTICES.slice() : [];
var membersList = typeof LAW_ESSENCE_MEMBERS !== "undefined" ? LAW_ESSENCE_MEMBERS.slice() : [];
var postsList = typeof ALL_LEGAL_NEWS !== "undefined" ? ALL_LEGAL_NEWS.slice() : [];

var currentMode = "news", activeAdminTab = "tabEmployees", livePollTimer = null, activeCaptcha = "";
var loadedBannerImg = null, croppedBannerBase64 = null, selectedPdfBase64 = null;

var tabPremiumLogin = document.getElementById("tabPremiumLogin"), tabMemberLogin = document.getElementById("tabMemberLogin"), tabAdminLogin = document.getElementById("tabAdminLogin");
var premiumAuthWrap = document.getElementById("premiumAuthWrap"), memberLoginForm = document.getElementById("memberLoginForm"), adminLoginForm = document.getElementById("adminLoginForm"), loginError = document.getElementById("loginError");
var postDateInput = document.getElementById("postDateInput");

function generateCaptcha() {
  var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", code = "";
  for (var i = 0; i < 5; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
  activeCaptcha = code;
  document.getElementById("captchaCodeBox").textContent = code;
}
generateCaptcha();
document.getElementById("refreshCaptchaBtn").addEventListener("click", generateCaptcha);

function switchLoginTab(which) {
  [tabPremiumLogin, tabMemberLogin, tabAdminLogin].forEach(function(b) { b.classList.remove("active"); });
  premiumAuthWrap.style.display = "none"; memberLoginForm.style.display = "none"; adminLoginForm.style.display = "none"; loginError.style.display = "none";
  if (which === "premium") { tabPremiumLogin.classList.add("active"); premiumAuthWrap.style.display = "block"; generateCaptcha(); }
  else if (which === "member") { tabMemberLogin.classList.add("active"); memberLoginForm.style.display = "block"; }
  else { tabAdminLogin.classList.add("active"); adminLoginForm.style.display = "block"; }
}
tabPremiumLogin.addEventListener("click", function() { switchLoginTab("premium"); });
tabMemberLogin.addEventListener("click", function() { switchLoginTab("member"); });
tabAdminLogin.addEventListener("click", function() { switchLoginTab("admin"); });

document.getElementById("btnShowPremLogin").addEventListener("click", function() {
  this.classList.add("active"); document.getElementById("btnShowPremBuy").classList.remove("active");
  document.getElementById("premiumLoginForm").style.display = "block"; document.getElementById("premiumBuyForm").style.display = "none";
  document.getElementById("newSubCredBox").style.display = "none"; loginError.style.display = "none"; generateCaptcha();
});
document.getElementById("btnShowPremBuy").addEventListener("click", function() {
  this.classList.add("active"); document.getElementById("btnShowPremLogin").classList.remove("active");
  document.getElementById("premiumBuyForm").style.display = "block"; document.getElementById("premiumLoginForm").style.display = "none";
  loginError.style.display = "none";
});

function formatDisplayDate(d) { return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }); }
function formatIsoDate(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function parseSelectedDate() { var v = postDateInput.value; if (!v) return new Date(); var p = v.split("-"); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
postDateInput.value = formatIsoDate(new Date());
postDateInput.addEventListener("change", function() { document.getElementById("previewPostDate").textContent = formatDisplayDate(parseSelectedDate()); });

function fileToBase64(file) { return new Promise(function(resolve, reject) { var r = new FileReader(); r.onload = function() { resolve(r.result.split(",")[1]); }; r.onerror = reject; r.readAsDataURL(file); }); }
function encodeUtf8Base64(str) { return btoa(unescape(encodeURIComponent(str))); }

async function publishToSite(path, base64Content, message) {
  for (var attempt = 1; attempt <= 4; attempt++) {
    var res = await fetch("/api/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "upload", path: path, base64Content: base64Content, message: message })
    });
    var data = await res.json();
    if (res.ok) return data;
    var errStr = String(data.error || "");
    if ((res.status === 409 || errStr.indexOf("409") !== -1) && attempt < 4) {
      await new Promise(function(r) { setTimeout(r, 1200 * attempt); });
      continue;
    }
    throw new Error(data.error || "Publishing failed.");
  }
}

function xmlEscape(str) {
  return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

async function saveSitemapXml() {
  var todayIso = formatIsoDate(new Date());
  var staticPages = [
    { path: "/", priority: "1.0", freq: "daily" },
    { path: "/news.html", priority: "0.9", freq: "daily" },
    { path: "/notes.html", priority: "0.8", freq: "weekly" },
    { path: "/bare-acts.html", priority: "0.8", freq: "weekly" },
    { path: "/research.html", priority: "0.8", freq: "weekly" },
    { path: "/updates.html", priority: "0.7", freq: "weekly" },
    { path: "/contact.html", priority: "0.5", freq: "monthly" },
    { path: "/terms.html", priority: "0.4", freq: "yearly" }
  ];

  var urlsXml = staticPages.map(function(pg) {
    return "  <url>\n" +
      "    <loc>" + OFFICIAL_PORTAL_URL + pg.path + "</loc>\n" +
      "    <lastmod>" + todayIso + "</lastmod>\n" +
      "    <changefreq>" + pg.freq + "</changefreq>\n" +
      "    <priority>" + pg.priority + "</priority>\n" +
      "  </url>";
  });

  postsList.forEach(function(item) {
    if (!item || !item.id) return;
    var lastMod = (item.postedDate && /^\d{4}-\d{2}-\d{2}$/.test(item.postedDate)) ? item.postedDate : todayIso;
    var targetPath = item.pdfUrl ? ("/" + item.pdfUrl.replace(/^\/+/, "")) : ("/article.html?id=" + encodeURIComponent(item.id));
    urlsXml.push(
      "  <url>\n" +
      "    <loc>" + xmlEscape(OFFICIAL_PORTAL_URL + targetPath) + "</loc>\n" +
      "    <lastmod>" + lastMod + "</lastmod>\n" +
      "    <changefreq>monthly</changefreq>\n" +
      "    <priority>0.8</priority>\n" +
      "  </url>"
    );
  });

  var fullSitemap = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://sitemaps.org">\n' +
    urlsXml.join("\n") + '\n' +
    '</urlset>\n';

  await publishToSite("sitemap.xml", encodeUtf8Base64(fullSitemap), "Auto-update sitemap.xml");
}

async function savePremiumData(msg) {
  var code = "const PREMIUM_USERS = " + JSON.stringify(premiumUsersList, null, 2) + ";\nconst PREMIUM_REQUESTS = " + JSON.stringify(premiumReqsList, null, 2) + ";\n";
  await publishToSite("premium-data.js", encodeUtf8Base64(code), msg);
}
async function savePostsList(msg) {
  await publishToSite("news-data.js", encodeUtf8Base64("const ALL_LEGAL_NEWS = " + JSON.stringify(postsList, null, 2) + ";\n"), msg);
  await new Promise(function(r) { setTimeout(r, 1000); });
  await saveSitemapXml();
}

document.getElementById("premiumBuyForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var name = document.getElementById("subFullName").value.trim(), email = document.getElementById("subEmail").value.trim(), phone = document.getElementById("subPhone").value.trim(), age = document.getElementById("subAge").value.trim();
  var btn = document.getElementById("subPayBtn"), credBox = document.getElementById("newSubCredBox");
  btn.disabled = true; btn.textContent = "Activating Gold Membership...";
  try {
    try {
      var fr = await fetch("premium-data.js?t=" + Date.now(), { cache: "no-store" });
      if (fr.ok) {
        var txt = await fr.text(), um = txt.match(/const\s+PREMIUM_USERS\s*=\s*(\[[\s\S]*?\]);/), rm = txt.match(/const\s+PREMIUM_REQUESTS\s*=\s*(\[[\s\S]*?\]);/);
        if (um) premiumUsersList = JSON.parse(um[1]);
        if (rm) premiumReqsList = JSON.parse(rm[1]);
      }
    } catch (ignore) {}

    var cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, "");
    var yy = String(new Date().getFullYear()).slice(-2);
    var seqNum = String(premiumUsersList.length + 1).padStart(7, "0");
    var generatedUser = "@" + cleanName + yy + seqNum;
    var generatedPass = cleanName;
    var now = new Date(), exp = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    var newSub = { username: generatedUser, password: generatedPass, name: name, email: email, phone: phone, age: age, feePaid: "Rs. 0", joinedDate: formatDisplayDate(now), expiryIso: formatIsoDate(exp), expiryDate: formatDisplayDate(exp) };
    premiumUsersList.unshift(newSub);
    await savePremiumData("New Gold Subscriber: " + generatedUser);
    localStorage.setItem("le_premium_user", JSON.stringify(newSub));

    credBox.style.display = "block";
    credBox.innerHTML = "<strong style='color:#d4af37;font-size:1.05rem;'>&#9733; GOLD SUBSCRIPTION ACTIVATED (1 MONTH • &#8377;0)</strong>" +
      "<p style='color:#e5e7eb;margin:8px 0;'>Save your auto-generated login credentials:</p>" +
      "<div style='background:#181818;padding:10px;border-radius:4px;margin-bottom:12px;'><div><strong>Username:</strong> <span style='color:#d4af37;'>" + generatedUser + "</span></div><div><strong>Password:</strong> <span style='color:#4ade80;'>" + generatedPass + "</span></div><div><strong>Valid Until:</strong> " + newSub.expiryDate + "</div></div>" +
      "<a href='premium.html' class='btn-gold' style='display:inline-block;text-align:center;width:100%;'>Open Premium Member Hub &rarr;</a>";
    document.getElementById("premiumBuyForm").reset();
  } catch (err) { loginError.textContent = err.message; loginError.style.display = "block"; }
  finally { btn.disabled = false; btn.textContent = "Buy Subscription & Generate ID →"; }
});

document.getElementById("premiumLoginForm").addEventListener("submit", function(e) {
  e.preventDefault();
  var u = document.getElementById("premUserInput").value.trim().toLowerCase(), p = document.getElementById("premPassInput").value.trim(), cap = document.getElementById("premCaptchaInput").value.trim().toUpperCase();
  if (cap !== activeCaptcha) { loginError.textContent = "Incorrect Captcha code."; loginError.style.display = "block"; generateCaptcha(); return; }
  var found = premiumUsersList.find(function(sub) { return sub.username.toLowerCase() === u && sub.password === p; });
  if (!found) { loginError.textContent = "Invalid Premium User ID or Password."; loginError.style.display = "block"; generateCaptcha(); return; }
  if (found.expiryIso && found.expiryIso < formatIsoDate(new Date())) { loginError.textContent = "Subscription expired on " + found.expiryDate + "."; loginError.style.display = "block"; return; }
  localStorage.setItem("le_premium_user", JSON.stringify(found));
  window.location.href = "premium.html";
});

function renderWebsiteQrCanvas(targetCanvas) {
  if (!targetCanvas || typeof LE_QR === "undefined") return;
  LE_QR.draw(targetCanvas, OFFICIAL_PORTAL_URL);
}

function loadSavedAuthSign() {
  var savedSig = localStorage.getItem("le_auth_id_sign") || "";
  var imgEl = document.getElementById("idSignPreviewImg");
  var txtEl = document.getElementById("idSignFallbackText");
  if (savedSig && imgEl) {
    imgEl.src = savedSig;
    imgEl.style.display = "block";
    if (txtEl) txtEl.style.display = "none";
  } else {
    fetch("id-photos/authorized-sign.png?t=" + Date.now()).then(function(r) {
      if (r.ok && imgEl) {
        imgEl.src = "id-photos/authorized-sign.png?t=" + Date.now();
        imgEl.style.display = "block";
        if (txtEl) txtEl.style.display = "none";
      }
    }).catch(function() {});
  }
}

function openMemberPanel(found) {
  document.getElementById("loginSection").style.display = "none"; document.getElementById("memberDashboard").style.display = "block";
  document.getElementById("welcomeMemberText").textContent = "Welcome, " + found.name;
  document.getElementById("welcomeRoleText").textContent = found.role + " • " + (found.branchName || "") + " • ID: " + found.memberId;
  document.getElementById("idPhotoPreview").src = found.photoUrl || "logo.png?v=3";
  document.getElementById("cardMemberName").textContent = found.name;
  document.getElementById("cardMemberRole").textContent = found.role;
  document.getElementById("cardMemberBranch").textContent = found.branchName || found.branchCode || "Head Office";
  document.getElementById("cardMemberId").textContent = found.memberId;
  renderWebsiteQrCanvas(document.getElementById("idQrPreviewCanvas"));
  loadSavedAuthSign();
  postDateInput.value = formatIsoDate(new Date());
  document.getElementById("previewAuthorName").textContent = found.name + " (" + found.role + ")";
  document.getElementById("previewPostDate").textContent = formatDisplayDate(parseSelectedDate());
  document.getElementById("optNews").style.display = found.permissions.news ? "block" : "none";
  document.getElementById("optNotes").style.display = found.permissions.notes ? "block" : "none";
  document.getElementById("optResearch").style.display = found.permissions.research ? "block" : "none";
  document.getElementById("optBareAct").style.display = found.permissions.bareact ? "block" : "none";
}

function loadImgSafe(src) {
  return new Promise(function(resolve) {
    var img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = function() { resolve(img); };
    img.onerror = function() { resolve(null); };
    img.src = src;
  });
}

document.getElementById("downloadIdCardBtn").addEventListener("click", async function() {
  var member = JSON.parse(localStorage.getItem("le_member_user") || "null");
  if (!member) return;
  var btn = this;
  btn.disabled = true; btn.textContent = "Preparing High-Res ID Card...";

  try {
    var scale = 2, W = 1000, H = 560;
    var canvas = document.createElement("canvas");
    canvas.width = W * scale; canvas.height = H * scale;
    var ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    var bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#141414");
    bgGrad.addColorStop(1, "#080808");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    var hdrGrad = ctx.createLinearGradient(0, 0, W, 0);
    hdrGrad.addColorStop(0, "#6e1414");
    hdrGrad.addColorStop(1, "#450a0a");
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(0, 0, W, 122);

    ctx.fillStyle = "#d4af37";
    ctx.fillRect(0, 122, W, 4);
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 5;
    ctx.strokeRect(2.5, 2.5, W - 5, H - 5);

    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(W - 220, 42, 180, 38);
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(W - 220, 42, 180, 38);
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 14px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("IDENTITY CARD", W - 130, 66);
    ctx.textAlign = "left";

    var logoImg = await loadImgSafe("logo.png?v=3");
    if (logoImg) {
      ctx.save();
      ctx.beginPath(); ctx.arc(78, 61, 38, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(40, 23, 76, 76);
      ctx.drawImage(logoImg, 40, 23, 76, 76);
      ctx.restore();
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(78, 61, 38, 0, Math.PI * 2); ctx.stroke();
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px Georgia, serif";
    ctx.fillText("LAW ESSENCE", 136, 58);
    ctx.fillStyle = "#f3f4f6";
    ctx.font = "16px Arial, sans-serif";
    ctx.fillText("Building a smarter legal generation", 136, 86);

    var photoImg = await loadImgSafe(member.photoUrl || "logo.png?v=3");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(44, 166, 208, 264);
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 3;
    ctx.strokeRect(44, 166, 208, 264);
    if (photoImg) {
      ctx.drawImage(photoImg, 48, 170, 200, 256);
    }

    var cx = 286;
    ctx.fillStyle = "#9ca3af"; ctx.font = "bold 13px Arial, sans-serif";
    ctx.fillText("NAME", cx, 192);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 26px Arial, sans-serif";
    ctx.fillText(member.name || "", cx, 222);

    ctx.fillStyle = "#9ca3af"; ctx.font = "bold 13px Arial, sans-serif";
    ctx.fillText("DESIGNATION", cx, 268);
    ctx.fillStyle = "#f3f4f6"; ctx.font = "bold 20px Arial, sans-serif";
    ctx.fillText(member.role || "", cx, 296);

    ctx.fillStyle = "#9ca3af"; ctx.font = "bold 13px Arial, sans-serif";
    ctx.fillText("BRANCH / JURISDICTION", cx, 344);
    ctx.fillStyle = "#e5e7eb"; ctx.font = "18px Arial, sans-serif";
    ctx.fillText(member.branchName || member.branchCode || "Head Office", cx, 370);

    ctx.fillStyle = "#9ca3af"; ctx.font = "bold 13px Arial, sans-serif";
    ctx.fillText("EMPLOYEE ID", cx, 408);
    ctx.fillStyle = "#d4af37"; ctx.font = "bold 21px monospace";
    ctx.fillText(member.memberId || "", cx, 434);

    ctx.strokeStyle = "#262626";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(744, 162); ctx.lineTo(744, 444); ctx.stroke();

    var qrOff = document.createElement("canvas");
    qrOff.width = 320; qrOff.height = 320;
    if (typeof LE_QR !== "undefined") LE_QR.draw(qrOff, OFFICIAL_PORTAL_URL);

    var qrBoxX = 786, qrBoxY = 166, qrBoxS = 144;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(qrBoxX, qrBoxY, qrBoxS, qrBoxS);
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(qrBoxX, qrBoxY, qrBoxS, qrBoxS);
    ctx.drawImage(qrOff, qrBoxX + 6, qrBoxY + 6, qrBoxS - 12, qrBoxS - 12);

    var centerRightX = qrBoxX + qrBoxS / 2;
    var sigImgEl = document.getElementById("idSignPreviewImg");
    var sigSrc = (sigImgEl && sigImgEl.src && sigImgEl.style.display !== "none") ? sigImgEl.src : (localStorage.getItem("le_auth_id_sign") || "");
    var sigImg = sigSrc ? await loadImgSafe(sigSrc) : null;
    if (sigImg && sigImg.width && sigImg.height) {
      var targetH = 52;
      var ratio = sigImg.width / sigImg.height;
      var targetW = Math.min(180, Math.round(targetH * ratio));
      ctx.drawImage(sigImg, Math.round(centerRightX - targetW / 2), 342, targetW, targetH);
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.font = "italic 24px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("Ved Dixit", centerRightX, 384);
    }

    ctx.strokeStyle = "#525252";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(772, 404); ctx.lineTo(944, 404); ctx.stroke();

    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 13px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Authorized Signatory", centerRightX, 424);
    ctx.textAlign = "left";

    ctx.fillStyle = "#141414";
    ctx.fillRect(4, H - 48, W - 8, 44);
    ctx.strokeStyle = "#262626";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(4, H - 48); ctx.lineTo(W - 4, H - 48); ctx.stroke();

    ctx.fillStyle = "#9ca3af";
    ctx.font = "14px Arial, sans-serif";
    ctx.fillText("Official Personnel Credential  •  Law Essence", 44, H - 20);
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 14px Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("lawessence.pages.dev", W - 44, H - 20);
    ctx.textAlign = "left";

    var link = document.createElement("a");
    link.download = (member.memberId || "law-essence-id") + ".png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  } finally {
    btn.disabled = false;
    btn.textContent = "⬇ Download Official ID Card (PNG)";
  }
});

memberLoginForm.addEventListener("submit", function(e) {
  e.preventDefault();
  var u = document.getElementById("memUserInput").value.trim().toLowerCase(), p = document.getElementById("memPassInput").value.trim();
  var found = membersList.find(function(m) { return m.username.toLowerCase() === u && m.password === p; });
  if (!found) { loginError.textContent = "Invalid Employee Username or Password."; loginError.style.display = "block"; return; }
  if (!found.active) { loginError.textContent = "Your access is suspended."; loginError.style.display = "block"; return; }
  localStorage.setItem("le_member_user", JSON.stringify(found)); openMemberPanel(found);
});
document.getElementById("memberLogoutBtn").addEventListener("click", function() { localStorage.removeItem("le_member_user"); location.reload(); });

function renderAdjustedBanner() {
  if (!loadedBannerImg) return;
  var zoom = Number(document.getElementById("cropZoomSlider").value) / 100, posX = Number(document.getElementById("cropXSlider").value) / 100, posY = Number(document.getElementById("cropYSlider").value) / 100;
  document.getElementById("cropZoomVal").textContent = Math.round(zoom * 100) + "%"; document.getElementById("cropXVal").textContent = Math.round(posX * 100) + "%"; document.getElementById("cropYVal").textContent = Math.round(posY * 100) + "%";
  var targetW = 1200, targetH = 450, targetRatio = targetW / targetH, imgW = loadedBannerImg.width, imgH = loadedBannerImg.height, srcRatio = imgW / imgH;
  var baseW = srcRatio > targetRatio ? imgH * targetRatio : imgW, baseH = srcRatio > targetRatio ? imgH : imgW / targetRatio;
  var sWidth = baseW / zoom, sHeight = baseH / zoom, sx = Math.max(0, imgW - sWidth) * posX, sy = Math.max(0, imgH - sHeight) * posY;
  var canvas = document.createElement("canvas"); canvas.width = targetW; canvas.height = targetH;
  canvas.getContext("2d").drawImage(loadedBannerImg, sx, sy, sWidth, sHeight, 0, 0, targetW, targetH);
  var dataUrl = canvas.toDataURL("image/jpeg", 0.9);
  croppedBannerBase64 = dataUrl.split(",")[1];
  document.getElementById("bannerPreviewBox").innerHTML = '<img src="' + dataUrl + '" alt="Banner" />';
}
document.getElementById("cropZoomSlider").addEventListener("input", renderAdjustedBanner);
document.getElementById("cropXSlider").addEventListener("input", renderAdjustedBanner);
document.getElementById("cropYSlider").addEventListener("input", renderAdjustedBanner);
document.getElementById("bannerImageInput").addEventListener("change", function(e) {
  var file = e.target.files[0];
  if (!file) { loadedBannerImg = null; croppedBannerBase64 = null; document.getElementById("cropControlsBar").style.display = "none"; return; }
  var reader = new FileReader();
  reader.onload = function(ev) {
    var img = new Image();
    img.onload = function() {
      loadedBannerImg = img; document.getElementById("cropZoomSlider").value = 100; document.getElementById("cropXSlider").value = 50; document.getElementById("cropYSlider").value = 50;
      document.getElementById("cropControlsBar").style.display = "grid"; renderAdjustedBanner();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

document.querySelectorAll(".portal-option").forEach(function(btn) {
  btn.addEventListener("click", function() {
    document.querySelectorAll(".portal-option").forEach(function(b) { b.classList.remove("selected"); });
    btn.classList.add("selected"); currentMode = btn.dataset.mode;
    var idCardWs = document.getElementById("idCardWorkspace"), pubWs = document.getElementById("publisherWorkspace"), bannerGroup = document.getElementById("bannerFieldGroup"), bannerInput = document.getElementById("bannerImageInput"), pdfGroup = document.getElementById("pdfAttachmentGroup"), pdfInput = document.getElementById("documentPdfInput"), textBodyGroup = document.getElementById("newsTextBodyGroup"), textBodyInput = document.getElementById("postBodyInput"), tierGroup = document.getElementById("empAccessTierGroup");
    if (currentMode === "idcard") {
      idCardWs.style.display = "block"; pubWs.style.display = "none";
      renderWebsiteQrCanvas(document.getElementById("idQrPreviewCanvas"));
      loadSavedAuthSign();
      return;
    }
    idCardWs.style.display = "none"; pubWs.style.display = "block"; document.getElementById("publishStatus").style.display = "none";
    loadedBannerImg = null; croppedBannerBase64 = null; selectedPdfBase64 = null; document.getElementById("cropControlsBar").style.display = "none";
    postDateInput.value = formatIsoDate(new Date()); document.getElementById("previewPostDate").textContent = formatDisplayDate(parseSelectedDate());
    tierGroup.style.display = (currentMode === "notes" || currentMode === "research") ? "block" : "none";
    document.getElementById("empAccessTierSelect").value = "free";

    if (currentMode === "news") {
      document.getElementById("publisherHeading").textContent = "Upload Legal News & Judgments"; bannerGroup.style.display = "block"; bannerInput.required = true; pdfGroup.style.display = "none"; pdfInput.required = false; textBodyGroup.style.display = "block"; textBodyInput.required = true;
      document.getElementById("categoryInput").value = "Supreme Court"; textBodyInput.value = DEFAULT_NEWS_BODY;
    } else {
      bannerGroup.style.display = "none"; bannerInput.required = false; pdfGroup.style.display = "block"; pdfInput.required = true; textBodyGroup.style.display = "none"; textBodyInput.required = false; textBodyInput.value = "";
      document.getElementById("publisherHeading").textContent = "Upload " + currentMode.toUpperCase() + " (PDF)";
    }
  });
});

document.getElementById("documentPdfInput").addEventListener("change", async function(e) { selectedPdfBase64 = e.target.files[0] ? await fileToBase64(e.target.files[0]) : null; });
document.getElementById("publishContentForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var statusBox = document.getElementById("publishStatus"), submitBtn = document.getElementById("publishSubmitBtn"), member = JSON.parse(localStorage.getItem("le_member_user") || "null");
  if (!member) return;
  submitBtn.disabled = true; submitBtn.textContent = "Publishing...";
  try {
    var chosenDate = parseSelectedDate(), rawTitle = document.getElementById("postTitleInput").value.trim(), slug = rawTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    var bannerPath = "", pdfPath = null;
    if (currentMode === "news" && croppedBannerBase64) { bannerPath = "images/" + slug + ".jpg"; await publishToSite(bannerPath, croppedBannerBase64, "Upload banner"); }
    if (currentMode !== "news" && selectedPdfBase64) { var folder = currentMode === "bareact" ? "bare-acts-pdfs/" : (currentMode === "notes" ? "notes-pdfs/" : "papers/"); pdfPath = folder + slug + ".pdf"; await publishToSite(pdfPath, selectedPdfBase64, "Upload PDF"); }
    var summaryText = document.getElementById("postSummaryInput").value.trim();
    var paragraphs = currentMode === "news" ? document.getElementById("postBodyInput").value.split(/\n\s*\n/).map(function(p) { return p.trim(); }).filter(Boolean) : [summaryText];
    var isPrem = (currentMode === "notes" || currentMode === "research") && document.getElementById("empAccessTierSelect").value === "premium";
    postsList.unshift({ id: slug, section: currentMode, isPremium: isPrem, postedDate: formatIsoDate(chosenDate), year: String(chosenDate.getFullYear()), category: document.getElementById("categoryInput").value.trim(), date: formatDisplayDate(chosenDate), author: member.name + " (" + member.role + ")", title: rawTitle, summary: summaryText, image: bannerPath, pdfUrl: pdfPath, content: paragraphs });
    await savePostsList("Publish " + currentMode);
    statusBox.className = "status-banner status-success"; statusBox.textContent = 'Published live & sitemap updated! "' + rawTitle + '" is now live.'; statusBox.style.display = "block";
    document.getElementById("publishContentForm").reset(); loadedBannerImg = null; croppedBannerBase64 = null; selectedPdfBase64 = null; document.getElementById("cropControlsBar").style.display = "none";
  } catch (err) { statusBox.className = "status-banner status-error"; statusBox.textContent = err.message; statusBox.style.display = "block"; }
  finally { submitBtn.disabled = false; submitBtn.textContent = "Publish Live to Website →"; }
});

(function checkPremiumSession() {
  var premUser = JSON.parse(localStorage.getItem("le_premium_user") || "null");
  if (premUser && premUser.username) {
    var wrap = document.getElementById("premiumAuthWrap");
    if (wrap) {
      wrap.innerHTML =
        '<div style="background:#0d0d0d;color:#fff;border:2px solid #d4af37;border-radius:6px;padding:20px;text-align:center;">' +
          '<div style="color:#d4af37;font-weight:800;font-size:1.05rem;">&#9733; LOGGED IN AS GOLD MEMBER</div>' +
          '<p style="color:#e5e7eb;margin:8px 0 14px;">' + premUser.name + ' (<strong>' + premUser.username + '</strong>)</p>' +
          '<a href="premium.html" class="btn-gold" style="display:block;width:100%;margin-bottom:10px;">Go to Premium Hub &rarr;</a>' +
          '<button type="button" class="btn-secondary" style="width:100%;" onclick="localStorage.removeItem(\'le_premium_user\');location.reload();">Log Out of Premium</button>' +
        '</div>';
    }
  }
})();
