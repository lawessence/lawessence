var ADMIN_USERNAME = "@moderationteam";
var ADMIN_PASSWORD = "Sem@123";
var DEFAULT_NEWS_BODY = "CASE OVERVIEW:\nWrite the primary ruling here.\n\nKEY OBSERVATIONS:\n1. Observation 1\n\nIMPACT:\nExplain significance.";

var noticesList = typeof OFFICIAL_NOTICES !== "undefined" ? OFFICIAL_NOTICES.slice() : [];
var membersList = typeof LAW_ESSENCE_MEMBERS !== "undefined" ? LAW_ESSENCE_MEMBERS.slice() : [];
var postsList = typeof ALL_LEGAL_NEWS !== "undefined" ? ALL_LEGAL_NEWS.slice() : [];
var currentMode = "news";
var croppedBannerBase64 = null;
var selectedPdfBase64 = null;
var selectedNoticePdfBase64 = null;
var selectedAdminDocPdfBase64 = null;
var selectedMemberPhotoBase64 = null;

var tabMemberLogin = document.getElementById("tabMemberLogin");
var tabAdminLogin = document.getElementById("tabAdminLogin");
var memberLoginForm = document.getElementById("memberLoginForm");
var adminLoginForm = document.getElementById("adminLoginForm");
var loginError = document.getElementById("loginError");

tabMemberLogin.addEventListener("click", function() {
  tabMemberLogin.classList.add("active");
  tabAdminLogin.classList.remove("active");
  memberLoginForm.style.display = "block";
  adminLoginForm.style.display = "none";
  loginError.style.display = "none";
});

tabAdminLogin.addEventListener("click", function() {
  tabAdminLogin.classList.add("active");
  tabMemberLogin.classList.remove("active");
  adminLoginForm.style.display = "block";
  memberLoginForm.style.display = "none";
  loginError.style.display = "none";
});

function formatDisplayDate(d) {
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}
function formatIsoDate(d) {
  return d.toISOString().split("T")[0];
}

function cropBannerTo1200x450(file) {
  return new Promise(function(resolve, reject) {
    var img = new Image();
    var reader = new FileReader();
    reader.onload = function(e) { img.src = e.target.result; };
    reader.onerror = reject;
    img.onload = function() {
      var targetW = 1200, targetH = 450, targetRatio = targetW / targetH;
      var srcRatio = img.width / img.height;
      var sx = 0, sy = 0, sWidth = img.width, sHeight = img.height;
      if (srcRatio > targetRatio) {
        sWidth = img.height * targetRatio;
        sx = (img.width - sWidth) / 2;
      } else {
        sHeight = img.width / targetRatio;
        sy = (img.height - sHeight) / 2;
      }
      var canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      canvas.getContext("2d").drawImage(img, sx, sy, sWidth, sHeight, 0, 0, targetW, targetH);
      var dataUrl = canvas.toDataURL("image/jpeg", 0.88);
      resolve({ dataUrl: dataUrl, base64: dataUrl.split(",")[1] });
    };
    reader.readAsDataURL(file);
  });
}

function fileToBase64(file) {
  return new Promise(function(resolve, reject) {
    var r = new FileReader();
    r.onload = function() { resolve(r.result.split(",")[1]); };
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function encodeUtf8Base64(str) {
  return btoa(unescape(encodeURIComponent(str)));
}

async function publishToSite(path, base64Content, message) {
  var res = await fetch("/api/publish", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "upload", path: path, base64Content: base64Content, message: message })
  });
  var data = await res.json();
  if (!res.ok) throw new Error(data.error || "Publishing failed.");
  return data;
}

adminLoginForm.addEventListener("submit", function(e) {
  e.preventDefault();
  var u = document.getElementById("adminUserInput").value.trim();
  var p = document.getElementById("adminPassInput").value.trim();
  if (u !== ADMIN_USERNAME || p !== ADMIN_PASSWORD) {
    loginError.textContent = "Invalid Admin Username or Password.";
    loginError.style.display = "block";
    return;
  }
  sessionStorage.setItem("le_admin_active", "true");
  document.getElementById("loginSection").style.display = "none";
  document.getElementById("adminDashboard").style.display = "block";
  renderAdminTables();
});

document.getElementById("adminLogoutBtn").addEventListener("click", function() {
  sessionStorage.removeItem("le_admin_active");
  location.reload();
});

