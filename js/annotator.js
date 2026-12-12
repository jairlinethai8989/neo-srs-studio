/* ==========================================================================
   Neo Network — Smart SRS Studio
   Module: Vector Pins, Editable Curved Arrows, Plain Rects, Callouts, Blur & Lightbox
   ========================================================================== */
(function () {
  'use strict';

  var imageCache = {};

  function getToneColor(tone) {
    if (tone === 'add') return '#059669';
    if (tone === 'change') return '#d97706';
    if (tone === 'info') return '#2563eb';
    return '#dc2626';
  }

  function getToneTint(tone) {
    if (tone === 'add') return 'rgba(5, 150, 105, 0.22)';
    if (tone === 'change') return 'rgba(217, 119, 6, 0.22)';
    if (tone === 'info') return 'rgba(37, 99, 235, 0.22)';
    return 'rgba(220, 38, 38, 0.22)';
  }

  function getDashArray(lineStyle) {
    if (lineStyle === 'dashed') return '14 9';
    if (lineStyle === 'dotted') return '2 9';
    return '';
  }

  function loadImageCached(dataUrl) {
    return new Promise(function (resolve, reject) {
      if (!dataUrl) {
        reject(new Error('Empty image'));
        return;
      }
      if (imageCache[dataUrl] && imageCache[dataUrl].complete) {
        resolve(imageCache[dataUrl]);
        return;
      }
      var img = new Image();
      img.onload = function () {
        imageCache[dataUrl] = img;
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error('Failed to decode image'));
      };
      img.src = dataUrl;
    });
  }

  /* Generate 1:1 native-pixel magnified crop around a vector pin (with clean blur mask) */
  function ensureScreenCrops(project) {
    var tasks = [];
    (project.screens || []).forEach(function (scr) {
      if (!scr.imageDataUrl) return;
      var blurs = (scr.annotations || []).filter(function (a) { return a.type === 'blur'; });
      var blurSig = blurs.map(function (b) {
        return [b.x.toFixed(3), b.y.toFixed(3), b.w.toFixed(3), b.h.toFixed(3)].join(',');
      }).join(';');

      (scr.pins || []).forEach(function (pin) {
        var sig = [
          scr.imageDataUrl.length,
          pin.x.toFixed(4),
          pin.y.toFixed(4),
          pin.w.toFixed(4),
          pin.h.toFixed(4),
          pin.kind,
          blurSig
        ].join('|');

        if (pin._cropSig === sig && pin._cropDataUrl) {
          return;
        }

        var p = loadImageCached(scr.imageDataUrl).then(function (img) {
          var iw = img.naturalWidth || 1920;
          var ih = img.naturalHeight || 1080;

          var bx = pin.x * iw;
          var by = pin.y * ih;
          var bw = Math.max(24, pin.w * iw);
          var bh = Math.max(24, pin.h * ih);

          var padX = Math.max(70, bw * 0.35);
          var padY = Math.max(55, bh * 0.35);

          var sx = Math.max(0, Math.floor(bx - padX));
          var sy = Math.max(0, Math.floor(by - padY));
          var ex = Math.min(iw, Math.ceil(bx + bw + padX));
          var ey = Math.min(ih, Math.ceil(by + bh + padY));
          var sw = Math.max(60, ex - sx);
          var sh = Math.max(60, ey - sy);

          var canvas = document.createElement('canvas');
          canvas.width = sw;
          canvas.height = sh;
          var ctx = canvas.getContext('2d');

          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

          // Apply clean frosted blur block onto crop if any blur overlaps (no text label)
          blurs.forEach(function (b) {
            var mx = b.x * iw - sx;
            var my = b.y * ih - sy;
            var mw = b.w * iw;
            var mh = b.h * ih;
            if (mx + mw > 0 && my + mh > 0 && mx < sw && my < sh) {
              ctx.save();
              ctx.filter = 'blur(10px)';
              ctx.drawImage(img, b.x * iw, b.y * ih, mw, mh, mx, my, mw, mh);
              ctx.filter = 'none';
              ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
              ctx.fillRect(mx, my, mw, mh);
              ctx.restore();
            }
          });

          var rx = bx - sx;
          var ry = by - sy;
          var strokeColor = getToneColor(pin.kind);

          ctx.save();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 5;
          ctx.strokeRect(rx, ry, bw, bh);

          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = 3;
          ctx.strokeRect(rx, ry, bw, bh);
          ctx.restore();

          pin._cropSig = sig;
          pin._cropDataUrl = canvas.toDataURL('image/png');
        }).catch(function () {
          pin._cropDataUrl = '';
        });

        tasks.push(p);
      });
    });

    return Promise.all(tasks);
  }

  /* Unified Vector Overlay Renderer: Blur + Spotlight + Plain Rects + Curved Arrows + Callouts + Pins */
  function renderScreenOverlayHtml(scr, clausePrefix, showAnnotations, editableHandles, selectedAnnoId) {
    var State = window.NeoSRS.State;
    var esc = State.escapeHtml;
    var pins = (scr && scr.pins) || [];
    var annotations = (scr && scr.annotations) || [];
    var iw = (scr && scr.imageWidth) || 1920;
    var ih = (scr && scr.imageHeight) || 1080;
    var vbW = 1000;
    var vbH = Math.max(200, Math.round(1000 * (ih / iw)));

    var html = '<div class="vector-overlay">';

    // 1. Clean Blur Masks (always active, no PDPA label)
    annotations.forEach(function (a) {
      if (a.type !== 'blur') return;
      html +=
        '<div class="anno-blur" data-anno-id="' + esc(a.id) + '" ' +
        'style="left:' + (a.x * 100).toFixed(2) + '%;top:' + (a.y * 100).toFixed(2) + '%;' +
        'width:' + (a.w * 100).toFixed(2) + '%;height:' + (a.h * 100).toFixed(2) + '%;"></div>';
    });

    if (showAnnotations !== false) {
      // 2. Plain Decorative Rectangles (Outline / Tinted / Solid)
      annotations.forEach(function (a) {
        if (a.type !== 'rect') return;
        var col = getToneColor(a.tone);
        var bg = 'transparent';
        if (a.fillMode === 'solid') bg = col;
        else if (a.fillMode === 'tinted') bg = getToneTint(a.tone);
        var isSel = editableHandles && selectedAnnoId === a.id;

        html +=
          '<div class="anno-rect' + (isSel ? ' selected' : '') + '" data-rect-id="' + esc(a.id) + '" ' +
          'style="left:' + (a.x * 100).toFixed(2) + '%;top:' + (a.y * 100).toFixed(2) + '%;' +
          'width:' + (a.w * 100).toFixed(2) + '%;height:' + (a.h * 100).toFixed(2) + '%;' +
          'border:2.5px solid ' + col + ';background:' + bg + ';">' +
          (editableHandles ? '<span class="anno-rect-handle" data-resize-rect="' + esc(a.id) + '" title="ลากเพื่อปรับขนาดกรอบ"></span>' : '') +
          '</div>';
      });

      // 3. SVG Layer: Spotlight Dim-Mask + Curved/Straight Editable Arrows
      var arrows = annotations.filter(function (a) { return a.type === 'arrow'; });
      var useSpotlight = Boolean(scr && scr.spotlight && pins.length > 0);
      var selectedArrowObj = null;

      if (useSpotlight || arrows.length > 0) {
        var ms = esc(((scr && scr.id) || 'lb') + (editableHandles ? '_ed' : '_pv'));
        html += '<svg class="anno-svg-layer" viewBox="0 0 ' + vbW + ' ' + vbH + '" preserveAspectRatio="none">';

        if (arrows.length > 0) {
          html +=
            '<defs>' +
              '<marker id="ah-w-' + ms + '" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
                '<path d="M 0 1 L 11 6 L 0 11 z" fill="#ffffff"/>' +
              '</marker>' +
              '<marker id="ah-fix-' + ms + '" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="5" markerHeight="5" orient="auto-start-reverse">' +
                '<path d="M 0 1.5 L 10 6 L 0 10.5 z" fill="#dc2626"/>' +
              '</marker>' +
              '<marker id="ah-add-' + ms + '" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="5" markerHeight="5" orient="auto-start-reverse">' +
                '<path d="M 0 1.5 L 10 6 L 0 10.5 z" fill="#059669"/>' +
              '</marker>' +
              '<marker id="ah-change-' + ms + '" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="5" markerHeight="5" orient="auto-start-reverse">' +
                '<path d="M 0 1.5 L 10 6 L 0 10.5 z" fill="#d97706"/>' +
              '</marker>' +
              '<marker id="ah-info-' + ms + '" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="5" markerHeight="5" orient="auto-start-reverse">' +
                '<path d="M 0 1.5 L 10 6 L 0 10.5 z" fill="#2563eb"/>' +
              '</marker>' +
            '</defs>';
        }

        if (useSpotlight) {
          var d = 'M 0 0 H ' + vbW + ' V ' + vbH + ' H 0 Z ';
          pins.forEach(function (p) {
            var px = (p.x * vbW).toFixed(1);
            var py = (p.y * vbH).toFixed(1);
            var pw = (p.w * vbW).toFixed(1);
            var ph = (p.h * vbH).toFixed(1);
            d += 'M ' + px + ' ' + py + ' h ' + pw + ' v ' + ph + ' h -' + pw + ' Z ';
          });
          html += '<path d="' + d + '" fill="rgba(15, 23, 42, 0.48)" fill-rule="evenodd"/>';
        }

        arrows.forEach(function (ar) {
          var x1 = (ar.x1 * vbW).toFixed(1);
          var y1 = (ar.y1 * vbH).toFixed(1);
          var x2 = (ar.x2 * vbW).toFixed(1);
          var y2 = (ar.y2 * vbH).toFixed(1);
          var cxVal = ar.cx !== undefined ? ar.cx : (ar.x1 + ar.x2) / 2;
          var cyVal = ar.cy !== undefined ? ar.cy : (ar.y1 + ar.y2) / 2;
          var cx = (cxVal * vbW).toFixed(1);
          var cy = (cyVal * vbH).toFixed(1);

          var tone = ar.tone || 'fix';
          var stroke = getToneColor(tone);
          var dash = getDashArray(ar.lineStyle);
          var dashAttr = dash ? ' stroke-dasharray="' + dash + '"' : '';
          var headStyle = ar.headStyle || 'single';
          var mEnd = (headStyle === 'single' || headStyle === 'double') ? ' marker-end="url(#ah-' + esc(tone) + '-' + ms + ')"' : '';
          var mStart = (headStyle === 'double') ? ' marker-start="url(#ah-' + esc(tone) + '-' + ms + ')"' : '';
          var mEndW = (headStyle === 'single' || headStyle === 'double') ? ' marker-end="url(#ah-w-' + ms + ')"' : '';
          var mStartW = (headStyle === 'double') ? ' marker-start="url(#ah-w-' + ms + ')"' : '';

          var pathD = 'M ' + x1 + ' ' + y1 + ' Q ' + cx + ' ' + cy + ' ' + x2 + ' ' + y2;
          var isSel = editableHandles && selectedAnnoId === ar.id;
          if (isSel) selectedArrowObj = ar;

          if (isSel) {
            html += '<path d="' + pathD + '" fill="none" stroke="rgba(37,99,235,0.35)" stroke-width="11" stroke-linecap="round"/>';
          }

          html +=
            '<path data-arrow-halo="' + esc(ar.id) + '" d="' + pathD + '" fill="none" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round"' + dashAttr + mStartW + mEndW + '/>' +
            '<path data-arrow-stroke="' + esc(ar.id) + '" d="' + pathD + '" fill="none" stroke="' + stroke + '" stroke-width="3.6" stroke-linecap="round"' + dashAttr + mStart + mEnd + '/>';

          if (editableHandles) {
            html += '<path class="arrow-hit-path" data-select-anno="' + esc(ar.id) + '" d="' + pathD + '" fill="none" stroke="transparent" stroke-width="20"/>';
          }
        });

        html += '</svg>';
      }

      // Selected Arrow Interactive Control Handles (Start, Curve Midpoint, End)
      if (editableHandles && selectedArrowObj) {
        var scx = selectedArrowObj.cx !== undefined ? selectedArrowObj.cx : (selectedArrowObj.x1 + selectedArrowObj.x2) / 2;
        var scy = selectedArrowObj.cy !== undefined ? selectedArrowObj.cy : (selectedArrowObj.y1 + selectedArrowObj.y2) / 2;
        html +=
          '<span class="arrow-handle-pt" data-arrow-handle="start" data-anno-id="' + esc(selectedArrowObj.id) + '" ' +
          'title="ลากย้ายจุดเริ่มต้นลูกศร" style="left:' + (selectedArrowObj.x1 * 100).toFixed(2) + '%;top:' + (selectedArrowObj.y1 * 100).toFixed(2) + '%;"></span>' +
          '<span class="arrow-handle-pt curve-pt" data-arrow-handle="curve" data-anno-id="' + esc(selectedArrowObj.id) + '" ' +
          'title="ลากเพื่อดัดโค้งลูกศร" style="left:' + (scx * 100).toFixed(2) + '%;top:' + (scy * 100).toFixed(2) + '%;"></span>' +
          '<span class="arrow-handle-pt" data-arrow-handle="end" data-anno-id="' + esc(selectedArrowObj.id) + '" ' +
          'title="ลากย้ายหัวลูกศร" style="left:' + (selectedArrowObj.x2 * 100).toFixed(2) + '%;top:' + (selectedArrowObj.y2 * 100).toFixed(2) + '%;"></span>';
      }

      // 4. Callout Badges (inline-editable & deletable in editor)
      annotations.forEach(function (a) {
        if (a.type !== 'callout') return;
        html +=
          '<div class="anno-callout" data-anno-id="' + esc(a.id) + '" data-tone="' + esc(a.tone || 'note') + '" ' +
          (editableHandles ? 'title="คลิกเพื่อแก้ไขข้อความ / ลากเพื่อย้ายตำแหน่ง" ' : '') +
          'style="left:' + (a.x * 100).toFixed(2) + '%;top:' + (a.y * 100).toFixed(2) + '%;">' +
          '<span class="anno-callout-text">' + esc(a.text || 'หมายเหตุ') + '</span>' +
          (editableHandles ? '<button type="button" class="anno-callout-del" data-del-anno="' + esc(a.id) + '" title="ลบข้อความนี้">×</button>' : '') +
          '</div>';
      });

      // 5. Numbered Pin Rectangles (with optional corner resize handle in editor)
      pins.forEach(function (pin, idx) {
        var code = clausePrefix + '.' + (idx + 1);
        var kind = esc(pin.kind || 'fix');
        var titleAttr = esc(code + ' ' + (pin.shortTitle || pin.detail || ''));

        html +=
          '<div class="pin-rect" data-pin-id="' + esc(pin.id) + '" data-kind="' + kind + '" ' +
          'title="' + titleAttr + '" ' +
          'style="left:' + (pin.x * 100).toFixed(2) + '%;top:' + (pin.y * 100).toFixed(2) + '%;' +
          'width:' + (pin.w * 100).toFixed(2) + '%;height:' + (pin.h * 100).toFixed(2) + '%;">' +
          '<span class="pin-badge">' + esc(code) + '</span>' +
          (editableHandles ? '<span class="pin-resize-handle" data-resize-pin="' + esc(pin.id) + '" title="ลากเพื่อปรับขนาดกรอบ"></span>' : '') +
          '</div>';
      });
    }

    html += '</div>';
    return html;
  }

  function renderPinsOverlayHtml(pins, clausePrefix, showPins) {
    return renderScreenOverlayHtml({ id: 'compat', pins: pins, annotations: [], spotlight: false }, clausePrefix, showPins, false, null);
  }

  /* Interactive Stage Controller: Box, Plain Rect, Editable Curved Arrow, Callout, Blur */
  function bindStageInteractions(stageEl, scr, callbacks) {
    if (!stageEl || !scr) return;
    var mode = null;
    var startX = 0;
    var startY = 0;
    var hasDragged = false;
    var activePin = null;
    var activeRect = null;
    var activeArrow = null;
    var activeArrowHandle = null;
    var activeCallout = null;
    var activeCalloutEl = null;
    var origBox = null;
    var draftEl = null;
    var draftSvg = null;

    var iw = scr.imageWidth || 1920;
    var ih = scr.imageHeight || 1080;
    var vbW = 1000;
    var vbH = Math.max(200, Math.round(1000 * (ih / iw)));

    function openCalloutInlineEditor(calloutEl, anno) {
      if (!calloutEl || !anno) return;
      var textSpan = calloutEl.querySelector('.anno-callout-text');
      if (!textSpan || textSpan.querySelector('.anno-callout-input')) return;

      var input = document.createElement('input');
      input.type = 'text';
      input.className = 'anno-callout-input';
      input.value = anno.text || '';
      textSpan.innerHTML = '';
      textSpan.appendChild(input);

      var committed = false;
      function finish(save) {
        if (committed) return;
        committed = true;
        if (save && input.value.trim()) {
          anno.text = input.value.trim();
        }
        textSpan.textContent = anno.text || 'หมายเหตุ';
        if (save && callbacks.onMutate) callbacks.onMutate();
      }

      input.addEventListener('keydown', function (ke) {
        if (ke.key === 'Enter') { ke.preventDefault(); finish(true); }
        if (ke.key === 'Escape') { ke.preventDefault(); finish(false); }
      });

      setTimeout(function () {
        input.focus();
        input.select();
        input.addEventListener('blur', function () { finish(true); });
      }, 0);
    }

    function getNormPos(clientX, clientY) {
      var rect = stageEl.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width))),
        y: Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)))
      };
    }

    stageEl.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      if (e.target.closest('.anno-callout-del') || e.target.closest('.anno-callout-input')) return;
      var pos = getNormPos(e.clientX, e.clientY);
      startX = pos.x;
      startY = pos.y;
      hasDragged = false;

      // 1. Arrow handle drag (start / curve / end)
      var arrowHandle = e.target.closest('[data-arrow-handle]');
      if (arrowHandle) {
        e.preventDefault();
        var aId = arrowHandle.getAttribute('data-anno-id');
        activeArrow = (scr.annotations || []).filter(function (a) { return a.id === aId; })[0];
        if (activeArrow) {
          mode = 'drag-arrow-handle';
          activeArrowHandle = arrowHandle.getAttribute('data-arrow-handle');
          if (activeArrow.cx === undefined) activeArrow.cx = (activeArrow.x1 + activeArrow.x2) / 2;
          if (activeArrow.cy === undefined) activeArrow.cy = (activeArrow.y1 + activeArrow.y2) / 2;
        }
        return;
      }

      // 2. Click on an existing arrow path to select & edit it
      var arrowHit = e.target.closest('[data-select-anno]');
      if (arrowHit) {
        e.preventDefault();
        if (callbacks.onSelectAnno) callbacks.onSelectAnno(arrowHit.getAttribute('data-select-anno'));
        return;
      }

      // 3. Resize plain rect handle
      var resizeRect = e.target.closest('[data-resize-rect]');
      if (resizeRect) {
        e.preventDefault();
        var rrId = resizeRect.getAttribute('data-resize-rect');
        activeRect = (scr.annotations || []).filter(function (a) { return a.id === rrId; })[0];
        if (activeRect) {
          mode = 'resize-rect';
          origBox = { x: activeRect.x, y: activeRect.y, w: activeRect.w, h: activeRect.h };
        }
        return;
      }

      // 4. Select / move plain rect
      var rectEl = e.target.closest('.anno-rect[data-rect-id]');
      if (rectEl) {
        e.preventDefault();
        var recId = rectEl.getAttribute('data-rect-id');
        activeRect = (scr.annotations || []).filter(function (a) { return a.id === recId; })[0];
        if (activeRect) {
          mode = 'move-rect';
          origBox = { x: activeRect.x, y: activeRect.y, w: activeRect.w, h: activeRect.h };
        }
        return;
      }

      // 5. Resize existing numbered pin
      var resizeHandle = e.target.closest('[data-resize-pin]');
      if (resizeHandle) {
        e.preventDefault();
        var rId = resizeHandle.getAttribute('data-resize-pin');
        activePin = (scr.pins || []).filter(function (p) { return p.id === rId; })[0];
        if (activePin) {
          mode = 'resize-pin';
          origBox = { x: activePin.x, y: activePin.y, w: activePin.w, h: activePin.h };
        }
        return;
      }

      // 6. Click or drag existing callout
      var calloutEl = e.target.closest('.anno-callout[data-anno-id]');
      if (calloutEl) {
        e.preventDefault();
        var cId = calloutEl.getAttribute('data-anno-id');
        activeCallout = (scr.annotations || []).filter(function (a) { return a.id === cId; })[0];
        if (activeCallout) {
          mode = 'move-callout';
          activeCalloutEl = calloutEl;
          origBox = { x: activeCallout.x, y: activeCallout.y };
        }
        return;
      }

      // 7. Move existing numbered pin
      var pinEl = e.target.closest('.pin-rect[data-pin-id]');
      if (pinEl) {
        e.preventDefault();
        var pId = pinEl.getAttribute('data-pin-id');
        activePin = (scr.pins || []).filter(function (p) { return p.id === pId; })[0];
        if (activePin) {
          mode = 'move-pin';
          origBox = { x: activePin.x, y: activePin.y, w: activePin.w, h: activePin.h };
        }
        return;
      }

      // 8. Create new annotation based on active tool mode
      e.preventDefault();
      var toolMode = stageEl.getAttribute('data-tool-mode') || 'box';
      var kind = stageEl.getAttribute('data-active-kind') || 'fix';

      if (toolMode === 'callout') {
        if (callbacks.onNewCallout) callbacks.onNewCallout({ x: startX, y: startY, tone: kind });
        return;
      }

      if (toolMode === 'arrow') {
        mode = 'create-arrow';
        draftSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        draftSvg.setAttribute('class', 'anno-svg-layer');
        draftSvg.setAttribute('viewBox', '0 0 1000 1000');
        draftSvg.setAttribute('preserveAspectRatio', 'none');
        var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', (startX * 1000).toFixed(1));
        line.setAttribute('y1', (startY * 1000).toFixed(1));
        line.setAttribute('x2', (startX * 1000).toFixed(1));
        line.setAttribute('y2', (startY * 1000).toFixed(1));
        line.setAttribute('stroke', getToneColor(kind));
        line.setAttribute('stroke-width', '5');
        line.setAttribute('stroke-dasharray', '10 6');
        draftSvg.appendChild(line);
        stageEl.appendChild(draftSvg);
        return;
      }

      if (toolMode === 'rect') {
        mode = 'create-rect';
        draftEl = document.createElement('div');
        draftEl.className = 'anno-rect';
        draftEl.style.border = '2.5px dashed ' + getToneColor(kind);
        draftEl.style.left = (startX * 100) + '%';
        draftEl.style.top = (startY * 100) + '%';
        stageEl.appendChild(draftEl);
        return;
      }

      if (toolMode === 'blur') {
        mode = 'create-blur';
        draftEl = document.createElement('div');
        draftEl.className = 'anno-blur';
        draftEl.style.left = (startX * 100) + '%';
        draftEl.style.top = (startY * 100) + '%';
        stageEl.appendChild(draftEl);
        return;
      }

      mode = 'create-box';
      draftEl = document.createElement('div');
      draftEl.className = 'pin-rect';
      draftEl.setAttribute('data-kind', kind);
      draftEl.style.left = (startX * 100) + '%';
      draftEl.style.top = (startY * 100) + '%';
      stageEl.appendChild(draftEl);
    });

    window.addEventListener('mousemove', function (e) {
      if (!mode) return;
      var pos = getNormPos(e.clientX, e.clientY);

      if (mode === 'drag-arrow-handle' && activeArrow) {
        if (activeArrowHandle === 'start') {
          activeArrow.x1 = pos.x;
          activeArrow.y1 = pos.y;
        } else if (activeArrowHandle === 'end') {
          activeArrow.x2 = pos.x;
          activeArrow.y2 = pos.y;
        } else if (activeArrowHandle === 'curve') {
          activeArrow.cx = pos.x;
          activeArrow.cy = pos.y;
        }
        var dStr =
          'M ' + (activeArrow.x1 * vbW).toFixed(1) + ' ' + (activeArrow.y1 * vbH).toFixed(1) +
          ' Q ' + (activeArrow.cx * vbW).toFixed(1) + ' ' + (activeArrow.cy * vbH).toFixed(1) +
          ' ' + (activeArrow.x2 * vbW).toFixed(1) + ' ' + (activeArrow.y2 * vbH).toFixed(1);
        var halo = stageEl.querySelector('[data-arrow-halo="' + activeArrow.id + '"]');
        var st = stageEl.querySelector('[data-arrow-stroke="' + activeArrow.id + '"]');
        var hit = stageEl.querySelector('[data-select-anno="' + activeArrow.id + '"]');
        if (halo) halo.setAttribute('d', dStr);
        if (st) st.setAttribute('d', dStr);
        if (hit) hit.setAttribute('d', dStr);
        var hEl = stageEl.querySelector('[data-arrow-handle="' + activeArrowHandle + '"][data-anno-id="' + activeArrow.id + '"]');
        if (hEl) {
          hEl.style.left = (pos.x * 100).toFixed(2) + '%';
          hEl.style.top = (pos.y * 100).toFixed(2) + '%';
        }
        return;
      }

      if (mode === 'move-rect' && activeRect && origBox) {
        if (Math.hypot(pos.x - startX, pos.y - startY) > 0.005) hasDragged = true;
        activeRect.x = Math.max(0, Math.min(1 - activeRect.w, origBox.x + (pos.x - startX)));
        activeRect.y = Math.max(0, Math.min(1 - activeRect.h, origBox.y + (pos.y - startY)));
        var re = stageEl.querySelector('.anno-rect[data-rect-id="' + activeRect.id + '"]');
        if (re) {
          re.style.left = (activeRect.x * 100).toFixed(2) + '%';
          re.style.top = (activeRect.y * 100).toFixed(2) + '%';
        }
        return;
      }

      if (mode === 'resize-rect' && activeRect && origBox) {
        activeRect.w = Math.max(0.02, Math.min(1 - origBox.x, origBox.w + (pos.x - startX)));
        activeRect.h = Math.max(0.02, Math.min(1 - origBox.y, origBox.h + (pos.y - startY)));
        var rre = stageEl.querySelector('.anno-rect[data-rect-id="' + activeRect.id + '"]');
        if (rre) {
          rre.style.width = (activeRect.w * 100).toFixed(2) + '%';
          rre.style.height = (activeRect.h * 100).toFixed(2) + '%';
        }
        return;
      }

      if (mode === 'move-pin' && activePin && origBox) {
        var dx = pos.x - startX;
        var dy = pos.y - startY;
        activePin.x = Math.max(0, Math.min(1 - activePin.w, origBox.x + dx));
        activePin.y = Math.max(0, Math.min(1 - activePin.h, origBox.y + dy));
        var el = stageEl.querySelector('.pin-rect[data-pin-id="' + activePin.id + '"]');
        if (el) {
          el.style.left = (activePin.x * 100).toFixed(2) + '%';
          el.style.top = (activePin.y * 100).toFixed(2) + '%';
        }
        return;
      }

      if (mode === 'resize-pin' && activePin && origBox) {
        activePin.w = Math.max(0.03, Math.min(1 - origBox.x, origBox.w + (pos.x - startX)));
        activePin.h = Math.max(0.03, Math.min(1 - origBox.y, origBox.h + (pos.y - startY)));
        var rEl = stageEl.querySelector('.pin-rect[data-pin-id="' + activePin.id + '"]');
        if (rEl) {
          rEl.style.width = (activePin.w * 100).toFixed(2) + '%';
          rEl.style.height = (activePin.h * 100).toFixed(2) + '%';
        }
        return;
      }

      if (mode === 'move-callout' && activeCallout && origBox) {
        if (Math.hypot(pos.x - startX, pos.y - startY) > 0.006) hasDragged = true;
        activeCallout.x = Math.max(0.03, Math.min(0.97, origBox.x + (pos.x - startX)));
        activeCallout.y = Math.max(0.03, Math.min(0.97, origBox.y + (pos.y - startY)));
        var cEl = stageEl.querySelector('.anno-callout[data-anno-id="' + activeCallout.id + '"]');
        if (cEl) {
          cEl.style.left = (activeCallout.x * 100).toFixed(2) + '%';
          cEl.style.top = (activeCallout.y * 100).toFixed(2) + '%';
        }
        return;
      }

      if (mode === 'create-arrow' && draftSvg) {
        var line = draftSvg.querySelector('line');
        if (line) {
          line.setAttribute('x2', (pos.x * 1000).toFixed(1));
          line.setAttribute('y2', (pos.y * 1000).toFixed(1));
        }
        return;
      }

      if ((mode === 'create-box' || mode === 'create-blur' || mode === 'create-rect') && draftEl) {
        var x = Math.min(startX, pos.x);
        var y = Math.min(startY, pos.y);
        var w = Math.abs(pos.x - startX);
        var h = Math.abs(pos.y - startY);
        draftEl.style.left = (x * 100).toFixed(2) + '%';
        draftEl.style.top = (y * 100).toFixed(2) + '%';
        draftEl.style.width = (w * 100).toFixed(2) + '%';
        draftEl.style.height = (h * 100).toFixed(2) + '%';
      }
    });

    window.addEventListener('mouseup', function (e) {
      if (!mode) return;
      var finishedMode = mode;
      var pos = getNormPos(e.clientX, e.clientY);
      mode = null;

      if (draftEl && draftEl.parentNode) draftEl.parentNode.removeChild(draftEl);
      if (draftSvg && draftSvg.parentNode) draftSvg.parentNode.removeChild(draftSvg);
      draftEl = null;
      draftSvg = null;

      if (finishedMode === 'drag-arrow-handle') {
        activeArrow = null;
        activeArrowHandle = null;
        if (callbacks.onMutate) callbacks.onMutate();
        return;
      }

      if (finishedMode === 'move-rect') {
        var clickedRect = activeRect;
        activeRect = null;
        if (!hasDragged && clickedRect && callbacks.onSelectAnno) {
          callbacks.onSelectAnno(clickedRect.id);
        } else if (callbacks.onMutate) {
          callbacks.onMutate();
        }
        return;
      }

      if (finishedMode === 'resize-rect') {
        activeRect = null;
        if (callbacks.onMutate) callbacks.onMutate();
        return;
      }

      if (finishedMode === 'move-pin' || finishedMode === 'resize-pin') {
        if (activePin) activePin._cropSig = '';
        activePin = null;
        if (callbacks.onMutate) callbacks.onMutate();
        return;
      }

      if (finishedMode === 'move-callout') {
        var clickedAnno = activeCallout;
        var clickedEl = activeCalloutEl;
        activeCallout = null;
        activeCalloutEl = null;
        if (!hasDragged && clickedAnno && clickedEl) {
          openCalloutInlineEditor(clickedEl, clickedAnno);
        } else if (callbacks.onMutate) {
          callbacks.onMutate();
        }
        return;
      }

      if (finishedMode === 'create-arrow') {
        var dist = Math.hypot(pos.x - startX, pos.y - startY);
        if (dist >= 0.02 && callbacks.onNewArrow) {
          callbacks.onNewArrow({
            x1: startX,
            y1: startY,
            x2: pos.x,
            y2: pos.y,
            cx: (startX + pos.x) / 2,
            cy: (startY + pos.y) / 2
          });
        }
        return;
      }

      var x = Math.min(startX, pos.x);
      var y = Math.min(startY, pos.y);
      var w = Math.abs(pos.x - startX);
      var h = Math.abs(pos.y - startY);

      if (finishedMode === 'create-rect') {
        if (w >= 0.015 && h >= 0.015 && callbacks.onNewRect) {
          callbacks.onNewRect({ x: x, y: y, w: w, h: h });
        }
        return;
      }

      if (finishedMode === 'create-blur') {
        if (w >= 0.015 && h >= 0.015 && callbacks.onNewBlur) {
          callbacks.onNewBlur({ x: x, y: y, w: w, h: h });
        }
        return;
      }

      if (finishedMode === 'create-box') {
        if (w < 0.018 && h < 0.018) {
          w = 0.13;
          h = 0.11;
          x = Math.max(0.01, Math.min(1 - w - 0.01, startX - w / 2));
          y = Math.max(0.01, Math.min(1 - h - 0.01, startY - h / 2));
        }
        if (callbacks.onNewBox) callbacks.onNewBox({ x: x, y: y, w: w, h: h });
      }
    });
  }

  /* ========================================================================
     Full-Resolution Pixel Lightbox (100% - 500% Pan & Zoom + Pin Toggle)
     ======================================================================== */
  var lbState = {
    isOpen: false,
    scale: 1,
    tx: 0,
    ty: 0,
    showPins: true,
    dragging: false,
    lastX: 0,
    lastY: 0,
    screenObj: null,
    clausePrefix: '1.1',
    caption: ''
  };

  function applyLightboxTransform() {
    var wrap = document.getElementById('lb-canvas-wrap');
    var zoomLabel = document.getElementById('lb-zoom-label');
    if (!wrap) return;
    wrap.style.transform = 'translate(' + lbState.tx + 'px, ' + lbState.ty + 'px) scale(' + lbState.scale + ')';
    if (zoomLabel) {
      zoomLabel.textContent = Math.round(lbState.scale * 100) + '%';
    }
  }

  function renderLightboxOverlay() {
    var host = document.getElementById('lb-overlay-host');
    var toggleBtn = document.getElementById('lb-toggle-pins');
    if (!host) return;

    var scr = lbState.screenObj;
    var hasAnnotations = Boolean(scr && ((scr.pins && scr.pins.length) || (scr.annotations && scr.annotations.length)));
    host.innerHTML = scr ? renderScreenOverlayHtml(scr, lbState.clausePrefix, lbState.showPins, false, null) : '';

    if (toggleBtn) {
      var Icons = window.NeoSRS.Icons;
      toggleBtn.style.display = hasAnnotations ? 'inline-flex' : 'none';
      if (Icons) {
        toggleBtn.innerHTML = lbState.showPins
          ? Icons.icon('eyeOff', 14) + ' ซ่อนกรอบชี้จุด'
          : Icons.icon('eye', 14) + ' แสดงกรอบชี้จุด';
      } else {
        toggleBtn.textContent = lbState.showPins ? 'ซ่อนกรอบชี้จุด' : 'แสดงกรอบชี้จุด';
      }
    }
  }

  function openLightbox(opts) {
    var modal = document.getElementById('pixel-lightbox');
    var imgEl = document.getElementById('lb-image');
    var titleEl = document.getElementById('lb-title');
    if (!modal || !imgEl) return;

    lbState.isOpen = true;
    lbState.scale = opts.initialScale || 1;
    lbState.tx = 0;
    lbState.ty = 0;
    lbState.showPins = true;
    lbState.clausePrefix = opts.clausePrefix || '1.1';
    lbState.caption = opts.caption || 'ภาพหน้าจอความละเอียดต้นฉบับ (Lossless 100%)';
    lbState.screenObj = {
      id: 'lb_' + Date.now(),
      imageDataUrl: opts.imageDataUrl || '',
      imageWidth: opts.imageWidth || 1920,
      imageHeight: opts.imageHeight || 1080,
      pins: opts.pins || [],
      annotations: opts.annotations || [],
      spotlight: Boolean(opts.spotlight)
    };

    imgEl.src = lbState.screenObj.imageDataUrl;
    if (titleEl) {
      titleEl.textContent = lbState.caption;
    }

    renderLightboxOverlay();
    applyLightboxTransform();
    modal.classList.add('open');
  }

  function closeLightbox() {
    var modal = document.getElementById('pixel-lightbox');
    if (modal) modal.classList.remove('open');
    lbState.isOpen = false;
  }

  function initLightboxEvents() {
    var viewport = document.getElementById('lb-viewport');
    var btnIn = document.getElementById('lb-zoom-in');
    var btnOut = document.getElementById('lb-zoom-out');
    var btnReset = document.getElementById('lb-zoom-reset');
    var btnToggle = document.getElementById('lb-toggle-pins');
    var btnClose = document.getElementById('lb-close');

    function setZoom(nextScale) {
      lbState.scale = Math.max(0.5, Math.min(5, nextScale));
      if (lbState.scale === 1) {
        lbState.tx = 0;
        lbState.ty = 0;
      }
      applyLightboxTransform();
    }

    if (btnIn) btnIn.addEventListener('click', function () { setZoom(lbState.scale + 0.35); });
    if (btnOut) btnOut.addEventListener('click', function () { setZoom(lbState.scale - 0.35); });
    if (btnReset) btnReset.addEventListener('click', function () { lbState.tx = 0; lbState.ty = 0; setZoom(1); });
    if (btnToggle) {
      btnToggle.addEventListener('click', function () {
        lbState.showPins = !lbState.showPins;
        renderLightboxOverlay();
      });
    }
    if (btnClose) btnClose.addEventListener('click', closeLightbox);

    if (viewport) {
      viewport.addEventListener('wheel', function (e) {
        if (!lbState.isOpen) return;
        e.preventDefault();
        var delta = e.deltaY < 0 ? 0.25 : -0.25;
        setZoom(lbState.scale + delta);
      }, { passive: false });

      viewport.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        lbState.dragging = true;
        lbState.lastX = e.clientX;
        lbState.lastY = e.clientY;
        viewport.classList.add('dragging');
      });

      window.addEventListener('mousemove', function (e) {
        if (!lbState.dragging) return;
        lbState.tx += e.clientX - lbState.lastX;
        lbState.ty += e.clientY - lbState.lastY;
        lbState.lastX = e.clientX;
        lbState.lastY = e.clientY;
        applyLightboxTransform();
      });

      window.addEventListener('mouseup', function () {
        if (!lbState.dragging) return;
        lbState.dragging = false;
        viewport.classList.remove('dragging');
      });
    }

    window.addEventListener('keydown', function (e) {
      if (!lbState.isOpen) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === '+' || e.key === '=') setZoom(lbState.scale + 0.35);
      if (e.key === '-') setZoom(lbState.scale - 0.35);
      if (e.key === '0') { lbState.tx = 0; lbState.ty = 0; setZoom(1); }
    });
  }

  window.NeoSRS = window.NeoSRS || {};
  window.NeoSRS.Annotator = {
    ensureScreenCrops: ensureScreenCrops,
    renderScreenOverlayHtml: renderScreenOverlayHtml,
    renderPinsOverlayHtml: renderPinsOverlayHtml,
    bindStageInteractions: bindStageInteractions,
    openLightbox: openLightbox,
    closeLightbox: closeLightbox,
    initLightboxEvents: initLightboxEvents
  };
})();
