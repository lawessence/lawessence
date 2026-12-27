var selectedNoticePdfBase64 = null, selectedAdminDocPdfBase64 = null, selectedMemberPhotoBase64 = null;

async function saveBranchesData(msg) { await publishToSite("branches-data.js", encodeUtf8Base64("const LAW_ESSENCE_BRANCHES = " + JSON.stringify(branchesList, null, 2) + ";\n"), msg); }
async function saveMembersList(msg) { await publishToSite("members-data.js", encodeUtf8Base64("const LAW_ESSENCE_MEMBERS = " + JSON.stringify(membersList, null, 2) + ";\n"), msg); }
async function saveNoticesList(msg) { await publishToSite("notices-data.js", encodeUtf8Base64("const OFFICIAL_NOTICES = " + JSON.stringify(noticesList, null, 2) + ";\n"), msg); }
async function saveInquiriesList(msg) { await publishToSite("inquiries-data.js", encodeUtf8Base64("const ALL_INQUIRIES = " + JSON.stringify(inquiriesList, null, 2) + ";\n"), msg); }

function trimHighResSignatureCanvas(srcCanvas) {
  var ctx = srcCanvas.getContext("2d");
  var imgData = ctx.getImageData(0, 0, srcCanvas.width, srcCanvas.height).data;
  var minX = srcCanvas.width, minY = srcCanvas.height, maxX = 0, maxY = 0, found = false;
  for (var y = 0; y < srcCanvas.height; y++) {
    for (var x = 0; x < srcCanvas.width; x++) {
      if (imgData[(y * srcCanvas.width + x) * 4 + 3] > 10) {
        found = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!found) return null;
  var pad = 12;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(srcCanvas.width, maxX + pad);
  maxY = Math.min(srcCanvas.height, maxY + pad);
  var trimW = Math.max(30, maxX - minX);
  var trimH = Math.max(30, maxY - minY);
  var out = document.createElement("canvas");
  out.width = trimW;
  out.height = trimH;
  out.getContext("2d").drawImage(srcCanvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
  return out.toDataURL("image/png");
}

function buildZeroDepA4PdfBase64(jpegDataUrls) {
  var pagesData = jpegDataUrls.map(function(dataUrl) {
    var b64 = dataUrl.split(",")[1];
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  });

  var chunks = [];
  var offsets = [0];
  var currentPos = 0;

  function pushStr(s) {
    var arr = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i) & 0xff;
    chunks.push(arr);
    currentPos += arr.length;
  }
  function pushBytes(u8) {
    chunks.push(u8);
    currentPos += u8.length;
  }
  function startObj(id) {
    offsets[id] = currentPos;
    pushStr(id + " 0 obj\n");
  }
  function endObj() {
    pushStr("\nendobj\n");
  }

  pushStr("%PDF-1.4\n");
  startObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>");
  endObj();

  var kids = [];
  for (var p = 0; p < pagesData.length; p++) {
    kids.push((3 + p * 3) + " 0 R");
  }
  startObj(2);
  pushStr("<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + pagesData.length + " >>");
  endObj();

  for (var p = 0; p < pagesData.length; p++) {
    var pageObjId = 3 + p * 3;
    var contentObjId = 4 + p * 3;
    var imgObjId = 5 + p * 3;
    var imgBytes = pagesData[p];
    var streamContent = "q\n595.28 0 0 841.89 0 0 cm\n/Im" + p + " Do\nQ\n";

    startObj(pageObjId);
    pushStr("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im" + p + " " + imgObjId + " 0 R >> >> /Contents " + contentObjId + " 0 R >>");
    endObj();

    startObj(contentObjId);
    pushStr("<< /Length " + streamContent.length + " >>\nstream\n" + streamContent + "endstream");
    endObj();

    startObj(imgObjId);
    pushStr("<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + imgBytes.length + " >>\nstream\n");
    pushBytes(imgBytes);
    pushStr("\nendstream");
    endObj();
  }

  var xrefPos = currentPos;
  var totalObjs = 3 + pagesData.length * 3;
  pushStr("xref\n0 " + totalObjs + "\n");
  pushStr("0000000000 65535 f \n");
  for (var id = 1; id < totalObjs; id++) {
    var offStr = String(offsets[id]).padStart(10, "0");
    pushStr(offStr + " 00000 n \n");
  }
  pushStr("trailer\n<< /Size " + totalObjs + " /Root 1 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF");

  var totalLen = 0;
  chunks.forEach(function(c) { totalLen += c.length; });
  var fullPdf = new Uint8Array(totalLen);
  var offset = 0;
  chunks.forEach(function(c) { fullPdf.set(c, offset); offset += c.length; });

  var binOut = "";
  var step = 0x8000;
  for (var i = 0; i < fullPdf.length; i += step) {
    binOut += String.fromCharCode.apply(null, fullPdf.subarray(i, i + step));
  }
  return btoa(binOut);
}

function populateBranchDropdowns(filterText) {
  var sel = document.getElementById("newMemBranchSelect"), filterSel = document.getElementById("filterEmpBranchSelect");
  if (!sel) return;
  var q = (filterText || "").toLowerCase().trim();
  var sorted = branchesList.slice().sort(function(a, b) { return a.name.localeCompare(b.name); });
  var filtered = sorted.filter(function(b) { return !q || b.name.toLowerCase().indexOf(q) !== -1 || b.code.toLowerCase().indexOf(q) !== -1; });
  sel.innerHTML = filtered.map(function(b) { return '<option value="' + b.code.toLowerCase() + '" data-bname="' + b.name + '">' + b.name + ' (' + b.code.toLowerCase() + ')</option>'; }).join("");
  if (filterSel) {
    var prevVal = filterSel.value;
    filterSel.innerHTML = '<option value="ALL">All Districts / Branches (' + sorted.length + ')</option>' +
      sorted.map(function(b) { return '<option value="' + b.code.toLowerCase() + '">' + b.name + ' (' + b.code.toLowerCase() + ')</option>'; }).join("");
    if (prevVal) filterSel.value = prevVal;
  }
  updateEmpAutoPreview();
}

function updateEmpAutoPreview() {
  var name = document.getElementById("newMemName").value.trim(), sel = document.getElementById("newMemBranchSelect"), sno = document.getElementById("newMemSno").value.trim().toLowerCase(), prev = document.getElementById("empAutoPreview");
  if (!sel || !sel.value || !sno || !name) { prev.textContent = "Enter Name, District & S.No. to preview ID"; return; }
  var distCode = sel.value.toLowerCase(), empNum = distCode + sno, empIdCode = "lwes-" + empNum;
  var empUser = "@" + name.toLowerCase().replace(/[^a-z0-9]/g, "") + "." + empNum;
  prev.innerHTML = "ID: <u>" + empIdCode + "</u> | User: <u>" + empUser + "</u> | Pass: <u>" + name + "</u>";
}

document.getElementById("branchSearchInput").addEventListener("input", function() { populateBranchDropdowns(this.value); });
document.getElementById("newMemBranchSelect").addEventListener("change", updateEmpAutoPreview);
document.getElementById("newMemName").addEventListener("input", updateEmpAutoPreview);
document.getElementById("newMemSno").addEventListener("input", updateEmpAutoPreview);
document.getElementById("filterEmpBranchSelect").addEventListener("change", renderAdminTables);

document.getElementById("addBranchForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var bName = document.getElementById("newBranchName").value.trim(), bCode = document.getElementById("newBranchCode").value.trim().toLowerCase().replace(/[^a-z]/g, ""), status = document.getElementById("branchAddStatus");
  if (bCode.length !== 3) { status.className = "status-banner status-error"; status.textContent = "Branch code must be 3 letters."; status.style.display = "block"; return; }
  var duplicate = branchesList.find(function(b) { return b.code.toLowerCase() === bCode || b.name.toLowerCase() === bName.toLowerCase(); });
  if (duplicate) { status.className = "status-banner status-error"; status.textContent = 'Warning: Branch or code "' + bCode + '" already exists (' + duplicate.name + ' - ' + duplicate.code + ')!'; status.style.display = "block"; return; }
  branchesList.push({ name: bName, code: bCode });
  await saveBranchesData("Add branch: " + bName + " (" + bCode + ")");
  status.className = "status-banner status-success"; status.textContent = 'Branch "' + bName + ' (' + bCode + ')" added!'; status.style.display = "block";
  document.getElementById("addBranchForm").reset(); populateBranchDropdowns("");
});

document.getElementById("newMemPhoto").addEventListener("change", async function(e) { selectedMemberPhotoBase64 = e.target.files[0] ? await fileToBase64(e.target.files[0]) : null; });
document.getElementById("registerMemberForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var status = document.getElementById("adminMemberStatus"), btn = document.getElementById("registerMemberBtn");
  if (!selectedMemberPhotoBase64) { status.className = "status-banner status-error"; status.textContent = "Please upload the employee's photo."; status.style.display = "block"; return; }
  var sel = document.getElementById("newMemBranchSelect"), distCode = sel.value.toLowerCase(), branchName = sel.options[sel.selectedIndex].dataset.bname;
  var sno = document.getElementById("newMemSno").value.trim().toLowerCase(), fullName = document.getElementById("newMemName").value.trim();
  var empNum = distCode + sno, empIdCode = "lwes-" + empNum, empUsername = "@" + fullName.toLowerCase().replace(/[^a-z0-9]/g, "") + "." + empNum, empPassword = fullName;

  btn.disabled = true; btn.textContent = "Registering Employee..."; status.style.display = "none";
  try {
    var photoPath = "id-photos/" + empIdCode + "-" + Date.now().toString().slice(-4) + ".jpg";
    await publishToSite(photoPath, selectedMemberPhotoBase64, "Upload photo for " + empIdCode);
    membersList.push({ memberId: empIdCode, empNumber: empNum, branchCode: distCode, branchName: branchName + " (" + distCode + ")", name: fullName, role: document.getElementById("newMemRole").value.trim(), username: empUsername, password: empPassword, photoUrl: photoPath, active: true, permissions: { news: document.getElementById("permNews").checked, notes: document.getElementById("permNotes").checked, research: document.getElementById("permResearch").checked, bareact: document.getElementById("permBareAct").checked } });
    await saveMembersList("Register employee: " + empIdCode);
    status.className = "status-banner status-success"; status.innerHTML = 'Employee Registered! ID: <strong>' + empIdCode + '</strong> | Username: <strong>' + empUsername + '</strong> | Password: <strong>' + empPassword + '</strong>'; status.style.display = "block";
    document.getElementById("registerMemberForm").reset(); selectedMemberPhotoBase64 = null; renderAdminTables();
  } catch (err) { status.className = "status-banner status-error"; status.textContent = err.message; status.style.display = "block"; }
  finally { btn.disabled = false; btn.textContent = "Register Employee & Generate Credentials →"; }
});

(function initAdminIdSignPad() {
  var canvas = document.getElementById("adminIdSigCanvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  var drawing = false, hasSig = false, uploadedData = null;

  function pos(e) {
    var r = canvas.getBoundingClientRect();
    var cx = e.touches ? e.touches[0].clientX : e.clientX;
    var cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (cx - r.left) * (canvas.width / r.width), y: (cy - r.top) * (canvas.height / r.height) };
  }
  canvas.addEventListener("mousedown", function(e) { drawing = true; hasSig = true; var p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); });
  canvas.addEventListener("mousemove", function(e) { if (!drawing) return; var p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); });
  window.addEventListener("mouseup", function() { drawing = false; });
  canvas.addEventListener("touchstart", function(e) { drawing = true; hasSig = true; var p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); }, { passive: false });
  canvas.addEventListener("touchmove", function(e) { if (!drawing) return; e.preventDefault(); var p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); }, { passive: false });
  canvas.addEventListener("touchend", function() { drawing = false; });

  document.getElementById("clearAdminIdSigBtn").addEventListener("click", function() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasSig = false; uploadedData = null;
    document.getElementById("uploadAdminIdSigInput").value = "";
  });

  document.getElementById("uploadAdminIdSigInput").addEventListener("change", function(e) {
    var f = e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function(ev) {
      uploadedData = ev.target.result; hasSig = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var im = new Image(); im.onload = function() {
        var scale = Math.min((canvas.width - 40) / im.width, (canvas.height - 20) / im.height);
        var dw = im.width * scale, dh = im.height * scale;
        ctx.drawImage(im, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      }; im.src = uploadedData;
    };
    r.readAsDataURL(f);
  });

  document.getElementById("saveAdminIdSigBtn").addEventListener("click", async function() {
    var status = document.getElementById("idSigSavedStatus"), btn = this;
    var dataUrl = uploadedData || (hasSig ? trimHighResSignatureCanvas(canvas) : null);
    if (!dataUrl) { status.className = "status-banner status-error"; status.textContent = "Please draw or upload your signature first."; status.style.display = "block"; return; }
    btn.disabled = true; btn.textContent = "Saving...";
    try {
      localStorage.setItem("le_auth_id_sign", dataUrl);
      await publishToSite("id-photos/authorized-sign.png", dataUrl.split(",")[1], "Update authorized ID signature");
      status.className = "status-banner status-success";
      status.textContent = "High-resolution Authorized Signature saved! All Employee ID Cards now display it crisply.";
      status.style.display = "block";
    } catch (err) {
      status.className = "status-banner status-error"; status.textContent = err.message; status.style.display = "block";
    } finally {
      btn.disabled = false; btn.textContent = "Save ID Sign";
    }
  });
})();

