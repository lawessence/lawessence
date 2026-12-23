var ADMIN_USERNAME = "@moderationteam", ADMIN_PASSWORD = "Sem@123";
var DEFAULT_NEWS_BODY = "CASE OVERVIEW:\nWrite the primary ruling here.\n\nKEY OBSERVATIONS:\n1. Observation 1\n\nIMPACT:\nExplain significance.";
var inquiriesList = typeof ALL_INQUIRIES !== "undefined" ? ALL_INQUIRIES.slice() : [];
var noticesList = typeof OFFICIAL_NOTICES !== "undefined" ? OFFICIAL_NOTICES.slice() : [];
var membersList = typeof LAW_ESSENCE_MEMBERS !== "undefined" ? LAW_ESSENCE_MEMBERS.slice() : [];
var postsList = typeof ALL_LEGAL_NEWS !== "undefined" ? ALL_LEGAL_NEWS.slice() : [];
var currentMode = "news", activeAdminTab = "tabNotices", livePollTimer = null;
var loadedBannerImg = null, croppedBannerBase64 = null, selectedPdfBase64 = null, selectedNoticePdfBase64 = null, selectedAdminDocPdfBase64 = null, selectedMemberPhotoBase64 = null;

var tabMemberLogin = document.getElementById("tabMemberLogin"), tabAdminLogin = document.getElementById("tabAdminLogin");
var memberLoginForm = document.getElementById("memberLoginForm"), adminLoginForm = document.getElementById("adminLoginForm"), loginError = document.getElementById("loginError");
var postDateInput = document.getElementById("postDateInput");

tabMemberLogin.addEventListener("click", function() { tabMemberLogin.classList.add("active"); tabAdminLogin.classList.remove("active"); memberLoginForm.style.display = "block"; adminLoginForm.style.display = "none"; loginError.style.display = "none"; });
tabAdminLogin.addEventListener("click", function() { tabAdminLogin.classList.add("active"); tabMemberLogin.classList.remove("active"); adminLoginForm.style.display = "block"; memberLoginForm.style.display = "none"; loginError.style.display = "none"; });

