/* Black A4 Letterhead Studio — Real A4 Canvas Preview, White Accents, Top-Right QR & Rich Text */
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

  var cachedLogoImg = null;
  var logoLoader = new Image();
  logoLoader.crossOrigin = "anonymous";
  logoLoader.onload = function() { cachedLogoImg = logoLoader; renderLhPreview(); };
  logoLoader.src = "logo.png?v=3";

  var cachedQrCanvas = document.createElement("canvas");
  cachedQrCanvas.width = 240; cachedQrCanvas.height = 240;
  if (typeof LE_QR !== "undefined") {
    LE_QR.draw(cachedQrCanvas, "https://" + "lawessence.pages.dev");
  }

  var activeFontSize = 25;

  function buildToolbarHtml() {
    return '<div class="lh-rich-toolbar" style="display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap;background:#111;padding:6px 8px;border-radius:4px;">' +
      '<button type="button" class="lh-fmt-btn" data-fmt="bold" style="background:#262626;color:#fff;border:1px solid #525252;padding:3px 10px;border-radius:3px;font-weight:800;cursor:pointer;">B</button>' +
      '<button type="button" class="lh-fmt-btn" data-fmt="underline" style="background:#262626;color:#fff;border:1px solid #525252;padding:3px 10px;border-radius:3px;text-decoration:underline;font-weight:700;cursor:pointer;">U</button>' +
      '<span style="color:#9ca3af;font-size:0.75rem;margin-left:6px;">Font Size:</span>' +
      '<select class="lh-fontsize-sel" style="background:#262626;color:#fff;border:1px solid #525252;padding:3px 6px;border-radius:3px;font-size:0.78rem;">' +
        '<option value="22">Small (22px)</option>' +
        '<option value="25" selected>Normal (25px)</option>' +
        '<option value="28">Medium (28px)</option>' +
        '<option value="32">Large (32px)</option>' +
      '</select>' +
    '</div>';
  }

  function applyFormatTag(textarea, marker) {
    var start = textarea.selectionStart, end = textarea.selectionEnd;
    var val = textarea.value;
    var selected = val.substring(start, end) || "text";
    var wrapped = marker + selected + marker;
    textarea.value = val.substring(0, start) + wrapped + val.substring(end);
    textarea.focus();
    textarea.selectionStart = start + marker.length;
    textarea.selectionEnd = start + marker.length + selected.length;
    renderLhPreview();
  }

  function bindBlockControls(blockEl) {
    var ta = blockEl.querySelector("textarea");
    ta.addEventListener("input", renderLhPreview);
    blockEl.querySelectorAll(".lh-fmt-btn").forEach(function(btn) {
      btn.addEventListener("click", function() {
        applyFormatTag(ta, btn.dataset.fmt === "bold" ? "**" : "__");
      });
    });
    var fsSel = blockEl.querySelector(".lh-fontsize-sel");
    if (fsSel) {
      fsSel.value = String(activeFontSize);
      fsSel.addEventListener("change", function() {
        activeFontSize = Number(fsSel.value) || 25;
        document.querySelectorAll(".lh-fontsize-sel").forEach(function(s) { s.value = String(activeFontSize); });
        renderLhPreview();
      });
    }
  }

  var firstBlock = document.querySelector("#lhPagesContainer .lh-page-block");
  if (firstBlock && !firstBlock.querySelector(".lh-rich-toolbar")) {
    var firstTa = firstBlock.querySelector("textarea");
    firstTa.insertAdjacentHTML("beforebegin", buildToolbarHtml());
    bindBlockControls(firstBlock);
  }

  var sigCanvas = document.getElementById("sigPadCanvas");
  var sigCtx = sigCanvas.getContext("2d");
  sigCtx.strokeStyle = "#ffffff";
  sigCtx.lineWidth = 5;
  sigCtx.lineCap = "round";
  sigCtx.lineJoin = "round";
  var drawing = false, hasDrawnSig = false, uploadedSigDataUrl = null, cachedSigImg = null;

  function updateCachedSigImg(url) {
    if (!url) { cachedSigImg = null; renderLhPreview(); return; }
    var im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = function() { cachedSigImg = im; renderLhPreview(); };
    im.src = url;
  }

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
  function endDraw() { if (drawing) { drawing = false; updateCachedSigImg(trimHighResSignatureCanvas(sigCanvas)); } }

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
    updateCachedSigImg(null);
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
        updateCachedSigImg(uploadedSigDataUrl);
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
        '<label style="font-weight:700;font-size:0.82rem;margin:0;">MANUAL EXTRA SECTION ' + count + '</label>' +
        '<button type="button" class="btn-danger" style="padding:3px 8px;font-size:0.75rem;" onclick="this.closest(\'.lh-page-block\').remove();window.refreshLhPreview();">Remove</button>' +
      '</div>' +
      buildToolbarHtml() +
      '<textarea class="lh-page-textarea" rows="8" placeholder="Type additional notice content..." required></textarea>';
    pagesContainer.appendChild(div);
    bindBlockControls(div);
    renderLhPreview();
  });

  function parseStyledSegments(rawLine) {
    var segments = [];
    var regex = /(\*\*[^*]+\*\*|__[^_]+__)/g;
    var lastIdx = 0, match;
    while ((match = regex.exec(rawLine)) !== null) {
      if (match.index > lastIdx) {
        segments.push({ text: rawLine.slice(lastIdx, match.index), bold: false, underline: false });
      }
      var token = match[0];
      if (token.indexOf("**") === 0) {
        segments.push({ text: token.slice(2, -2), bold: true, underline: false });
      } else {
        segments.push({ text: token.slice(2, -2), bold: false, underline: true });
      }
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < rawLine.length) {
      segments.push({ text: rawLine.slice(lastIdx), bold: false, underline: false });
    }
    return segments;
  }

  function stripMarkers(str) {
    return str.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/__([^_]+)__/g, "$1");
  }

  function wrapCenteredSubjectLines(ctx, text, maxW) {
    var clean = (text || "OFFICIAL NOTICE").toUpperCase().trim();
    var words = clean.split(/\s+/);
    var lines = [], line = "";
    for (var i = 0; i < words.length; i++) {
      var testLine = line ? (line + " " + words[i]) : words[i];
      if (ctx.measureText(testLine).width > maxW && line !== "") {
        lines.push(line);
        line = words[i];
      } else {
        line = testLine;
      }
    }
    if (line !== "") lines.push(line);
    return lines;
  }

  function buildAutoPaginatedPages(rawBlocks, subjText) {
    var measureCanvas = document.createElement("canvas");
    var mCtx = measureCanvas.getContext("2d");

    var maxTextW = 1240 - 82 * 2;
    mCtx.font = "bold 28px Arial, sans-serif";
    var subjLines = wrapCenteredSubjectLines(mCtx, subjText, maxTextW);

    var fontSize = activeFontSize;
    var lineH = Math.round(fontSize * 1.56);
    mCtx.font = fontSize + "px Arial, sans-serif";

    var firstPageStartY = 330 + (subjLines.length * 38) + 34;
    var nextPageStartY = 148;
    var bottomLimitNormal = 1650;
    var bottomLimitWithSign = 1435;

    var pages = [[]];
    var curY = firstPageStartY;

    function pushLine(lineStr) {
      if (curY + lineH > bottomLimitNormal) {
        pages.push([]);
        curY = nextPageStartY;
      }
      pages[pages.length - 1].push(lineStr);
      curY += lineH;
    }

    function breakLongWord(word) {
      var chunks = [], chunk = "";
      for (var c = 0; c < word.length; c++) {
        var test = chunk + word[c];
        if (mCtx.measureText(stripMarkers(test)).width > maxTextW && chunk.length > 0) {
          chunks.push(chunk);
          chunk = word[c];
        } else {
          chunk = test;
        }
      }
      if (chunk) chunks.push(chunk);
      return chunks;
    }

    rawBlocks.forEach(function(blockText, blockIdx) {
      if (blockIdx > 0) {
        pages.push([]);
        curY = nextPageStartY;
      }
      var paragraphs = (blockText || "").split("\n");
      paragraphs.forEach(function(para) {
        if (para.trim() === "") { pushLine(""); return; }
        var rawWords = para.split(" ");
        var words = [];
        rawWords.forEach(function(w) {
          if (mCtx.measureText(stripMarkers(w)).width > maxTextW) {
            breakLongWord(w).forEach(function(part) { words.push(part); });
          } else {
            words.push(w);
          }
        });

        var line = "";
        for (var i = 0; i < words.length; i++) {
          var testLine = line ? (line + " " + words[i]) : words[i];
          if (mCtx.measureText(stripMarkers(testLine)).width > maxTextW && line !== "") {
            pushLine(line);
            line = words[i];
          } else {
            line = testLine;
          }
        }
        if (line !== "") pushLine(line);
      });
    });

    if (curY > bottomLimitWithSign) {
      var lastPageLines = pages[pages.length - 1];
      var overflowLines = [];
      while (lastPageLines.length > 0 && curY > bottomLimitWithSign) {
        overflowLines.unshift(lastPageLines.pop());
        curY -= lineH;
      }
      pages.push(overflowLines);
    }

    return {
      pages: pages.map(function(linesArr) { return linesArr.join("\n"); }),
      subjLines: subjLines
    };
  }

  function drawWatermarkedA4Canvas(pageText, isFirst, isLast, meta, logoImg, sigImg, quality) {
    var w = 1240, h = 1754;
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var ctx = c.getContext("2d");

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.fillStyle = "#262626";
    ctx.font = "bold 17px Arial, sans-serif";
    ctx.textAlign = "center";
    var cols = 7, colW = w / cols, stepY = 23;
    for (var y = 18; y < h + 20; y += stepY) {
      for (var col = 0; col < cols; col++) {
        ctx.save();
        ctx.translate((col + 0.5) * colW, y);
        ctx.scale(1.22, 1);
        ctx.fillText("LAW ESSENCE", 0, 0);
        ctx.restore();
      }
    }
    ctx.restore();

    var padX = 82;
    var maxTextW = w - padX * 2;
    var cursorY = 76;
    var accentWhite = "#ffffff";

    if (isFirst) {
      // Top White Bar
      ctx.fillStyle = accentWhite;
      ctx.fillRect(padX, 52, maxTextW, 4);

      if (logoImg) {
        ctx.save();
        ctx.beginPath(); ctx.arc(padX + 56, cursorY + 56, 56, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = "#ffffff"; ctx.fillRect(padX, cursorY, 112, 112);
        ctx.drawImage(logoImg, padX, cursorY, 112, 112);
        ctx.restore();
        ctx.strokeStyle = accentWhite;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(padX + 56, cursorY + 56, 56, 0, Math.PI * 2); ctx.stroke();
      }

      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 54px Georgia, serif";
      ctx.fillText("LAW ESSENCE", padX + 136, cursorY + 52);

      ctx.fillStyle = "#d1d5db";
      ctx.font = "23px Arial, sans-serif";
      ctx.fillText("Building a smarter legal generation", padX + 138, cursorY + 92);

      // Top-Right Scannable Website QR Code (Balanced 96x96px size)
      var qrSize = 96;
      var qrX = w - padX - qrSize;
      var qrY = cursorY + 8;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8);
      ctx.drawImage(cachedQrCanvas, qrX, qrY, qrSize, qrSize);

      // Crisp White Header Divider Line
      cursorY += 134;
      ctx.strokeStyle = accentWhite;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(padX, cursorY); ctx.lineTo(w - padX, cursorY); ctx.stroke();

      // Metadata Row Below Line: Letter No & Date (Left) | Email & Contact (Right)
      cursorY += 34;
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 21px Arial, sans-serif";
      ctx.fillText("LETTER NUMBER- " + meta.letterNo, padX, cursorY);

      ctx.textAlign = "right";
      ctx.fillStyle = "#e5e7eb";
      ctx.font = "18px Arial, sans-serif";
      ctx.fillText("E-MAIL: moderation.team.lawessence@gmail.com", w - padX, cursorY);

      cursorY += 32;
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 21px Arial, sans-serif";
      ctx.fillText("DATE- " + meta.dispDate, padX, cursorY);

      ctx.textAlign = "right";
      ctx.fillStyle = "#e5e7eb";
      ctx.font = "18px Arial, sans-serif";
      ctx.fillText("Contact: +91-9410779900", w - padX, cursorY);

      cursorY += 18;
      ctx.strokeStyle = "#404040";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(padX, cursorY); ctx.lineTo(w - padX, cursorY); ctx.stroke();

      // Multi-Line Centered White-Underlined Subject Heading
      cursorY += 56;
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px Arial, sans-serif";
      var subjLines = meta.subjLines || wrapCenteredSubjectLines(ctx, meta.subj, maxTextW);
      subjLines.forEach(function(sLine, sIdx) {
        ctx.fillText(sLine, w / 2, cursorY);
        var lineW = ctx.measureText(sLine).width;
        ctx.strokeStyle = accentWhite;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo((w - lineW) / 2, cursorY + 8);
        ctx.lineTo((w + lineW) / 2, cursorY + 8);
        ctx.stroke();
        if (sIdx < subjLines.length - 1) cursorY += 38;
      });
      ctx.textAlign = "left";
      cursorY += 52;
    } else {
      ctx.fillStyle = "#d1d5db";
      ctx.font = "bold 19px Arial, sans-serif";
      ctx.fillText("LAW ESSENCE  •  LETTER NUMBER- " + meta.letterNo, padX, cursorY);
      ctx.textAlign = "right";
      ctx.fillText("Page " + meta.pageNum + " of " + meta.totalPages, w - padX, cursorY);
      ctx.textAlign = "left";
      cursorY += 18;
      ctx.strokeStyle = accentWhite;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(padX, cursorY); ctx.lineTo(w - padX, cursorY); ctx.stroke();
      cursorY += 54;
    }

    // Body Text with Bold, Underline & Dynamic Font Size
    var fontSize = activeFontSize;
    var lineH = Math.round(fontSize * 1.56);
    var lines = (pageText || "").split("\n");
    lines.forEach(function(lineStr) {
      var segs = parseStyledSegments(lineStr);
      var drawX = padX;
      segs.forEach(function(seg) {
        ctx.fillStyle = "#ffffff";
        ctx.font = (seg.bold ? "bold " : "") + fontSize + "px Arial, sans-serif";
        ctx.fillText(seg.text, drawX, cursorY);
        var segW = ctx.measureText(seg.text).width;
        if (seg.underline && segW > 0) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(drawX, cursorY + 5);
          ctx.lineTo(drawX + segW, cursorY + 5);
          ctx.stroke();
        }
        drawX += segW;
      });
      cursorY += lineH;
    });

    // Signatory & Designation Immediately Below Text Ends
    if (isLast) {
      var signStartY = cursorY + 32;
      ctx.textAlign = "right";
      if (sigImg) {
        var targetSigH = 82;
        var ratio = sigImg.width && sigImg.height ? (sigImg.width / sigImg.height) : 2.2;
        var targetSigW = Math.min(250, Math.round(targetSigH * ratio));
        ctx.drawImage(sigImg, w - padX - targetSigW, signStartY, targetSigW, targetSigH);
        signStartY += targetSigH + 22;
      } else {
        signStartY += 24;
      }
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 24px Arial, sans-serif";
      ctx.fillText(meta.signName, w - padX, signStartY);
      ctx.fillStyle = "#d1d5db";
      ctx.font = "21px Arial, sans-serif";
      ctx.fillText(meta.signRole, w - padX, signStartY + 30);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 19px Arial, sans-serif";
      ctx.fillText("Law Essence", w - padX, signStartY + 58);
      ctx.textAlign = "left";
    }

    // Bottom Crisp White Accent Bar
    ctx.fillStyle = accentWhite;
    ctx.fillRect(padX, h - 54, maxTextW, 4);

    return c.toDataURL("image/jpeg", quality || 0.90);
  }

  function renderLhPreview() {
    var previewStack = document.getElementById("lhPreviewStack");
    var letterNo = document.getElementById("lhLetterNo").value.trim() || "LE/2026/001";
    var dParts = (lhDateEl.value || formatIsoDate(new Date())).split("-");
    var dispDate = formatDisplayDate(new Date(Number(dParts[0]), Number(dParts[1]) - 1, Number(dParts[2])));
    var subj = document.getElementById("lhSubjectVal").value.trim() || "OFFICIAL NOTICE";
    var signName = document.getElementById("lhSignName").value.trim() || "Ved Dixit";
    var signRole = document.getElementById("lhSignRole").value.trim() || "Founder & Managing Editor";
    var rawBlocks = Array.from(pagesContainer.querySelectorAll(".lh-page-textarea")).map(function(t) { return t.value; });
    var result = buildAutoPaginatedPages(rawBlocks, subj);
    var paginatedTexts = result.pages;

    previewStack.innerHTML = paginatedTexts.map(function(pageText, idx) {
      var actualSheetDataUrl = drawWatermarkedA4Canvas(
        pageText,
        idx === 0,
        idx === paginatedTexts.length - 1,
        { letterNo: letterNo, dispDate: dispDate, subj: subj, subjLines: result.subjLines, signName: signName, signRole: signRole, pageNum: idx + 1, totalPages: paginatedTexts.length },
        cachedLogoImg,
        cachedSigImg,
        0.78
      );
      return '<div style="position:relative;">' +
        '<div style="font-size:0.72rem;font-weight:700;color:#111;margin-bottom:4px;">Actual A4 Page ' + (idx + 1) + ' of ' + paginatedTexts.length + '</div>' +
        '<img src="' + actualSheetDataUrl + '" alt="A4 Page ' + (idx + 1) + '" style="width:100%;height:auto;display:block;border-radius:4px;box-shadow:0 8px 22px rgba(0,0,0,0.35);" />' +
      '</div>';
    }).join("");
  }

  window.refreshLhPreview = renderLhPreview;
  ["lhLetterNo", "lhDateVal", "lhBadgeVal", "lhSubjectVal", "lhSignName", "lhSignRole"].forEach(function(id) {
    document.getElementById(id).addEventListener("input", renderLhPreview);
  });
  renderLhPreview();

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
      var rawBlocks = Array.from(pagesContainer.querySelectorAll(".lh-page-textarea")).map(function(t) { return t.value; });
      var result = buildAutoPaginatedPages(rawBlocks, subj);
      var paginatedTexts = result.pages;

      var logoImg = cachedLogoImg || await new Promise(function(res) {
        var im = new Image(); im.crossOrigin = "anonymous";
        im.onload = function() { res(im); }; im.onerror = function() { res(null); };
        im.src = "logo.png?v=3";
      });

      var pageJpegs = paginatedTexts.map(function(pText, idx) {
        return drawWatermarkedA4Canvas(
          pText,
          idx === 0,
          idx === paginatedTexts.length - 1,
          { letterNo: letterNo, dispDate: dispDate, subj: subj, subjLines: result.subjLines, signName: signName, signRole: signRole, pageNum: idx + 1, totalPages: paginatedTexts.length },
          logoImg,
          cachedSigImg,
          0.92
        );
      });

      var pdfBase64 = buildZeroDepA4PdfBase64(pageJpegs);
      var slug = subj.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
      var pdfPath = "notices/" + slug + ".pdf";

      await publishToSite(pdfPath, pdfBase64, "Publish Black A4 Letterhead Notice PDF: " + subj);
      await new Promise(function(r) { setTimeout(r, 1200); });

      var firstSnippet = stripMarkers(paginatedTexts[0] || "").trim().slice(0, 180);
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
      status.innerHTML = 'Black A4 Letterhead PDF (' + paginatedTexts.length + ' page' + (paginatedTexts.length > 1 ? 's' : '') + ') generated &amp; published live! <a href="' + pdfPath + '" target="_blank" style="text-decoration:underline;font-weight:800;">Open Published PDF &rarr;</a>';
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