function updateBadges() {
  var cCount = inquiriesList.filter(function(i) { return i.unread; }).length, cBadge = document.getElementById("concernRedBadge");
  cBadge.textContent = cCount; cBadge.style.display = cCount > 0 ? "inline-block" : "none";
  var pCount = premiumReqsList.filter(function(r) { return r.unread; }).length, pBadge = document.getElementById("premReqRedBadge");
  pBadge.textContent = pCount; pBadge.style.display = pCount > 0 ? "inline-block" : "none";
}

async function syncLiveData() {
  try {
    var pRes = await fetch("premium-data.js?t=" + Date.now(), { cache: "no-store" });
    if (pRes.ok) {
      var pTxt = await pRes.text(), um = pTxt.match(/const\s+PREMIUM_USERS\s*=\s*(\[[\s\S]*?\]);/), rm = pTxt.match(/const\s+PREMIUM_REQUESTS\s*=\s*(\[[\s\S]*?\]);/);
      if (um) premiumUsersList = JSON.parse(um[1]);
      if (rm) premiumReqsList = JSON.parse(rm[1]);
    }
    var cRes = await fetch("inquiries-data.js?t=" + Date.now(), { cache: "no-store" });
    if (cRes.ok) {
      var cTxt = await cRes.text(), parsed = JSON.parse(cTxt.replace(/^const\s+ALL_INQUIRIES\s*=\s*/, "").replace(/;\s*$/, ""));
      if (Array.isArray(parsed)) inquiriesList = parsed;
    }
    updateBadges(); renderPremiumAdmin(); renderConcernsOnly();
  } catch (err) {}
}