function formatDisplayDate(d) { return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }); }
function formatIsoDate(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function parseSelectedDate() {
  var val = postDateInput.value;
  if (!val) return new Date();
  var parts = val.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}
postDateInput.value = formatIsoDate(new Date());
postDateInput.addEventListener("change", function() {
  document.getElementById("previewPostDate").textContent = formatDisplayDate(parseSelectedDate());
});

function renderAdjustedBanner() {
  if (!loadedBannerImg) return;
  var zoom = Number(document.getElementById("cropZoomSlider").value) / 100;
  var posX = Number(document.getElementById("cropXSlider").value) / 100;
  var posY = Number(document.getElementById("cropYSlider").value) / 100;
  document.getElementById("cropZoomVal").textContent = Math.round(zoom * 100) + "%";
  document.getElementById("cropXVal").textContent = Math.round(posX * 100) + "%";
  document.getElementById("cropYVal").textContent = Math.round(posY * 100) + "%";

  var targetW = 1200, targetH = 450, targetRatio = targetW / targetH;
  var imgW = loadedBannerImg.width, imgH = loadedBannerImg.height, srcRatio = imgW / imgH;
  var baseW = imgW, baseH = imgH;
  if (srcRatio > targetRatio) { baseW = imgH * targetRatio; }
  else { baseH = imgW / targetRatio; }

  var sWidth = baseW / zoom, sHeight = baseH / zoom;
  var sx = Math.max(0, imgW - sWidth) * posX;
  var sy = Math.max(0, imgH - sHeight) * posY;

  var canvas = document.createElement("canvas");
  canvas.width = targetW; canvas.height = targetH;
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
      loadedBannerImg = img;
      document.getElementById("cropZoomSlider").value = 100;
      document.getElementById("cropXSlider").value = 50;
      document.getElementById("cropYSlider").value = 50;
      document.getElementById("cropControlsBar").style.display = "grid";
      renderAdjustedBanner();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

function fileToBase64(file) { return new Promise(function(resolve, reject) { var r = new FileReader(); r.onload = function() { resolve(r.result.split(",")[1]); }; r.onerror = reject; r.readAsDataURL(file); }); }
function encodeUtf8Base64(str) { return btoa(unescape(encodeURIComponent(str))); }
async function publishToSite(path, base64Content, message) {
  var res = await fetch("/api/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "upload", path: path, base64Content: base64Content, message: message }) });
  var data = await res.json();
  if (!res.ok) throw new Error(data.error || "Publishing failed.");
  return data;
}

function updateConcernBadge() {
  var unreadCount = inquiriesList.filter(function(item) { return item.unread; }).length;
  var badge = document.getElementById("concernRedBadge");
  badge.textContent = unreadCount;
  badge.style.display = unreadCount > 0 ? "inline-block" : "none";
}
async function saveInquiriesList(msg) { await publishToSite("inquiries-data.js", encodeUtf8Base64("const ALL_INQUIRIES = " + JSON.stringify(inquiriesList, null, 2) + ";\n"), msg); }

async function syncLiveData() {
  try {
    var res = await fetch("inquiries-data.js?t=" + Date.now(), { cache: "no-store" });
    if (!res.ok) return;
    var text = await res.text();
    var freshList = JSON.parse(text.replace(/^const\s+ALL_INQUIRIES\s*=\s*/, "").replace(/;\s*$/, ""));
    if (Array.isArray(freshList)) {
      if (activeAdminTab === "tabConcerns") {
        var hadNew = freshList.some(function(i) { return i.unread; });
        freshList.forEach(function(i) { i.unread = false; });
        inquiriesList = freshList; updateConcernBadge(); renderConcernsOnly();
        if (hadNew) await saveInquiriesList("Auto-mark live concerns read");
      } else {
        inquiriesList = freshList; updateConcernBadge(); renderConcernsOnly();
      }
    }
  } catch (err) {}
}
function startLiveSync() { if (livePollTimer) clearInterval(livePollTimer); syncLiveData(); livePollTimer = setInterval(syncLiveData, 8000); }
document.getElementById("refreshConcernsNowBtn").addEventListener("click", syncLiveData);

document.querySelectorAll(".admin-side-btn").forEach(function(btn) {
  btn.addEventListener("click", async function() {
    document.querySelectorAll(".admin-side-btn").forEach(function(b) { b.classList.remove("active"); });
    document.querySelectorAll(".admin-panel").forEach(function(p) { p.style.display = "none"; });
    btn.classList.add("active"); activeAdminTab = btn.dataset.tab;
    document.getElementById(activeAdminTab).style.display = "block";
    if (activeAdminTab === "tabConcerns") {
      var hadUnread = inquiriesList.some(function(i) { return i.unread; });
      if (hadUnread) { inquiriesList.forEach(function(i) { i.unread = false; }); updateConcernBadge(); renderConcernsOnly(); await saveInquiriesList("Mark concerns read"); }
    }
  });
});

function openAdminPanel() { document.getElementById("loginSection").style.display = "none"; document.getElementById("adminDashboard").style.display = "block"; updateConcernBadge(); renderAdminTables(); startLiveSync(); }
adminLoginForm.addEventListener("submit", function(e) {
  e.preventDefault();
  if (document.getElementById("adminUserInput").value.trim() !== ADMIN_USERNAME || document.getElementById("adminPassInput").value.trim() !== ADMIN_PASSWORD) {
    loginError.textContent = "Invalid Admin Username or Password."; loginError.style.display = "block"; return;
  }
  localStorage.setItem("le_admin_active", "true"); openAdminPanel();
});
document.getElementById("adminLogoutBtn").addEventListener("click", function() { localStorage.removeItem("le_admin_active"); if (livePollTimer) clearInterval(livePollTimer); location.reload(); });

async function saveNoticesList(msg) { await publishToSite("notices-data.js", encodeUtf8Base64("const OFFICIAL_NOTICES = " + JSON.stringify(noticesList, null, 2) + ";\n"), msg); }
async function saveMembersList(msg) { await publishToSite("members-data.js", encodeUtf8Base64("const LAW_ESSENCE_MEMBERS = " + JSON.stringify(membersList, null, 2) + ";\n"), msg); }
async function savePostsList(msg) { await publishToSite("news-data.js", encodeUtf8Base64("const ALL_LEGAL_NEWS = " + JSON.stringify(postsList, null, 2) + ";\n"), msg); }

function renderConcernsOnly() {
  var inboxEl = document.getElementById("concernsInboxContainer");
  if (!inboxEl) return;
  if (inquiriesList.length === 0) { inboxEl.innerHTML = '<p style="color:#555;padding:18px 0;">No concerns submitted yet.</p>'; return; }
  var host = "api." + "whatsapp.com";
  inboxEl.innerHTML = inquiriesList.map(function(c, idx) {
    var digits = (c.phone || "").replace(/[^0-9]/g, "");
    if (digits.length === 10) digits = "91" + digits;
    var confirmText = "Hello " + c.name + ", your concern (Ticket ID: " + c.ticketId + ") has been received by Law Essence (9410779900). Please wait until we respond.";
    var waHref = "https://" + host + "/send?phone=" + digits + "&text=" + encodeURIComponent(confirmText);
    var attHtml = c.attachmentUrl ? '<div style="margin-top:8px;"><strong>Attachment:</strong> <a href="' + c.attachmentUrl + '" target="_blank" style="color:#7a1c1c;font-weight:700;text-decoration:underline;">View Attached PDF / Image &rarr;</a></div>' : "";
    return '<div class="concern-ticket ' + (c.unread ? 'unread' : '') + '">' +
      '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px;"><div><strong style="color:#7a1c1c;">' + c.ticketId + '</strong> &bull; <strong>' + c.name + '</strong></div><div style="font-size:0.84rem;color:#555;">' + c.date + '</div></div>' +
      '<div style="font-size:0.88rem;margin-bottom:10px;"><strong>Phone:</strong> ' + c.phone + ' &nbsp;|&nbsp; <strong>Email:</strong> ' + c.email + '</div>' +
      '<div style="background:#fff;border:1px solid #ddd;padding:12px;border-radius:4px;white-space:pre-wrap;font-size:0.93rem;">' + c.concern + '</div>' + attHtml +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;"><a href="' + waHref + '" target="_blank" rel="noopener" class="btn-wa">Send WhatsApp Confirmation to ' + c.phone + ' (via 9410779900) &rarr;</a><button type="button" class="btn-danger" onclick="deleteInquiry(' + idx + ')">Resolve &amp; Delete</button></div></div>';
  }).join("");
}

function renderAdminTables() {
  document.getElementById("noticesTableBody").innerHTML = noticesList.map(function(n, idx) {
    var att = n.pdfUrl ? '<a href="' + n.pdfUrl + '" target="_blank">View PDF</a>' : "Text";
    return '<tr><td>' + n.date + '</td><td><strong>' + n.title + '</strong></td><td>' + att + '</td><td><button type="button" class="btn-danger" onclick="deleteNotice(' + idx + ')">Remove</button></td></tr>';
  }).join("");
  document.getElementById("membersTableBody").innerHTML = membersList.map(function(m, idx) {
    var perms = (m.permissions.news ? '<span class="badge-perm">News</span>' : "") + (m.permissions.notes ? '<span class="badge-perm">Notes</span>' : "") + (m.permissions.research ? '<span class="badge-perm">Research</span>' : "") + (m.permissions.bareact ? '<span class="badge-perm">Bare Acts</span>' : "") || "None";
    var photoThumb = '<img src="' + (m.photoUrl || "logo.png?v=3") + '" style="width:36px;height:42px;object-fit:cover;border-radius:4px;vertical-align:middle;margin-right:8px;" />';
    return '<tr><td>' + photoThumb + '<strong>' + m.memberId + '</strong><br/>' + m.name + '</td><td>' + m.username + ' / ' + m.password + '</td><td>' + perms + '</td><td>' + (m.active ? "Active" : "Suspended") + '</td><td><button type="button" class="btn-secondary" onclick="toggleMemberStatus(' + idx + ')">' + (m.active ? "Suspend" : "Activate") + '</button> <button type="button" class="btn-danger" onclick="deleteMember(' + idx + ')">Remove</button></td></tr>';
  }).join("");
  document.getElementById("postsModerationBody").innerHTML = postsList.map(function(post, idx) {
    var link = post.pdfUrl ? post.pdfUrl : ("article.html?id=" + post.id);
    return '<tr><td>' + (post.section || "news").toUpperCase() + '<br/>' + post.date + '</td><td><a href="' + link + '" target="_blank">' + post.title + '</a></td><td>' + (post.author || "Team") + '</td><td><button type="button" class="btn-danger" onclick="takeDownPost(' + idx + ')">Take Down</button></td></tr>';
  }).join("");
  renderConcernsOnly();
}

window.deleteInquiry = async function(idx) { if (!confirm("Mark this concern resolved and remove it?")) return; inquiriesList.splice(idx, 1); updateConcernBadge(); renderConcernsOnly(); await saveInquiriesList("Resolve inquiry"); };
document.getElementById("noticePdfInput").addEventListener("change", async function(e) { selectedNoticePdfBase64 = e.target.files[0] ? await fileToBase64(e.target.files[0]) : null; });
document.getElementById("uploadNoticeForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var status = document.getElementById("adminNoticeStatus"), btn = document.getElementById("publishNoticeBtn");
  btn.disabled = true; btn.textContent = "Publishing..."; status.style.display = "none";
  try {
    var now = new Date(), displayDate = formatDisplayDate(now), title = document.getElementById("noticeTitleInput").value.trim(), badge = document.getElementById("noticeBadgeInput").value.trim(), summary = document.getElementById("noticeSummaryInput").value.trim();
    var slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4), pdfPath = null;
    if (selectedNoticePdfBase64) { pdfPath = "notices/" + slug + ".pdf"; await publishToSite(pdfPath, selectedNoticePdfBase64, "Upload Notice PDF"); }
    noticesList.unshift({ id: slug, badge: pdfPath ? badge + " • PDF" : badge, date: displayDate, title: title, summary: "Dated : " + displayDate + " — " + summary, link: pdfPath || "updates.html", pdfUrl: pdfPath });
    await saveNoticesList("Publish Notice: " + title);
    status.className = "status-banner status-success"; status.textContent = 'Official Notice "' + title + '" published live!'; status.style.display = "block";
    document.getElementById("uploadNoticeForm").reset(); selectedNoticePdfBase64 = null; renderAdminTables();
  } catch (err) { status.className = "status-banner status-error"; status.textContent = err.message; status.style.display = "block"; }
  finally { btn.disabled = false; btn.textContent = "Publish Official Notice Live →"; }
});

document.getElementById("adminDocPdfFile").addEventListener("change", async function(e) { selectedAdminDocPdfBase64 = e.target.files[0] ? await fileToBase64(e.target.files[0]) : null; });
document.getElementById("adminDirectPdfForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var status = document.getElementById("adminDocStatus"), btn = document.getElementById("adminDocSubmitBtn");
  if (!selectedAdminDocPdfBase64) return;
  btn.disabled = true; btn.textContent = "Uploading PDF..."; status.style.display = "none";
  try {
    var now = new Date(), sec = document.getElementById("adminDocSection").value, title = document.getElementById("adminDocTitle").value.trim(), summary = document.getElementById("adminDocSummary").value.trim();
    var slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    var folder = sec === "bareact" ? "bare-acts-pdfs/" : (sec === "notes" ? "notes-pdfs/" : "papers/");
    var pdfPath = folder + slug + ".pdf";
    await publishToSite(pdfPath, selectedAdminDocPdfBase64, "Admin upload PDF");
    postsList.unshift({ id: slug, section: sec, postedDate: formatIsoDate(now), year: String(now.getFullYear()), category: document.getElementById("adminDocCategory").value.trim(), date: formatDisplayDate(now), author: "Office of Law Essence", title: title, summary: summary, image: "", pdfUrl: pdfPath, content: [summary] });
    await savePostsList("Admin publish " + sec + ": " + title);
    status.className = "status-banner status-success"; status.textContent = 'PDF "' + title + '" published live!'; status.style.display = "block";
    document.getElementById("adminDirectPdfForm").reset(); selectedAdminDocPdfBase64 = null; renderAdminTables();
  } catch (err) { status.className = "status-banner status-error"; status.textContent = err.message; status.style.display = "block"; }
  finally { btn.disabled = false; btn.textContent = "Publish PDF Document Live →"; }
});

