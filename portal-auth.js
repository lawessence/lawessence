var ADMIN_USERNAME = "@moderationteam", ADMIN_PASSWORD = "Sem@123";
var DEFAULT_NEWS_BODY = "CASE OVERVIEW:\nWrite the primary ruling here.\n\nKEY OBSERVATIONS:\n1. Observation 1\n\nIMPACT:\nExplain significance.";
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
  var res = await fetch("/api/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "upload", path: path, base64Content: base64Content, message: message }) });
  var data = await res.json();
  if (!res.ok) throw new Error(data.error || "Publishing failed.");
  return data;
}

async function savePremiumData(msg) {
  var code = "const PREMIUM_USERS = " + JSON.stringify(premiumUsersList, null, 2) + ";\nconst PREMIUM_REQUESTS = " + JSON.stringify(premiumReqsList, null, 2) + ";\n";
  await publishToSite("premium-data.js", encodeUtf8Base64(code), msg);
}
async function savePostsList(msg) {
  await publishToSite("news-data.js", encodeUtf8Base64("const ALL_LEGAL_NEWS = " + JSON.stringify(postsList, null, 2) + ";\n"), msg);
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

// Crisp Local QR Code Renderer (No External Server / Zero CORS Issues)
function ensureQrLib() {
  return new Promise(function(resolve) {
    if (typeof window.qrcode === "function") { resolve(true); return; }
    var s = document.createElement("script");
    s.src = "https://jsdelivr.net";
    s.onload = function() { resolve(typeof window.qrcode === "function"); };
    s.onerror = function() { resolve(false); };
    document.head.appendChild(s);
  });
}

async function renderWebsiteQrCanvas(targetCanvas, urlText) {
  if (!targetCanvas) return;
  var ctx = targetCanvas.getContext("2d");
  var size = targetCanvas.width;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);

  var ok = await ensureQrLib();
  if (ok && typeof window.qrcode === "function") {
    var qr = window.qrcode(0, "M");
    qr.addData(urlText || "https://pages.dev");
    qr.make();
    var count = qr.getModuleCount();
    var pad = Math.round(size * 0.06);
    var cell = (size - pad * 2) / count;
    ctx.fillStyle = "#000000";
    for (var r = 0; r < count; r++) {
      for (var c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(Math.floor(pad + c * cell), Math.floor(pad + r * cell), Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
  } else {
    // Crisp deterministic matrix fallback if offline
    ctx.fillStyle = "#000000";
    var grid = 21, pad = 6, cell = (size - pad * 2) / grid;
    function finder(ox, oy) {
      ctx.fillRect(pad + ox * cell, pad + oy * cell, 7 * cell, 7 * cell);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(pad + (ox + 1) * cell, pad + (oy + 1) * cell, 5 * cell, 5 * cell);
      ctx.fillStyle = "#000000";
      ctx.fillRect(pad + (ox + 2) * cell, pad + (oy + 2) * cell, 3 * cell, 3 * cell);
    }
    finder(0, 0); finder(14, 0); finder(0, 14);
    for (var r = 0; r < grid; r++) {
      for (var c = 0; c < grid; c++) {
        if ((r < 8 && c < 8) || (r < 8 && c > 12) || (r > 12 && c < 8)) continue;
        if (((r * 17 + c * 31) % 3) === 0) ctx.fillRect(pad + c * cell, pad + r * cell, cell, cell);
      }
    }
  }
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
  renderWebsiteQrCanvas(document.getElementById("idQrPreviewCanvas"), "https://pages.dev");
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

// High-Resolution 2x Retina Official ID Card PNG Download
document.getElementById("downloadIdCardBtn").addEventListener("click", async function() {
  var member = JSON.parse(localStorage.getItem("le_member_user") || "null");
  if (!member) return;
  var btn = this;
  btn.disabled = true; btn.textContent = "Preparing High-Res ID Card...";

  try {
    var scale = 2;
    var W = 960, H = 520;
    var canvas = document.createElement("canvas");
    canvas.width = W * scale; canvas.height = H * scale;
    var ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    ctx.fillStyle = "#0d0d0d";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#7a1c1c";
    ctx.fillRect(0, 0, W, 118);

    ctx.fillStyle = "#d4af37";
    ctx.fillRect(0, 118, W, 5);

    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);

    var logoImg = await loadImgSafe("logo.png?v=3");
    if (logoImg) {
      ctx.save();
      ctx.beginPath(); ctx.arc(76, 59, 36, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(40, 23, 72, 72);
      ctx.drawImage(logoImg, 40, 23, 72, 72);
      ctx.restore();
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 32px Georgia, serif";
    ctx.fillText("LAW ESSENCE", 132, 55);
    ctx.fillStyle = "#e5e7eb";
    ctx.font = "16px Arial, sans-serif";
    ctx.fillText("Building a smarter legal generation", 132, 84);

    var photoImg = await loadImgSafe(member.photoUrl || "logo.png?v=3");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(40, 160, 192, 234);
    if (photoImg) {
      ctx.drawImage(photoImg, 44, 164, 184, 226);
    }

    var textX = 264;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 17px Arial, sans-serif";
    ctx.fillText("NAME:", textX, 192);
    ctx.font = "17px Arial, sans-serif";
    ctx.fillText(member.name || "", textX + 64, 192);

    ctx.font = "bold 17px Arial, sans-serif";
    ctx.fillText("DESIGNATION:", textX, 240);
    ctx.font = "17px Arial, sans-serif";
    ctx.fillText(member.role || "", textX + 132, 240);

    ctx.font = "bold 17px Arial, sans-serif";
    ctx.fillText("BRANCH:", textX, 288);
    ctx.font = "17px Arial, sans-serif";
    ctx.fillText(member.branchName || member.branchCode || "Head Office", textX + 86, 288);

    ctx.font = "bold 17px Arial, sans-serif";
    ctx.fillText("EMPLOYEE ID:", textX, 336);
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 19px monospace";
    ctx.fillText(member.memberId || "", textX + 130, 336);

    ctx.strokeStyle = "#2b2b2b";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(718, 152); ctx.lineTo(718, 435); ctx.stroke();

    // Render crisp vector QR onto offscreen 280x280 canvas & draw on right side
    var qrOff = document.createElement("canvas");
    qrOff.width = 280; qrOff.height = 280;
    await renderWebsiteQrCanvas(qrOff, "https://pages.dev");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(764, 158, 134, 134);
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 3;
    ctx.strokeRect(764, 158, 134, 134);
    ctx.drawImage(qrOff, 770, 164, 122, 122);

    // Crisp aspect-ratio-preserved Authorized Signatory below QR
    var sigImgEl = document.getElementById("idSignPreviewImg");
    var sigSrc = (sigImgEl && sigImgEl.src && sigImgEl.style.display !== "none") ? sigImgEl.src : (localStorage.getItem("le_auth_id_sign") || "");
    var sigImg = sigSrc ? await loadImgSafe(sigSrc) : null;
    if (sigImg && sigImg.width && sigImg.height) {
      var targetH = 54;
      var ratio = sigImg.width / sigImg.height;
      var targetW = Math.min(176, Math.round(targetH * ratio));
      ctx.drawImage(sigImg, Math.round(831 - targetW / 2), 314, targetW, targetH);
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.font = "italic 24px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("Ved Dixit", 831, 356);
    }

    ctx.strokeStyle = "#6b7280";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(752, 376); ctx.lineTo(910, 376); ctx.stroke();

    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 13px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Authorized Signatory", 831, 395);
    ctx.fillStyle = "#9ca3af";
    ctx.font = "11px Arial, sans-serif";
    ctx.fillText("lawessence.pages.dev", 831, 413);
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
      renderWebsiteQrCanvas(document.getElementById("idQrPreviewCanvas"), "https://pages.dev");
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
    statusBox.className = "status-banner status-success"; statusBox.textContent = 'Published live! "' + rawTitle + '" is now live.'; statusBox.style.display = "block";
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
