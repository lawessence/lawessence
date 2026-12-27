var selectedNoticePdfBase64 = null, selectedAdminDocPdfBase64 = null, selectedMemberPhotoBase64 = null;

async function saveBranchesData(msg) { await publishToSite("branches-data.js", encodeUtf8Base64("const LAW_ESSENCE_BRANCHES = " + JSON.stringify(branchesList, null, 2) + ";\n"), msg); }
async function saveMembersList(msg) { await publishToSite("members-data.js", encodeUtf8Base64("const LAW_ESSENCE_MEMBERS = " + JSON.stringify(membersList, null, 2) + ";\n"), msg); }
async function saveNoticesList(msg) { await publishToSite("notices-data.js", encodeUtf8Base64("const OFFICIAL_NOTICES = " + JSON.stringify(noticesList, null, 2) + ";\n"), msg); }
async function saveInquiriesList(msg) { await publishToSite("inquiries-data.js", encodeUtf8Base64("const ALL_INQUIRIES = " + JSON.stringify(inquiriesList, null, 2) + ";\n"), msg); }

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

var lhDateInput = document.getElementById("lhDateInput");
if (lhDateInput) {
  lhDateInput.value = formatIsoDate(new Date());
  function updateLetterheadPreview() {
    document.getElementById("prevLhRef").textContent = "Ref: " + (document.getElementById("lhRefInput").value.trim() || "LE/OFF/2026/001");
    var dParts = (lhDateInput.value || formatIsoDate(new Date())).split("-");
    var dObj = new Date(Number(dParts[0]), Number(dParts[1]) - 1, Number(dParts[2]));
    document.getElementById("prevLhDate").textContent = "Date: " + formatDisplayDate(dObj);
    document.getElementById("prevLhSubject").textContent = document.getElementById("lhSubjectInput").value.trim() || "OFFICIAL NOTICE";
    document.getElementById("prevLhBody").textContent = document.getElementById("lhBodyInput").value || "Type your official notice on the left to see the live letterhead preview here...";
    document.getElementById("prevLhSignName").textContent = document.getElementById("lhSignNameInput").value.trim() || "Ved Dixit";
    document.getElementById("prevLhSignRole").textContent = document.getElementById("lhSignRoleInput").value.trim() || "Founder & Managing Editor";
  }
  updateLetterheadPreview();
  ["lhRefInput", "lhDateInput", "lhSubjectInput", "lhBodyInput", "lhSignNameInput", "lhSignRoleInput"].forEach(function(id) {
    document.getElementById(id).addEventListener("input", updateLetterheadPreview);
  });

  document.getElementById("printLetterheadBtn").addEventListener("click", function() {
    var paperHtml = document.getElementById("letterheadPreviewPaper").outerHTML;
    var win = window.open("", "_blank", "width=850,height=950");
    win.document.write("<html><head><title>Law Essence Letterhead Notice</title><style>body{font-family:'Times New Roman',serif;padding:20px;}.letterhead-paper{border:1.5px solid #111;padding:36px 40px;min-height:92vh;display:flex;flex-direction:column;justify-content:space-between;}.lh-header{border-bottom:3px double #7a1c1c;padding-bottom:14px;margin-bottom:18px;display:flex;align-items:center;justify-content:space-between;}.lh-body{flex:1;font-size:1.05rem;line-height:1.75;white-space:pre-wrap;}.lh-footer{border-top:1.5px solid #7a1c1c;padding-top:10px;margin-top:24px;font-size:0.8rem;text-align:center;color:#444;}</style></head><body>" + paperHtml + "<script>window.onload=function(){window.print();};<\/script></body></html>");
    win.document.close();
  });

  document.getElementById("letterheadNoticeForm").addEventListener("submit", async function(e) {
    e.preventDefault();
    var status = document.getElementById("lhPublishStatus"), btn = document.getElementById("publishLetterheadBtn");
    btn.disabled = true; btn.textContent = "Publishing...";
    try {
      var dParts = (lhDateInput.value || formatIsoDate(new Date())).split("-");
      var displayDate = formatDisplayDate(new Date(Number(dParts[0]), Number(dParts[1]) - 1, Number(dParts[2])));
      var title = document.getElementById("lhSubjectInput").value.trim();
      var ref = document.getElementById("lhRefInput").value.trim();
      var body = document.getElementById("lhBodyInput").value.trim();
      var slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
      noticesList.unshift({ id: slug, badge: "Letterhead • " + ref, date: displayDate, title: title, summary: "Dated : " + displayDate + " (" + ref + ") — " + body, link: "updates.html", pdfUrl: null });
      await saveNoticesList("Publish Letterhead Notice: " + title);
      status.className = "status-banner status-success"; status.textContent = "Letterhead Notice published live to Official Notices!"; status.style.display = "block";
      renderAdminTables();
    } catch (err) { status.className = "status-banner status-error"; status.textContent = err.message; status.style.display = "block"; }
    finally { btn.disabled = false; btn.textContent = "Publish to Official Notices →"; }
  });
}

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