window.deleteNotice = async function(idx) { if (!confirm("Remove this notice?")) return; noticesList.splice(idx, 1); await saveNoticesList("Remove Notice"); renderAdminTables(); };
document.getElementById("newMemPhoto").addEventListener("change", async function(e) { selectedMemberPhotoBase64 = e.target.files[0] ? await fileToBase64(e.target.files[0]) : null; });
document.getElementById("registerMemberForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var status = document.getElementById("adminMemberStatus"), btn = document.getElementById("registerMemberBtn");
  if (!selectedMemberPhotoBase64) { status.className = "status-banner status-error"; status.textContent = "Please upload the member's official ID Card photo."; status.style.display = "block"; return; }
  btn.disabled = true; btn.textContent = "Saving Member & ID Photo..."; status.style.display = "none";
  try {
    var uname = document.getElementById("newMemUser").value.trim(), photoPath = "id-photos/" + uname.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4) + ".jpg";
    await publishToSite(photoPath, selectedMemberPhotoBase64, "Upload ID photo for " + uname);
    var newMember = { memberId: document.getElementById("newMemId").value.trim(), name: document.getElementById("newMemName").value.trim(), role: document.getElementById("newMemRole").value.trim(), username: uname, password: document.getElementById("newMemPass").value.trim(), photoUrl: photoPath, active: true, permissions: { news: document.getElementById("permNews").checked, notes: document.getElementById("permNotes").checked, research: document.getElementById("permResearch").checked, bareact: document.getElementById("permBareAct").checked } };
    membersList.push(newMember); await saveMembersList("Register member: " + newMember.name);
    status.className = "status-banner status-success"; status.textContent = 'Member "' + newMember.name + '" registered live!'; status.style.display = "block";
    document.getElementById("registerMemberForm").reset(); selectedMemberPhotoBase64 = null; renderAdminTables();
  } catch (err) { status.className = "status-banner status-error"; status.textContent = err.message; status.style.display = "block"; }
  finally { btn.disabled = false; btn.textContent = "Save & Register Member Live →"; }
});