async function saveNoticesList(msg) {
  var code = "const OFFICIAL_NOTICES = " + JSON.stringify(noticesList, null, 2) + ";\n";
  await publishToSite("notices-data.js", encodeUtf8Base64(code), msg);
}
async function saveMembersList(msg) {
  var code = "const LAW_ESSENCE_MEMBERS = " + JSON.stringify(membersList, null, 2) + ";\n";
  await publishToSite("members-data.js", encodeUtf8Base64(code), msg);
}
async function savePostsList(msg) {
  var code = "const ALL_LEGAL_NEWS = " + JSON.stringify(postsList, null, 2) + ";\n";
  await publishToSite("news-data.js", encodeUtf8Base64(code), msg);
}

function renderAdminTables() {
  document.getElementById("noticesTableBody").innerHTML = noticesList.map(function(n, idx) {
    var att = n.pdfUrl ? '<a href="' + n.pdfUrl + '" target="_blank">View PDF</a>' : "Text";
    return '<tr><td>' + n.date + '</td><td><strong>' + n.title + '</strong></td><td>' + att +
      '</td><td><button type="button" class="btn-danger" onclick="deleteNotice(' + idx + ')">Remove</button></td></tr>';
  }).join("");

  document.getElementById("membersTableBody").innerHTML = membersList.map(function(m, idx) {
    var perms = (m.permissions.news ? '<span class="badge-perm">News</span>' : "") +
                (m.permissions.notes ? '<span class="badge-perm">Notes</span>' : "") +
                (m.permissions.research ? '<span class="badge-perm">Research</span>' : "") +
                (m.permissions.bareact ? '<span class="badge-perm">Bare Acts</span>' : "") || "None";
    var st = m.active ? "Active" : "Suspended";
    var btnTxt = m.active ? "Suspend" : "Activate";
    var photoSrc = m.photoUrl || "logo.png?v=3";
    var photoThumb = '<img src="' + photoSrc + '" style="width:36px;height:42px;object-fit:cover;border-radius:4px;vertical-align:middle;margin-right:8px;" />';
    return '<tr><td>' + photoThumb + '<strong>' + m.memberId + '</strong><br/>' + m.name + '</td><td>' +
      m.username + ' / ' + m.password + '</td><td>' + perms + '</td><td>' + st +
      '</td><td><button type="button" class="btn-secondary" onclick="toggleMemberStatus(' + idx + ')">' +
      btnTxt + '</button> <button type="button" class="btn-danger" onclick="deleteMember(' + idx + ')">Remove</button></td></tr>';
  }).join("");

  document.getElementById("postsModerationBody").innerHTML = postsList.map(function(post, idx) {
    var link = post.pdfUrl ? post.pdfUrl : ("article.html?id=" + post.id);
    return '<tr><td>' + (post.section || "news").toUpperCase() + '<br/>' + post.date +
      '</td><td><a href="' + link + '" target="_blank">' + post.title + '</a></td><td>' +
      (post.author || "Team") + '</td><td><button type="button" class="btn-danger" onclick="takeDownPost(' +
      idx + ')">Take Down</button></td></tr>';
  }).join("");
}

document.getElementById("noticePdfInput").addEventListener("change", async function(e) {
  var file = e.target.files[0];
  selectedNoticePdfBase64 = file ? await fileToBase64(file) : null;
});

document.getElementById("uploadNoticeForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var status = document.getElementById("adminNoticeStatus");
  var btn = document.getElementById("publishNoticeBtn");
  btn.disabled = true; btn.textContent = "Publishing..."; status.style.display = "none";
  try {
    var now = new Date();
    var displayDate = formatDisplayDate(now);
    var title = document.getElementById("noticeTitleInput").value.trim();
    var badge = document.getElementById("noticeBadgeInput").value.trim();
    var summary = document.getElementById("noticeSummaryInput").value.trim();
    var slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    var pdfPath = null;
    if (selectedNoticePdfBase64) {
      pdfPath = "notices/" + slug + ".pdf";
      await publishToSite(pdfPath, selectedNoticePdfBase64, "Upload Notice PDF");
    }
    noticesList.unshift({
      id: slug, badge: pdfPath ? badge + " • PDF" : badge, date: displayDate,
      title: title, summary: "Dated : " + displayDate + " — " + summary,
      link: pdfPath || "updates.html", pdfUrl: pdfPath
    });
    await saveNoticesList("Publish Notice: " + title);
    status.className = "status-banner status-success";
    status.textContent = 'Official Notice "' + title + '" published live!';
    status.style.display = "block";
    document.getElementById("uploadNoticeForm").reset();
    selectedNoticePdfBase64 = null;
    renderAdminTables();
  } catch (err) {
    status.className = "status-banner status-error";
    status.textContent = err.message;
    status.style.display = "block";
  } finally {
    btn.disabled = false; btn.textContent = "Publish Official Notice Live →";
  }
});