function startLiveSync() { if (livePollTimer) clearInterval(livePollTimer); syncLiveData(); livePollTimer = setInterval(syncLiveData, 8000); }
document.getElementById("refreshPremNowBtn").addEventListener("click", syncLiveData);

document.querySelectorAll(".admin-side-btn").forEach(function(btn) {
  btn.addEventListener("click", async function() {
    document.querySelectorAll(".admin-side-btn").forEach(function(b) { b.classList.remove("active"); });
    document.querySelectorAll(".admin-panel").forEach(function(p) { p.style.display = "none"; });
    btn.classList.add("active"); activeAdminTab = btn.dataset.tab;
    document.getElementById(activeAdminTab).style.display = "block";
    if (activeAdminTab === "tabConcerns" && inquiriesList.some(function(i) { return i.unread; })) { inquiriesList.forEach(function(i) { i.unread = false; }); updateBadges(); renderConcernsOnly(); await saveInquiriesList("Mark concerns read"); }
    if (activeAdminTab === "tabPremiumAdmin" && premiumReqsList.some(function(r) { return r.unread; })) { premiumReqsList.forEach(function(r) { r.unread = false; }); updateBadges(); renderPremiumAdmin(); await savePremiumData("Mark premium requests read"); }
  });
});

function renderPremiumAdmin() {
  var tbody = document.getElementById("premiumUsersTableBody"), host = "api." + "whatsapp.com";
  if (tbody) {
    tbody.innerHTML = premiumUsersList.length === 0 ? '<tr><td colspan="5">No premium subscribers yet.</td></tr>' : premiumUsersList.map(function(u) {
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

window.deletePremReq = async function(idx) { if (!confirm("Remove this completed request?")) return; premiumReqsList.splice(idx, 1); updateBadges(); renderPremiumAdmin(); await savePremiumData("Remove completed request"); };

(function initBlackLetterheadStudio() {
  var btnLh = document.getElementById("btnModeLetterhead"), btnStd = document.getElementById("btnModeStandardNotice");
  var secLh = document.getElementById("letterheadNoticeSection"), secStd = document.getElementById("standardNoticeSection");
  if (!btnLh || !secLh) return;

  btnLh.addEventListener("click", function() {
    btnLh.classList.add("active"); btnStd.classList.remove("active");
    secLh.style.display = "block"; secStd.style.display = "none";
  });
  btnStd.addEventListener("click", function() {
    btnStd.classList.add("active"); btnLh.classList.remove("active");
    secStd.style.display = "block"; secLh.style.display = "none";
  });

  var lhDateEl = document.getElementById("lhDateVal");
  lhDateEl.value = formatIsoDate(new Date());

  // 8-column small darker watermark tile for live preview
  var wmCanvas = document.createElement("canvas");
  wmCanvas.width = 152; wmCanvas.height = 20;
  var wmCtx = wmCanvas.getContext("2d");
  wmCtx.fillStyle = "#191919";
  wmCtx.font = "bold 10px Arial, sans-serif";
  wmCtx.fillText("LAW ESSENCE", 10, 14);
  var wmTileUrl = wmCanvas.toDataURL("image/png");

  var sigCanvas = document.getElementById("sigPadCanvas");
  var sigCtx = sigCanvas.getContext("2d");
  sigCtx.strokeStyle = "#ffffff";
  sigCtx.lineWidth = 5;
  sigCtx.lineCap = "round";
  sigCtx.lineJoin = "round";
  var drawing = false, hasDrawnSig = false, uploadedSigDataUrl = null;

  function getSigPos(e) {
    var rect = sigCanvas.getBoundingClientRect();
    var clientX = e.touches ? e.touches[0].clientX : e.clientX;
    var clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * (sigCanvas.width / rect.width),
      y: (clientY - rect.top) * (sigCanvas.height / rect.height)
    };
  }
  function startDraw(e) { drawing = true; hasDrawnSig = true; var p = getSigPos(e); sigCtx.beginPath(); sigCtx.moveTo(p.x, p.y); }
  function moveDraw(e) { if (!drawing) return; e.preventDefault(); var p = getSigPos(e); sigCtx.lineTo(p.x, p.y); sigCtx.stroke(); }
  function endDraw() { if (drawing) { drawing = false; renderLhPreview(); } }

  sigCanvas.addEventListener("mousedown", startDraw);
  sigCanvas.addEventListener("mousemove", moveDraw);
  window.addEventListener("mouseup", endDraw);
  sigCanvas.addEventListener("touchstart", startDraw, { passive: false });
  sigCanvas.addEventListener("touchmove", moveDraw, { passive: false });
  sigCanvas.addEventListener("touchend", endDraw);

  document.getElementById("clearSigBtn").addEventListener("click", function() {
    sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
    hasDrawnSig = false;
    uploadedSigDataUrl = null;
    document.getElementById("uploadSigImgInput").value = "";
    renderLhPreview();
  });

  document.getElementById("uploadSigImgInput").addEventListener("change", function(e) {
    var f = e.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function(ev) {
      uploadedSigDataUrl = ev.target.result;
      hasDrawnSig = false;
      sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
      var im = new Image();
      im.onload = function() {
        var scale = Math.min((sigCanvas.width - 40) / im.width, (sigCanvas.height - 20) / im.height);
        var dw = im.width * scale, dh = im.height * scale;
        sigCtx.drawImage(im, (sigCanvas.width - dw) / 2, (sigCanvas.height - dh) / 2, dw, dh);
        renderLhPreview();
      };
      im.src = uploadedSigDataUrl;
    };
    r.readAsDataURL(f);
  });

  var pagesContainer = document.getElementById("lhPagesContainer");
  document.getElementById("addLhPageBtn").addEventListener("click", function() {
    var count = pagesContainer.querySelectorAll(".lh-page-block").length + 1;
    var div = document.createElement("div");
    div.className = "lh-page-block";
    div.dataset.page = count;
    div.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
        '<label style="font-weight:700;font-size:0.82rem;margin:0;">PAGE ' + count + ' TEXT *</label>' +
        '<button type="button" class="btn-danger" style="padding:3px 8px;font-size:0.75rem;" onclick="this.closest(\'.lh-page-block\').remove();window.refreshLhPreview();">Remove Page</button>' +
      '</div>' +
      '<textarea class="lh-page-textarea" rows="8" placeholder="Type notice content for Page ' + count + '..." required></textarea>';
    pagesContainer.appendChild(div);
    div.querySelector("textarea").addEventListener("input", renderLhPreview);
    renderLhPreview();
  });

  function getActiveSigDataUrl() {
    if (uploadedSigDataUrl) return uploadedSigDataUrl;
    if (hasDrawnSig) return trimHighResSignatureCanvas(sigCanvas);
    return null;
  }

  function renderLhPreview() {
    var previewStack = document.getElementById("lhPreviewStack");
    var letterNo = document.getElementById("lhLetterNo").value.trim() || "LE/2026/001";
    var dParts = (lhDateEl.value || formatIsoDate(new Date())).split("-");
    var dispDate = formatDisplayDate(new Date(Number(dParts[0]), Number(dParts[1]) - 1, Number(dParts[2])));
    var subj = document.getElementById("lhSubjectVal").value.trim() || "OFFICIAL NOTICE";
    var signName = document.getElementById("lhSignName").value.trim() || "Ved Dixit";
    var signRole = document.getElementById("lhSignRole").value.trim() || "Founder & Managing Editor";
    var sigImgUrl = getActiveSigDataUrl();
    var textareas = pagesContainer.querySelectorAll(".lh-page-textarea");

    previewStack.innerHTML = Array.from(textareas).map(function(ta, idx) {
      var isFirst = idx === 0;
      var isLast = idx === textareas.length - 1;
      var headerHtml = isFirst ? (
        '<div style="border-top:2px solid #d4af37;padding-top:10px;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1.5px solid #d4af37;">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<img src="logo.png?v=3" alt="" style="width:48px;height:48px;border-radius:50%;border:1.5px solid #d4af37;background:#fff;" />' +
              '<div>' +
                '<div style="font-family:\'Cinzel\',serif;font-weight:700;font-size:1.35rem;letter-spacing:2px;color:#fff;line-height:1.05;">LAW ESSENCE</div>' +
                '<div style="font-size:0.68rem;color:#d4af37;letter-spacing:0.6px;font-weight:600;">Building a smarter legal generation</div>' +
              '</div>' +
            '</div>' +
            '<div style="text-align:right;font-size:0.58rem;color:#d1d5db;line-height:1.45;">' +
              '<div>moderation.team.lawessence@gmail.com</div>' +
              '<div>+91-9410779900 &bull; lawessence.pages.dev</div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;font-size:0.65rem;font-weight:700;color:#fff;padding:7px 0;border-bottom:1px solid #333;">' +
            '<span>LETTER NUMBER- ' + letterNo + '</span>' +
            '<span>DATE- ' + dispDate + '</span>' +
          '</div>' +
          '<div class="a4-subject" style="margin:14px 0 12px;letter-spacing:0.8px;">' + subj + '</div>' +
        '</div>'
      ) : (
        '<div style="display:flex;justify-content:space-between;font-size:0.65rem;color:#9ca3af;border-bottom:1px solid #333;padding-bottom:6px;margin-bottom:12px;">' +
          '<span>LAW ESSENCE &bull; ' + letterNo + '</span><span>Page ' + (idx + 1) + '</span>' +
        '</div>'
      );

      var signHtml = isLast ? (
        '<div class="a4-sign-footer" style="display:flex;flex-direction:column;align-items:flex-end;text-align:right;">' +
          (sigImgUrl ? '<img src="' + sigImgUrl + '" style="height:38px;width:auto;max-width:130px;object-fit:contain;margin-bottom:4px;" />' : '') +
          '<div style="font-weight:700;">' + signName + '</div>' +
          '<div style="color:#d1d5db;">' + signRole + '</div>' +
          '<div style="color:#d4af37;font-size:0.64rem;font-weight:700;">Law Essence</div>' +
        '</div>'
      ) : '';

      return '<div class="a4-black-sheet" style="background-color:#000000;background-image:url(' + wmTileUrl + ');background-repeat:repeat;background-size:12.5% 18px;">' +
        '<div class="a4-content-layer">' + headerHtml + '<div class="a4-body-text">' + (ta.value || "Type notice content...") + '</div>' + signHtml + '</div>' +
      '</div>';
    }).join("");
  }

  window.refreshLhPreview = renderLhPreview;
  ["lhLetterNo", "lhDateVal", "lhBadgeVal", "lhSubjectVal", "lhSignName", "lhSignRole"].forEach(function(id) {
    document.getElementById(id).addEventListener("input", renderLhPreview);
  });
  pagesContainer.querySelector(".lh-page-textarea").addEventListener("input", renderLhPreview);
  renderLhPreview();

  function drawWatermarkedA4Canvas(pageText, isFirst, isLast, meta, logoImg, sigImg) {
    var w = 1240, h = 1754;
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var ctx = c.getContext("2d");

    // 1. Pure Black Full-Bleed Sheet
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);

    // 2. 8 Complete Columns of Small Darker Watermark ("LAW ESSENCE") Across Full Page & Borders
    ctx.save();
    ctx.fillStyle = "#191919";
    ctx.font = "bold 14px Arial, sans-serif";
    ctx.textAlign = "center";
    var cols = 8;
    var colW = w / cols; // 155px per column -> fits 14px "LAW ESSENCE" with clean spacing and zero edge clipping
    var stepY = 24;
    for (var y = 18; y < h + 20; y += stepY) {
      for (var col = 0; col < cols; col++) {
        ctx.fillText("LAW ESSENCE", (col + 0.5) * colW, y);
      }
    }
    ctx.restore();

    var padX = 82;

    if (isFirst) {
      // Top Gold Accent Bar
      ctx.fillStyle = "#d4af37";
      ctx.fillRect(padX, 52, w - padX * 2, 4);

      var cursorY = 76;
      // Circular Logo with Gold Ring
      if (logoImg) {
        ctx.save();
        ctx.beginPath(); ctx.arc(padX + 56, cursorY + 56, 56, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = "#ffffff"; ctx.fillRect(padX, cursorY, 112, 112);
        ctx.drawImage(logoImg, padX, cursorY, 112, 112);
        ctx.restore();
        ctx.strokeStyle = "#d4af37";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(padX + 56, cursorY + 56, 56, 0, Math.PI * 2); ctx.stroke();
      }

      // Brand Name & Gold Motto on Left
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 54px Georgia, serif";
      ctx.fillText("LAW ESSENCE", padX + 136, cursorY + 52);

      ctx.fillStyle = "#d4af37";
      ctx.font = "bold 23px Arial, sans-serif";
      ctx.fillText("Building a smarter legal generation", padX + 138, cursorY + 92);

      // Contact Info Cleanly Aligned on Right Side of Header
      ctx.textAlign = "right";
      ctx.fillStyle = "#e5e7eb";
      ctx.font = "18px Arial, sans-serif";
      ctx.fillText("E-MAIL: moderation.team.lawessence@gmail.com", w - padX, cursorY + 34);
      ctx.fillText("Contact: +91-9410779900", w - padX, cursorY + 64);
      ctx.fillStyle = "#d4af37";
      ctx.font = "bold 18px Arial, sans-serif";
      ctx.fillText("lawessence.pages.dev", w - padX, cursorY + 94);

      // Gold Divider Rule
      cursorY += 134;
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(padX, cursorY); ctx.lineTo(w - padX, cursorY); ctx.stroke();

      // LETTER NUMBER- (Left) and DATE- (Right) on One Clean Metadata Row
      cursorY += 36;
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 22px Arial, sans-serif";
      ctx.fillText("LETTER NUMBER- " + meta.letterNo, padX, cursorY);

      ctx.textAlign = "right";
      ctx.fillText("DATE- " + meta.dispDate, w - padX, cursorY);

      // Subtle Bottom Rule Under Metadata Row
      cursorY += 18;
      ctx.strokeStyle = "#333333";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(padX, cursorY); ctx.lineTo(w - padX, cursorY); ctx.stroke();

      // Centered Underlined Subject Heading
      cursorY += 58;
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 29px Arial, sans-serif";
      ctx.fillText(meta.subj.toUpperCase(), w / 2, cursorY);
      var subjW = ctx.measureText(meta.subj.toUpperCase()).width;
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo((w - subjW) / 2, cursorY + 8); ctx.lineTo((w + subjW) / 2, cursorY + 8); ctx.stroke();
      ctx.textAlign = "left";
      cursorY += 56;
    } else {
      var cursorY = 76;
      ctx.fillStyle = "#9ca3af";
      ctx.font = "bold 19px Arial, sans-serif";
      ctx.fillText("LAW ESSENCE  •  LETTER NUMBER- " + meta.letterNo, padX, cursorY);
      ctx.textAlign = "right";
      ctx.fillText("Page " + meta.pageNum, w - padX, cursorY);
      ctx.textAlign = "left";
      cursorY += 18;
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(padX, cursorY); ctx.lineTo(w - padX, cursorY); ctx.stroke();
      cursorY += 54;
    }

    // White Notice Body Text
    ctx.fillStyle = "#ffffff";
    ctx.font = "25px Arial, sans-serif";
    var maxTextW = w - padX * 2;
    var lineH = 39;
    var paragraphs = (pageText || "").split("\n");
    paragraphs.forEach(function(para) {
      var words = para.split(" ");
      var line = "";
      for (var i = 0; i < words.length; i++) {
        var testLine = line + words[i] + " ";
        if (ctx.measureText(testLine).width > maxTextW && i > 0) {
          ctx.fillText(line.trim(), padX, cursorY);
          line = words[i] + " ";
          cursorY += lineH;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line.trim(), padX, cursorY);
      cursorY += lineH;
    });

    // Signatory Block & Bottom Gold Accent on Final Page
    if (isLast) {
      var signBaseY = h - 115;
      ctx.textAlign = "right";
      if (sigImg) {
        var targetSigH = 82;
        var ratio = sigImg.width && sigImg.height ? (sigImg.width / sigImg.height) : 2.2;
        var targetSigW = Math.min(250, Math.round(targetSigH * ratio));
        ctx.drawImage(sigImg, w - padX - targetSigW, signBaseY - 130, targetSigW, targetSigH);
      }
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 24px Arial, sans-serif";
      ctx.fillText(meta.signName, w - padX, signBaseY - 20);
      ctx.fillStyle = "#d1d5db";
      ctx.font = "21px Arial, sans-serif";
      ctx.fillText(meta.signRole, w - padX, signBaseY + 10);
      ctx.fillStyle = "#d4af37";
      ctx.font = "bold 19px Arial, sans-serif";
      ctx.fillText("Law Essence", w - padX, signBaseY + 38);
      ctx.textAlign = "left";
    }

    // Bottom Gold Bar on Every Page
    ctx.fillStyle = "#d4af37";
    ctx.fillRect(padX, h - 54, w - padX * 2, 3);

    return c.toDataURL("image/jpeg", 0.90);
  }

  document.getElementById("letterheadPdfForm").addEventListener("submit", async function(e) {
    e.preventDefault();
    var btn = document.getElementById("publishLhPdfBtn"), status = document.getElementById("lhStatusBanner");
    btn.disabled = true; btn.textContent = "Building Black A4 PDF & Uploading...";
    status.style.display = "none";

    try {
      var letterNo = document.getElementById("lhLetterNo").value.trim();
      var dParts = (lhDateEl.value || formatIsoDate(new Date())).split("-");
      var dispDate = formatDisplayDate(new Date(Number(dParts[0]), Number(dParts[1]) - 1, Number(dParts[2])));
      var subj = document.getElementById("lhSubjectVal").value.trim();
      var badge = document.getElementById("lhBadgeVal").value.trim() || "Official Notice";
      var signName = document.getElementById("lhSignName").value.trim();
      var signRole = document.getElementById("lhSignRole").value.trim();
      var textareas = Array.from(pagesContainer.querySelectorAll(".lh-page-textarea"));

      var logoImg = await new Promise(function(res) {
        var im = new Image(); im.crossOrigin = "anonymous";
        im.onload = function() { res(im); }; im.onerror = function() { res(null); };
        im.src = "logo.png?v=3";
      });

      var sigUrl = getActiveSigDataUrl();
      var sigImg = sigUrl ? await new Promise(function(res) {
        var im = new Image(); im.crossOrigin = "anonymous";
        im.onload = function() { res(im); }; im.onerror = function() { res(null); };
        im.src = sigUrl;
      }) : null;

      var pageJpegs = textareas.map(function(ta, idx) {
        return drawWatermarkedA4Canvas(
          ta.value,
          idx === 0,
          idx === textareas.length - 1,
          { letterNo: letterNo, dispDate: dispDate, subj: subj, signName: signName, signRole: signRole, pageNum: idx + 1 },
          logoImg,
          sigImg
        );
      });

      var pdfBase64 = buildZeroDepA4PdfBase64(pageJpegs);
      var slug = subj.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
      var pdfPath = "notices/" + slug + ".pdf";

      await publishToSite(pdfPath, pdfBase64, "Publish Black A4 Letterhead Notice PDF: " + subj);

      var firstSnippet = (textareas[0].value || "").trim().slice(0, 180);
      noticesList.unshift({
        id: slug,
        badge: badge + " • PDF",
        date: dispDate,
        title: subj,
        summary: "Dated : " + dispDate + " (" + letterNo + ") — " + firstSnippet + (firstSnippet.length >= 180 ? "..." : ""),
        link: pdfPath,
        pdfUrl: pdfPath
      });
      await saveNoticesList("Add Letterhead Notice to Official Notices: " + subj);

      status.className = "status-banner status-success";
      status.innerHTML = 'Black A4 Letterhead PDF generated &amp; published live! <a href="' + pdfPath + '" target="_blank" style="text-decoration:underline;font-weight:800;">Open Published PDF &rarr;</a>';
      status.style.display = "block";
      renderAdminTables();
    } catch (err) {
      status.className = "status-banner status-error";
      status.textContent = err.message;
      status.style.display = "block";
    } finally {
      btn.disabled = false;
      btn.textContent = "Generate Black A4 Letterhead PDF & Publish Live →";
    }
  });
})();

function renderConcernsOnly() {
  var inboxEl = document.getElementById("concernsInboxContainer"), host = "api." + "whatsapp.com";
  if (!inboxEl) return;
  if (inquiriesList.length === 0) { inboxEl.innerHTML = '<p style="color:#555;">No concerns submitted yet.</p>'; return; }
  inboxEl.innerHTML = inquiriesList.map(function(c, idx) {
    var digits = (c.phone || "").replace(/[^0-9]/g, ""); if (digits.length === 10) digits = "91" + digits;
    var waHref = "https://" + host + "/send?phone=" + digits + "&text=" + encodeURIComponent("Hello " + c.name + ", your concern (Ticket ID: " + c.ticketId + ") has been received by Law Essence (9410779900). Please wait until we respond.");
    var attHtml = c.attachmentUrl ? '<div style="margin-top:8px;"><strong>Attachment:</strong> <a href="' + c.attachmentUrl + '" target="_blank" style="color:#7a1c1c;font-weight:700;">View Attached File &rarr;</a></div>' : "";
    return '<div class="concern-ticket ' + (c.unread ? 'unread' : '') + '"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:6px;"><div><strong style="color:#7a1c1c;">' + c.ticketId + '</strong> &bull; <strong>' + c.name + '</strong></div><div style="font-size:0.82rem;color:#555;">' + c.date + '</div></div><div style="font-size:0.86rem;margin-bottom:8px;"><strong>Phone:</strong> ' + c.phone + ' | <strong>Email:</strong> ' + c.email + '</div><div style="background:#fff;border:1px solid #ddd;padding:10px;border-radius:4px;white-space:pre-wrap;font-size:0.9rem;">' + c.concern + '</div>' + attHtml + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;"><a href="' + waHref + '" target="_blank" rel="noopener" class="btn-wa">Send WhatsApp Confirmation &rarr;</a><button type="button" class="btn-danger" onclick="deleteInquiry(' + idx + ')">Resolve &amp; Delete</button></div></div>';
  }).join("");
}

function renderAdminTables() {
  var filterCode = (document.getElementById("filterEmpBranchSelect") || { value: "ALL" }).value;
  var shownEmps = membersList.filter(function(m) { return filterCode === "ALL" || (m.branchCode || "").toLowerCase() === filterCode; });
  document.getElementById("membersTableBody").innerHTML = shownEmps.map(function(m) {
    var realIdx = membersList.indexOf(m), photoThumb = '<img src="' + (m.photoUrl || "logo.png?v=3") + '" style="width:36px;height:42px;object-fit:cover;border-radius:4px;vertical-align:middle;margin-right:8px;" />';
    return '<tr><td>' + photoThumb + '<strong style="color:#7a1c1c;">' + m.memberId + '</strong><br/>' + m.name + '<br/><span style="font-size:0.8rem;color:#555;">' + m.role + '</span></td><td>' + (m.branchName || m.branchCode || "—") + '</td><td><strong>User:</strong> ' + m.username + '<br/><strong>Pass:</strong> ' + m.password + '</td><td>' + (m.active ? "Active" : "Suspended") + '</td><td><button type="button" class="btn-secondary" onclick="toggleMemberStatus(' + realIdx + ')">' + (m.active ? "Suspend" : "Activate") + '</button> <button type="button" class="btn-danger" onclick="deleteMember(' + realIdx + ')">Remove</button></td></tr>';
  }).join("");
  document.getElementById("noticesTableBody").innerHTML = noticesList.map(function(n, idx) {
    return '<tr><td>' + n.date + '</td><td><strong>' + n.title + '</strong></td><td>' + (n.pdfUrl ? '<a href="' + n.pdfUrl + '" target="_blank">PDF</a>' : "Text") + '</td><td><button type="button" class="btn-danger" onclick="deleteNotice(' + idx + ')">Remove</button></td></tr>';
  }).join("");
  document.getElementById("postsModerationBody").innerHTML = postsList.map(function(post, idx) {
    var tierBadge = post.isPremium ? ' <span style="background:#111;color:#d4af37;padding:2px 6px;border-radius:3px;font-size:0.72rem;font-weight:800;">&#9733; PREMIUM</span>' : ' <span style="background:#e5e7eb;color:#111;padding:2px 6px;border-radius:3px;font-size:0.72rem;font-weight:700;">FREE</span>';
    return '<tr><td>' + (post.section || "news").toUpperCase() + tierBadge + '<br/>' + post.date + '</td><td><a href="' + (post.pdfUrl || ("article.html?id=" + post.id)) + '" target="_blank">' + post.title + '</a></td><td>' + (post.author || "Team") + '</td><td><button type="button" class="btn-danger" onclick="takeDownPost(' + idx + ')">Take Down</button></td></tr>';
  }).join("");
  renderPremiumAdmin(); renderConcernsOnly();
}

window.toggleMemberStatus = async function(idx) { membersList[idx].active = !membersList[idx].active; await saveMembersList("Toggle employee status"); renderAdminTables(); };
window.deleteMember = async function(idx) { if (!confirm("Remove this employee?")) return; membersList.splice(idx, 1); await saveMembersList("Remove employee"); renderAdminTables(); };
window.deleteNotice = async function(idx) { if (!confirm("Remove this notice?")) return; noticesList.splice(idx, 1); await saveNoticesList("Remove notice"); renderAdminTables(); };
window.deleteInquiry = async function(idx) { if (!confirm("Resolve and delete this concern?")) return; inquiriesList.splice(idx, 1); updateBadges(); renderConcernsOnly(); await saveInquiriesList("Resolve inquiry"); };
window.takeDownPost = async function(idx) { if (!confirm("Take down this post?")) return; postsList.splice(idx, 1); await savePostsList("Takedown post"); renderAdminTables(); };

function openAdminPanel() { document.getElementById("loginSection").style.display = "none"; document.getElementById("adminDashboard").style.display = "block"; populateBranchDropdowns(""); updateBadges(); renderAdminTables(); startLiveSync(); }
adminLoginForm.addEventListener("submit", function(e) {
  e.preventDefault();
  if (document.getElementById("adminUserInput").value.trim() !== ADMIN_USERNAME || document.getElementById("adminPassInput").value.trim() !== ADMIN_PASSWORD) { loginError.textContent = "Invalid Admin Username or Password."; loginError.style.display = "block"; return; }
  localStorage.setItem("le_admin_active", "true"); openAdminPanel();
});
document.getElementById("adminLogoutBtn").addEventListener("click", function() { localStorage.removeItem("le_admin_active"); if (livePollTimer) clearInterval(livePollTimer); location.reload(); });

document.getElementById("noticePdfInput").addEventListener("change", async function(e) { selectedNoticePdfBase64 = e.target.files[0] ? await fileToBase64(e.target.files[0]) : null; });
document.getElementById("uploadNoticeForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var status = document.getElementById("adminNoticeStatus"), btn = document.getElementById("publishNoticeBtn");
  btn.disabled = true; btn.textContent = "Publishing...";
  try {
    var now = new Date(), displayDate = formatDisplayDate(now), title = document.getElementById("noticeTitleInput").value.trim(), badge = document.getElementById("noticeBadgeInput").value.trim(), summary = document.getElementById("noticeSummaryInput").value.trim();
    var slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4), pdfPath = null;
    if (selectedNoticePdfBase64) { pdfPath = "notices/" + slug + ".pdf"; await publishToSite(pdfPath, selectedNoticePdfBase64, "Upload Notice PDF"); }
    noticesList.unshift({ id: slug, badge: pdfPath ? badge + " • PDF" : badge, date: displayDate, title: title, summary: "Dated : " + displayDate + " — " + summary, link: pdfPath || "updates.html", pdfUrl: pdfPath });
    await saveNoticesList("Publish Notice: " + title);
    status.className = "status-banner status-success"; status.textContent = "Official Notice published live!"; status.style.display = "block";
    document.getElementById("uploadNoticeForm").reset(); selectedNoticePdfBase64 = null; renderAdminTables();
  } catch (err) { status.className = "status-banner status-error"; status.textContent = err.message; status.style.display = "block"; }
  finally { btn.disabled = false; btn.textContent = "Publish Official Notice Live →"; }
});

document.getElementById("adminDocPdfFile").addEventListener("change", async function(e) { selectedAdminDocPdfBase64 = e.target.files[0] ? await fileToBase64(e.target.files[0]) : null; });
document.getElementById("adminDirectPdfForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var status = document.getElementById("adminDocStatus"), btn = document.getElementById("adminDocSubmitBtn");
  if (!selectedAdminDocPdfBase64) return;
  btn.disabled = true; btn.textContent = "Uploading PDF...";
  try {
    var now = new Date(), sec = document.getElementById("adminDocSection").value, title = document.getElementById("adminDocTitle").value.trim(), summary = document.getElementById("adminDocSummary").value.trim();
    var isPrem = document.getElementById("adminDocAccessTier").value === "premium";
    var slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    var folder = sec === "bareact" ? "bare-acts-pdfs/" : (sec === "notes" ? "notes-pdfs/" : "papers/");
    var pdfPath = folder + slug + ".pdf";
    await publishToSite(pdfPath, selectedAdminDocPdfBase64, "Admin upload PDF");
    postsList.unshift({ id: slug, section: sec, isPremium: isPrem, postedDate: formatIsoDate(now), year: String(now.getFullYear()), category: document.getElementById("adminDocCategory").value.trim(), date: formatDisplayDate(now), author: "Office of Law Essence", title: title, summary: summary, image: "", pdfUrl: pdfPath, content: [summary] });
    await savePostsList("Admin publish " + sec);
    status.className = "status-banner status-success"; status.textContent = "PDF Document published live!"; status.style.display = "block";
    document.getElementById("adminDirectPdfForm").reset(); selectedAdminDocPdfBase64 = null; renderAdminTables();
  } catch (err) { status.className = "status-banner status-error"; status.textContent = err.message; status.style.display = "block"; }
  finally { btn.disabled = false; btn.textContent = "Publish PDF Document Live →"; }
});

(function restoreSession() {
  if (localStorage.getItem("le_admin_active") === "true") { openAdminPanel(); return; }
  var savedMem = JSON.parse(localStorage.getItem("le_member_user") || "null");
  if (savedMem && savedMem.active) openMemberPanel(savedMem);
})();