window.toggleMemberStatus = async function(idx) { membersList[idx].active = !membersList[idx].active; await saveMembersList("Toggle member status"); renderAdminTables(); };
window.deleteMember = async function(idx) { if (!confirm("Remove this member?")) return; membersList.splice(idx, 1); await saveMembersList("Remove member"); renderAdminTables(); };
window.takeDownPost = async function(idx) {
  var status = document.getElementById("takedownStatus");
  if (!confirm("Take down this post?")) return;
  postsList.splice(idx, 1);
  try { await savePostsList("Takedown post"); status.className = "status-banner status-success"; status.textContent = "Post taken down from live site."; status.style.display = "block"; renderAdminTables(); }
  catch (err) { status.className = "status-banner status-error"; status.textContent = err.message; status.style.display = "block"; }
};

function openMemberPanel(found) {
  document.getElementById("loginSection").style.display = "none"; document.getElementById("memberDashboard").style.display = "block";
  document.getElementById("welcomeMemberText").textContent = "Welcome, " + found.name; document.getElementById("welcomeRoleText").textContent = found.role + " • ID: " + found.memberId;
  document.getElementById("idPhotoPreview").src = found.photoUrl || "logo.png?v=3"; document.getElementById("cardMemberName").textContent = found.name; document.getElementById("cardMemberRole").textContent = found.role; document.getElementById("cardMemberId").textContent = found.memberId; document.getElementById("cardIssueDate").textContent = formatDisplayDate(new Date());
  postDateInput.value = formatIsoDate(new Date());
  document.getElementById("previewAuthorName").textContent = found.name + " (" + found.role + ")"; document.getElementById("previewPostDate").textContent = formatDisplayDate(parseSelectedDate());
  document.getElementById("optNews").style.display = found.permissions.news ? "block" : "none"; document.getElementById("optNotes").style.display = found.permissions.notes ? "block" : "none";
  document.getElementById("optResearch").style.display = found.permissions.research ? "block" : "none"; document.getElementById("optBareAct").style.display = found.permissions.bareact ? "block" : "none";
}
memberLoginForm.addEventListener("submit", function(e) {
  e.preventDefault();
  var found = membersList.find(function(m) { return m.username === document.getElementById("memUserInput").value.trim() && m.password === document.getElementById("memPassInput").value.trim(); });
  if (!found) { loginError.textContent = "Invalid Username or Password."; loginError.style.display = "block"; return; }
  if (!found.active) { loginError.textContent = "Your access is suspended."; loginError.style.display = "block"; return; }
  localStorage.setItem("le_member_user", JSON.stringify(found)); openMemberPanel(found);
});
document.getElementById("memberLogoutBtn").addEventListener("click", function() { localStorage.removeItem("le_member_user"); location.reload(); });

