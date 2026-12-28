/* Full-Width Exact A4 Letterhead Studio — True Separated A4 Page Sheets */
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
  var lhForm = document.getElementById("letterheadPdfForm");
  var previewStack = document.getElementById("lhPreviewStack");
  var previewCol = previewStack.parentElement;

  if (studioGrid && lhForm && previewCol) {
    studioGrid.style.display = "flex";
    studioGrid.style.flexDirection = "column";
    studioGrid.style.gap = "18px";

    var formChildren = Array.from(lhForm.children);
    var rowMeta1 = formChildren[0];
    var rowMeta2 = formChildren[1];
    var topMetaBar = document.createElement("div");
    topMetaBar.style.cssText = "display:grid;grid-template-columns:repeat(4,1fr);gap:14px;background:#f8fafc;border:1.5px solid #cbd5e1;padding:14px;border-radius:6px;";
    if (rowMeta1 && rowMeta2) {
      Array.from(rowMeta1.children).forEach(function(el) { el.style.marginBottom = "0"; topMetaBar.appendChild(el); });
      Array.from(rowMeta2.children).forEach(function(el) { el.style.marginBottom = "0"; topMetaBar.appendChild(el); });
      rowMeta1.remove();
      rowMeta2.remove();
    }
    lhForm.insertBefore(topMetaBar, lhForm.firstChild);

    var pagesContainer = document.getElementById("lhPagesContainer");
    var addPageBtn = document.getElementById("addLhPageBtn");
    if (pagesContainer) {
      pagesContainer.innerHTML = "";
      pagesContainer.style.display = "none";
    }
    if (addPageBtn && addPageBtn.parentElement) addPageBtn.parentElement.style.display = "none";

    previewCol.style.width = "100%";
    lhForm.insertBefore(previewCol, topMetaBar.nextSibling);

    var remainingItems = Array.from(lhForm.children).filter(function(el) {
      return el !== topMetaBar && el !== previewCol && el !== pagesContainer && !(addPageBtn && el === addPageBtn.parentElement);
    });
    var bottomSignBar = document.createElement("div");
    bottomSignBar.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start;background:#f8fafc;border:1.5px solid #cbd5e1;padding:16px;border-radius:6px;";
    var leftSignMeta = document.createElement("div");
    var rightSignPad = document.createElement("div");
    remainingItems.forEach(function(el) {
      if (el.id === "publishLhPdfBtn" || el.id === "lhStatusBanner") return;
      if (el.querySelector("#sigPadCanvas")) {
        rightSignPad.appendChild(el);
      } else {
        leftSignMeta.appendChild(el);
      }
    });
    bottomSignBar.appendChild(leftSignMeta);
    bottomSignBar.appendChild(rightSignPad);
    var submitBtn = document.getElementById("publishLhPdfBtn");
    if (submitBtn) lhForm.insertBefore(bottomSignBar, submitBtn);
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

  previewStack.style.maxHeight = "none";
  previewStack.style.overflow = "visible";
  previewStack.style.padding = "22px";
  previewStack.style.background = "#d1d5db";
  previewStack.style.alignItems = "center";

  var toolbarDiv = document.createElement("div");
  toolbarDiv.style.cssText = "position:sticky;top:10px;z-index:20;display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#111111;color:#fff;padding:10px 16px;border-radius:6px;margin-bottom:12px;box-shadow:0 4px 14px rgba(0,0,0,0.35);border:1.5px solid #ffffff;";
  toolbarDiv.innerHTML =
    '<span style="font-size:0.78rem;font-weight:700;letter-spacing:0.5px;color:#d1d5db;">TEXT FORMAT:</span>' +
    '<button type="button" id="wysiwygBoldBtn" title="Bold (Ctrl+B)" style="background:#262626;color:#fff;border:1px solid #737373;padding:5px 14px;border-radius:4px;font-weight:800;font-size:0.9rem;cursor:pointer;">B</button>' +
    '<button type="button" id="wysiwygUnderBtn" title="Underline (Ctrl+U)" style="background:#262626;color:#fff;border:1px solid #737373;padding:5px 14px;border-radius:4px;text-decoration:underline;font-weight:700;font-size:0.9rem;cursor:pointer;">U</button>' +
    '<span style="font-size:0.78rem;color:#d1d5db;margin-left:8px;">Font Size:</span>' +
    '<select id="wysiwygFontSizeSel" style="background:#262626;color:#fff;border:1px solid #737373;padding:5px 10px;border-radius:4px;font-size:0.84rem;font-weight:600;cursor:pointer;">' +
      '<option value="22">Small (22px)</option>' +
      '<option value="25" selected>Normal (25px)</option>' +
      '<option value="28">Medium (28px)</option>' +
      '<option value="32">Large (32px)</option>' +
    '</select>' +
    '<span style="font-size:0.75rem;color:#9ca3af;margin-left:6px;">Each black sheet below is an exact A4 PDF page</span>' +
    '<span id="livePageCountPill" style="margin-left:auto;background:#ffffff;color:#000000;font-weight:800;font-size:0.76rem;padding:4px 12px;border-radius:20px;">1 Page</span>';
  previewStack.parentElement.insertBefore(toolbarDiv, previewStack);

  var activeFontSize = 25;
  var masterEditorHost = document.createElement("div");
  masterEditorHost.innerHTML = "<div>Type your official notice directly on Page 1 below...</div>";

  // Signature Pad
  var sigCanvas = document.getElementById("sigPadCanvas");
  var sigCtx = sigCanvas.getContext("2d");
  sigCtx.strokeStyle = "#ffffff";
  sigCtx.lineWidth = 5;
  sigCtx.lineCap = "round";
  sigCtx.lineJoin = "round";
  var drawing = false, hasDrawnSig = false, uploadedSigDataUrl = null, cachedSigImg = null, activeSigDataUrl = null;

  function updateCachedSigImg(url) {
    activeSigDataUrl = url;
    if (!url) { cachedSigImg = null; renderSeparatedA4Sheets(); return; }
    var im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = function() { cachedSigImg = im; renderSeparatedA4Sheets(); };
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

  function extractFormattedParagraphs(containerEl) {
    var paras = [], currentRuns = [];
    function flushPara() { paras.push(currentRuns); currentRuns = []; }
    function walk(node, bold, underline) {
      if (node.nodeType === 3) {
        var txt = node.nodeValue.replace(/\u00a0/g, " ");
        if (txt.length > 0) currentRuns.push({ text: txt, bold: bold, underline: underline });
        return;
      }
      if (node.nodeType !== 1) return;
      var tag = node.tagName.toUpperCase();
      if (tag === "BR") { flushPara(); return; }
      var isBold = bold || tag === "B" || tag === "STRONG" || (node.style && (node.style.fontWeight === "bold" || Number(node.style.fontWeight) >= 600));
      var isUnder = underline || tag === "U" || (node.style && node.style.textDecoration && node.style.textDecoration.indexOf("underline") !== -1);
      var isBlock = (tag === "DIV" || tag === "P" || tag === "LI");
      if (isBlock && currentRuns.length > 0) flushPara();
      for (var i = 0; i < node.childNodes.length; i++) walk(node.childNodes[i], isBold, isUnder);
      if (isBlock) flushPara();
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
      if (!runs || runs.length === 0) { pushLineRuns([]); return; }
      var tokens = [];
      runs.forEach(function(r) {
        var parts = r.text.split(/(\s+)/);
        parts.forEach(function(p) {
          if (p.length > 0) tokens.push({ text: p, bold: r.bold, underline: r.underline });
        });
      });

      var lineRuns = [], lineW = 0;
      tokens.forEach(function(tok) {
        var tokW = measureRunText(tok.text, tok.bold);
        if (tokW > maxTextW) {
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

  function getMetaValues() {
    var letterNo = document.getElementById("lhLetterNo").value.trim() || "LE/2026/001";
    var dParts = (lhDateEl.value || formatIsoDate(new Date())).split("-");
    var dispDate = formatDisplayDate(new Date(Number(dParts[0]), Number(dParts[1]) - 1, Number(dParts[2])));
    var subj = document.getElementById("lhSubjectVal").value.trim() || "OFFICIAL NOTICE";
    var signName = document.getElementById("lhSignName").value.trim() || "Ved Dixit";
    var signRole = document.getElementById("lhSignRole").value.trim() || "Founder & Managing Editor";
    return { letterNo: letterNo, dispDate: dispDate, subj: subj, signName: signName, signRole: signRole };
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function runsLineToHtml(lineRuns) {
    if (!lineRuns || lineRuns.length === 0) return "<br/>";
    return lineRuns.map(function(seg) {
      var t = escapeHtml(seg.text);
      if (seg.bold) t = "<b>" + t + "</b>";
      if (seg.underline) t = "<u>" + t + "</u>";
      return t;
    }).join("");
  }

  // Save/Restore Caret Character Offset across Separated A4 Page Sheets
  function getCaretCharacterOffset(pageEditors) {
    var sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    var range = sel.getRangeAt(0);
    var offset = 0;
    for (var i = 0; i < pageEditors.length; i++) {
      var ed = pageEditors[i];
      if (ed.contains(range.startContainer)) {
        var preRange = range.cloneRange();
        preRange.selectNodeContents(ed);
        preRange.setEnd(range.startContainer, range.startOffset);
        offset += preRange.toString().length;
        return offset;
      } else {
        offset += ed.textContent.length;
      }
    }
    return null;
  }

  function setCaretCharacterOffset(pageEditors, targetOffset) {
    if (targetOffset === null || targetOffset < 0) return;
    var remaining = targetOffset;
    for (var i = 0; i < pageEditors.length; i++) {
      var ed = pageEditors[i];
      var len = ed.textContent.length;
      if (remaining <= len || i === pageEditors.length - 1) {
        var walker = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT, null, false);
        var node, acc = 0;
        while ((node = walker.nextNode())) {
          var nLen = node.nodeValue.length;
          if (acc + nLen >= remaining) {
            var sel = window.getSelection();
            var r = document.createRange();
            r.setStart(node, Math.min(nLen, Math.max(0, remaining - acc)));
            r.collapse(true);
            sel.removeAllRanges();
            sel.addRange(r);
            return;
          }
          acc += nLen;
        }
        ed.focus();
        return;
      }
      remaining -= len;
    }
  }

  function syncMasterFromEditors() {
    var editors = Array.from(previewStack.querySelectorAll(".a4-page-editable"));
    if (editors.length === 0) return;
    var combined = document.createElement("div");
    editors.forEach(function(ed) {
      Array.from(ed.childNodes).forEach(function(ch) {
        combined.appendChild(ch.cloneNode(true));
      });
    });
    masterEditorHost.innerHTML = combined.innerHTML;
  }

  function renderSeparatedA4Sheets(preserveCaret) {
    var existingEditors = Array.from(previewStack.querySelectorAll(".a4-page-editable"));
    var savedOffset = preserveCaret ? getCaretCharacterOffset(existingEditors) : null;

    var meta = getMetaValues();
    var richParas = extractFormattedParagraphs(masterEditorHost);
    var res = buildRichPaginatedPages(richParas, meta.subj);
    var pages = res.pages;
    var totalPages = pages.length;

    var pill = document.getElementById("livePageCountPill");
    if (pill) {
      pill.textContent = totalPages + (totalPages === 1 ? " Page" : " Pages");
      pill.style.background = totalPages > 1 ? "#7a1c1c" : "#ffffff";
      pill.style.color = totalPages > 1 ? "#ffffff" : "#000000";
    }

    var scale = 0.661; // 820px width vs 1240px PDF width
    var previewFontPx = (activeFontSize * scale).toFixed(2);
    var previewLineH = (activeFontSize * 1.56 * scale).toFixed(2);
    var sheetHeightPx = Math.round(1754 * scale); // Exact 1160px A4 height

    previewStack.innerHTML = pages.map(function(pageLines, idx) {
      var isFirst = idx === 0;
      var isLast = idx === totalPages - 1;
      var pageBodyHtml = pageLines.map(function(lr) { return "<div>" + runsLineToHtml(lr) + "</div>"; }).join("");
      if (!pageBodyHtml) pageBodyHtml = "<div><br/></div>";

      var headerHtml = isFirst ? (
        '<div style="border-top:3px solid #ffffff;padding-top:16px;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:16px;border-bottom:2px solid #ffffff;">' +
            '<div style="display:flex;align-items:center;gap:16px;">' +
              '<img src="logo.png?v=3" alt="" style="width:74px;height:74px;border-radius:50%;border:2px solid #ffffff;background:#fff;flex-shrink:0;" />' +
              '<div>' +
                '<div style="font-family:Georgia,serif;font-weight:700;font-size:2.2rem;letter-spacing:1.5px;color:#fff;line-height:1.05;white-space:nowrap;">LAW ESSENCE</div>' +
                '<div style="font-size:0.95rem;color:#d1d5db;letter-spacing:0.3px;margin-top:4px;">Building a smarter legal generation</div>' +
              '</div>' +
            '</div>' +
            '<div style="background:#fff;padding:4px;border-radius:3px;line-height:0;flex-shrink:0;">' +
              '<img src="' + qrDataUrl + '" alt="QR" style="width:64px;height:64px;" />' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;font-size:0.86rem;padding:12px 0;border-bottom:1px solid #404040;line-height:1.6;">' +
            '<div style="font-weight:700;color:#fff;white-space:nowrap;">' +
              '<div>' + meta.letterNo + '</div>' +
              '<div>DATE- ' + meta.dispDate + '</div>' +
            '</div>' +
            '<div style="text-align:right;color:#e5e7eb;font-size:0.8rem;white-space:nowrap;">' +
              '<div>moderation.team.lawessence@gmail.com</div>' +
              '<div>Contact: +91-9410779900</div>' +
            '</div>' +
          '</div>' +
          '<div style="text-align:center;font-weight:700;text-decoration:underline;text-decoration-color:#ffffff;font-size:1.15rem;margin:22px 0 18px;text-transform:uppercase;color:#ffffff;letter-spacing:0.6px;line-height:1.38;">' + escapeHtml(meta.subj) + '</div>' +
        '</div>'
      ) : (
        '<div style="display:flex;justify-content:space-between;align-items:center;font-size:0.8rem;font-weight:700;color:#d1d5db;border-bottom:1.5px solid #ffffff;padding-bottom:8px;margin-bottom:20px;">' +
          '<span>LAW ESSENCE &bull; ' + escapeHtml(meta.letterNo) + '</span>' +
          '<span>Page ' + (idx + 1) + ' of ' + totalPages + '</span>' +
        '</div>'
      );

      var signHtml = isLast ? (
        '<div style="display:flex;flex-direction:column;align-items:flex-end;text-align:right;margin-top:22px;font-size:0.96rem;line-height:1.45;">' +
          (activeSigDataUrl ? '<img src="' + activeSigDataUrl + '" style="height:54px;width:auto;max-width:170px;object-fit:contain;margin-bottom:6px;" />' : '') +
          '<div style="font-weight:700;color:#fff;">' + escapeHtml(meta.signName) + '</div>' +
          '<div style="color:#d1d5db;font-size:0.88rem;">' + escapeHtml(meta.signRole) + '</div>' +
          '<div style="color:#ffffff;font-size:0.82rem;font-weight:700;">Law Essence</div>' +
        '</div>'
      ) : '';

      return '<div style="width:100%;max-width:820px;margin-bottom:22px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:0.74rem;font-weight:800;color:#111;margin-bottom:5px;letter-spacing:0.5px;">' +
          '<span>PAGE ' + (idx + 1) + ' OF ' + totalPages + ' (EXACT A4 SHEET)</span>' +
          '<span>' + (isLast ? 'END OF DOCUMENT' : 'CONTINUES ON PAGE ' + (idx + 2) + ' ↓') + '</span>' +
        '</div>' +
        '<div class="a4-real-sheet" style="width:100%;height:' + sheetHeightPx + 'px;background-color:#000000;background-image:url(' + wmTileUrl + ');background-repeat:repeat;background-size:14.28% 16px;color:#ffffff;padding:34px 54px;border-radius:3px;box-shadow:0 12px 32px rgba(0,0,0,0.45);display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
          '<div>' +
            headerHtml +
            '<div class="a4-page-editable" contenteditable="true" spellcheck="true" style="outline:none;font-family:Arial,sans-serif;font-size:' + previewFontPx + 'px;line-height:' + previewLineH + 'px;color:#ffffff;word-break:break-word;cursor:text;">' + pageBodyHtml + '</div>' +
            signHtml +
          '</div>' +
          '<div style="border-bottom:3px solid #ffffff;"></div>' +
        '</div>' +
      '</div>';
    }).join("");

    var newEditors = Array.from(previewStack.querySelectorAll(".a4-page-editable"));
    newEditors.forEach(function(ed) {
      ed.addEventListener("focus", function() {
        if (masterEditorHost.textContent.trim() === "Type your official notice directly on Page 1 below...") {
          masterEditorHost.innerHTML = "<div><br/></div>";
          renderSeparatedA4Sheets(false);
          var firstEd = previewStack.querySelector(".a4-page-editable");
          if (firstEd) firstEd.focus();
        }
      });

      ed.addEventListener("input", function() {
        syncMasterFromEditors();
        renderSeparatedA4Sheets(true);
      });

      ed.addEventListener("keydown", function(e) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
          e.preventDefault();
          document.execCommand("bold", false, null);
          syncMasterFromEditors();
          renderSeparatedA4Sheets(true);
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "u") {
          e.preventDefault();
          document.execCommand("underline", false, null);
          syncMasterFromEditors();
          renderSeparatedA4Sheets(true);
        }
      });
    });

    if (preserveCaret && savedOffset !== null) {
      setCaretCharacterOffset(newEditors, savedOffset);
    }
  }

  document.getElementById("wysiwygBoldBtn").addEventListener("mousedown", function(e) {
    e.preventDefault();
    document.execCommand("bold", false, null);
    syncMasterFromEditors();
    renderSeparatedA4Sheets(true);
  });

  document.getElementById("wysiwygUnderBtn").addEventListener("mousedown", function(e) {
    e.preventDefault();
    document.execCommand("underline", false, null);
    syncMasterFromEditors();
    renderSeparatedA4Sheets(true);
  });

  document.getElementById("wysiwygFontSizeSel").addEventListener("change", function() {
    activeFontSize = Number(this.value) || 25;
    renderSeparatedA4Sheets(false);
  });

  ["lhLetterNo", "lhDateVal", "lhBadgeVal", "lhSubjectVal", "lhSignName", "lhSignRole"].forEach(function(id) {
    document.getElementById(id).addEventListener("input", function() {
      renderSeparatedA4Sheets(false);
    });
  });

  renderSeparatedA4Sheets(false);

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
      ctx.fillText(meta.letterNo, padX, cursorY);

      ctx.textAlign = "right";
      ctx.fillStyle = "#e5e7eb";
      ctx.font = "19px Arial, sans-serif";
      ctx.fillText("moderation.team.lawessence@gmail.com", w - padX, cursorY);

      cursorY += 32;
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 21px Arial, sans-serif";
      ctx.fillText("DATE- " + meta.dispDate, padX, cursorY);

      ctx.textAlign = "right";
      ctx.fillStyle = "#e5e7eb";
      ctx.font = "19px Arial, sans-serif";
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
      ctx.fillText("LAW ESSENCE  •  " + meta.letterNo, padX, cursorY);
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

  async function handleGenerateAndPublish() {
    var btn = document.getElementById("publishLhPdfBtn"), status = document.getElementById("lhStatusBanner");
    var meta = getMetaValues();
    var plainText = masterEditorHost.textContent.trim();
    if (!plainText || plainText === "Type your official notice directly on Page 1 below...") {
      status.className = "status-banner status-error";
      status.textContent = "Please type your notice content on the black A4 letterhead before publishing.";
      status.style.display = "block";
      return;
    }

    btn.disabled = true; btn.textContent = "Building Black A4 PDF & Uploading...";
    status.style.display = "none";

    try {
      var badge = document.getElementById("lhBadgeVal").value.trim() || "Official Notice";
      var richParas = extractFormattedParagraphs(masterEditorHost);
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

      var plainFirst = plainText.slice(0, 180);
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
  }

  lhForm.setAttribute("novalidate", "novalidate");
  lhForm.addEventListener("submit", function(e) {
    e.preventDefault();
    handleGenerateAndPublish();
  });
})();
