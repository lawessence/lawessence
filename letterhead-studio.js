/* Black A4 Letterhead Studio with Inline Signatory Block & Dark Maroon Accents */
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

  var wmCanvas = document.createElement("canvas");
  wmCanvas.width = 178; wmCanvas.height = 20;
  var wmCtx = wmCanvas.getContext("2d");
  wmCtx.save();
  wmCtx.scale(1.22, 1);
  wmCtx.fillStyle = "#262626";
  wmCtx.font = "bold 12px Arial, sans-serif";
  wmCtx.fillText("LAW ESSENCE", 6, 15);
  wmCtx.restore();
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
        '<label style="font-weight:700;font-size:0.82rem;margin:0;">MANUAL EXTRA SECTION ' + count + '</label>' +
        '<button type="button" class="btn-danger" style="padding:3px 8px;font-size:0.75rem;" onclick="this.closest(\'.lh-page-block\').remove();window.refreshLhPreview();">Remove</button>' +
      '</div>' +
      '<textarea class="lh-page-textarea" rows="8" placeholder="Type additional notice content..." required></textarea>';
    pagesContainer.appendChild(div);
    div.querySelector("textarea").addEventListener("input", renderLhPreview);
    renderLhPreview();
  });

  function getActiveSigDataUrl() {
    if (uploadedSigDataUrl) return uploadedSigDataUrl;
    if (hasDrawnSig) return trimHighResSignatureCanvas(sigCanvas);
    return null;
  }

  function wrapCenteredSubjectLines(ctx, text, maxW) {
    var clean = (text || "OFFICIAL NOTICE").toUpperCase().trim();
    var words = clean.split(/\s+/);
    var lines = [];
    var line = "";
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

    mCtx.font = "25px Arial, sans-serif";
    var lineH = 39;

    var firstPageStartY = 322 + (subjLines.length * 38) + 32;
    var nextPageStartY = 148;
    var bottomLimitNormal = 1650;
    var bottomLimitWithSign = 1435; // Reserves ~215px immediately after text for signature + designation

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
      var chunks = [];
      var chunk = "";
      for (var c = 0; c < word.length; c++) {
        var test = chunk + word[c];
        if (mCtx.measureText(test).width > maxTextW && chunk.length > 0) {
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
        if (para.trim() === "") {
          pushLine("");
          return;
        }

        var rawWords = para.split(" ");
        var words = [];
        rawWords.forEach(function(w) {
          if (mCtx.measureText(w).width > maxTextW) {
            breakLongWord(w).forEach(function(part) { words.push(part); });
          } else {
            words.push(w);
          }
        });

        var line = "";
        for (var i = 0; i < words.length; i++) {
          var testLine = line ? (line + " " + words[i]) : words[i];
          if (mCtx.measureText(testLine).width > maxTextW && line !== "") {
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

  function renderLhPreview() {
    var previewStack = document.getElementById("lhPreviewStack");
    var letterNo = document.getElementById("lhLetterNo").value.trim() || "LE/2026/001";
    var dParts = (lhDateEl.value || formatIsoDate(new Date())).split("-");
    var dispDate = formatDisplayDate(new Date(Number(dParts[0]), Number(dParts[1]) - 1, Number(dParts[2])));
    var subj = document.getElementById("lhSubjectVal").value.trim() || "OFFICIAL NOTICE";
    var signName = document.getElementById("lhSignName").value.trim() || "Ved Dixit";
    var signRole = document.getElementById("lhSignRole").value.trim() || "Founder & Managing Editor";
    var sigImgUrl = getActiveSigDataUrl();
    var rawBlocks = Array.from(pagesContainer.querySelectorAll(".lh-page-textarea")).map(function(t) { return t.value; });
    var result = buildAutoPaginatedPages(rawBlocks, subj);
    var paginatedTexts = result.pages;

    previewStack.innerHTML = paginatedTexts.map(function(pageText, idx) {
      var isFirst = idx === 0;
      var isLast = idx === paginatedTexts.length - 1;
      var headerHtml = isFirst ? (
        '<div style="border-top:2px solid #7a1c1c;padding-top:10px;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:2px solid #7a1c1c;">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<img src="logo.png?v=3" alt="" style="width:48px;height:48px;border-radius:50%;border:1.5px solid #7a1c1c;background:#fff;" />' +
              '<div>' +
                '<div style="font-family:\'Cinzel\',serif;font-weight:700;font-size:1.35rem;letter-spacing:2px;color:#fff;line-height:1.05;">LAW ESSENCE</div>' +
                '<div style="font-size:0.68rem;color:#d1d5db;letter-spacing:0.6px;font-weight:500;">Building a smarter legal generation</div>' +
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
          '<div class="a4-subject" style="margin:14px 0 12px;letter-spacing:0.6px;line-height:1.35;text-decoration-color:#7a1c1c;">' + subj + '</div>' +
        '</div>'
      ) : (
        '<div style="display:flex;justify-content:space-between;font-size:0.65rem;color:#9ca3af;border-bottom:1.5px solid #7a1c1c;padding-bottom:6px;margin-bottom:12px;">' +
          '<span>LAW ESSENCE &bull; ' + letterNo + '</span><span>Page ' + (idx + 1) + ' of ' + paginatedTexts.length + '</span>' +
        '</div>'
      );

      // Signatory block comes directly after the text ends (flex:none instead of flex:1 on body text)
      var signHtml = isLast ? (
        '<div class="a4-sign-footer" style="display:flex;flex-direction:column;align-items:flex-end;text-align:right;margin-top:20px;">' +
          (sigImgUrl ? '<img src="' + sigImgUrl + '" style="height:38px;width:auto;max-width:130px;object-fit:contain;margin-bottom:4px;" />' : '') +
          '<div style="font-weight:700;color:#fff;">' + signName + '</div>' +
          '<div style="color:#d1d5db;">' + signRole + '</div>' +
          '<div style="color:#b91c1c;font-size:0.64rem;font-weight:700;">Law Essence</div>' +
        '</div>'
      ) : '';

      return '<div class="a4-black-sheet" style="background-color:#000000;background-image:url(' + wmTileUrl + ');background-repeat:repeat;background-size:14.28% 17px;border-bottom:2px solid #7a1c1c;">' +
        '<div class="a4-content-layer" style="justify-content:flex-start;">' + headerHtml + '<div class="a4-body-text" style="flex:none;">' + (pageText || (isFirst ? "Type notice content..." : "")) + '</div>' + signHtml + '</div>' +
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

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.fillStyle = "#262626";
    ctx.font = "bold 17px Arial, sans-serif";
    ctx.textAlign = "center";
    var cols = 7;
    var colW = w / cols;
    var stepY = 23;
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
    var accentMaroon = "#7a1c1c";

    if (isFirst) {
      // Top Dark Maroon Bar
      ctx.fillStyle = accentMaroon;
      ctx.fillRect(padX, 52, maxTextW, 5);

      if (logoImg) {
        ctx.save();
        ctx.beginPath(); ctx.arc(padX + 56, cursorY + 56, 56, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = "#ffffff"; ctx.fillRect(padX, cursorY, 112, 112);
        ctx.drawImage(logoImg, padX, cursorY, 112, 112);
        ctx.restore();
        ctx.strokeStyle = accentMaroon;
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(padX + 56, cursorY + 56, 56, 0, Math.PI * 2); ctx.stroke();
      }

      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 54px Georgia, serif";
      ctx.fillText("LAW ESSENCE", padX + 136, cursorY + 52);

      ctx.fillStyle = "#d1d5db";
      ctx.font = "23px Arial, sans-serif";
      ctx.fillText("Building a smarter legal generation", padX + 138, cursorY + 92);

      ctx.textAlign = "right";
      ctx.fillStyle = "#e5e7eb";
      ctx.font = "18px Arial, sans-serif";
      ctx.fillText("E-MAIL: moderation.team.lawessence@gmail.com", w - padX, cursorY + 34);
      ctx.fillText("Contact: +91-9410779900", w - padX, cursorY + 64);
      ctx.fillStyle = "#d1d5db";
      ctx.font = "bold 18px Arial, sans-serif";
      ctx.fillText("lawessence.pages.dev", w - padX, cursorY + 94);

      cursorY += 134;
      ctx.strokeStyle = accentMaroon;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(padX, cursorY); ctx.lineTo(w - padX, cursorY); ctx.stroke();

      cursorY += 36;
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 22px Arial, sans-serif";
      ctx.fillText("LETTER NUMBER- " + meta.letterNo, padX, cursorY);

      ctx.textAlign = "right";
      ctx.fillText("DATE- " + meta.dispDate, w - padX, cursorY);

      cursorY += 18;
      ctx.strokeStyle = "#333333";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(padX, cursorY); ctx.lineTo(w - padX, cursorY); ctx.stroke();

      cursorY += 58;
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px Arial, sans-serif";
      var subjLines = meta.subjLines || wrapCenteredSubjectLines(ctx, meta.subj, maxTextW);
      subjLines.forEach(function(sLine, sIdx) {
        ctx.fillText(sLine, w / 2, cursorY);
        var lineW = ctx.measureText(sLine).width;
        ctx.strokeStyle = accentMaroon;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo((w - lineW) / 2, cursorY + 8);
        ctx.lineTo((w + lineW) / 2, cursorY + 8);
        ctx.stroke();
        if (sIdx < subjLines.length - 1) cursorY += 38;
      });
      ctx.textAlign = "left";
      cursorY += 54;
    } else {
      ctx.fillStyle = "#9ca3af";
      ctx.font = "bold 19px Arial, sans-serif";
      ctx.fillText("LAW ESSENCE  •  LETTER NUMBER- " + meta.letterNo, padX, cursorY);
      ctx.textAlign = "right";
      ctx.fillText("Page " + meta.pageNum + " of " + meta.totalPages, w - padX, cursorY);
      ctx.textAlign = "left";
      cursorY += 18;
      ctx.strokeStyle = accentMaroon;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(padX, cursorY); ctx.lineTo(w - padX, cursorY); ctx.stroke();
      cursorY += 54;
    }

    // Notice Body Text
    ctx.fillStyle = "#ffffff";
    ctx.font = "25px Arial, sans-serif";
    var lineH = 39;
    var lines = (pageText || "").split("\n");
    lines.forEach(function(lineStr) {
      ctx.fillText(lineStr, padX, cursorY);
      cursorY += lineH;
    });

    // Signatory & Designation Positioned Directly After Body Text Ends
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
      ctx.fillStyle = "#b91c1c";
      ctx.font = "bold 19px Arial, sans-serif";
      ctx.fillText("Law Essence", w - padX, signStartY + 58);
      ctx.textAlign = "left";
    }

    // Bottom Dark Maroon Accent Bar
    ctx.fillStyle = accentMaroon;
    ctx.fillRect(padX, h - 54, maxTextW, 4);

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
      var rawBlocks = Array.from(pagesContainer.querySelectorAll(".lh-page-textarea")).map(function(t) { return t.value; });
      var result = buildAutoPaginatedPages(rawBlocks, subj);
      var paginatedTexts = result.pages;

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

      var pageJpegs = paginatedTexts.map(function(pText, idx) {
        return drawWatermarkedA4Canvas(
          pText,
          idx === 0,
          idx === paginatedTexts.length - 1,
          { letterNo: letterNo, dispDate: dispDate, subj: subj, subjLines: result.subjLines, signName: signName, signRole: signRole, pageNum: idx + 1, totalPages: paginatedTexts.length },
          logoImg,
          sigImg
        );
      });

      var pdfBase64 = buildZeroDepA4PdfBase64(pageJpegs);
      var slug = subj.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
      var pdfPath = "notices/" + slug + ".pdf";

      await publishToSite(pdfPath, pdfBase64, "Publish Black A4 Letterhead Notice PDF: " + subj);
      await new Promise(function(r) { setTimeout(r, 1200); });

      var firstSnippet = (paginatedTexts[0] || "").trim().slice(0, 180);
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