document.querySelectorAll(".portal-option").forEach(function(btn) {
  btn.addEventListener("click", function() {
    document.querySelectorAll(".portal-option").forEach(function(b) { b.classList.remove("selected"); });
    btn.classList.add("selected"); currentMode = btn.dataset.mode;
    var idCardWs = document.getElementById("idCardWorkspace"), pubWs = document.getElementById("publisherWorkspace"), bannerGroup = document.getElementById("bannerFieldGroup"), bannerInput = document.getElementById("bannerImageInput"), pdfGroup = document.getElementById("pdfAttachmentGroup"), pdfInput = document.getElementById("documentPdfInput"), textBodyGroup = document.getElementById("newsTextBodyGroup"), textBodyInput = document.getElementById("postBodyInput");
    if (currentMode === "idcard") { idCardWs.style.display = "block"; pubWs.style.display = "none"; return; }
    idCardWs.style.display = "none"; pubWs.style.display = "block"; document.getElementById("publishStatus").style.display = "none";
    loadedBannerImg = null; croppedBannerBase64 = null; selectedPdfBase64 = null;
    document.getElementById("cropControlsBar").style.display = "none";
    document.getElementById("bannerPreviewBox").innerHTML = '<span style="color:#6b7280;font-size:0.9rem;">1200 &times; 450 px banner preview</span>';
    postDateInput.value = formatIsoDate(new Date());
    document.getElementById("previewPostDate").textContent = formatDisplayDate(parseSelectedDate());

    if (currentMode === "news") {
      document.getElementById("publisherHeading").textContent = "Upload Legal News & Judgments"; bannerGroup.style.display = "block"; bannerInput.required = true; pdfGroup.style.display = "none"; pdfInput.required = false; textBodyGroup.style.display = "block"; textBodyInput.required = true;
      document.getElementById("categoryFieldLabel").textContent = "Subject / Court Tag"; document.getElementById("categoryInput").value = "Supreme Court"; document.getElementById("summaryFieldLabel").textContent = "Short Summary"; textBodyInput.value = DEFAULT_NEWS_BODY;
    } else {
      bannerGroup.style.display = "none"; bannerInput.required = false; pdfGroup.style.display = "block"; pdfInput.required = true; textBodyGroup.style.display = "none"; textBodyInput.required = false; textBodyInput.value = "";
      if (currentMode === "notes") { document.getElementById("publisherHeading").textContent = "Upload Study Notes (PDF)"; document.getElementById("pdfFieldLabel").textContent = "1. Attach Study Notes PDF File"; document.getElementById("categoryFieldLabel").textContent = "Subject Tag"; document.getElementById("categoryInput").value = "Constitutional Law"; }
      else if (currentMode === "research") { document.getElementById("publisherHeading").textContent = "Upload Research Paper (PDF)"; document.getElementById("pdfFieldLabel").textContent = "1. Attach Research Paper PDF File"; document.getElementById("categoryFieldLabel").textContent = "Research Area"; document.getElementById("categoryInput").value = "Research Paper"; }
      else if (currentMode === "bareact") { document.getElementById("publisherHeading").textContent = "Upload Bare Act (PDF)"; document.getElementById("pdfFieldLabel").textContent = "1. Attach Verified Bare Act PDF File"; document.getElementById("categoryFieldLabel").textContent = "Act Number & Year"; document.getElementById("categoryInput").value = "Act No. 45 of 2023"; }
    }
  });
});

