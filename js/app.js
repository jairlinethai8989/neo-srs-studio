/* ==========================================================================
   Neo Network — Smart SRS Studio
   Module: Main Studio Controller (Single-Input Sync, Ctrl+V Paste & Live Preview)
   ========================================================================== */
(function () {
  'use strict';

  var State = window.NeoSRS.State;
  var Demo = window.NeoSRS.Demo;
  var Annotator = window.NeoSRS.Annotator;
  var Renderer = window.NeoSRS.Renderer;
  var Exporter = window.NeoSRS.Exporter;

  var app = {
    project: null,
    previewMode: 'dev', // 'dev' | 'a4'
    activeScreenId: null,
    activePinKind: 'fix',
    activeToolMode: 'box', // 'box' | 'rect' | 'arrow' | 'callout' | 'blur'
    activeArrowHead: 'single', // 'single' | 'double' | 'none'
    activeArrowLine: 'solid',  // 'solid' | 'dashed' | 'dotted'
    activeRectFill: 'outline', // 'outline' | 'tinted' | 'solid'
    selectedAnnoId: null,
    activeStampText: 'ลบปุ่มนี้',
    collapsedScreens: {},
    saveTimer: null
  };

  function thaiDateToIso(thaiStr) {
    var m = String(thaiStr || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return '';
    var d = m[1].padStart(2, '0');
    var mo = m[2].padStart(2, '0');
    var y = parseInt(m[3], 10);
    if (y > 2400) y -= 543;
    return y + '-' + mo + '-' + d;
  }

  function isoDateToThai(isoStr) {
    var m = String(isoStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return '';
    var y = parseInt(m[1], 10) + 543;
    return m[3] + '/' + m[2] + '/' + y;
  }

  function showToast(message, isError) {
    var box = document.getElementById('toast-box');
    if (!box) return;
    box.textContent = message;
    box.classList.toggle('error', Boolean(isError));
    box.classList.add('show');
    clearTimeout(box._timer);
    box._timer = setTimeout(function () {
      box.classList.remove('show');
    }, 2800);
  }

  function scheduleAutoSave() {
    var statusEl = document.getElementById('save-status-text');
    if (statusEl) statusEl.textContent = 'กำลังบันทึก...';
    clearTimeout(app.saveTimer);
    app.saveTimer = setTimeout(function () {
      State.saveDraftToDb(app.project).then(function () {
        if (statusEl) statusEl.textContent = 'บันทึกอัตโนมัติในเครื่องแล้ว';
      });
    }, 350);
  }

  /* Refresh only the right-hand preview pane (fast keystroke updates without losing input focus!) */
  function refreshPreviewOnly() {
    var p = app.project;
    if (!p) return;

    if (p.autoSyncSummary) {
      var computed = State.buildAutoSummary(p);
      if (computed) {
        p.summary = computed;
        var sumInput = document.getElementById('inp-summary');
        if (sumInput && document.activeElement !== sumInput) {
          sumInput.value = computed;
        }
      }
    }

    Annotator.ensureScreenCrops(p).then(function () {
      var devHost = document.getElementById('preview-dev-host');
      var a4Host = document.getElementById('preview-a4-host');
      if (!devHost || !a4Host) return;

      devHost.innerHTML = Renderer.renderDevSpecHtml(p);
      a4Host.innerHTML = Renderer.renderOfficialA4Html(p);

      devHost.style.display = app.previewMode === 'dev' ? 'block' : 'none';
      a4Host.style.display = app.previewMode === 'a4' ? 'block' : 'none';
    });

    scheduleAutoSave();
  }

  /* Populate static top metadata inputs + ISO chips + Screen Editor Cards */
  function renderFullEditor() {
    var p = app.project;
    if (!p) return;

    document.getElementById('inp-req-id').value = p.reqId || '';
    document.getElementById('inp-doc-no').value = p.docNo || '';
    document.getElementById('inp-module').value = p.moduleName || '';
    document.getElementById('inp-screen-path').value = p.screenPath || '';
    document.getElementById('inp-version').value = p.version || '1.0';
    document.getElementById('inp-author').value = p.author || '';
    document.getElementById('inp-doc-date').value = p.docDate || '';
    var datePickerEl = document.getElementById('inp-doc-date-picker');
    if (datePickerEl) {
      datePickerEl.value = thaiDateToIso(p.docDate || '');
    }
    document.getElementById('inp-status').value = p.status || 'พร้อมส่งโปรแกรมเมอร์';
    document.getElementById('inp-auto-summary').checked = Boolean(p.autoSyncSummary);
    document.getElementById('inp-summary').value = Renderer.getEffectiveSummary(p);
    document.getElementById('inp-tech-note').value = p.customTechNote || '';

    renderIsoChips();
    renderScreenCards();
    refreshPreviewOnly();
  }

  function renderIsoChips() {
    var host = document.getElementById('iso-chips-host');
    if (!host) return;
    var Icons = window.NeoSRS.Icons;
    var esc = State.escapeHtml;
    var selected = app.project.selectedIsoIds || [];

    host.innerHTML = State.ISO_SECURITY_PRESETS.map(function (item) {
      var isSel = selected.indexOf(item.id) !== -1;
      var mark = Icons
        ? Icons.icon(isSel ? 'check' : 'plus', 13)
        : (isSel ? '✓' : '+');
      return (
        '<button type="button" class="iso-chip' + (isSel ? ' selected' : '') + '" ' +
        'data-iso-id="' + esc(item.id) + '" title="' + esc(item.detail) + '">' +
        mark +
        '<span>' + esc(item.label) + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderScreenCards() {
    var host = document.getElementById('screens-editor-host');
    if (!host) return;
    var Icons = window.NeoSRS.Icons;
    var esc = State.escapeHtml;
    var screens = app.project.screens || [];

    if (!app.activeScreenId && screens.length > 0) {
      app.activeScreenId = screens[0].id;
    }

    if (screens.length === 0) {
      host.innerHTML =
        '<div style="text-align:center;padding:18px;color:#64748b;font-size:12.5px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">' +
          'ยังไม่มีหัวข้อในรายการ — กดปุ่ม <strong>+ เพิ่มหัวข้อ</strong> ด้านบน หรือกด <span class="kbd">Ctrl + V</span> เพื่อวางรูปหน้าจอ' +
        '</div>';
      return;
    }

    host.innerHTML = screens.map(function (scr, sIdx) {
      var clausePrefix = '1.' + (sIdx + 1);
      var isActive = scr.id === app.activeScreenId;
      var hasImage = Boolean(scr.imageDataUrl);
      var resTag = hasImage
        ? ((scr.imageWidth && scr.imageHeight) ? (scr.imageWidth + '×' + scr.imageHeight + ' px') : 'Lossless')
        : 'ข้อความ (ไม่มีรูป)';

      var pinsEditorHtml = (scr.pins || []).map(function (pin, pIdx) {
        var pinCode = clausePrefix + '.' + (pIdx + 1);
        return (
          '<div class="pin-item-editor" data-kind="' + esc(pin.kind || 'fix') + '">' +
            '<div class="pin-item-top">' +
              '<div style="display:flex;align-items:center;gap:6px;">' +
                '<span class="pin-num-pill">' + esc(pinCode) + '</span>' +
                '<select data-pin-field="kind" data-scr-id="' + esc(scr.id) + '" data-pin-id="' + esc(pin.id) + '" style="width:auto;padding:3px 8px;font-size:12px;">' +
                  '<option value="fix"' + (pin.kind === 'fix' ? ' selected' : '') + '>แก้ไข / ลบออก</option>' +
                  '<option value="add"' + (pin.kind === 'add' ? ' selected' : '') + '>เพิ่มปุ่ม / ฟีเจอร์ใหม่</option>' +
                  '<option value="change"' + (pin.kind === 'change' ? ' selected' : '') + '>ปรับเงื่อนไข</option>' +
                '</select>' +
              '</div>' +
              '<button type="button" class="btn btn-danger-ghost btn-sm" data-del-pin="' + esc(pin.id) + '" data-scr-id="' + esc(scr.id) + '">ลบหมุด</button>' +
            '</div>' +
            '<div class="field-grid-2">' +
              '<div class="field">' +
                '<label>ชื่อปุ่ม / ตำแหน่งเมนู</label>' +
                '<input type="text" data-pin-field="menuName" data-scr-id="' + esc(scr.id) + '" data-pin-id="' + esc(pin.id) + '" value="' + esc(pin.menuName || '') + '" placeholder="เช่น ปุ่ม Logout มุมขวาบน">' +
              '</div>' +
              '<div class="field">' +
                '<label>สรุปสั้น (ใช้ออกหน้าปก/ตารางอัตโนมัติ)</label>' +
                '<input type="text" data-pin-field="shortTitle" data-scr-id="' + esc(scr.id) + '" data-pin-id="' + esc(pin.id) + '" value="' + esc(pin.shortTitle || '') + '" placeholder="เช่น แก้ไขปุ่ม Logout ทับซ้อน">' +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<label>รายละเอียดคำสั่งสำหรับโปรแกรมเมอร์</label>' +
              '<textarea data-pin-field="detail" data-scr-id="' + esc(scr.id) + '" data-pin-id="' + esc(pin.id) + '" placeholder="อธิบายสิ่งที่ต้องการให้เพิ่ม แก้ไข หรือเอาออก...">' + esc(pin.detail || '') + '</textarea>' +
            '</div>' +
            '<div class="field">' +
              '<label>เงื่อนไขเพิ่มเติม / หมายเหตุ</label>' +
              '<input type="text" data-pin-field="conditionNote" data-scr-id="' + esc(scr.id) + '" data-pin-id="' + esc(pin.id) + '" value="' + esc(pin.conditionNote || '') + '" placeholder="เช่น รองรับไฟล์ .png/.jpg ไม่เกิน 2 MB">' +
            '</div>' +
            '<div class="ref-attach-row">' +
              '<div style="display:flex;align-items:center;gap:8px;">' +
                '<label class="btn btn-secondary btn-sm" style="cursor:pointer;">' +
                  (window.NeoSRS.Icons ? window.NeoSRS.Icons.icon('image', 13) + ' ' : '') +
                  'แนบรูปหน้าจอต้นแบบเปรียบเทียบ' +
                  '<input type="file" accept="image/png,image/jpeg,image/webp" data-ref-upload="' + esc(pin.id) + '" data-scr-id="' + esc(scr.id) + '" style="display:none;">' +
                '</label>' +
                (pin.refImageDataUrl
                  ? '<button type="button" class="btn btn-danger-ghost btn-sm" data-clear-ref="' + esc(pin.id) + '" data-scr-id="' + esc(scr.id) + '">ลบรูปต้นแบบ</button>'
                  : '<span style="font-size:11px;color:#64748b;">(ถ้ามีหน้าอื่นให้ดูเป็นตัวอย่าง)</span>') +
              '</div>' +
              (pin.refImageDataUrl ? '<img class="ref-thumb" src="' + esc(pin.refImageDataUrl) + '" alt="Reference">' : '') +
            '</div>' +
          '</div>'
        );
      }).join('');

      var ic = function (name, sz) { return Icons ? Icons.icon(name, sz || 13) : ''; };
      var annoList = scr.annotations || [];
      var annoCount = annoList.length;
      var selAnno = app.selectedAnnoId
        ? annoList.filter(function (a) { return a.id === app.selectedAnnoId; })[0]
        : null;

      var subBarHtml = '';
      if (app.activeToolMode === 'callout') {
        subBarHtml =
          '<div class="stamp-bar">' +
            '<div style="display:flex;align-items:center;gap:6px;">' +
              '<input type="text" data-callout-draft="1" value="' + esc(app.activeStampText || '') + '" placeholder="พิมพ์ข้อความที่ต้องการวางบนรูป แล้วคลิกบนรูปได้เลย..." style="flex:1;padding:5px 9px;font-size:12.5px;">' +
            '</div>' +
            '<div class="stamp-chips-row">' +
              '<span>คำสำเร็จรูป (คลิกป้ายบนรูปเพื่อแก้ไขข้อความได้):</span>' +
              ['ลบปุ่มนี้', 'เพิ่มตรงนี้', 'ย้ายตำแหน่ง', 'ปรับขนาดให้เท่ากัน'].map(function (st) {
                var isAct = app.activeStampText === st;
                return '<button type="button" class="stamp-chip" data-stamp-text="' + esc(st) + '" style="' + (isAct ? 'border-color:#1d5bbf;color:#1d5bbf;background:#eff6ff;font-weight:600;' : '') + '">' + esc(st) + '</button>';
              }).join('') +
            '</div>' +
          '</div>';
      } else if (app.activeToolMode === 'arrow' || (selAnno && selAnno.type === 'arrow')) {
        var curHead = (selAnno && selAnno.type === 'arrow') ? (selAnno.headStyle || 'single') : app.activeArrowHead;
        var curLine = (selAnno && selAnno.type === 'arrow') ? (selAnno.lineStyle || 'solid') : app.activeArrowLine;
        subBarHtml =
          '<div class="tool-subbar">' +
            '<div class="tool-opt-group">' +
              '<span class="tool-opt-label">หัวลูกศร:</span>' +
              '<button type="button" class="tool-opt-btn' + (curHead === 'single' ? ' active' : '') + '" data-arrow-head="single">หัวเดียว</button>' +
              '<button type="button" class="tool-opt-btn' + (curHead === 'double' ? ' active' : '') + '" data-arrow-head="double">สองหัว</button>' +
              '<button type="button" class="tool-opt-btn' + (curHead === 'none' ? ' active' : '') + '" data-arrow-head="none">เส้นเปล่า</button>' +
            '</div>' +
            '<div class="tool-opt-group">' +
              '<span class="tool-opt-label">ชนิดเส้น:</span>' +
              '<button type="button" class="tool-opt-btn' + (curLine === 'solid' ? ' active' : '') + '" data-arrow-line="solid">เส้นทึบ</button>' +
              '<button type="button" class="tool-opt-btn' + (curLine === 'dashed' ? ' active' : '') + '" data-arrow-line="dashed">เส้นประ</button>' +
              '<button type="button" class="tool-opt-btn' + (curLine === 'dotted' ? ' active' : '') + '" data-arrow-line="dotted">เส้นจุด</button>' +
            '</div>' +
            (selAnno && selAnno.type === 'arrow'
              ? '<div class="tool-opt-group">' +
                  '<button type="button" class="tool-opt-btn" data-reset-curve="' + esc(selAnno.id) + '" data-scr-id="' + esc(scr.id) + '">ทำให้ตรง</button>' +
                  '<button type="button" class="btn btn-danger-ghost btn-sm" style="height:24px;padding:0 6px;font-size:11px;" data-del-anno="' + esc(selAnno.id) + '">ลบลูกศร</button>' +
                '</div>'
              : '<span style="font-size:11px;color:var(--text-muted);">คลิกที่ลูกศรเพื่อดัดโค้งหรือแก้ไขภายหลังได้</span>') +
          '</div>';
      } else if (app.activeToolMode === 'rect' || (selAnno && selAnno.type === 'rect')) {
        var curFill = (selAnno && selAnno.type === 'rect') ? (selAnno.fillMode || 'outline') : app.activeRectFill;
        subBarHtml =
          '<div class="tool-subbar">' +
            '<div class="tool-opt-group">' +
              '<span class="tool-opt-label">พื้นหลังกรอบเปล่า:</span>' +
              '<button type="button" class="tool-opt-btn' + (curFill === 'outline' ? ' active' : '') + '" data-rect-fill="outline">กรอบใส</button>' +
              '<button type="button" class="tool-opt-btn' + (curFill === 'tinted' ? ' active' : '') + '" data-rect-fill="tinted">โปร่งแสง</button>' +
              '<button type="button" class="tool-opt-btn' + (curFill === 'solid' ? ' active' : '') + '" data-rect-fill="solid">กรอบทึบ</button>' +
            '</div>' +
            (selAnno && selAnno.type === 'rect'
              ? '<button type="button" class="btn btn-danger-ghost btn-sm" style="height:24px;padding:0 6px;font-size:11px;" data-del-anno="' + esc(selAnno.id) + '">ลบกรอบนี้</button>'
              : '<span style="font-size:11px;color:var(--text-muted);">ลากเพื่อวาดกรอบเปล่า (ไม่สร้างหัวข้อใหม่)</span>') +
          '</div>';
      }

      var imageStageHtml = hasImage
        ? (
            '<div class="anno-tool-row">' +
              '<div class="anno-tool-group">' +
                '<button type="button" class="anno-tool-btn' + (app.activeToolMode === 'box' ? ' active' : '') + '" data-tool-mode="box" title="ตีกรอบปักหมุดหัวข้อ 1.1.x พร้อมภาพขยาย">' + ic('pin') + ' ปักหมุดข้อ</button>' +
                '<button type="button" class="anno-tool-btn' + (app.activeToolMode === 'rect' ? ' active' : '') + '" data-tool-mode="rect" title="วาดกรอบเปล่า (ใส / โปร่งแสง / ทึบ)">' + ic('square') + ' กรอบเปล่า</button>' +
                '<button type="button" class="anno-tool-btn' + (app.activeToolMode === 'arrow' ? ' active' : '') + '" data-tool-mode="arrow" title="วาดลูกศร (ดัดโค้งและแก้ไขภายหลังได้)">' + ic('arrowUpRight') + ' ลูกศร</button>' +
                '<button type="button" class="anno-tool-btn' + (app.activeToolMode === 'callout' ? ' active' : '') + '" data-tool-mode="callout" title="วางป้ายข้อความสั้น">' + ic('type') + ' ข้อความ</button>' +
                '<button type="button" class="anno-tool-btn' + (app.activeToolMode === 'blur' ? ' active' : '') + '" data-tool-mode="blur" title="ลากเบลอบังข้อมูลบนรูป">' + ic('eyeOff') + ' เบลอ</button>' +
              '</div>' +
              '<div class="anno-tool-group">' +
                '<button type="button" class="anno-tool-btn' + (scr.spotlight ? ' spotlight-on' : '') + '" data-toggle-spotlight="' + esc(scr.id) + '" title="หรี่แสงพื้นหลังให้จุดที่ปักหมุดสว่างเด่น">' + ic('sun') + ' Spotlight</button>' +
                (annoCount > 0
                  ? '<button type="button" class="anno-tool-btn" data-undo-anno="' + esc(scr.id) + '" title="ลบลายเส้นล่าสุด">' + ic('undo') + ' ย้อนกลับ (' + annoCount + ')</button>'
                  : '') +
              '</div>' +
            '</div>' +
            subBarHtml +
            '<div class="annotator-toolbar">' +
              '<span style="font-weight:600;color:var(--text-secondary);">สี / ประเภท:</span>' +
              '<div class="pin-type-group">' +
                '<button type="button" class="pin-mode-btn' + (app.activePinKind === 'fix' ? ' active' : '') + '" data-set-kind="fix"><span class="dot-fix"></span>แก้ไข/ลบ</button>' +
                '<button type="button" class="pin-mode-btn' + (app.activePinKind === 'add' ? ' active' : '') + '" data-set-kind="add"><span class="dot-add"></span>เพิ่มปุ่ม</button>' +
                '<button type="button" class="pin-mode-btn' + (app.activePinKind === 'change' ? ' active' : '') + '" data-set-kind="change"><span class="dot-change"></span>เงื่อนไข</button>' +
              '</div>' +
            '</div>' +
            '<div class="annotator-stage" data-stage-scr="' + esc(scr.id) + '" data-tool-mode="' + esc(app.activeToolMode) + '" data-active-kind="' + esc(app.activePinKind) + '">' +
              '<img src="' + esc(scr.imageDataUrl) + '" alt="Screenshot">' +
              Annotator.renderScreenOverlayHtml(scr, clausePrefix, true, true, app.selectedAnnoId) +
            '</div>'
          )
        : (
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:8px;font-size:12px;color:#64748b;">' +
              '<span>หัวข้อนี้ยังไม่มีภาพประกอบ (สามารถกรอกข้อความอย่างเดียวได้)</span>' +
              '<label class="btn btn-secondary btn-sm" style="cursor:pointer;">' +
                (Icons ? Icons.icon('image', 13) + ' ' : '') + 'แนบรูปหน้าจอ' +
                '<input type="file" accept="image/png,image/jpeg,image/webp" data-replace-scr="' + esc(scr.id) + '" style="display:none;">' +
              '</label>' +
            '</div>'
          );

      var isCollapsed = Boolean(app.collapsedScreens[scr.id]);
      return (
        '<div class="screen-editor-card' + (isActive ? ' active' : '') + (isCollapsed ? ' collapsed' : '') + '" data-card-scr="' + esc(scr.id) + '">' +
          '<div class="screen-card-head">' +
            '<div style="display:flex;align-items:center;gap:8px;min-width:0;">' +
              '<span class="screen-badge">หัวข้อ ' + esc(clausePrefix) + '</span>' +
              '<span class="screen-res-tag">' + esc(resTag) + '</span>' +
              (isCollapsed ? '<span style="font-size:12px;font-weight:600;color:#334155;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(scr.subScreenTitle || '') + '</span>' : '') +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:4px;">' +
              '<button type="button" class="btn btn-secondary btn-sm" data-toggle-collapse="' + esc(scr.id) + '">' + (isCollapsed ? 'กางออก' : 'พับเก็บ') + '</button>' +
              (hasImage
                ? '<label class="btn btn-secondary btn-sm" style="cursor:pointer;">เปลี่ยนรูป' +
                    '<input type="file" accept="image/png,image/jpeg,image/webp" data-replace-scr="' + esc(scr.id) + '" style="display:none;">' +
                  '</label>'
                : '') +
              '<button type="button" class="btn btn-danger-ghost btn-sm" data-del-scr="' + esc(scr.id) + '">ลบหัวข้อ</button>' +
            '</div>' +
          '</div>' +
          '<div class="screen-card-body">' +
            '<div class="field">' +
              '<label>ชื่อหัวข้อ / หน้าจอย่อย</label>' +
              '<input type="text" data-scr-title="' + esc(scr.id) + '" value="' + esc(scr.subScreenTitle || '') + '" placeholder="เช่น ผู้ดูแลระบบ / Main Setting / แก้ไข Profile">' +
            '</div>' +
            imageStageHtml +
            '<div class="pin-items-list">' + pinsEditorHtml + '</div>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-add-pin-to="' + esc(scr.id) + '" style="align-self:flex-start;">' +
              (Icons ? Icons.icon('plus', 13) + ' ' : '+ ') + 'เพิ่มข้อย่อย (' + esc(clausePrefix) + '.' + ((scr.pins || []).length + 1) + ')' +
            '</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    // Bind interactive Box/Arrow/Callout/Blur stage interactions
    Array.prototype.forEach.call(host.querySelectorAll('[data-stage-scr]'), function (stageEl) {
      var scrId = stageEl.getAttribute('data-stage-scr');
      var scrObj = findScreen(scrId);
      if (!scrObj) return;
      Annotator.bindStageInteractions(stageEl, scrObj, {
        onNewBox: function (box) {
          app.selectedAnnoId = null;
          addPinToScreen(scrId, box);
        },
        onNewRect: function (box) {
          scrObj.annotations = scrObj.annotations || [];
          var newId = State.uid('rc');
          scrObj.annotations.push({
            id: newId,
            type: 'rect',
            tone: app.activePinKind || 'fix',
            fillMode: app.activeRectFill || 'outline',
            x: box.x,
            y: box.y,
            w: box.w,
            h: box.h
          });
          app.selectedAnnoId = newId;
          renderScreenCards();
          refreshPreviewOnly();
        },
        onNewArrow: function (ar) {
          scrObj.annotations = scrObj.annotations || [];
          var newId = State.uid('ar');
          scrObj.annotations.push({
            id: newId,
            type: 'arrow',
            tone: app.activePinKind || 'fix',
            headStyle: app.activeArrowHead || 'single',
            lineStyle: app.activeArrowLine || 'solid',
            x1: ar.x1,
            y1: ar.y1,
            x2: ar.x2,
            y2: ar.y2,
            cx: ar.cx,
            cy: ar.cy
          });
          app.selectedAnnoId = newId;
          renderScreenCards();
          refreshPreviewOnly();
        },
        onSelectAnno: function (annoId) {
          app.selectedAnnoId = (app.selectedAnnoId === annoId) ? null : annoId;
          renderScreenCards();
        },
        onNewCallout: function (pt) {
          var text = (app.activeStampText || '').trim() || 'ปรับปรุงจุดนี้';
          scrObj.annotations = scrObj.annotations || [];
          scrObj.annotations.push({ id: State.uid('co'), type: 'callout', tone: app.activePinKind || 'fix', x: pt.x, y: pt.y, text: text });
          renderScreenCards();
          refreshPreviewOnly();
        },
        onNewBlur: function (box) {
          scrObj.annotations = scrObj.annotations || [];
          scrObj.annotations.push({ id: State.uid('bl'), type: 'blur', x: box.x, y: box.y, w: box.w, h: box.h });
          renderScreenCards();
          refreshPreviewOnly();
          showToast('เพิ่มพื้นที่เบลอบนรูปเรียบร้อยแล้ว');
        },
        onMutate: function () {
          refreshPreviewOnly();
        }
      });
    });
  }

  function findScreen(scrId) {
    return (app.project.screens || []).filter(function (s) { return s.id === scrId; })[0] || null;
  }

  function findPin(scr, pinId) {
    if (!scr) return null;
    return (scr.pins || []).filter(function (p) { return p.id === pinId; })[0] || null;
  }

  function addScreenFromImageFile(file) {
    State.readFileAsDataUrl(file).then(function (imgInfo) {
      var nextIndex = (app.project.screens || []).length + 1;
      var newScr = {
        id: State.uid('scr'),
        subScreenTitle: (app.project.screenPath || app.project.moduleName || 'หน้าจอที่ ' + nextIndex),
        imageDataUrl: imgInfo.dataUrl,
        imageWidth: imgInfo.width,
        imageHeight: imgInfo.height,
        pins: []
      };
      app.project.screens.push(newScr);
      app.activeScreenId = newScr.id;
      renderScreenCards();
      refreshPreviewOnly();
      showToast('เพิ่มภาพต้นฉบับ ' + imgInfo.width + '×' + imgInfo.height + ' px สำเร็จ — ลากเมาส์บนรูปเพื่อชี้จุดแก้ไขได้เลย');
    }).catch(function (err) {
      showToast(err.message || 'ไม่สามารถอ่านไฟล์รูปภาพได้', true);
    });
  }

  function addTextOnlyTopic() {
    var nextIndex = (app.project.screens || []).length + 1;
    var newPinId = State.uid('pin');
    var newScr = {
      id: State.uid('scr'),
      subScreenTitle: (app.project.screenPath || app.project.moduleName || 'หัวข้อที่ ' + nextIndex),
      imageDataUrl: '',
      imageWidth: 0,
      imageHeight: 0,
      pins: [
        {
          id: newPinId,
          kind: app.activePinKind || 'add',
          x: 0.1,
          y: 0.1,
          w: 0.2,
          h: 0.15,
          menuName: '',
          shortTitle: '',
          detail: '',
          conditionNote: '',
          refImageDataUrl: ''
        }
      ]
    };
    app.project.screens.push(newScr);
    app.activeScreenId = newScr.id;
    renderScreenCards();
    refreshPreviewOnly();

    var targetInp = document.querySelector('input[data-scr-title="' + newScr.id + '"]');
    if (targetInp) targetInp.focus();
    showToast('เพิ่มหัวข้อ 1.' + nextIndex + ' เรียบร้อยแล้ว (สามารถกรอกข้อความได้เลย)');
  }

  function addPinToScreen(scrId, box) {
    var scr = findScreen(scrId);
    if (!scr) return;
    app.activeScreenId = scrId;
    var newPin = {
      id: State.uid('pin'),
      kind: app.activePinKind || 'fix',
      x: box.x,
      y: box.y,
      w: box.w,
      h: box.h,
      menuName: '',
      shortTitle: '',
      detail: '',
      conditionNote: '',
      refImageDataUrl: ''
    };
    scr.pins.push(newPin);

    // Auto-enable upload security rule if user is adding features
    renderScreenCards();
    refreshPreviewOnly();

    // Focus the newly created pin's shortTitle input immediately
    var targetInp = document.querySelector('input[data-pin-field="menuName"][data-pin-id="' + newPin.id + '"]');
    if (targetInp) targetInp.focus();
  }

  function populatePresetDatalists() {
    var modList = document.getElementById('list-modules');
    var pathList = document.getElementById('list-screen-paths');
    if (modList) {
      modList.innerHTML = State.MODULE_PRESETS.map(function (m) {
        return '<option value="' + State.escapeHtml(m) + '">';
      }).join('');
    }
    if (pathList) {
      pathList.innerHTML = State.SCREEN_PATH_PRESETS.map(function (p) {
        return '<option value="' + State.escapeHtml(p) + '">';
      }).join('');
    }
  }

  function bindUiEvents() {
    // 1. Metadata single-input live sync
    var metaMap = {
      'inp-req-id': 'reqId',
      'inp-doc-no': 'docNo',
      'inp-module': 'moduleName',
      'inp-screen-path': 'screenPath',
      'inp-version': 'version',
      'inp-author': 'author',
      'inp-doc-date': 'docDate',
      'inp-status': 'status',
      'inp-tech-note': 'customTechNote'
    };

    Object.keys(metaMap).forEach(function (elId) {
      var el = document.getElementById(elId);
      if (!el) return;
      el.addEventListener('input', function () {
        app.project[metaMap[elId]] = el.value;
        refreshPreviewOnly();
      });
    });

    var datePicker = document.getElementById('inp-doc-date-picker');
    var dateBtn = document.getElementById('btn-open-calendar');
    var dateText = document.getElementById('inp-doc-date');
    if (datePicker && dateText) {
      datePicker.addEventListener('change', function () {
        var thai = isoDateToThai(datePicker.value);
        if (thai) {
          dateText.value = thai;
          app.project.docDate = thai;
          refreshPreviewOnly();
        }
      });
      dateText.addEventListener('change', function () {
        datePicker.value = thaiDateToIso(dateText.value);
      });
      if (dateBtn) {
        dateBtn.addEventListener('click', function () {
          if (typeof datePicker.showPicker === 'function') {
            datePicker.showPicker();
          } else {
            datePicker.focus();
            datePicker.click();
          }
        });
      }
    }

    var sumEl = document.getElementById('inp-summary');
    var autoCheck = document.getElementById('inp-auto-summary');
    if (sumEl) {
      sumEl.addEventListener('input', function () {
        app.project.autoSyncSummary = false;
        if (autoCheck) autoCheck.checked = false;
        app.project.summary = sumEl.value;
        refreshPreviewOnly();
      });
    }
    if (autoCheck) {
      autoCheck.addEventListener('change', function () {
        app.project.autoSyncSummary = autoCheck.checked;
        if (autoCheck.checked) {
          var built = State.buildAutoSummary(app.project);
          if (built) {
            app.project.summary = built;
            if (sumEl) sumEl.value = built;
          }
        }
        refreshPreviewOnly();
      });
    }

    // 2. ISO 27001 IP-MS-15 1-click security chips
    document.getElementById('iso-chips-host').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-iso-id]');
      if (!btn) return;
      var id = btn.getAttribute('data-iso-id');
      var list = app.project.selectedIsoIds || [];
      var idx = list.indexOf(id);
      if (idx === -1) list.push(id);
      else list.splice(idx, 1);
      app.project.selectedIsoIds = list;
      renderIsoChips();
      refreshPreviewOnly();
    });

    // 3. Global Ctrl+V Clipboard Screenshot Paste + Dropzone
    window.addEventListener('paste', function (e) {
      var items = (e.clipboardData || {}).items || [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.indexOf('image/') === 0) {
          e.preventDefault();
          var blob = items[i].getAsFile();
          addScreenFromImageFile(blob);
          return;
        }
      }
    });

    var dropzone = document.getElementById('paste-dropzone');
    var filePicker = document.getElementById('hidden-screen-upload');
    if (dropzone && filePicker) {
      dropzone.addEventListener('click', function () { filePicker.click(); });
      dropzone.addEventListener('dragover', function (e) {
        e.preventDefault();
        dropzone.classList.add('drag-over');
      });
      dropzone.addEventListener('dragleave', function () {
        dropzone.classList.remove('drag-over');
      });
      dropzone.addEventListener('drop', function (e) {
        e.preventDefault();
        dropzone.classList.remove('drag-over');
        var files = (e.dataTransfer || {}).files || [];
        if (files.length > 0) addScreenFromImageFile(files[0]);
      });
      filePicker.addEventListener('change', function () {
        if (filePicker.files && filePicker.files[0]) {
          addScreenFromImageFile(filePicker.files[0]);
          filePicker.value = '';
        }
      });
    }

    // 4. Delegated Events inside Screen & Pin Editor Cards
    var scrHost = document.getElementById('screens-editor-host');
    scrHost.addEventListener('input', function (e) {
      var t = e.target;
      if (t.getAttribute('data-callout-draft')) {
        app.activeStampText = t.value;
        return;
      }

      var scrTitleId = t.getAttribute('data-scr-title');
      if (scrTitleId) {
        var scr = findScreen(scrTitleId);
        if (scr) {
          scr.subScreenTitle = t.value;
          refreshPreviewOnly();
        }
        return;
      }

      var pinField = t.getAttribute('data-pin-field');
      if (pinField) {
        var s = findScreen(t.getAttribute('data-scr-id'));
        var p = findPin(s, t.getAttribute('data-pin-id'));
        if (p) {
          p[pinField] = t.value;
          if (pinField === 'kind') {
            p._cropSig = ''; // regenerate crop border color
            renderScreenCards();
          }
          refreshPreviewOnly();
        }
      }
    });

    scrHost.addEventListener('click', function (e) {
      var collapseBtn = e.target.closest('[data-toggle-collapse]');
      if (collapseBtn) {
        var cSid = collapseBtn.getAttribute('data-toggle-collapse');
        app.collapsedScreens[cSid] = !app.collapsedScreens[cSid];
        renderScreenCards();
        return;
      }

      var delAnnoBtn = e.target.closest('[data-del-anno]');
      if (delAnnoBtn) {
        e.stopPropagation();
        var aId = delAnnoBtn.getAttribute('data-del-anno');
        var card = delAnnoBtn.closest('[data-card-scr]');
        var sc = card ? findScreen(card.getAttribute('data-card-scr')) : null;
        if (sc && sc.annotations) {
          sc.annotations = sc.annotations.filter(function (a) { return a.id !== aId; });
          if (app.selectedAnnoId === aId) app.selectedAnnoId = null;
          renderScreenCards();
          refreshPreviewOnly();
        }
        return;
      }

      var headBtn = e.target.closest('[data-arrow-head]');
      if (headBtn) {
        app.activeArrowHead = headBtn.getAttribute('data-arrow-head');
        var hc = headBtn.closest('[data-card-scr]');
        var hsc = hc ? findScreen(hc.getAttribute('data-card-scr')) : null;
        if (hsc && app.selectedAnnoId) {
          var sa = (hsc.annotations || []).filter(function (a) { return a.id === app.selectedAnnoId && a.type === 'arrow'; })[0];
          if (sa) { sa.headStyle = app.activeArrowHead; refreshPreviewOnly(); }
        }
        renderScreenCards();
        return;
      }

      var lineBtn = e.target.closest('[data-arrow-line]');
      if (lineBtn) {
        app.activeArrowLine = lineBtn.getAttribute('data-arrow-line');
        var lc = lineBtn.closest('[data-card-scr]');
        var lsc = lc ? findScreen(lc.getAttribute('data-card-scr')) : null;
        if (lsc && app.selectedAnnoId) {
          var la = (lsc.annotations || []).filter(function (a) { return a.id === app.selectedAnnoId && a.type === 'arrow'; })[0];
          if (la) { la.lineStyle = app.activeArrowLine; refreshPreviewOnly(); }
        }
        renderScreenCards();
        return;
      }

      var resetCurveBtn = e.target.closest('[data-reset-curve]');
      if (resetCurveBtn) {
        var rsc = findScreen(resetCurveBtn.getAttribute('data-scr-id'));
        var rid = resetCurveBtn.getAttribute('data-reset-curve');
        if (rsc) {
          var ra = (rsc.annotations || []).filter(function (a) { return a.id === rid && a.type === 'arrow'; })[0];
          if (ra) {
            ra.cx = (ra.x1 + ra.x2) / 2;
            ra.cy = (ra.y1 + ra.y2) / 2;
            renderScreenCards();
            refreshPreviewOnly();
          }
        }
        return;
      }

      var fillBtn = e.target.closest('[data-rect-fill]');
      if (fillBtn) {
        app.activeRectFill = fillBtn.getAttribute('data-rect-fill');
        var fc = fillBtn.closest('[data-card-scr]');
        var fsc = fc ? findScreen(fc.getAttribute('data-card-scr')) : null;
        if (fsc && app.selectedAnnoId) {
          var fa = (fsc.annotations || []).filter(function (a) { return a.id === app.selectedAnnoId && a.type === 'rect'; })[0];
          if (fa) { fa.fillMode = app.activeRectFill; refreshPreviewOnly(); }
        }
        renderScreenCards();
        return;
      }

      var toolBtn = e.target.closest('button[data-tool-mode]');
      if (toolBtn) {
        app.activeToolMode = toolBtn.getAttribute('data-tool-mode');
        app.selectedAnnoId = null;
        renderScreenCards();
        return;
      }

      var stampBtn = e.target.closest('[data-stamp-text]');
      if (stampBtn) {
        app.activeStampText = stampBtn.getAttribute('data-stamp-text');
        renderScreenCards();
        return;
      }

      var spotBtn = e.target.closest('[data-toggle-spotlight]');
      if (spotBtn) {
        var spScr = findScreen(spotBtn.getAttribute('data-toggle-spotlight'));
        if (spScr) {
          spScr.spotlight = !spScr.spotlight;
          renderScreenCards();
          refreshPreviewOnly();
        }
        return;
      }

      var undoBtn = e.target.closest('[data-undo-anno]');
      if (undoBtn) {
        var uScr = findScreen(undoBtn.getAttribute('data-undo-anno'));
        if (uScr && uScr.annotations && uScr.annotations.length > 0) {
          uScr.annotations.pop();
          renderScreenCards();
          refreshPreviewOnly();
        }
        return;
      }

      var kindBtn = e.target.closest('[data-set-kind]');
      if (kindBtn) {
        app.activePinKind = kindBtn.getAttribute('data-set-kind');
        var kc = kindBtn.closest('[data-card-scr]');
        var ksc = kc ? findScreen(kc.getAttribute('data-card-scr')) : null;
        if (ksc && app.selectedAnnoId) {
          var ka = (ksc.annotations || []).filter(function (a) { return a.id === app.selectedAnnoId; })[0];
          if (ka && (ka.type === 'arrow' || ka.type === 'rect')) {
            ka.tone = app.activePinKind;
            refreshPreviewOnly();
          }
        }
        renderScreenCards();
        return;
      }

      var delPinBtn = e.target.closest('[data-del-pin]');
      if (delPinBtn) {
        var s = findScreen(delPinBtn.getAttribute('data-scr-id'));
        var pid = delPinBtn.getAttribute('data-del-pin');
        if (s) {
          s.pins = (s.pins || []).filter(function (x) { return x.id !== pid; });
          renderScreenCards();
          refreshPreviewOnly();
        }
        return;
      }

      var clearRefBtn = e.target.closest('[data-clear-ref]');
      if (clearRefBtn) {
        var s2 = findScreen(clearRefBtn.getAttribute('data-scr-id'));
        var p2 = findPin(s2, clearRefBtn.getAttribute('data-clear-ref'));
        if (p2) {
          p2.refImageDataUrl = '';
          renderScreenCards();
          refreshPreviewOnly();
        }
        return;
      }

      var delScrBtn = e.target.closest('[data-del-scr]');
      if (delScrBtn) {
        var sid = delScrBtn.getAttribute('data-del-scr');
        app.project.screens = (app.project.screens || []).filter(function (x) { return x.id !== sid; });
        if (app.activeScreenId === sid) app.activeScreenId = null;
        renderScreenCards();
        refreshPreviewOnly();
        return;
      }

      var addPinBtn = e.target.closest('[data-add-pin-to]');
      if (addPinBtn) {
        var targetSid = addPinBtn.getAttribute('data-add-pin-to');
        addPinToScreen(targetSid, { x: 0.1, y: 0.1, w: 0.2, h: 0.15 });
        return;
      }

      var cardEl = e.target.closest('[data-card-scr]');
      if (cardEl) {
        app.activeScreenId = cardEl.getAttribute('data-card-scr');
      }
    });

    scrHost.addEventListener('change', function (e) {
      var t = e.target;
      var repId = t.getAttribute('data-replace-scr');
      if (repId && t.files && t.files[0]) {
        var scr = findScreen(repId);
        if (scr) {
          State.readFileAsDataUrl(t.files[0]).then(function (info) {
            scr.imageDataUrl = info.dataUrl;
            scr.imageWidth = info.width;
            scr.imageHeight = info.height;
            (scr.pins || []).forEach(function (p) { p._cropSig = ''; });
            renderScreenCards();
            refreshPreviewOnly();
            showToast('อัปเดตภาพหน้าจอความละเอียด ' + info.width + '×' + info.height + ' px แล้ว');
          }).catch(function (err) {
            showToast(err.message, true);
          });
        }
        return;
      }

      var refPinId = t.getAttribute('data-ref-upload');
      if (refPinId && t.files && t.files[0]) {
        var s = findScreen(t.getAttribute('data-scr-id'));
        var p = findPin(s, refPinId);
        if (p) {
          State.readFileAsDataUrl(t.files[0]).then(function (info) {
            p.refImageDataUrl = info.dataUrl;
            renderScreenCards();
            refreshPreviewOnly();
            showToast('แนบภาพหน้าจอต้นแบบเปรียบเทียบเรียบร้อยแล้ว');
          }).catch(function (err) {
            showToast(err.message, true);
          });
        }
      }
    });

    // 5. Preview Mode Switcher & Lightbox Triggers
    var btnModeDev = document.getElementById('mode-btn-dev');
    var btnModeA4 = document.getElementById('mode-btn-a4');
    btnModeDev.addEventListener('click', function () {
      app.previewMode = 'dev';
      btnModeDev.classList.add('active');
      btnModeA4.classList.remove('active');
      refreshPreviewOnly();
    });
    btnModeA4.addEventListener('click', function () {
      app.previewMode = 'a4';
      btnModeA4.classList.add('active');
      btnModeDev.classList.remove('active');
      refreshPreviewOnly();
    });

    document.getElementById('preview-scroll-area').addEventListener('click', function (e) {
      var copyBtn = e.target.closest('[data-action="copy-commit-title"]');
      if (copyBtn) {
        var text = '[' + (app.project.reqId || 'SRS') + '] ' + (app.project.screenPath || '') + ' - ' + Renderer.getEffectiveSummary(app.project);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            showToast('คัดลอกหัวข้องาน: ' + text);
          });
        }
        return;
      }

      var rawZoom = e.target.closest('[data-zoom-raw]');
      if (rawZoom) {
        Annotator.openLightbox({
          imageDataUrl: rawZoom.getAttribute('data-zoom-raw'),
          caption: rawZoom.getAttribute('data-zoom-cap') || 'ภาพขยายความละเอียด 100%',
          pins: []
        });
        return;
      }

      var scrZoom = e.target.closest('[data-zoom-screen]');
      if (scrZoom) {
        var sid = scrZoom.getAttribute('data-zoom-screen');
        var idx = -1;
        var scr = null;
        (app.project.screens || []).forEach(function (s, i) {
          if (s.id === sid) { scr = s; idx = i; }
        });
        if (scr) {
          Annotator.openLightbox({
            imageDataUrl: scr.imageDataUrl,
            imageWidth: scr.imageWidth || 1920,
            imageHeight: scr.imageHeight || 1080,
            pins: scr.pins || [],
            annotations: scr.annotations || [],
            spotlight: Boolean(scr.spotlight),
            clausePrefix: '1.' + (idx + 1),
            caption: '1.' + (idx + 1) + ' ' + (scr.subScreenTitle || app.project.screenPath) + ' (' + scr.imageWidth + '×' + scr.imageHeight + ' px • Lossless 100%)'
          });
        }
      }
    });

    // 6. Topbar Menus, Theme Toggle & Actions
    function closeAllMenus() {
      Array.prototype.forEach.call(document.querySelectorAll('.menu-wrap.open'), function (m) {
        m.classList.remove('open');
        var b = m.querySelector('[data-menu-toggle]');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    }

    document.addEventListener('click', function (e) {
      var toggleBtn = e.target.closest('[data-menu-toggle]');
      if (toggleBtn) {
        e.stopPropagation();
        var menuId = toggleBtn.getAttribute('data-menu-toggle');
        var wrap = document.getElementById(menuId);
        var wasOpen = wrap && wrap.classList.contains('open');
        closeAllMenus();
        if (wrap && !wasOpen) {
          wrap.classList.add('open');
          toggleBtn.setAttribute('aria-expanded', 'true');
        }
        return;
      }
      if (!e.target.closest('.menu-dropdown')) {
        closeAllMenus();
      }
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAllMenus();
    });

    // Light / Dark Theme Toggle (persisted in localStorage)
    var themeBtn = document.getElementById('btn-theme-toggle');
    function applyTheme(theme) {
      var isDark = theme === 'dark';
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
      if (themeBtn && window.NeoSRS.Icons) {
        themeBtn.innerHTML = window.NeoSRS.Icons.icon(isDark ? 'sun' : 'moon', 15);
        themeBtn.title = isDark ? 'สลับเป็นโหมดสว่าง (Light Mode)' : 'สลับเป็นโหมดมืด (Dark Mode)';
      }
      try { localStorage.setItem('neo_srs_theme', isDark ? 'dark' : 'light'); } catch (_e) { /* ignore */ }
    }
    var initialTheme = 'light';
    try { initialTheme = localStorage.getItem('neo_srs_theme') || 'light'; } catch (_e) { /* ignore */ }
    applyTheme(initialTheme);

    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next);
      });
    }

    document.getElementById('btn-new-srs').addEventListener('click', function () {
      closeAllMenus();
      app.project = State.createBlankProject();
      app.activeScreenId = null;
      renderFullEditor();
      showToast('เริ่มเอกสาร SRS ใหม่แล้ว — กด Ctrl+V เพื่อวางภาพหน้าจอได้เลย');
    });

    document.getElementById('btn-load-demo').addEventListener('click', function () {
      closeAllMenus();
      app.project = Demo.createDemoProject();
      app.activeScreenId = app.project.screens[0].id;
      renderFullEditor();
      showToast('โหลดข้อมูลตัวอย่างจริง (Main Setting / อัปโหลดลายเซ็น) เรียบร้อยแล้ว');
    });

    document.getElementById('btn-export-html').addEventListener('click', function () {
      closeAllMenus();
      Annotator.ensureScreenCrops(app.project).then(function () {
        Exporter.exportStandaloneDevHtml(app.project);
        showToast('ส่งออกไฟล์ HTML (สำหรับโปรแกรมเมอร์) เรียบร้อยแล้ว');
      });
    });

    // Direct Print Button (sends A4 FM-SA-01-01 straight to printer)
    var btnPrintDirect = document.getElementById('btn-print-direct');
    if (btnPrintDirect) {
      btnPrintDirect.addEventListener('click', function () {
        closeAllMenus();
        Annotator.ensureScreenCrops(app.project).then(function () {
          document.getElementById('preview-a4-host').innerHTML = Renderer.renderOfficialA4Html(app.project);
          Exporter.printOfficialPdf(app.project);
        });
      });
    }

    // Export PDF from Export Menu (switches to A4 preview first so user sees exact PDF pages + auto filename)
    document.getElementById('btn-print-pdf').addEventListener('click', function () {
      closeAllMenus();
      app.previewMode = 'a4';
      btnModeA4.classList.add('active');
      btnModeDev.classList.remove('active');
      Annotator.ensureScreenCrops(app.project).then(function () {
        document.getElementById('preview-dev-host').style.display = 'none';
        var a4Host = document.getElementById('preview-a4-host');
        a4Host.innerHTML = Renderer.renderOfficialA4Html(app.project);
        a4Host.style.display = 'block';
        showToast('เลือกปลายทางเป็น "Save as PDF" เพื่อบันทึกไฟล์ FM-SA-01-01');
        setTimeout(function () { Exporter.printOfficialPdf(app.project); }, 180);
      });
    });

    document.getElementById('btn-save-json').addEventListener('click', function () {
      closeAllMenus();
      Exporter.exportProjectJson(app.project);
      showToast('บันทึกไฟล์โปรเจกต์ (.neosrs.json) เรียบร้อยแล้ว');
    });

    var btnExportJsonCopy = document.getElementById('btn-export-json-copy');
    if (btnExportJsonCopy) {
      btnExportJsonCopy.addEventListener('click', function () {
        closeAllMenus();
        Exporter.exportProjectJson(app.project);
        showToast('ส่งออกไฟล์โปรเจกต์ (.neosrs.json) เรียบร้อยแล้ว');
      });
    }

    var jsonInput = document.getElementById('hidden-json-import');
    document.getElementById('btn-open-json').addEventListener('click', function () {
      closeAllMenus();
      jsonInput.click();
    });
    jsonInput.addEventListener('change', function () {
      if (jsonInput.files && jsonInput.files[0]) {
        Exporter.importProjectJson(jsonInput.files[0]).then(function (loaded) {
          app.project = loaded;
          app.activeScreenId = (loaded.screens[0] || {}).id || null;
          renderFullEditor();
          showToast('เปิดไฟล์โปรเจกต์ ' + (loaded.reqId || '') + ' สำเร็จ');
        }).catch(function (err) {
          showToast(err.message, true);
        });
        jsonInput.value = '';
      }
    });

    // 7. Workspace Resizer & Full-Width Editor Expand Toggle
    var workspace = document.getElementById('main-workspace');
    var resizer = document.getElementById('workspace-resizer');
    var expandBtn = document.getElementById('btn-toggle-expand');
    var addTopicBtn = document.getElementById('btn-add-topic');

    if (addTopicBtn) {
      addTopicBtn.addEventListener('click', addTextOnlyTopic);
    }

    try {
      var savedWidth = localStorage.getItem('neo_srs_editor_width');
      if (savedWidth && workspace) {
        workspace.style.setProperty('--editor-width', savedWidth);
      }
    } catch (_e) { /* ignore */ }

    if (expandBtn && workspace) {
      expandBtn.addEventListener('click', function () {
        var isExpanded = workspace.classList.toggle('editor-expanded');
        var Icons = window.NeoSRS.Icons;
        expandBtn.innerHTML = isExpanded
          ? (Icons ? Icons.icon('monitor', 13) + ' ' : '') + 'แสดงตัวอย่างคู่กัน'
          : (Icons ? Icons.icon('zoomIn', 13) + ' ' : '') + 'ขยายเต็มจอ';
      });
    }

    if (resizer && workspace) {
      var isResizing = false;
      resizer.addEventListener('mousedown', function (e) {
        e.preventDefault();
        isResizing = true;
        resizer.classList.add('dragging');
        document.body.style.cursor = 'col-resize';
      });

      window.addEventListener('mousemove', function (e) {
        if (!isResizing) return;
        var maxW = Math.max(480, Math.floor(window.innerWidth * 0.82));
        var nextW = Math.max(360, Math.min(maxW, e.clientX));
        workspace.style.setProperty('--editor-width', nextW + 'px');
      });

      window.addEventListener('mouseup', function () {
        if (!isResizing) return;
        isResizing = false;
        resizer.classList.remove('dragging');
        document.body.style.cursor = '';
        try {
          var currentW = workspace.style.getPropertyValue('--editor-width');
          if (currentW) localStorage.setItem('neo_srs_editor_width', currentW);
        } catch (_e) { /* ignore */ }
      });

      resizer.addEventListener('dblclick', function () {
        workspace.style.setProperty('--editor-width', '480px');
        try { localStorage.setItem('neo_srs_editor_width', '480px'); } catch (_e) { /* ignore */ }
      });
    }

    // 8. Header & Footer Settings Modal
    var hfModal = document.getElementById('hf-modal');
    var btnHfOpen = document.getElementById('btn-hf-settings');
    var btnHfClose = document.getElementById('btn-hf-close');
    var btnHfDone = document.getElementById('btn-hf-done');
    var btnHfReset = document.getElementById('btn-hf-reset');
    var btnHfSaveDefault = document.getElementById('btn-hf-save-default');
    var btnHfClearLogo = document.getElementById('btn-hf-clear-logo');
    var hfLogoUpload = document.getElementById('hf-logo-upload');

    function ensureProjectHf() {
      if (!app.project) {
        app.project = State.createBlankProject();
      }
      if (!app.project.headerFooter) {
        app.project.headerFooter = (typeof State.getSavedHeaderFooter === 'function')
          ? State.getSavedHeaderFooter()
          : {
              companyTh: 'บริษัท นีโอเน็ตเวิร์ค จำกัด',
              companyEn: 'NEO NETWORK',
              companyEnCover: 'Neo network Co.,Ltd',
              headerSubtitle: 'Software Requirement Specification',
              confidentiality: app.project.confidentiality || 'Internal Use Only',
              footerText: 'บริษัท นีโอเน็ตเวิร์ค จำกัด  261/95 ถนนจรัญสนิทวงศ์ 29/1 แขวงบางขุนศรี เขตบางกอกน้อย กรุงเทพมหานคร 10700  โทร. 02-866-7818',
              showHeader: true,
              showFooter: true,
              showPageNumber: true,
              showReqIdInHeader: true,
              customLogoDataUrl: ''
            };
      }
      return app.project.headerFooter;
    }

    function populateHfModal() {
      var hf = ensureProjectHf();
      document.getElementById('hf-company-th').value = hf.companyTh || '';
      document.getElementById('hf-company-en').value = hf.companyEn || '';
      document.getElementById('hf-company-en-cover').value = hf.companyEnCover || '';
      document.getElementById('hf-subtitle').value = hf.headerSubtitle || '';
      document.getElementById('hf-confidentiality').value = hf.confidentiality || '';
      document.getElementById('hf-footer-text').value = hf.footerText || '';
      document.getElementById('hf-show-header').checked = hf.showHeader !== false;
      document.getElementById('hf-show-footer').checked = hf.showFooter !== false;
      document.getElementById('hf-show-page-num').checked = hf.showPageNumber !== false;
      document.getElementById('hf-show-reqid').checked = hf.showReqIdInHeader !== false;
    }

    function openHfModal() {
      populateHfModal();
      if (hfModal) hfModal.classList.add('open');
    }

    function closeHfModal() {
      if (hfModal) hfModal.classList.remove('open');
    }

    if (btnHfOpen) btnHfOpen.addEventListener('click', openHfModal);
    if (btnHfClose) btnHfClose.addEventListener('click', closeHfModal);
    if (btnHfDone) btnHfDone.addEventListener('click', closeHfModal);
    if (hfModal) {
      hfModal.addEventListener('click', function (e) {
        if (e.target === hfModal) closeHfModal();
      });
    }

    var hfTextBindings = {
      'hf-company-th': 'companyTh',
      'hf-company-en': 'companyEn',
      'hf-company-en-cover': 'companyEnCover',
      'hf-subtitle': 'headerSubtitle',
      'hf-confidentiality': 'confidentiality',
      'hf-footer-text': 'footerText'
    };
    Object.keys(hfTextBindings).forEach(function (elId) {
      var el = document.getElementById(elId);
      if (!el) return;
      el.addEventListener('input', function () {
        var hf = ensureProjectHf();
        hf[hfTextBindings[elId]] = el.value;
        if (elId === 'hf-confidentiality') app.project.confidentiality = el.value;
        refreshPreviewOnly();
      });
    });

    var hfCheckBindings = {
      'hf-show-header': 'showHeader',
      'hf-show-footer': 'showFooter',
      'hf-show-page-num': 'showPageNumber',
      'hf-show-reqid': 'showReqIdInHeader'
    };
    Object.keys(hfCheckBindings).forEach(function (elId) {
      var el = document.getElementById(elId);
      if (!el) return;
      el.addEventListener('change', function () {
        var hf = ensureProjectHf();
        hf[hfCheckBindings[elId]] = el.checked;
        refreshPreviewOnly();
      });
    });

    if (hfLogoUpload) {
      hfLogoUpload.addEventListener('change', function () {
        if (hfLogoUpload.files && hfLogoUpload.files[0]) {
          State.readFileAsDataUrl(hfLogoUpload.files[0]).then(function (info) {
            var hf = ensureProjectHf();
            hf.customLogoDataUrl = info.dataUrl;
            refreshPreviewOnly();
            showToast('อัปเดตโลโก้หัวกระดาษเรียบร้อยแล้ว');
          }).catch(function (err) {
            showToast(err.message, true);
          });
          hfLogoUpload.value = '';
        }
      });
    }

    if (btnHfClearLogo) {
      btnHfClearLogo.addEventListener('click', function () {
        var hf = ensureProjectHf();
        hf.customLogoDataUrl = '';
        refreshPreviewOnly();
        showToast('เปลี่ยนกลับไปใช้โลโก้ Neo Network เดิมแล้ว');
      });
    }

    if (btnHfSaveDefault) {
      btnHfSaveDefault.addEventListener('click', function () {
        State.saveDefaultHeaderFooter(ensureProjectHf());
        showToast('บันทึกหัว-ท้ายกระดาษเป็นค่าเริ่มต้นของเครื่องแล้ว');
      });
    }

    if (btnHfReset) {
      btnHfReset.addEventListener('click', function () {
        app.project.headerFooter = JSON.parse(JSON.stringify(State.DEFAULT_HEADER_FOOTER));
        app.project.confidentiality = app.project.headerFooter.confidentiality;
        populateHfModal();
        refreshPreviewOnly();
        showToast('รีเซ็ตหัว-ท้ายกระดาษเป็นค่าเริ่มต้น Neo Network แล้ว');
      });
    }
  }

  function cacheStylesheetForOfflineExport() {
    fetch('styles.css').then(function (r) { return r.text(); }).then(function (txt) {
      window.NeoSRS._rawCssCache = txt;
    }).catch(function () { /* works via document.styleSheets when file:// fetch is blocked */ });
  }

  function boot() {
    populatePresetDatalists();
    Annotator.initLightboxEvents();
    bindUiEvents();
    cacheStylesheetForOfflineExport();

    State.loadDraftFromDb().then(function (saved) {
      var isOldDemo = saved && (saved.isDemo || saved.reqId === 'SRS-691208-01') && saved.demoVersion !== '1.4.0';
      if (saved && Array.isArray(saved.screens) && saved.screens.length > 0 && !isOldDemo) {
        app.project = saved;
      } else {
        app.project = Demo.createDemoProject();
      }
      app.activeScreenId = (app.project.screens[0] || {}).id || null;
      renderFullEditor();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