document.getElementById("adminDocPdfFile").addEventListener("change", async function(e) {
  var file = e.target.files[0];
  selectedAdminDocPdfBase64 = file ? await fileToBase64(file) : null;
});

document.getElementById("adminDirectPdfForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var status = document.getElementById("adminDocStatus");
  var btn = document.getElementById("adminDocSubmitBtn");
  if (!selectedAdminDocPdfBase64) return;
  btn.disabled = true; btn.textContent = "Uploading PDF..."; status.style.display = "none";
  try {
    var now = new Date();
    var isoDate = formatIsoDate(now);
    var displayDate = formatDisplayDate(now);
    var sec = document.getElementById("adminDocSection").value;
    var cat = document.getElementById("adminDocCategory").value.trim();
    var title = document.getElementById("adminDocTitle").value.trim();
    var summary = document.getElementById("adminDocSummary").value.trim();
    var slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    var folder = sec === "bareact" ? "bare-acts-pdfs/" : (sec === "notes" ? "notes-pdfs/" : "papers/");
    var pdfPath = folder + slug + ".pdf";
    await publishToSite(pdfPath, selectedAdminDocPdfBase64, "Admin upload PDF");

    postsList.unshift({
      id: slug, section: sec, postedDate: isoDate, year: String(now.getFullYear()),
      category: cat, date: displayDate, author: "Office of Law Essence",
      title: title, summary: summary, image: "", pdfUrl: pdfPath, content: [summary]
    });
    await savePostsList("Admin publish " + sec + ": " + title);
    status.className = "status-banner status-success";
    status.textContent = 'PDF "' + title + '" published live!';
    status.style.display = "block";
    document.getElementById("adminDirectPdfForm").reset();
    selectedAdminDocPdfBase64 = null;
    renderAdminTables();
  } catch (err) {
    status.className = "status-banner status-error";
    status.textContent = err.message;
    status.style.display = "block";
  } finally {
    btn.disabled = false; btn.textContent = "Publish PDF Document Live →";
  }
});

window.deleteNotice = async function(idx) {
  if (!confirm("Remove this notice?")) return;
  noticesList.splice(idx, 1);
  await saveNoticesList("Remove Notice");
  renderAdminTables();
};

document.getElementById("newMemPhoto").addEventListener("change", async function(e) {
  var file = e.target.files[0];
  selectedMemberPhotoBase64 = file ? await fileToBase64(file) : null;
});

document.getElementById("registerMemberForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var status = document.getElementById("adminMemberStatus");
  var btn = document.getElementById("registerMemberBtn");
  if (!selectedMemberPhotoBase64) {
    status.className = "status-banner status-error";
    status.textContent = "Please upload the member's official ID Card photo.";
    status.style.display = "block";
    return;
  }

  btn.disabled = true; btn.textContent = "Saving Member & ID Photo..."; status.style.display = "none";
  try {
    var uname = document.getElementById("newMemUser").value.trim();
    var cleanUser = uname.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    var photoPath = "id-photos/" + cleanUser + "-" + Date.now().toString().slice(-4) + ".jpg";
    await publishToSite(photoPath, selectedMemberPhotoBase64, "Upload ID photo for " + uname);

    var newMember = {
      memberId: document.getElementById("newMemId").value.trim(),
      name: document.getElementById("newMemName").value.trim(),
      role: document.getElementById("newMemRole").value.trim(),
      username: uname,
      password: document.getElementById("newMemPass").value.trim(),
      photoUrl: photoPath,
      active: true,
      permissions: {
        news: document.getElementById("permNews").checked,
        notes: document.getElementById("permNotes").checked,
        research: document.getElementById("permResearch").checked,
        bareact: document.getElementById("permBareAct").checked
      }
    };
    membersList.push(newMember);
    await saveMembersList("Register member: " + newMember.name);
    status.className = "status-banner status-success";
    status.textContent = 'Member "' + newMember.name + '" & official ID photo registered live!';
    status.style.display = "block";
    document.getElementById("registerMemberForm").reset();
    selectedMemberPhotoBase64 = null;
    renderAdminTables();
  } catch (err) {
    status.className = "status-banner status-error";
    status.textContent = err.message;
    status.style.display = "block";
  } finally {
    btn.disabled = false; btn.textContent = "Save & Register Member Live →";
  }
});

window.toggleMemberStatus = async function(idx) {
  membersList[idx].active = !membersList[idx].active;
  await saveMembersList("Toggle member status");
  renderAdminTables();
};