document.getElementById("documentPdfInput").addEventListener("change", async function(e) { selectedPdfBase64 = e.target.files[0] ? await fileToBase64(e.target.files[0]) : null; });
document.getElementById("publishContentForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var statusBox = document.getElementById("publishStatus"), submitBtn = document.getElementById("publishSubmitBtn"), member = JSON.parse(localStorage.getItem("le_member_user") || "null");
  if (!member) return;
  if (currentMode === "news" && !croppedBannerBase64) { statusBox.className = "status-banner status-error"; statusBox.textContent = "Please upload a top banner image."; statusBox.style.display = "block"; return; }
  if (currentMode !== "news" && !selectedPdfBase64) { statusBox.className = "status-banner status-error"; statusBox.textContent = "Please attach the PDF document."; statusBox.style.display = "block"; return; }
  submitBtn.disabled = true; submitBtn.textContent = "Publishing..."; statusBox.style.display = "none";
  try {
    var chosenDate = parseSelectedDate(), rawTitle = document.getElementById("postTitleInput").value.trim(), slug = rawTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    var bannerPath = "", pdfPath = null;
    if (currentMode === "news" && croppedBannerBase64) { bannerPath = "images/" + slug + ".jpg"; await publishToSite(bannerPath, croppedBannerBase64, "Upload banner"); }
    if (currentMode !== "news" && selectedPdfBase64) { var folder = currentMode === "bareact" ? "bare-acts-pdfs/" : (currentMode === "notes" ? "notes-pdfs/" : "papers/"); pdfPath = folder + slug + ".pdf"; await publishToSite(pdfPath, selectedPdfBase64, "Upload PDF"); }
    var summaryText = document.getElementById("postSummaryInput").value.trim();
    var paragraphs = currentMode === "news" ? document.getElementById("postBodyInput").value.split(/\n\s*\n/).map(function(p) { return p.trim(); }).filter(Boolean) : [summaryText];
    postsList.unshift({ id: slug, section: currentMode, postedDate: formatIsoDate(chosenDate), year: String(chosenDate.getFullYear()), category: document.getElementById("categoryInput").value.trim(), date: formatDisplayDate(chosenDate), author: member.name + " (" + member.role + ")", title: rawTitle, summary: summaryText, image: bannerPath, pdfUrl: pdfPath, content: paragraphs });
    await savePostsList("Publish " + currentMode + ": " + rawTitle);
    statusBox.className = "status-banner status-success"; statusBox.textContent = 'Published live! "' + rawTitle + '" is now live on the website.'; statusBox.style.display = "block";
    document.getElementById("publishContentForm").reset(); loadedBannerImg = null; croppedBannerBase64 = null; selectedPdfBase64 = null;
    document.getElementById("cropControlsBar").style.display = "none";
    document.getElementById("bannerPreviewBox").innerHTML = '<span style="color:#6b7280;font-size:0.9rem;">1200 &times; 450 px banner preview</span>';
    postDateInput.value = formatIsoDate(new Date());
  } catch (err) { statusBox.className = "status-banner status-error"; statusBox.textContent = err.message; statusBox.style.display = "block"; }
  finally { submitBtn.disabled = false; submitBtn.textContent = "Publish Live to Website →"; }
});

(function restoreSession() {
  if (localStorage.getItem("le_admin_active") === "true") { openAdminPanel(); return; }
  var savedMem = JSON.parse(localStorage.getItem("le_member_user") || "null");
  if (savedMem && savedMem.active) openMemberPanel(savedMem);
})();
