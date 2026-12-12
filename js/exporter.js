/* ==========================================================================
   Neo Network — Smart SRS Studio
   Module: Exporters (High-Res Vector PDF Print, Single-File Dev HTML, JSON)
   ========================================================================== */
(function () {
  'use strict';

  function sanitizeFilename(text) {
    return String(text || 'SRS')
      .replace(/[\\/:*?"<>|]+/g, '-')
      .replace(/\s+/g, '_')
      .slice(0, 60);
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 300);
  }

  /* 1. Official FM-SA-01-01 Native High-Res PDF Print (Zero Image Compression!) */
  function printOfficialPdf(project) {
    var oldTitle = document.title;
    var fname = 'FM-SA-01-01_' + sanitizeFilename(project.reqId) + '_' + sanitizeFilename(project.screenPath);
    document.title = fname;
    window.print();
    setTimeout(function () {
      document.title = oldTitle;
    }, 600);
  }

  /* 2. Export Self-Contained Single-File Interactive HTML for Programmer */
  function exportStandaloneDevHtml(project) {
    var State = window.NeoSRS.State;
    var Renderer = window.NeoSRS.Renderer;
    var esc = State.escapeHtml;

    var devHtml = Renderer.renderDevSpecHtml(project);
    var a4Html = Renderer.renderOfficialA4Html(project);

    // Prefer pre-bundled raw CSS cache so double-click file:// exports 100% of @page/@media print rules
    var cssText = window.NeoSRS._rawCssCache || '';
    if (!cssText) {
      Array.prototype.forEach.call(document.styleSheets, function (sheet) {
        try {
          Array.prototype.forEach.call(sheet.cssRules || [], function (rule) {
            cssText += rule.cssText + '\n';
          });
        } catch (_e) {
          // Ignore cross-origin font stylesheets
        }
      });
    }

    var screenMap = {};
    (project.screens || []).forEach(function (scr, idx) {
      screenMap[scr.id] = {
        id: scr.id,
        imageDataUrl: scr.imageDataUrl,
        imageWidth: scr.imageWidth || 1920,
        imageHeight: scr.imageHeight || 1080,
        pins: scr.pins || [],
        annotations: scr.annotations || [],
        spotlight: Boolean(scr.spotlight),
        clausePrefix: '1.' + (idx + 1),
        title: scr.subScreenTitle || project.screenPath
      };
    });

    var commitTitle = '[' + (project.reqId || 'SRS') + '] ' + (project.screenPath || '') + ' - ' + Renderer.getEffectiveSummary(project);

    var standaloneDoc =
      '<!DOCTYPE html>\n' +
      '<html lang="th">\n' +
      '<head>\n' +
      '<meta charset="UTF-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
      '<title>' + esc((project.reqId || 'SRS') + ' — ' + (project.screenPath || 'Dev Spec')) + '</title>\n' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
      '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
      '<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Prompt:wght@300;400;500;600;700&family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet">\n' +
      '<style>\n' + cssText + '\n' +
      'html, body { height: auto !important; min-height: 100vh; overflow-x: hidden; overflow-y: auto !important; display: block !important; }\n' +
      '.standalone-shell { min-height: 100vh; display: flex; flex-direction: column; }\n' +
      '.standalone-body { padding: 24px; flex: 1; overflow: visible; }\n' +
      '.view-hidden { display: none !important; }\n' +
      '@media print { #pane-dev { display: none !important; } #pane-a4 { display: block !important; } .standalone-body { padding: 0 !important; } }\n' +
      '</style>\n' +
      '</head>\n' +
      '<body>\n' +
      '<div class="standalone-shell">\n' +
      '  <header class="app-topbar">\n' +
      '    <div class="topbar-left">\n' +
      '      <div class="brand-group">\n' +
      (window.NeoSRS._defaultLogoDataUrl
        ? '        <img src="' + esc(window.NeoSRS._defaultLogoDataUrl) + '" alt="NeoNetwork" class="brand-logo-img">\n'
        : '        <div class="brand-badge">n</div>\n') +
      '        <div class="brand-title">NEO SRS Spec <span class="brand-tag">' + esc(project.reqId) + '</span> <span class="brand-tag">' + esc(State.APP_VERSION || 'v1.3.1') + '</span></div>\n' +
      '      </div>\n' +
      '    </div>\n' +
      '    <div class="topbar-actions">\n' +
      '      <div class="mode-tabs">\n' +
      '        <button type="button" class="mode-tab active" id="tab-dev"><svg class="ui-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg> มุมมองโปรแกรมเมอร์</button>\n' +
      '        <button type="button" class="mode-tab" id="tab-a4"><svg class="ui-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg> เอกสาร FM-SA-01-01 (A4)</button>\n' +
      '      </div>\n' +
      '      <button type="button" class="btn btn-icon-only" id="btn-standalone-theme" title="สลับโหมดสว่าง / มืด"><svg class="ui-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg></button>\n' +
      '      <button type="button" class="btn btn-secondary" onclick="window.print()"><svg class="ui-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg> พิมพ์ A4</button>\n' +
      '    </div>\n' +
      '  </header>\n' +
      '  <main class="standalone-body">\n' +
      '    <div id="pane-dev">' + devHtml + '</div>\n' +
      '    <div id="pane-a4" class="view-hidden">' + a4Html + '</div>\n' +
      '  </main>\n' +
      '</div>\n' +
      '<div class="lightbox" id="pixel-lightbox" role="dialog" aria-modal="true">\n' +
      '  <div class="lightbox-bar">\n' +
      '    <div id="lb-title" style="font-weight:600;font-size:14px;">ภาพความละเอียดต้นฉบับ</div>\n' +
      '    <div class="lightbox-controls">\n' +
      '      <button type="button" class="btn btn-ghost-dark btn-sm" id="lb-toggle-pins">ซ่อนกรอบชี้จุด</button>\n' +
      '      <button type="button" class="btn btn-ghost-dark btn-sm" id="lb-zoom-out">−</button>\n' +
      '      <span id="lb-zoom-label" style="font-family:monospace;min-width:48px;text-align:center;">100%</span>\n' +
      '      <button type="button" class="btn btn-ghost-dark btn-sm" id="lb-zoom-in">+</button>\n' +
      '      <button type="button" class="btn btn-ghost-dark btn-sm" id="lb-zoom-reset">100%</button>\n' +
      '      <button type="button" class="btn btn-primary btn-sm" id="lb-close">ปิด (Esc)</button>\n' +
      '    </div>\n' +
      '  </div>\n' +
      '  <div class="lightbox-viewport" id="lb-viewport">\n' +
      '    <div class="lightbox-canvas-wrap" id="lb-canvas-wrap">\n' +
      '      <img id="lb-image" src="" alt="Full Resolution Preview">\n' +
      '      <div id="lb-overlay-host"></div>\n' +
      '    </div>\n' +
      '  </div>\n' +
      '</div>\n' +
      '<div class="toast-box" id="toast-box"></div>\n' +
      '<script>\n' +
      '(function(){\n' +
      '  var SCREENS = ' + State.safeJsonEmbed(screenMap) + ';\n' +
      '  var COMMIT_TITLE = ' + State.safeJsonEmbed(commitTitle) + ';\n' +
      '  var tabDev = document.getElementById("tab-dev");\n' +
      '  var tabA4 = document.getElementById("tab-a4");\n' +
      '  var paneDev = document.getElementById("pane-dev");\n' +
      '  var paneA4 = document.getElementById("pane-a4");\n' +
      '  tabDev.onclick = function(){ tabDev.classList.add("active"); tabA4.classList.remove("active"); paneDev.classList.remove("view-hidden"); paneA4.classList.add("view-hidden"); };\n' +
      '  tabA4.onclick = function(){ tabA4.classList.add("active"); tabDev.classList.remove("active"); paneA4.classList.remove("view-hidden"); paneDev.classList.add("view-hidden"); };\n' +
      '  var thBtn = document.getElementById("btn-standalone-theme");\n' +
      '  if(thBtn){ thBtn.onclick = function(){ var next = document.documentElement.getAttribute("data-theme")==="dark" ? "light" : "dark"; document.documentElement.setAttribute("data-theme", next); }; }\n' +
      '  function toast(msg){ var t=document.getElementById("toast-box"); t.textContent=msg; t.classList.add("show"); setTimeout(function(){t.classList.remove("show");},2400); }\n' +
      '  function esc(s){ return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }\n' +
      '  var lb={open:false,scale:1,tx:0,ty:0,showPins:true,drag:false,lx:0,ly:0,scr:null,prefix:"1.1"};\n' +
      '  function renderPins(){ var h=document.getElementById("lb-overlay-host"); var b=document.getElementById("lb-toggle-pins"); var scr=lb.scr; var hasA=Boolean(scr&&((scr.pins&&scr.pins.length)||(scr.annotations&&scr.annotations.length))); b.style.display=hasA?"inline-flex":"none"; b.textContent=lb.showPins?"ซ่อนกรอบชี้จุด":"แสดงกรอบชี้จุด"; if(!scr){h.innerHTML="";return;} var s="<div class=\\"vector-overlay\\">"; var tc=function(t){return t==="add"?"#059669":(t==="change"?"#d97706":(t==="info"?"#2563eb":"#dc2626"));}; var tt=function(t){return t==="add"?"rgba(5,150,105,0.22)":(t==="change"?"rgba(217,119,6,0.22)":(t==="info"?"rgba(37,99,235,0.22)":"rgba(220,38,38,0.22)"));}; (scr.annotations||[]).forEach(function(a){ if(a.type==="blur") s+="<div class=\\"anno-blur\\" style=\\"left:"+(a.x*100).toFixed(2)+"%;top:"+(a.y*100).toFixed(2)+"%;width:"+(a.w*100).toFixed(2)+"%;height:"+(a.h*100).toFixed(2)+"%;\\"></div>"; }); if(lb.showPins){ (scr.annotations||[]).forEach(function(a){ if(a.type==="rect"){ var c=tc(a.tone), bg=a.fillMode==="solid"?c:(a.fillMode==="tinted"?tt(a.tone):"transparent"); s+="<div class=\\"anno-rect\\" style=\\"left:"+(a.x*100).toFixed(2)+"%;top:"+(a.y*100).toFixed(2)+"%;width:"+(a.w*100).toFixed(2)+"%;height:"+(a.h*100).toFixed(2)+"%;border:2.5px solid "+c+";background:"+bg+";\\"></div>"; } }); var iw=scr.imageWidth||1920, ih=scr.imageHeight||1080, vbW=1000, vbH=Math.max(200,Math.round(1000*(ih/iw))); var ars=(scr.annotations||[]).filter(function(a){return a.type==="arrow";}); if((scr.spotlight&&scr.pins&&scr.pins.length)||ars.length){ s+="<svg class=\\"anno-svg-layer\\" viewBox=\\"0 0 "+vbW+" "+vbH+"\\" preserveAspectRatio=\\"none\\">"; if(ars.length){ s+="<defs><marker id=\\"lb-ah-w\\" viewBox=\\"0 0 12 12\\" refX=\\"9\\" refY=\\"6\\" markerWidth=\\"6\\" markerHeight=\\"6\\" orient=\\"auto-start-reverse\\"><path d=\\"M 0 1 L 11 6 L 0 11 z\\" fill=\\"#fff\\"/></marker><marker id=\\"lb-ah-fix\\" viewBox=\\"0 0 12 12\\" refX=\\"9\\" refY=\\"6\\" markerWidth=\\"5\\" markerHeight=\\"5\\" orient=\\"auto-start-reverse\\"><path d=\\"M 0 1.5 L 10 6 L 0 10.5 z\\" fill=\\"#dc2626\\"/></marker><marker id=\\"lb-ah-add\\" viewBox=\\"0 0 12 12\\" refX=\\"9\\" refY=\\"6\\" markerWidth=\\"5\\" markerHeight=\\"5\\" orient=\\"auto-start-reverse\\"><path d=\\"M 0 1.5 L 10 6 L 0 10.5 z\\" fill=\\"#059669\\"/></marker><marker id=\\"lb-ah-change\\" viewBox=\\"0 0 12 12\\" refX=\\"9\\" refY=\\"6\\" markerWidth=\\"5\\" markerHeight=\\"5\\" orient=\\"auto-start-reverse\\"><path d=\\"M 0 1.5 L 10 6 L 0 10.5 z\\" fill=\\"#d97706\\"/></marker><marker id=\\"lb-ah-info\\" viewBox=\\"0 0 12 12\\" refX=\\"9\\" refY=\\"6\\" markerWidth=\\"5\\" markerHeight=\\"5\\" orient=\\"auto-start-reverse\\"><path d=\\"M 0 1.5 L 10 6 L 0 10.5 z\\" fill=\\"#2563eb\\"/></marker></defs>"; } if(scr.spotlight&&scr.pins&&scr.pins.length){ var d="M 0 0 H "+vbW+" V "+vbH+" H 0 Z "; scr.pins.forEach(function(p){ d+="M "+(p.x*vbW).toFixed(1)+" "+(p.y*vbH).toFixed(1)+" h "+(p.w*vbW).toFixed(1)+" v "+(p.h*vbH).toFixed(1)+" h -"+(p.w*vbW).toFixed(1)+" Z "; }); s+="<path d=\\""+d+"\\" fill=\\"rgba(15,23,42,0.48)\\" fill-rule=\\"evenodd\\"/>"; } ars.forEach(function(ar){ var t=ar.tone||"fix", st=tc(t), cx=(ar.cx!==undefined?ar.cx:(ar.x1+ar.x2)/2), cy=(ar.cy!==undefined?ar.cy:(ar.y1+ar.y2)/2), pd="M "+(ar.x1*vbW).toFixed(1)+" "+(ar.y1*vbH).toFixed(1)+" Q "+(cx*vbW).toFixed(1)+" "+(cy*vbH).toFixed(1)+" "+(ar.x2*vbW).toFixed(1)+" "+(ar.y2*vbH).toFixed(1), ds=ar.lineStyle==="dashed"?" stroke-dasharray=\\"14 9\\"":(ar.lineStyle==="dotted"?" stroke-dasharray=\\"2 9\\"":""), hs=ar.headStyle||"single", me=(hs==="single"||hs==="double")?" marker-end=\\"url(#lb-ah-"+esc(t)+")\\"":"", ms=(hs==="double")?" marker-start=\\"url(#lb-ah-"+esc(t)+")\\"":"", mew=(hs==="single"||hs==="double")?" marker-end=\\"url(#lb-ah-w)\\"":"", msw=(hs==="double")?" marker-start=\\"url(#lb-ah-w)\\"":""; s+="<path d=\\""+pd+"\\" fill=\\"none\\" stroke=\\"#fff\\" stroke-width=\\"6.5\\" stroke-linecap=\\"round\\""+ds+msw+mew+"/>"; s+="<path d=\\""+pd+"\\" fill=\\"none\\" stroke=\\""+st+"\\" stroke-width=\\"3.6\\" stroke-linecap=\\"round\\""+ds+ms+me+"/>"; }); s+="</svg>"; } (scr.annotations||[]).forEach(function(a){ if(a.type==="callout") s+="<div class=\\"anno-callout\\" data-tone=\\""+esc(a.tone||"note")+"\\" style=\\"left:"+(a.x*100).toFixed(2)+"%;top:"+(a.y*100).toFixed(2)+"%;\\">"+esc(a.text)+"</div>"; }); (scr.pins||[]).forEach(function(p,i){ s+="<div class=\\"pin-rect\\" data-kind=\\""+esc(p.kind)+"\\" style=\\"left:"+(p.x*100).toFixed(2)+"%;top:"+(p.y*100).toFixed(2)+"%;width:"+(p.w*100).toFixed(2)+"%;height:"+(p.h*100).toFixed(2)+"%;\\"><span class=\\"pin-badge\\">"+esc(lb.prefix+"."+(i+1))+"</span></div>"; }); } h.innerHTML=s+"</div>"; }\n' +
      '  function applyTf(){ document.getElementById("lb-canvas-wrap").style.transform="translate("+lb.tx+"px,"+lb.ty+"px) scale("+lb.scale+")"; document.getElementById("lb-zoom-label").textContent=Math.round(lb.scale*100)+"%"; }\n' +
      '  function openLb(src,cap,scrObj,prefix){ lb.open=true; lb.scale=1; lb.tx=0; lb.ty=0; lb.showPins=true; lb.scr=scrObj||null; lb.prefix=prefix||"1.1"; document.getElementById("lb-image").src=src; document.getElementById("lb-title").textContent=cap; renderPins(); applyTf(); document.getElementById("pixel-lightbox").classList.add("open"); }\n' +
      '  document.addEventListener("click",function(e){\n' +
      '    var copyBtn=e.target.closest("[data-action=\\"copy-commit-title\\"]");\n' +
      '    if(copyBtn && navigator.clipboard){ navigator.clipboard.writeText(COMMIT_TITLE); toast("คัดลอกหัวข้องานเรียบร้อยแล้ว"); return; }\n' +
      '    var rawEl=e.target.closest("[data-zoom-raw]");\n' +
      '    if(rawEl){ openLb(rawEl.getAttribute("data-zoom-raw"), rawEl.getAttribute("data-zoom-cap")||"ภาพขยาย 100%", null, ""); return; }\n' +
      '    var scrEl=e.target.closest("[data-zoom-screen]");\n' +
      '    if(scrEl){ var info=SCREENS[scrEl.getAttribute("data-zoom-screen")]; if(info) openLb(info.imageDataUrl, info.clausePrefix+" "+info.title+" (Lossless 100%)", info, info.clausePrefix); }\n' +
      '  });\n' +
      '  document.getElementById("lb-close").onclick=function(){ document.getElementById("pixel-lightbox").classList.remove("open"); lb.open=false; };\n' +
      '  document.getElementById("lb-zoom-in").onclick=function(){ lb.scale=Math.min(5,lb.scale+0.35); applyTf(); };\n' +
      '  document.getElementById("lb-zoom-out").onclick=function(){ lb.scale=Math.max(0.5,lb.scale-0.35); applyTf(); };\n' +
      '  document.getElementById("lb-zoom-reset").onclick=function(){ lb.scale=1; lb.tx=0; lb.ty=0; applyTf(); };\n' +
      '  document.getElementById("lb-toggle-pins").onclick=function(){ lb.showPins=!lb.showPins; renderPins(); };\n' +
      '  var vp=document.getElementById("lb-viewport");\n' +
      '  vp.addEventListener("wheel",function(e){ if(!lb.open)return; e.preventDefault(); lb.scale=Math.max(0.5,Math.min(5,lb.scale+(e.deltaY<0?0.25:-0.25))); applyTf(); },{passive:false});\n' +
      '  vp.addEventListener("mousedown",function(e){ lb.drag=true; lb.lx=e.clientX; lb.ly=e.clientY; });\n' +
      '  window.addEventListener("mousemove",function(e){ if(!lb.drag)return; lb.tx+=e.clientX-lb.lx; lb.ty+=e.clientY-lb.ly; lb.lx=e.clientX; lb.ly=e.clientY; applyTf(); });\n' +
      '  window.addEventListener("mouseup",function(){ lb.drag=false; });\n' +
      '  window.addEventListener("keydown",function(e){ if(lb.open&&e.key==="Escape"){ document.getElementById("pixel-lightbox").classList.remove("open"); lb.open=false; } });\n' +
      '})();\n' +
      '<\/script>\n' +
      '</body>\n' +
      '</html>';

    var fname = sanitizeFilename(project.reqId) + '_' + sanitizeFilename(project.screenPath) + '_DevSpec.html';
    var blob = new Blob([standaloneDoc], { type: 'text/html;charset=utf-8' });
    downloadBlob(blob, fname);
  }

  /* 3. Save / Load Project JSON (.neosrs.json) */
  function exportProjectJson(project) {
    var cleanCopy = JSON.parse(JSON.stringify(project, function (key, value) {
      if (key === '_cropSig' || key === '_cropDataUrl') return undefined;
      return value;
    }));
    var fname = sanitizeFilename(project.reqId) + '_project.neosrs.json';
    var blob = new Blob([JSON.stringify(cleanCopy, null, 2)], { type: 'application/json;charset=utf-8' });
    downloadBlob(blob, fname);
  }

  function importProjectJson(file) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error('ไม่พบไฟล์โปรเจกต์'));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(reader.result);
          if (!data || typeof data !== 'object' || !Array.isArray(data.screens)) {
            reject(new Error('รูปแบบไฟล์โปรเจกต์ไม่ถูกต้อง'));
            return;
          }
          resolve(data);
        } catch (_e) {
          reject(new Error('ไม่สามารถอ่านไฟล์ JSON นี้ได้'));
        }
      };
      reader.onerror = function () {
        reject(new Error('เกิดข้อผิดพลาดขณะเปิดไฟล์'));
      };
      reader.readAsText(file);
    });
  }

  window.NeoSRS = window.NeoSRS || {};
  window.NeoSRS.Exporter = {
    printOfficialPdf: printOfficialPdf,
    exportStandaloneDevHtml: exportStandaloneDevHtml,
    exportProjectJson: exportProjectJson,
    importProjectJson: importProjectJson
  };
})();