window.deleteMember = async function(idx) {
  if (!confirm("Remove this member?")) return;
  membersList.splice(idx, 1);
  await saveMembersList("Remove member");
  renderAdminTables();
};

window.takeDownPost = async function(idx) {
  var status = document.getElementById("takedownStatus");
  if (!confirm("Take down this post?")) return;
  postsList.splice(idx, 1);
  try {
    await savePostsList("Takedown post");
    status.className = "status-banner status-success";
    status.textContent = "Post taken down from live site.";
    status.style.display = "block";
    renderAdminTables();
  } catch (err) {
    status.className = "status-banner status-error";
    status.textContent = err.message;
    status.style.display = "block";
  }
};

memberLoginForm.addEventListener("submit", function(e) {
  e.preventDefault();
  var u = document.getElementById("memUserInput").value.trim();
  var p = document.getElementById("memPassInput").value.trim();
  var found = membersList.find(function(m) { return m.username === u && m.password === p; });
  if (!found) {
    loginError.textContent = "Invalid Username or Password.";
    loginError.style.display = "block";
    return;
  }
  if (!found.active) {
    loginError.textContent = "Your access is suspended.";
    loginError.style.display = "block";
    return;
  }
  sessionStorage.setItem("le_member_user", JSON.stringify(found));
  document.getElementById("loginSection").style.display = "none";
  document.getElementById("memberDashboard").style.display = "block";
  document.getElementById("welcomeMemberText").textContent = "Welcome, " + found.name;
  document.getElementById("welcomeRoleText").textContent = found.role + " • ID: " + found.memberId;
  document.getElementById("idPhotoPreview").src = found.photoUrl || "logo.png?v=3";
  document.getElementById("cardMemberName").textContent = found.name;
  document.getElementById("cardMemberRole").textContent = found.role;
  document.getElementById("cardMemberId").textContent = found.memberId;
  document.getElementById("cardIssueDate").textContent = formatDisplayDate(new Date());
  document.getElementById("previewAuthorName").textContent = found.name + " (" + found.role + ")";
  document.getElementById("previewPostDate").textContent = formatDisplayDate(new Date());
  document.getElementById("optNews").style.display = found.permissions.news ? "block" : "none";
  document.getElementById("optNotes").style.display = found.permissions.notes ? "block" : "none";
  document.getElementById("optResearch").style.display = found.permissions.research ? "block" : "none";
  document.getElementById("optBareAct").style.display = found.permissions.bareact ? "block" : "none";
});

document.getElementById("memberLogoutBtn").addEventListener("click", function() {
  sessionStorage.removeItem("le_member_user");
  location.reload();
});

document.querySelectorAll(".portal-option").forEach(function(btn) {
  btn.addEventListener("click", function() {
    document.querySelectorAll(".portal-option").forEach(function(b) { b.classList.remove("selected"); });
    btn.classList.add("selected");
    currentMode = btn.dataset.mode;
    var idCardWs = document.getElementById("idCardWorkspace");
    var pubWs = document.getElementById("publisherWorkspace");
    var bannerGroup = document.getElementById("bannerFieldGroup");
    var bannerInput = document.getElementById("bannerImageInput");
    var pdfGroup = document.getElementById("pdfAttachmentGroup");
    var pdfInput = document.getElementById("documentPdfInput");
    var textBodyGroup = document.getElementById("newsTextBodyGroup");
    var textBodyInput = document.getElementById("postBodyInput");

    if (currentMode === "idcard") {
      idCardWs.style.display = "block";
      pubWs.style.display = "none";
      return;
    }
    idCardWs.style.display = "none";
    pubWs.style.display = "block";
    document.getElementById("publishStatus").style.display = "none";
    croppedBannerBase64 = null;
    selectedPdfBase64 = null;

    if (currentMode === "news") {
      document.getElementById("publisherHeading").textContent = "Upload Legal News & Judgments";
      bannerGroup.style.display = "block"; bannerInput.required = true;
      pdfGroup.style.display = "none"; pdfInput.required = false;
      textBodyGroup.style.display = "block"; textBodyInput.required = true;
      document.getElementById("categoryFieldLabel").textContent = "Subject / Court Tag";
      document.getElementById("categoryInput").value = "Supreme Court";
      document.getElementById("summaryFieldLabel").textContent = "Short Summary";
      textBodyInput.value = DEFAULT_NEWS_BODY;
    } else {
      bannerGroup.style.display = "none"; bannerInput.required = false;
      pdfGroup.style.display = "block"; pdfInput.required = true;
      textBodyGroup.style.display = "none"; textBodyInput.required = false; textBodyInput.value = "";
      if (currentMode === "notes") {
        document.getElementById("publisherHeading").textContent = "Upload Study Notes (PDF)";
        document.getElementById("pdfFieldLabel").textContent = "1. Attach Study Notes PDF File";
        document.getElementById("categoryFieldLabel").textContent = "Subject Tag";
        document.getElementById("categoryInput").value = "Constitutional Law";
      } else if (currentMode === "research") {
        document.getElementById("publisherHeading").textContent = "Upload Research Paper (PDF)";
        document.getElementById("pdfFieldLabel").textContent = "1. Attach Research Paper PDF File";
        document.getElementById("categoryFieldLabel").textContent = "Research Area";
        document.getElementById("categoryInput").value = "Research Paper";
      } else if (currentMode === "bareact") {
        document.getElementById("publisherHeading").textContent = "Upload Bare Act (PDF)";
        document.getElementById("pdfFieldLabel").textContent = "1. Attach Verified Bare Act PDF File";
        document.getElementById("categoryFieldLabel").textContent = "Act Number & Year";
        document.getElementById("categoryInput").value = "Act No. 45 of 2023";
      }
    }
  });
});

