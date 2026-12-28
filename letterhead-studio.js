/* Direct On-Page WYSIWYG Black A4 Letterhead Studio */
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

  var studioGrid = document.querySelector("#letterheadNoticeSection .lh-studio-grid");
  if (studioGrid) {
    studioGrid.style.gridTemplateColumns = "350px 1fr";
    studioGrid.style.gap = "24px";
  }

  var cachedLogoImg = null;
  var logoLoader = new Image();
  logoLoader.crossOrigin = "anonymous";
  logoLoader.onload = function() { cachedLogoImg = logoLoader; };
  logoLoader.src = "logo.png?v=3";

  var cachedQrCanvas = document.createElement("canvas");
  cachedQrCanvas.width = 240; cachedQrCanvas.height = 240;
  if (typeof LE_QR !== "undefined") {
    LE_QR.draw(cachedQrCanvas, "https://" + "lawessence.pages.dev");
  }
  var qrDataUrl = cachedQrCanvas.toDataURL("image/png");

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

  // Hide old cramped textarea box and replace with clean instructions
  var pagesContainer = document.getElementById("lhPagesContainer");
  var addPageBtn = document.getElementById("addLhPageBtn");
  if (addPageBtn && addPageBtn.parentElement) addPageBtn.parentElement.style.display = "none";
  if (pagesContainer) {
    pagesContainer.innerHTML =
      '<div style="background:#f8fafc;border:1.5px solid #cbd5e1;border-left:4px solid #111;padding:12px;border-radius:5px;font-size:0.84rem;color:#1f2937;line-height:1.5;">' +
        '<strong>&#9998; Direct On-Page Typing Active:</strong><br/>' +
        'Click anywhere inside the black A4 sheet on the right to type directly. Highlight any text and click <strong>B</strong> (or <code>Ctrl+B</code>), <strong>U</strong> (or <code>Ctrl+U</code>), or change <strong>Font Size</strong> in the top bar. New pages appear automatically when text reaches the signature!' +
      '</div>';
  }

  // Build Sticky WYSIWYG Formatting Bar above the A4 Canvas
  var previewStack = document.getElementById("lhPreviewStack");
  previewStack.style.maxHeight = "none";
  previewStack.style.overflow = "visible";
  previewStack.style.padding = "18px";
  previewStack.style.background = "#d1d5db";

  var toolbarDiv = document.createElement("div");
  toolbarDiv.style.cssText = "position:sticky;top:10px;z-index:20;display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#111111;color:#fff;padding:10px 14px;border-radius:6px;margin-bottom:12px;box-shadow:0 4px 14px rgba(0,0,0,0.35);border:1.5px solid #ffffff;";
  toolbarDiv.innerHTML =
    '<span style="font-size:0.78rem;font-weight:700;letter-spacing:0.5px;color:#d1d5db;margin-right:4px;">FORMAT:</span>' +
    '<button type="button" id="wysiwygBoldBtn" title="Bold (Ctrl+B)" style="background:#262626;color:#fff;border:1px solid #737373;padding:5px 13px;border-radius:4px;font-weight:800;font-size:0.9rem;cursor:pointer;">B</button>' +
    '<button type="button" id="wysiwygUnderBtn" title="Underline (Ctrl+U)" style="background:#262626;color:#fff;border:1px solid #737373;padding:5px 13px;border-radius:4px;text-decoration:underline;font-weight:700;font-size:0.9rem;cursor:pointer;">U</button>' +
    '<span style="font-size:0.78rem;color:#d1d5db;margin-left:8px;">Size:</span>' +
    '<select id="wysiwygFontSizeSel" style="background:#262626;color:#fff;border:1px solid #737373;padding:5px 10px;border-radius:4px;font-size:0.84rem;font-weight:600;cursor:pointer;">' +
      '<option value="22">Small (22px)</option>' +
      '<option value="25" selected>Normal (25px)</option>' +
      '<option value="28">Medium (28px)</option>' +
      '<option value="32">Large (32px)</option>' +
    '</select>' +
    '<span id="livePageCountPill" style="margin-left:auto;background:#ffffff;color:#000000;font-weight:800;font-size:0.75rem;padding:4px 10px;border-radius:20px;">1 Page</span>';
  previewStack.parentElement.insertBefore(toolbarDiv, previewStack);

  var activeFontSize = 25;
  var masterHtml = "<div>Type your official notice directly here...</div>";

  // Signature Pad Handling
  var sigCanvas = document.getElementById("sigPadCanvas");
  var sigCtx = sigCanvas.getContext("2d");
  sigCtx.strokeStyle = "#ffffff";
  sigCtx.lineWidth = 5;
  sigCtx.lineCap = "round";
  sigCtx.lineJoin = "round";
  var drawing = false, hasDrawnSig = false, uploadedSigDataUrl = null, cachedSigImg = null, activeSigDataUrl = null;

  function updateCachedSigImg(url) {
    activeSigDataUrl = url;
    if (!url) { cachedSigImg = null; syncVisualHeaderAndFooter(); return; }
    var im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = function() { cachedSigImg = im; syncVisualHeaderAndFooter(); };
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

  // Extract formatted runs [{text, bold, underline}] from contentEditable DOM
  function extractFormattedParagraphs(containerEl) {
    var paras = [];
    var currentRuns = [];

    function flushPara() {
      paras.push(currentRuns);
      currentRuns = [];
    }

    function walk(node, bold, underline) {
      if (node.nodeType === 3) {
        var txt = node.nodeValue.replace(/\u00a0/g, " ");
        if (txt.length > 0) {
          currentRuns.push({ text: txt, bold: bold, underline: underline });
        }
        return;
      }
      if (node.nodeType !== 1) return;
      var tag = node.tagName.toUpperCase();
      if (tag === "BR") {
        flushPara();
        return;
      }
      var isBold = bold || tag === "B" || tag === "STRONG" || (node.style && (node.style.fontWeight === "bold" || Number(node.style.fontWeight) >= 600));
      var isUnder = underline || tag === "U" || (node.style && node.style.textDecoration && node.style.textDecoration.indexOf("underline") !== -1);
      var isBlock = (tag === "DIV" || tag === "P" || tag === "LI");

      if (isBlock && currentRuns.length > 0) {
        flushPara();
      }
      for (var i = 0; i < node.childNodes.length; i++) {
        walk(node.childNodes[i], isBold, isUnder);
      }
      if (isBlock) {
        flushPara();
      }
    }

    walk(containerEl, false, false);
    if (currentRuns.length > 0) flushPara();
    return paras;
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

  // Paginates rich runs [{text, bold, underline}] onto A4 pages with exact canvas width measurement
  function buildRichPaginatedPages(richParas, subjText) {
    var measureCanvas = document.createElement("canvas");
    var mCtx = measureCanvas.getContext("2d");

    var maxTextW = 1240 - 82 * 2;
    mCtx.font = "bold 28px Arial, sans-serif";
    var subjLines = wrapCenteredSubjectLines(mCtx, subjText, maxTextW);

    var fontSize = activeFontSize;
    var lineH = Math.round(fontSize * 1.56);

    var firstPageStartY = 330 + (subjLines.length * 38) + 34;
    var nextPageStartY = 148;
    var bottomLimitNormal = 1650;
    var bottomLimitWithSign = 1435;

    var pages = [[]];
    var curY = firstPageStartY;

    function pushLineRuns(lineRuns) {
      if (curY + lineH > bottomLimitNormal) {
        pages.push([]);
        curY = nextPageStartY;
      }
      pages[pages.length - 1].push(lineRuns);
      curY += lineH;
    }

    function measureRunText(txt, isBold) {
      mCtx.font = (isBold ? "bold " : "") + fontSize + "px Arial, sans-serif";
      return mCtx.measureText(txt).width;
    }

    richParas.forEach(function(runs) {
      if (!runs || runs.length === 0) {
        pushLineRuns([]);
        return;
      }

      // Split runs into word/space tokens preserving bold & underline per character/word
      var tokens = [];
      runs.forEach(function(r) {
        var parts = r.text.split(/(\s+)/);
        parts.forEach(function(p) {
          if (p.length > 0) tokens.push({ text: p, bold: r.bold, underline: r.underline });
        });
      });

      var lineRuns = [];
      var lineW = 0;

      tokens.forEach(function(tok) {
        var tokW = measureRunText(tok.text, tok.bold);
        if (tokW > maxTextW) {
          // Character-wrap ultra-long unbroken word
          for (var c = 0; c < tok.text.length; c++) {
            var ch = tok.text[c];
            var chW = measureRunText(ch, tok.bold);
            if (lineW + chW > maxTextW && lineRuns.length > 0) {
              pushLineRuns(lineRuns);
              lineRuns = [];
              lineW = 0;
            }
            lineRuns.push({ text: ch, bold: tok.bold, underline: tok.underline });
            lineW += chW;
          }
          return;
        }

        if (lineW + tokW > maxTextW && lineRuns.length > 0) {
          pushLineRuns(lineRuns);
          lineRuns = [];
          lineW = 0;
          if (/^\s+$/.test(tok.text)) return;
        }
        lineRuns.push(tok);
        lineW += tokW;
      });

      if (lineRuns.length > 0) pushLineRuns(lineRuns);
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

    return { pages: pages, subjLines: subjLines };
  }

  // Interactive Direct-Typing Sheet Builder
  var liveEditorEl = null;

  function getMetaValues() {
    var letterNo = document.getElementById("lhLetterNo").value.trim() || "LE/2026/001";
    var dParts = (lhDateEl.value || formatIsoDate(new Date())).split("-");
    var dispDate = formatDisplayDate(new Date(Number(dParts[0]), Number(dParts[1]) - 1, Number(dParts[2])));
    var subj = document.getElementById("lhSubjectVal").value.trim() || "OFFICIAL NOTICE";
    var signName = document.getElementById("lhSignName").value.trim() || "Ved Dixit";
    var signRole = document.getElementById("lhSignRole").value.trim() || "Founder & Managing Editor";
    return { letterNo: letterNo, dispDate: dispDate, subj: subj, signName: signName, signRole: signRole };
  }

  function buildInteractiveEditorSheet() {
    var meta = getMetaValues();
    var previewFontPx = Math.round(activeFontSize * 0.56);

    previewStack.innerHTML =
      '<div id="interactiveA4Sheet" style="width:100%;min-height:860px;background-color:#000000;background-image:url(' + wmTileUrl + ');background-repeat:repeat;background-size:14.28% 17px;color:#ffffff;padding:34px 38px;border-radius:4px;box-shadow:0 10px 28px rgba(0,0,0,0.45);display:flex;flex-direction:column;justify-content:space-between;position:relative;">' +
        '<div>' +
          '<div style="border-top:3px solid #ffffff;padding-top:14px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:14px;border-bottom:2px solid #ffffff;">' +
              '<div style="display:flex;align-items:center;gap:14px;">' +
                '<img src="logo.png?v=3" alt="" style="width:62px;height:62px;border-radius:50%;border:2px solid #ffffff;background:#fff;" />' +
                '<div>' +
                  '<div style="font-family:\'Cinzel\',serif;font-weight:700;font-size:1.75rem;letter-spacing:2px;color:#fff;line-height:1.05;">LAW ESSENCE</div>' +
                  '<div style="font-size:0.82rem;color:#d1d5db;letter-spacing:0.5px;">Building a smarter legal generation</div>' +
                '</div>' +
              '</div>' +
              '<div style="background:#fff;padding:4px;border-radius:4px;line-height:0;">' +
                '<img src="' + qrDataUrl + '" alt="QR" style="width:58px;height:58px;" />' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;font-size:0.78rem;padding:10px 0;border-bottom:1px solid #404040;line-height:1.55;">' +
              '<div style="font-weight:700;color:#fff;">' +
                '<div>LETTER NUMBER- <span id="visLetterNo">' + meta.letterNo + '</span></div>' +
                '<div>DATE- <span id="visDispDate">' + meta.dispDate + '</span></div>' +
              '</div>' +
              '<div style="text-align:right;color:#e5e7eb;">' +
                '<div>E-MAIL: moderation.team.lawessence@gmail.com</div>' +
                '<div>Contact: +91-9410779900</div>' +
              '</div>' +
            '</div>' +
            '<div id="visSubjectTitle" style="text-align:center;font-weight:700;text-decoration:underline;text-decoration-color:#ffffff;font-size:1.05rem;margin:20px 0 18px;text-transform:uppercase;color:#ffffff;letter-spacing:0.6px;line-height:1.35;">' + meta.subj + '</div>' +
          '</div>' +

          '<div id="directA4EditableBody" contenteditable="true" spellcheck="true" style="min-height:360px;outline:none;font-family:Arial,sans-serif;font-size:' + previewFontPx + 'px;line-height:1.56;color:#ffffff;white-space:pre-wrap;word-break:break-word;cursor:text;padding:6px 4px;border:1px dashed rgba(255,255,255,0.22);border-radius:4px;">' + masterHtml + '</div>' +

          '<div id="visSignFooter" style="display:flex;flex-direction:column;align-items:flex-end;text-align:right;margin-top:26px;font-size:0.86rem;">' +
            (activeSigDataUrl ? '<img id="visSigImg" src="' + activeSigDataUrl + '" style="height:48px;width:auto;max-width:160px;object-fit:contain;margin-bottom:4px;" />' : '') +
            '<div id="visSignName" style="font-weight:700;color:#fff;">' + meta.signName + '</div>' +
            '<div id="visSignRole" style="color:#d1d5db;">' + meta.signRole + '</div>' +
            '<div style="color:#ffffff;font-size:0.78rem;font-weight:700;">Law Essence</div>' +
          '</div>' +
        '</div>' +
        '<div style="border-bottom:3px solid #ffffff;margin-top:28px;"></div>' +
      '</div>' +
      '<div id="extraPagesPreviewContainer" style="display:flex;flex-direction:column;gap:14px;margin-top:14px;"></div>';

    liveEditorEl = document.getElementById("directA4EditableBody");

    liveEditorEl.addEventListener("focus", function() {
      if (liveEditorEl.textContent.trim() === "Type your official notice directly here...") {
        liveEditorEl.innerHTML = "";
      }
    });

    liveEditorEl.addEventListener("input", function() {
      masterHtml = liveEditorEl.innerHTML;
      updateLivePaginationBadge();
    });

    liveEditorEl.addEventListener("keydown", function(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        document.execCommand("bold", false, null);
        masterHtml = liveEditorEl.innerHTML;
        updateLivePaginationBadge();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "u") {
        e.preventDefault();
        document.execCommand("underline", false, null);
        masterHtml = liveEditorEl.innerHTML;
        updateLivePaginationBadge();
      }
    });

    updateLivePaginationBadge();
  }

  function syncVisualHeaderAndFooter() {
    var meta = getMetaValues();
    var lNo = document.getElementById("visLetterNo"); if (lNo) lNo.textContent = meta.letterNo;
    var dEl = document.getElementById("visDispDate"); if (dEl) dEl.textContent = meta.dispDate;
    var sEl = document.getElementById("visSubjectTitle"); if (sEl) sEl.textContent = meta.subj;
    var fEl = document.getElementById("visSignFooter");
    if (fEl) {
      fEl.innerHTML =
        (activeSigDataUrl ? '<img src="' + activeSigDataUrl + '" style="height:48px;width:auto;max-width:160px;object-fit:contain;margin-bottom:4px;" />' : '') +
        '<div style="font-weight:700;color:#fff;">' + meta.signName + '</div>' +
        '<div style="color:#d1d5db;">' + meta.signRole + '</div>' +
        '<div style="color:#ffffff;font-size:0.78rem;font-weight:700;">Law Essence</div>';
    }
    updateLivePaginationBadge();
  }

  function updateLivePaginationBadge() {
    if (!liveEditorEl) return;
    var meta = getMetaValues();
    var richParas = extractFormattedParagraphs(liveEditorEl);
    var res = buildRichPaginatedPages(richParas, meta.subj);
    var total = res.pages.length;
    var pill = document.getElementById("livePageCountPill");
    if (pill) {
      pill.textContent = total + (total === 1 ? " Page" : " Pages (Auto-Split)");
      pill.style.background = total > 1 ? "#7a1c1c" : "#ffffff";
      pill.style.color = total > 1 ? "#ffffff" : "#000000";
    }
  }

  document.getElementById("wysiwygBoldBtn").addEventListener("mousedown", function(e) {
    e.preventDefault();
    if (liveEditorEl) {
      liveEditorEl.focus();
      document.execCommand("bold", false, null);
      masterHtml = liveEditorEl.innerHTML;
      updateLivePaginationBadge();
    }
  });

  document.getElementById("wysiwygUnderBtn").addEventListener("mousedown", function(e) {
    e.preventDefault();
    if (liveEditorEl) {
      liveEditorEl.focus();
      document.execCommand("underline", false, null);
      masterHtml = liveEditorEl.innerHTML;
      updateLivePaginationBadge();
    }
  });

  document.getElementById("wysiwygFontSizeSel").addEventListener("change", function() {
    activeFontSize = Number(this.value) || 25;
    if (liveEditorEl) {
      liveEditorEl.style.fontSize = Math.round(activeFontSize * 0.56) + "px";
      updateLivePaginationBadge();
    }
  });

  ["lhLetterNo", "lhDateVal", "lhBadgeVal", "lhSubjectVal", "lhSignName", "lhSignRole"].forEach(function(id) {
    document.getElementById(id).addEventListener("input", syncVisualHeaderAndFooter);
  });

  buildInteractiveEditorSheet();

  function drawWatermarkedA4Canvas(pageLinesRuns, isFirst, isLast, meta, logoImg, sigImg) {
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

      var qrSize = 96;
      var qrX = w - padX - qrSize;
      var qrY = cursorY + 8;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8);
      ctx.drawImage(cachedQrCanvas, qrX, qrY, qrSize, qrSize);

      cursorY += 134;
      ctx.strokeStyle = accentWhite;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(padX, cursorY); ctx.lineTo(w - padX, cursorY); ctx.stroke();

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

    var fontSize = activeFontSize;
    var lineH = Math.round(fontSize * 1.56);
    pageLinesRuns.forEach(function(lineRuns) {
      var drawX = padX;
      lineRuns.forEach(function(seg) {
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

    ctx.fillStyle = accentWhite;
    ctx.fillRect(padX, h - 54, maxTextW, 4);

    return c.toDataURL("image/jpeg", 0.92);
  }

  document.getElementById("letterheadPdfForm").addEventListener("submit", async function(e) {
    e.preventDefault();
    var btn = document.getElementById("publishLhPdfBtn"), status = document.getElementById("lhStatusBanner");
    btn.disabled = true; btn.textContent = "Building Black A4 PDF & Uploading...";
    status.style.display = "none";

    try {
      var meta = getMetaValues();
      var badge = document.getElementById("lhBadgeVal").value.trim() || "Official Notice";
      var richParas = extractFormattedParagraphs(liveEditorEl);
      var result = buildRichPaginatedPages(richParas, meta.subj);
      var paginatedPages = result.pages;

      var logoImg = cachedLogoImg || await new Promise(function(res) {
        var im = new Image(); im.crossOrigin = "anonymous";
        im.onload = function() { res(im); }; im.onerror = function() { res(null); };
        im.src = "logo.png?v=3";
      });

      var pageJpegs = paginatedPages.map(function(pageRuns, idx) {
        return drawWatermarkedA4Canvas(
          pageRuns,
          idx === 0,
          idx === paginatedPages.length - 1,
          { letterNo: meta.letterNo, dispDate: meta.dispDate, subj: meta.subj, subjLines: result.subjLines, signName: meta.signName, signRole: meta.signRole, pageNum: idx + 1, totalPages: paginatedPages.length },
          logoImg,
          cachedSigImg
        );
      });

      var pdfBase64 = buildZeroDepA4PdfBase64(pageJpegs);
      var slug = meta.subj.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
      var pdfPath = "notices/" + slug + ".pdf";

      await publishToSite(pdfPath, pdfBase64, "Publish Black A4 Letterhead Notice PDF: " + meta.subj);
      await new Promise(function(r) { setTimeout(r, 1200); });

      var plainFirst = (liveEditorEl ? liveEditorEl.textContent : "").trim().slice(0, 180);
      noticesList.unshift({
        id: slug,
        badge: badge + " • PDF",
        date: meta.dispDate,
        title: meta.subj,
        summary: "Dated : " + meta.dispDate + " (" + meta.letterNo + ") — " + plainFirst + (plainFirst.length >= 180 ? "..." : ""),
        link: pdfPath,
        pdfUrl: pdfPath
      });
      await saveNoticesList("Add Letterhead Notice to Official Notices: " + meta.subj);

      status.className = "status-banner status-success";
      status.innerHTML = 'Black A4 Letterhead PDF (' + paginatedPages.length + ' page' + (paginatedPages.length > 1 ? 's' : '') + ') generated &amp; published live! <a href="' + pdfPath + '" target="_blank" style="text-decoration:underline;font-weight:800;">Open Published PDF &rarr;</a>';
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
