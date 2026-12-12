/* ==========================================================================
   Neo Network — Smart SRS Studio
   Module: Dual-Mode Renderer (Interactive Dev Spec + Official FM-SA-01-01 A4)
   ========================================================================== */
(function () {
  'use strict';

  function getHeaderFooter(project) {
    var State = window.NeoSRS.State;
    var defaults = State.DEFAULT_HEADER_FOOTER || {};
    var src = (project && project.headerFooter) || {};
    return {
      companyTh: src.companyTh !== undefined ? src.companyTh : (defaults.companyTh || 'บริษัท นีโอเน็ตเวิร์ค จำกัด'),
      companyEn: src.companyEn !== undefined ? src.companyEn : (defaults.companyEn || 'NEO NETWORK'),
      companyEnCover: src.companyEnCover !== undefined ? src.companyEnCover : (defaults.companyEnCover || 'Neo network Co.,Ltd'),
      headerSubtitle: src.headerSubtitle !== undefined ? src.headerSubtitle : (defaults.headerSubtitle || 'Software Requirement Specification'),
      confidentiality: src.confidentiality !== undefined ? src.confidentiality : (project.confidentiality || 'Internal Use Only'),
      footerText: src.footerText !== undefined ? src.footerText : (defaults.footerText || ''),
      showHeader: src.showHeader !== undefined ? Boolean(src.showHeader) : true,
      showFooter: src.showFooter !== undefined ? Boolean(src.showFooter) : true,
      showPageNumber: src.showPageNumber !== undefined ? Boolean(src.showPageNumber) : true,
      showReqIdInHeader: src.showReqIdInHeader !== undefined ? Boolean(src.showReqIdInHeader) : true,
      customLogoDataUrl: src.customLogoDataUrl || ''
    };
  }

  function renderNeoLogoSvg(hf) {
    var esc = window.NeoSRS.State.escapeHtml;
    var logoSrc = hf.customLogoDataUrl || window.NeoSRS._defaultLogoDataUrl || '';
    var logoImg = logoSrc
      ? '<img src="' + esc(logoSrc) + '" alt="NeoNetwork" style="max-height:40px;max-width:110px;object-fit:contain;display:block;">'
      : (
          '<svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">' +
            '<defs>' +
              '<radialGradient id="neoSphere" cx="35%" cy="30%" r="70%">' +
                '<stop offset="0%" stop-color="#3b82f6"/>' +
                '<stop offset="55%" stop-color="#1d4ed8"/>' +
                '<stop offset="100%" stop-color="#0f2d5c"/>' +
              '</radialGradient>' +
            '</defs>' +
            '<circle cx="20" cy="20" r="18" fill="url(#neoSphere)"/>' +
            '<text x="20" y="27" text-anchor="middle" fill="#ffffff" font-family="Georgia, serif" font-weight="bold" font-style="italic" font-size="23">n</text>' +
          '</svg>'
        );

    return (
      '<div class="fm-logo-block">' +
        logoImg +
        '<div style="line-height:1.15;">' +
          '<div style="font-weight:800;font-size:12.5px;color:#0f172a;letter-spacing:0.03em;">' + esc(hf.companyEn) + '</div>' +
          '<div style="font-size:9px;color:#475569;">' + esc(hf.companyTh) + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderFmHeader(project) {
    var esc = window.NeoSRS.State.escapeHtml;
    var hf = getHeaderFooter(project);
    if (!hf.showHeader) return '<div style="height:8px;"></div>';

    return (
      '<header class="fm-header">' +
        '<div class="fm-header-left">' +
          renderNeoLogoSvg(hf) +
          '<div class="fm-doc-sub">' + esc(hf.headerSubtitle) + '</div>' +
        '</div>' +
        '<div class="fm-header-right">' +
          '<div>เลขที่เอกสาร : ' + esc(project.docNo || 'FM-SA-01-01 (REV.00)') + '</div>' +
          (hf.showReqIdInHeader ? '<div>รหัสงานอ้างอิง : ' + esc(project.reqId || '-') + '</div>' : '') +
          (hf.confidentiality ? '<div>ระดับชั้นความลับ : ' + esc(hf.confidentiality) + '</div>' : '') +
        '</div>' +
      '</header>'
    );
  }

  function renderFmFooter(project, pageNum, totalPages) {
    var esc = window.NeoSRS.State.escapeHtml;
    var hf = getHeaderFooter(project);
    if (!hf.showFooter) return '<div style="height:8px;"></div>';

    return (
      '<footer class="fm-footer">' +
        '<div>' + esc(hf.footerText) + '</div>' +
        (hf.showPageNumber ? '<div style="white-space:nowrap;font-weight:600;">หน้า ' + pageNum + ' / ' + totalPages + '</div>' : '') +
      '</footer>'
    );
  }

  function getEffectiveSummary(project) {
    var State = window.NeoSRS.State;
    if (project.autoSyncSummary) {
      var autoText = State.buildAutoSummary(project);
      if (autoText) return autoText;
    }
    return (project.summary || '').trim() || 'ระบุรายละเอียดการปรับปรุงระบบตามจุดที่ชี้บนหน้าจอ';
  }

  function getSelectedIsoItems(project) {
    var State = window.NeoSRS.State;
    var selected = project.selectedIsoIds || [];
    return State.ISO_SECURITY_PRESETS.filter(function (item) {
      return selected.indexOf(item.id) !== -1;
    });
  }

  /* ========================================================================
     1. Interactive Programmer Spec HTML (Pixel-Perfect Dev Handoff)
     ======================================================================== */
  function renderDevSpecHtml(project) {
    var State = window.NeoSRS.State;
    var Annotator = window.NeoSRS.Annotator;
    var Icons = window.NeoSRS.Icons;
    var esc = State.escapeHtml;
    var ic = function (name, sz) { return Icons ? Icons.icon(name, sz || 14) : ''; };
    var summary = getEffectiveSummary(project);
    var isoItems = getSelectedIsoItems(project);
    var screens = project.screens || [];

    var totalPins = 0;
    screens.forEach(function (s) { totalPins += (s.pins || []).length; });

    var html = '<div class="dev-spec-container">';

    // Top Overview Card
    html +=
      '<section class="dev-hero-card">' +
        '<div class="dev-meta-top">' +
          '<div class="dev-doc-pills">' +
            '<span class="pill-mono">' + esc(project.reqId || 'SRS-01') + '</span>' +
            '<span class="pill-outline">' + esc(project.docNo) + '</span>' +
            '<span class="pill-outline">เวอร์ชัน ' + esc(project.version || '1.0') + '</span>' +
            '<span class="pill-outline">สถานะ: ' + esc(project.status || 'พร้อมส่งโปรแกรมเมอร์') + '</span>' +
          '</div>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-action="copy-commit-title">' +
            ic('copy', 14) + ' คัดลอกหัวข้องาน (Git / Ticket)' +
          '</button>' +
        '</div>' +
        '<h1 class="dev-title">' + esc(project.screenPath || project.moduleName || 'ไม่ระบุหน้าจอ') + '</h1>' +
        '<p class="dev-summary">' + esc(summary) + '</p>' +
        '<div style="margin-top:12px;font-size:12.5px;color:#64748b;display:flex;gap:18px;flex-wrap:wrap;">' +
          '<span><strong>โมดูลหลัก:</strong> ' + esc(project.moduleName) + '</span>' +
          '<span><strong>ผู้จัดทำ (SA):</strong> ' + esc(project.author) + '</span>' +
          '<span><strong>วันที่:</strong> ' + esc(project.docDate) + '</span>' +
          '<span><strong>จุดแก้ไขทั้งหมด:</strong> ' + totalPins + ' รายการ (' + screens.length + ' หน้าจอ)</span>' +
        '</div>' +
      '</section>';

    if (screens.length === 0) {
      html +=
        '<section class="dev-hero-card" style="text-align:center;padding:42px 20px;border-top-color:#94a3b8;">' +
          '<div style="font-size:16px;font-weight:700;color:#0f2d5c;margin-bottom:6px;">ยังไม่มีภาพหน้าจอประกอบ SRS</div>' +
          '<div style="color:#64748b;font-size:13.5px;">แคปหน้าจอโปรแกรมแล้วกด <span class="kbd">Ctrl + V</span> เพื่อวางภาพความละเอียด 100% ได้ทันที</div>' +
        '</section>';
    }

    // Each Screen Block
    screens.forEach(function (scr, sIdx) {
      var clausePrefix = '1.' + (sIdx + 1);
      var title = scr.subScreenTitle || project.screenPath || ('หัวข้อที่ ' + (sIdx + 1));
      var hasImage = Boolean(scr.imageDataUrl);
      var resText = hasImage
        ? ((scr.imageWidth && scr.imageHeight) ? (scr.imageWidth + ' × ' + scr.imageHeight + ' px • Lossless PNG') : 'Lossless Original')
        : 'ข้อกำหนดข้อความ';

      html +=
        '<section class="dev-screen-block">' +
          '<div class="dev-screen-header">' +
            '<h2 class="dev-screen-title">' + esc(clausePrefix + ' ' + title) + '</h2>' +
            '<div style="display:flex;align-items:center;gap:8px;">' +
              '<span class="screen-res-tag">' + esc(resText) + '</span>' +
              (hasImage
                ? '<button type="button" class="btn btn-secondary btn-sm" data-zoom-screen="' + esc(scr.id) + '">' +
                    ic('zoomIn', 14) + ' เปิดซูมภาพเต็ม 100%–500%' +
                  '</button>'
                : '') +
            '</div>' +
          '</div>';

      if (scr.imageDataUrl) {
        html +=
          '<div class="dev-figure-wrap" data-zoom-screen="' + esc(scr.id) + '" role="button" tabindex="0" aria-label="คลิกเพื่อซูมดูภาพความละเอียดสูง">' +
            '<img src="' + esc(scr.imageDataUrl) + '" alt="' + esc(title) + '">' +
            Annotator.renderScreenOverlayHtml(scr, clausePrefix, true, false) +
            '<div class="zoom-hint-pill">' + ic('zoomIn', 14) + ' คลิกที่รูปเพื่อซูมระดับพิกเซล (Pan &amp; Zoom + ซ่อนกรอบหมุดได้)</div>' +
          '</div>';
      }

      // Tasks under this screen
      html += '<div class="dev-tasks-grid">';
      if (!scr.pins || scr.pins.length === 0) {
        html += '<div style="color:#64748b;font-size:13px;">คลิกหรือลากเมาส์ตีกรอบบนรูปฝั่งซ้ายเพื่อปักหมุดจุดที่ต้องการแก้ไข</div>';
      } else {
        scr.pins.forEach(function (pin, pIdx) {
          var pinCode = clausePrefix + '.' + (pIdx + 1);
          var kindMeta = State.PIN_KINDS[pin.kind] || State.PIN_KINDS.fix;
          html +=
            '<div class="dev-task-row">' +
              '<div class="dev-task-info">' +
                '<div class="dev-task-head">' +
                  '<label style="display:inline-flex;align-items:center;gap:7px;cursor:pointer;font-weight:700;color:#0f172a;">' +
                    '<input type="checkbox" class="dev-check-item" data-check-id="' + esc(pin.id) + '"> ' +
                    '<span class="pin-num-pill" style="background:' + (pin.kind === 'add' ? '#059669' : (pin.kind === 'change' ? '#d97706' : '#dc2626')) + ';">' + esc(pinCode) + '</span>' +
                  '</label>' +
                  '<span class="action-tag" data-kind="' + esc(pin.kind || 'fix') + '">' + esc(kindMeta.shortLabel) + '</span>' +
                  '<strong style="font-size:14px;color:#0f2d5c;">' + esc(pin.menuName || title) + '</strong>' +
                '</div>' +
                '<div style="font-size:14px;color:#0f172a;font-weight:600;margin-top:2px;">' +
                  esc(pin.shortTitle || '') +
                '</div>' +
                '<div style="font-size:13.5px;color:#334155;white-space:pre-line;">' +
                  esc(pin.detail || 'ไม่ได้ระบุรายละเอียดเพิ่มเติม') +
                '</div>' +
                (pin.conditionNote
                  ? '<div style="font-size:12.5px;color:#475569;background:#ffffff;border:1px solid #e2e8f0;padding:6px 10px;border-radius:4px;margin-top:4px;">' +
                      '<strong>เงื่อนไข / หมายเหตุ:</strong> ' + esc(pin.conditionNote) +
                    '</div>'
                  : '') +
              '</div>' +
              '<div class="dev-crops-pair">' +
                (pin._cropDataUrl
                  ? '<div class="crop-box" data-zoom-raw="' + esc(pin._cropDataUrl) + '" data-zoom-cap="' + esc('ภาพขยายจุด ' + pinCode + ' — ' + (pin.menuName || '')) + '">' +
                      '<div class="crop-box-caption"><span class="crop-box-cap-left">' + ic('zoomIn', 13) + ' ภาพขยายจุด ' + esc(pinCode) + '</span><span>100%</span></div>' +
                      '<img src="' + esc(pin._cropDataUrl) + '" alt="ภาพขยาย ' + esc(pinCode) + '">' +
                    '</div>'
                  : '') +
                (pin.refImageDataUrl
                  ? '<div class="crop-box" data-zoom-raw="' + esc(pin.refImageDataUrl) + '" data-zoom-cap="' + esc('ภาพต้นแบบอ้างอิงสำหรับ ' + pinCode) + '">' +
                      '<div class="crop-box-caption"><span class="crop-box-cap-left">' + ic('pin', 13) + ' หน้าจอต้นแบบอ้างอิง</span><span>คลิกซูม</span></div>' +
                      '<img src="' + esc(pin.refImageDataUrl) + '" alt="ต้นแบบ ' + esc(pinCode) + '">' +
                    '</div>'
                  : '') +
              '</div>' +
            '</div>';
        });
      }
      html += '</div></section>';
    });

    // Technical & ISO 27001 IP-MS-15 Checklist Card
    if (isoItems.length > 0 || (project.customTechNote || '').trim()) {
      html +=
        '<section class="dev-screen-block">' +
          '<div class="dev-screen-header">' +
            '<h2 class="dev-screen-title">ข้อกำหนดด้านความมั่นคงปลอดภัยและเทคนิค (Secure SDLC: IP-MS-15)</h2>' +
            '<span class="pill-outline">ISO/IEC 27001:2022</span>' +
          '</div>' +
          '<div style="padding:16px 20px;display:flex;flex-direction:column;gap:8px;">';

      isoItems.forEach(function (iso) {
        html +=
          '<label style="display:flex;align-items:flex-start;gap:10px;font-size:13.5px;color:#1e293b;cursor:pointer;">' +
            '<input type="checkbox" class="dev-check-item" style="margin-top:3px;">' +
            '<span><strong>' + esc(iso.clause) + ':</strong> ' + esc(iso.detail) + '</span>' +
          '</label>';
      });

      if ((project.customTechNote || '').trim()) {
        html +=
          '<div style="margin-top:6px;padding:8px 12px;background:#f8fafc;border-left:3px solid #1d5bbf;font-size:13px;color:#334155;">' +
            '<strong>หมายเหตุทางเทคนิคเพิ่มเติม:</strong> ' + esc(project.customTechNote) +
          '</div>';
      }

      html += '</div></section>';
    }

    html += '</div>';
    return html;
  }

  /* ========================================================================
     2. Official Neo Network FM-SA-01-01 (REV.00) Paginated A4 Sheets
     ======================================================================== */
  function renderOfficialA4Html(project) {
    var State = window.NeoSRS.State;
    var Annotator = window.NeoSRS.Annotator;
    var esc = State.escapeHtml;
    var summary = getEffectiveSummary(project);
    var isoItems = getSelectedIsoItems(project);
    var screens = project.screens || [];

    // Calculate total pages: Page 1 (Cover) + Page 2 (Spec Table) + 1 Page per Screen
    var pageBodies = [];

    // --- PAGE 1: Official Cover Page ---
    var hfCover = getHeaderFooter(project);
    pageBodies.push(
      '<div class="fm-body">' +
        '<div class="fm-cover-center">' +
          '<div>' +
            '<h1 class="fm-company-th">' + esc(hfCover.companyTh) + '</h1>' +
            '<p class="fm-company-en">' + esc(hfCover.companyEnCover) + '</p>' +
          '</div>' +
          '<div class="fm-main-heading">' + esc(hfCover.headerSubtitle) + '</div>' +
          '<div>' +
            '<div class="fm-module-heading">' + esc(project.screenPath || project.moduleName) + '</div>' +
            '<div class="fm-cover-summary">' + esc(summary) + '</div>' +
            '<div style="font-size:15px;">เวอร์ชัน : [' + esc(project.version || '1.0') + ']</div>' +
          '</div>' +
          '<div class="fm-cover-meta">' +
            '<div>จัดทำโดย : ' + esc(project.author || '-') + '</div>' +
            '<div>วันที่จัดทำเอกสาร : ' + esc(project.docDate || '-') + '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );

    // --- PAGE 2: รายละเอียดข้อกำหนด + ตารางตำแหน่งบนหน้าจอ + IP-MS-15 ---
    var tableRowsHtml = '';
    var rowCounter = 0;
    screens.forEach(function (scr, sIdx) {
      var clausePrefix = '1.' + (sIdx + 1);
      (scr.pins || []).forEach(function (pin, pIdx) {
        rowCounter += 1;
        var pinCode = clausePrefix + '.' + (pIdx + 1);
        var kindMeta = State.PIN_KINDS[pin.kind] || State.PIN_KINDS.fix;
        tableRowsHtml +=
          '<tr>' +
            '<td style="text-align:center;width:32px;">' + rowCounter + '</td>' +
            '<td style="width:18%;">' + esc(project.moduleName) + '</td>' +
            '<td style="width:24%;">' + esc(pinCode + ' ' + (scr.subScreenTitle || project.screenPath)) + '</td>' +
            '<td style="width:22%;">' + esc(pin.menuName || '-') + '</td>' +
            '<td>' +
              '<strong>[' + esc(kindMeta.shortLabel) + ']</strong> ' + esc(pin.shortTitle || pin.detail) +
              (pin.conditionNote ? '<br><span style="color:#4b5563;font-size:12.5px;">หมายเหตุ: ' + esc(pin.conditionNote) + '</span>' : '') +
            '</td>' +
          '</tr>';
      });
    });

    if (!tableRowsHtml) {
      tableRowsHtml =
        '<tr><td style="text-align:center;">1</td><td>' + esc(project.moduleName) + '</td>' +
        '<td>' + esc(project.screenPath) + '</td><td>-</td><td>' + esc(summary) + '</td></tr>';
    }

    var isoBoxHtml = '';
    if (isoItems.length > 0 || (project.customTechNote || '').trim()) {
      isoBoxHtml +=
        '<div class="fm-sec-box">' +
          '<div class="fm-clause-label">4. ข้อกำหนดด้านความมั่นคงปลอดภัยและเทคนิค (ตามระเบียบ Secure SDLC : IP-MS-15)</div>' +
          '<ul>';
      isoItems.forEach(function (iso) {
        isoBoxHtml += '<li><strong>' + esc(iso.label) + ':</strong> ' + esc(iso.detail) + '</li>';
      });
      if ((project.customTechNote || '').trim()) {
        isoBoxHtml += '<li><strong>หมายเหตุเพิ่มเติม:</strong> ' + esc(project.customTechNote) + '</li>';
      }
      isoBoxHtml += '</ul></div>';
    }

    pageBodies.push(
      '<div class="fm-body">' +
        '<h2 class="fm-section-h1">รายละเอียดข้อกำหนด</h2>' +
        '<div class="fm-clause">' +
          '<span class="fm-clause-label">1. วัตถุประสงค์</span> &nbsp;' +
          esc((project.screenPath || project.moduleName) + ' – ' + summary) +
          '<div class="fm-subclause">' +
            '<div class="fm-clause-label">1.1. สิ่งที่ต้องการ</div>' +
            '<div style="padding-left:16px;margin-top:4px;">' +
              screens.map(function (scr, sIdx) {
                var c = '1.' + (sIdx + 1);
                var subSum = (scr.pins || []).map(function (p) { return p.shortTitle || p.detail; }).join(', ') || summary;
                return '<div style="margin-bottom:4px;">' + esc(c + ' ' + (scr.subScreenTitle || project.screenPath) + ' – ' + subSum) + '</div>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="fm-clause">' +
          '<span class="fm-clause-label">2. ขอบเขต</span> &nbsp;' + esc(summary) +
        '</div>' +
        '<div class="fm-clause">' +
          '<div class="fm-clause-label">3. ตำแหน่งบนหน้าจอ</div>' +
          '<table class="fm-table">' +
            '<thead>' +
              '<tr>' +
                '<th style="width:32px;text-align:center;">#</th>' +
                '<th>หน้าจอ</th>' +
                '<th>วางตรงไหน</th>' +
                '<th>ชื่อปุ่ม / เมนู</th>' +
                '<th>เงื่อนไขที่กดไม่ได้ + หมายเหตุ</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>' + tableRowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
        isoBoxHtml +
      '</div>'
    );

    // --- PAGE 3+: Visual Spec Pages (Full Lossless Context + 100% Auto-Zoom Crops) ---
    screens.forEach(function (scr, sIdx) {
      var clausePrefix = '1.' + (sIdx + 1);
      var screenHeading = clausePrefix + ' ' + (scr.subScreenTitle || project.screenPath);

      var zoomCardsHtml = '';
      (scr.pins || []).forEach(function (pin, pIdx) {
        var pinCode = clausePrefix + '.' + (pIdx + 1);
        var kindMeta = State.PIN_KINDS[pin.kind] || State.PIN_KINDS.fix;
        var hasRef = Boolean(pin.refImageDataUrl);

        zoomCardsHtml +=
          '<div class="fm-zoom-card' + (hasRef ? ' with-ref' : '') + '">' +
            '<div class="fm-zoom-desc">' +
              '<div style="font-weight:700;color:#0f2d5c;margin-bottom:3px;">' +
                esc(pinCode + ' [' + kindMeta.shortLabel + '] ' + (pin.menuName || '')) +
              '</div>' +
              '<div>' + esc(pin.detail || pin.shortTitle || '-') + '</div>' +
              (pin.conditionNote
                ? '<div style="color:#4b5563;font-size:12.5px;margin-top:3px;"><strong>เงื่อนไข:</strong> ' + esc(pin.conditionNote) + '</div>'
                : '') +
            '</div>' +
            (pin._cropDataUrl
              ? '<div class="fm-zoom-thumb-wrap">' +
                  '<div class="fm-zoom-thumb-cap">ภาพขยายจุด ' + esc(pinCode) + ' (100%)</div>' +
                  '<img src="' + esc(pin._cropDataUrl) + '" alt="ภาพขยาย ' + esc(pinCode) + '">' +
                '</div>'
              : '<div></div>') +
            (hasRef
              ? '<div class="fm-zoom-thumb-wrap">' +
                  '<div class="fm-zoom-thumb-cap">ภาพหน้าจอต้นแบบอ้างอิง</div>' +
                  '<img src="' + esc(pin.refImageDataUrl) + '" alt="ต้นแบบ ' + esc(pinCode) + '">' +
                '</div>'
              : '') +
          '</div>';
      });

      pageBodies.push(
        '<div class="fm-body">' +
          '<div class="fm-visual-block">' +
            '<h3 class="fm-visual-title">' + esc(screenHeading) + '</h3>' +
            (scr.imageDataUrl
              ? '<div class="fm-full-shot">' +
                  '<img src="' + esc(scr.imageDataUrl) + '" alt="' + esc(screenHeading) + '">' +
                  Annotator.renderScreenOverlayHtml(scr, clausePrefix, true, false) +
                '</div>'
              : '') +
            '<div class="fm-zoom-grid">' + zoomCardsHtml + '</div>' +
          '</div>' +
        '</div>'
      );
    });

    var totalPages = pageBodies.length;
    var stackHtml = '<div class="a4-stack">';
    pageBodies.forEach(function (bodyHtml, idx) {
      stackHtml +=
        '<article class="a4-page">' +
          renderFmHeader(project) +
          bodyHtml +
          renderFmFooter(project, idx + 1, totalPages) +
        '</article>';
    });
    stackHtml += '</div>';

    return stackHtml;
  }

  window.NeoSRS = window.NeoSRS || {};
  window.NeoSRS.Renderer = {
    getEffectiveSummary: getEffectiveSummary,
    renderDevSpecHtml: renderDevSpecHtml,
    renderOfficialA4Html: renderOfficialA4Html
  };
})();