document.getElementById("bannerImageInput").addEventListener("change", async function(e) {
  var file = e.target.files[0];
  if (!file) { croppedBannerBase64 = null; return; }
  var cropped = await cropBannerTo1200x450(file);
  croppedBannerBase64 = cropped.base64;
  document.getElementById("bannerPreviewBox").innerHTML = '<img src="' + cropped.dataUrl + '" alt="Banner" />';
});

document.getElementById("documentPdfInput").addEventListener("change", async function(e) {
  var file = e.target.files[0];
  selectedPdfBase64 = file ? await fileToBase64(file) : null;
});

document.getElementById("publishContentForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  var statusBox = document.getElementById("publishStatus");
  var submitBtn = document.getElementById("publishSubmitBtn");
  var member = JSON.parse(sessionStorage.getItem("le_member_user") || "null");
  if (!member) return;

  if (currentMode === "news" && !croppedBannerBase64) {
    statusBox.className = "status-banner status-error";
    statusBox.textContent = "Please upload a top banner image for Legal News.";
    statusBox.style.display = "block";
    return;
  }
  if (currentMode !== "news" && !selectedPdfBase64) {
    statusBox.className = "status-banner status-error";
    statusBox.textContent = "Please attach the PDF document before publishing.";
    statusBox.style.display = "block";
    return;
  }

  submitBtn.disabled = true; submitBtn.textContent = "Publishing..."; statusBox.style.display = "none";

  try {
    var now = new Date();
    var isoDate = formatIsoDate(now);
    var displayDate = formatDisplayDate(now);
    var rawTitle = document.getElementById("postTitleInput").value.trim();
    var slug = rawTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);

    var bannerPath = "";
    if (currentMode === "news" && croppedBannerBase64) {
      bannerPath = "images/" + slug + ".jpg";
      await publishToSite(bannerPath, croppedBannerBase64, "Upload banner");
    }

    var pdfPath = null;
    if (currentMode !== "news" && selectedPdfBase64) {
      var folder = currentMode === "bareact" ? "bare-acts-pdfs/" : (currentMode === "notes" ? "notes-pdfs/" : "papers/");
      pdfPath = folder + slug + ".pdf";
      await publishToSite(pdfPath, selectedPdfBase64, "Upload PDF");
    }

    var summaryText = document.getElementById("postSummaryInput").value.trim();
    var paragraphs = currentMode === "news"
      ? document.getElementById("postBodyInput").value.split(/\n\s*\n/).map(function(p) { return p.trim(); }).filter(Boolean)
      : [summaryText];

    postsList.unshift({
      id: slug, section: currentMode, postedDate: isoDate, year: String(now.getFullYear()),
      category: document.getElementById("categoryInput").value.trim(), date: displayDate,
      author: member.name + " (" + member.role + ")", title: rawTitle,
      summary: summaryText, image: bannerPath, pdfUrl: pdfPath, content: paragraphs
    });

    await savePostsList("Publish " + currentMode + ": " + rawTitle);

    statusBox.className = "status-banner status-success";
    statusBox.textContent = 'Published live! "' + rawTitle + '" is now live on the website.';
    statusBox.style.display = "block";
    document.getElementById("publishContentForm").reset();
    croppedBannerBase64 = null; selectedPdfBase64 = null;
  } catch (err) {
    statusBox.className = "status-banner status-error";
    statusBox.textContent = err.message;
    statusBox.style.display = "block";
  } finally {
    submitBtn.disabled = false; submitBtn.textContent = "Publish Live to Website →";
  }
});
