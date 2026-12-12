/* ==========================================================================
   Neo Network — Smart SRS Studio
   Module: Crisp 1920x1080 Full-HD Demo Generator (Matches User's Real SRS)
   ========================================================================== */
(function () {
  'use strict';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawNeoHosBase(ctx, dimBackground) {
    var W = 1920;
    var H = 1080;

    // App background
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, W, H);

    // Top Navigation Bar (NeoHosOPD Blue)
    var grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, '#0f346c');
    grad.addColorStop(1, '#1e5bb8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 64);

    // Brand circle + NeoHosOPD title
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(40, 32, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic bold 20px Georgia, serif';
    ctx.fillText('n', 34, 39);

    ctx.font = 'bold 22px Segoe UI, Tahoma, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Neo', 66, 39);
    ctx.fillStyle = '#fca5a5';
    ctx.fillText('HosOPD', 110, 39);

    // Top-right user chip & duplicate Logout button!
    roundRect(ctx, 1560, 14, 152, 36, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 16px Segoe UI, Tahoma, sans-serif';
    ctx.fillText('👤 jair linethai ⚙', 1574, 37);

    // Duplicate Logout button on Topbar (Target of Pin 1.1.1!)
    roundRect(ctx, 1724, 14, 124, 36, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 16px Segoe UI, Tahoma, sans-serif';
    ctx.fillText('↪ Logout', 1744, 37);

    // Fullscreen icon
    roundRect(ctx, 1860, 14, 40, 36, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('⛶', 1872, 38);

    // Module Grid Cards (5 columns x 2 rows)
    var modules = [
      { title: 'Triage', sub: 'ระบบคัดกรองผู้ป่วยเบื้องต้น (Triage)', color: '#1d4ed8' },
      { title: 'เวชระเบียน', sub: 'ระบบเวชระเบียนผู้ป่วย (Medical Record)', color: '#0369a1' },
      { title: 'Screening', sub: 'ระบบห้องพยาบาล / ซักประวัติ', color: '#0f766e' },
      { title: 'ห้องแพทย์', sub: 'ระบบห้องตรวจแพทย์ (Doctor Workbench)', color: '#1e40af' },
      { title: 'ห้องกายภาพ', sub: 'ระบบงานกายภาพบำบัด', color: '#4338ca' },
      { title: 'หัตถการ', sub: 'ระบบงานหัตถการและฉุกเฉิน', color: '#0284c7' },
      { title: 'แพทย์แผนไทย', sub: 'ทะเบียนบริการแพทย์แผนไทย', color: '#0d9488' },
      { title: 'LAB', sub: 'ระบบห้องปฏิบัติการ LAB', color: '#2563eb' },
      { title: 'X-RAY', sub: 'ระบบห้องรังสีวิทยา X-RAY', color: '#1d4ed8' },
      { title: 'ห้องทันตกรรม', sub: 'ระบบห้องทันตกรรม', color: '#0891b2' }
    ];

    var startX = 48;
    var startY = 98;
    var cardW = 348;
    var cardH = 420;
    var gapX = 20;
    var gapY = 26;

    modules.forEach(function (m, idx) {
      var col = idx % 5;
      var row = Math.floor(idx / 5);
      var x = startX + col * (cardW + gapX);
      var y = startY + row * (cardH + gapY);

      roundRect(ctx, x, y, cardW, cardH, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Banner header inside module card
      roundRect(ctx, x + 10, y + 10, cardW - 20, 290, 6);
      var cGrad = ctx.createLinearGradient(x, y, x + cardW, y + 290);
      cGrad.addColorStop(0, m.color);
      cGrad.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = cGrad;
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      roundRect(ctx, x + 24, y + 24, 170, 40, 6);
      ctx.fill();
      ctx.fillStyle = m.color;
      ctx.font = 'bold 20px Tahoma, sans-serif';
      ctx.fillText(m.title, x + 38, y + 51);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 22px Tahoma, sans-serif';
      ctx.fillText(m.title, x + 20, y + 340);

      ctx.fillStyle = '#64748b';
      ctx.font = '16px Tahoma, sans-serif';
      ctx.fillText(m.sub, x + 20, y + 372);
    });

    // Bottom Status Footer Bar (Sharp Version Number that was unreadable in Word!)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, H - 38, W, 38);
    ctx.strokeStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(0, H - 38);
    ctx.lineTo(W, H - 38);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = '600 15px Tahoma, sans-serif';
    ctx.fillText('NeoHos โรงพยาบาลรามาธิบดี (Test Environment - Synthetic Data)', 24, H - 14);
    ctx.font = 'bold 15px Consolas, monospace';
    ctx.fillStyle = '#0f2d5c';
    ctx.fillText('V2.69.12.08.0410', W - 175, H - 14);

    if (dimBackground) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
      ctx.fillRect(0, 64, W, H - 64);
    }
  }

  /* Screen 1: Main Setting with open user dropdown showing duplicate Logout */
  function renderScreen1DataUrl() {
    var canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    var ctx = canvas.getContext('2d');

    drawNeoHosBase(ctx, false);

    // User profile dropdown menu open at top-right
    var dx = 1525;
    var dy = 58;
    var dw = 235;
    var dh = 236;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    roundRect(ctx, dx, dy, dw, dh, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    roundRect(ctx, dx, dy, dw, dh, 8);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16px Tahoma, sans-serif';
    ctx.fillText('jair linethai', dx + 18, dy + 32);

    ctx.fillStyle = '#475569';
    ctx.font = '14.5px Tahoma, sans-serif';
    ctx.fillText('🏥 ตึกตรวจรวม ห้อง OPD', dx + 18, dy + 62);
    ctx.fillText('🛏 ทุก Ward', dx + 18, dy + 90);
    ctx.fillText('🩺 คลินิกทั่วไป', dx + 18, dy + 118);

    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(dx + 12, dy + 136);
    ctx.lineTo(dx + dw - 12, dy + 136);
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.font = '600 15.5px Tahoma, sans-serif';
    ctx.fillText('⚙  แก้ไขโปรไฟล์', dx + 18, dy + 166);

    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(dx + 12, dy + 184);
    ctx.lineTo(dx + dw - 12, dy + 184);
    ctx.stroke();

    // Second logout button inside dropdown
    roundRect(ctx, dx + 10, dy + 193, dw - 20, 34, 6);
    ctx.fillStyle = '#fef2f2';
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 15.5px Tahoma, sans-serif';
    ctx.fillText('↪  ออกจากระบบ', dx + 18, dy + 216);

    return canvas.toDataURL('image/png');
  }

  /* Screen 2: Profile Edit Modal missing the "นำเข้าลายเซ็น" button */
  function renderScreen2DataUrl() {
    var canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    var ctx = canvas.getContext('2d');

    drawNeoHosBase(ctx, true);

    // Centered Modal: แก้ไข Profile
    var mx = 560;
    var my = 115;
    var mw = 800;
    var mh = 835;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 32;
    roundRect(ctx, mx, my, mw, mh, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    // Modal Header
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px Tahoma, sans-serif';
    ctx.fillText('แก้ไข Profile', mx + 28, my + 44);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '22px sans-serif';
    ctx.fillText('✕', mx + mw - 42, my + 44);

    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(mx, my + 64);
    ctx.lineTo(mx + mw, my + 64);
    ctx.stroke();

    // Tabs
    ctx.fillStyle = '#1d5bbf';
    ctx.font = 'bold 16px Tahoma, sans-serif';
    ctx.fillText('ข้อมูลส่วนบุคคล', mx + 28, my + 100);
    ctx.fillRect(mx + 28, my + 110, 118, 3);

    ctx.fillStyle = '#64748b';
    ctx.font = '16px Tahoma, sans-serif';
    ctx.fillText('เปลี่ยนรหัสผ่าน', mx + 176, my + 100);

    // Left column: Avatar + Signature preview
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(mx + 155, my + 220, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0284c7';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('👨‍⚕️', mx + 130, my + 236);

    roundRect(ctx, mx + 65, my + 305, 180, 38, 6);
    ctx.fillStyle = '#0284c7';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Tahoma, sans-serif';
    ctx.fillText('📷 Capture / Import', mx + 82, my + 329);

    // Signature Box
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 15px Tahoma, sans-serif';
    ctx.fillText('ลายมือชื่ออิเล็กทรอนิกส์ (Signature)', mx + 45, my + 392);

    roundRect(ctx, mx + 45, my + 406, 230, 130, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px Tahoma, sans-serif';
    ctx.fillText('ยังไม่มีลายเซ็น', mx + 110, my + 476);

    // Currently ONLY has "สร้างลายเซ็น" button (missing "นำเข้าลายเซ็น" next to it!)
    roundRect(ctx, mx + 45, my + 552, 118, 38, 6);
    ctx.fillStyle = '#0284c7';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Tahoma, sans-serif';
    ctx.fillText('✍ สร้างลายเซ็น', mx + 55, my + 576);

    // Empty dashed slot showing where "นำเข้าลายเซ็น" will go
    roundRect(ctx, mx + 172, my + 552, 122, 38, 6);
    ctx.fillStyle = '#f1f5f9';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Right column: Form fields (Synthetic test data per IP-MS-15!)
    var fields = [
      { label: 'คำนำหน้า *', val: 'คุณ' },
      { label: 'ชื่อ *', val: 'ผู้ทดสอบระบบ (Mock)' },
      { label: 'นามสกุล *', val: 'นีโอเน็ตเวิร์ค' },
      { label: 'เลขที่ใบประกอบวิชาชีพ', val: 'ว.99999 (ข้อมูลจำลอง)' },
      { label: 'ตำแหน่งหลัก *', val: 'แพทย์' },
      { label: 'แผนก', val: 'OPD อายุรกรรม' }
    ];

    fields.forEach(function (f, i) {
      var fy = my + 145 + i * 86;
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 14.5px Tahoma, sans-serif';
      ctx.fillText(f.label, mx + 330, fy);

      roundRect(ctx, mx + 330, fy + 10, 430, 42, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '15.5px Tahoma, sans-serif';
      ctx.fillText(f.val, mx + 344, fy + 37);
    });

    // Save button at bottom
    roundRect(ctx, mx + 330, my + 748, 210, 44, 6);
    ctx.fillStyle = '#1d5bbf';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Tahoma, sans-serif';
    ctx.fillText('💾 บันทึกข้อมูลส่วนบุคคล', mx + 348, my + 776);

    return canvas.toDataURL('image/png');
  }

  /* Reference Modal Crop: "นำเข้าลายเซ็น" from ผู้ดูแลระบบ / แก้ไขผู้ใช้งาน */
  function renderRefSignatureModalDataUrl() {
    var canvas = document.createElement('canvas');
    canvas.width = 680;
    canvas.height = 420;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 680, 420);

    roundRect(ctx, 24, 20, 632, 380, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 19px Tahoma, sans-serif';
    ctx.fillText('นำเข้าลายเซ็น (ต้นแบบจากหน้า ผู้ดูแลระบบ / แก้ไขผู้ใช้งาน)', 44, 56);

    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(24, 74);
    ctx.lineTo(656, 74);
    ctx.stroke();

    roundRect(ctx, 48, 94, 584, 195, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '16px Tahoma, sans-serif';
    ctx.fillText('พื้นที่แสดงตัวอย่างรูปภาพลายเซ็น (.png / .jpg)', 185, 198);

    // Choose File button
    roundRect(ctx, 48, 306, 126, 36, 5);
    ctx.fillStyle = '#16a34a';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Tahoma, sans-serif';
    ctx.fillText('📁 Choose File', 62, 329);

    ctx.fillStyle = '#64748b';
    ctx.font = '14px Tahoma, sans-serif';
    ctx.fillText('No file chosen (รองรับ PNG, JPG ไม่เกิน 2 MB)', 188, 329);

    // Confirm / Cancel buttons
    roundRect(ctx, 456, 352, 88, 34, 5);
    ctx.fillStyle = '#0284c7';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Tahoma, sans-serif';
    ctx.fillText('✓ ตกลง', 476, 374);

    roundRect(ctx, 554, 352, 78, 34, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Tahoma, sans-serif';
    ctx.fillText('✕ ปิด', 574, 374);

    return canvas.toDataURL('image/png');
  }

  function createDemoProject() {
    var State = window.NeoSRS.State;
    var shot1 = renderScreen1DataUrl();
    var shot2 = renderScreen2DataUrl();
    var refModal = renderRefSignatureModalDataUrl();

    var project = {
      isDemo: true,
      demoVersion: '1.4.0',
      docNo: 'FM-SA-01-01 (REV.00)',
      reqId: 'SRS-691208-01',
      confidentiality: 'Internal Use Only',
      version: '1.0',
      author: 'ยชญ์สุธา น่วมสกนธ์',
      docDate: State.formatThaiDateToday(),
      status: 'พร้อมส่งโปรแกรมเมอร์',
      moduleName: 'ผู้ดูแลระบบ',
      screenPath: 'ผู้ดูแลระบบ / Main Setting',
      summary: 'แก้ไขปุ่ม Logout ซ้ำซ้อน 2 จุดในหน้าเดียว, ปรับปรุงให้สามารถอัปโหลดลายเซ็นได้เหมือนหน้าแก้ไขผู้ใช้งาน, กำหนดสิทธิ์และบันทึกประวัติการใช้งาน',
      autoSyncSummary: true,
      selectedIsoIds: ['upload_val', 'rbac_auth', 'audit_log', 'pdpa_storage', 'safe_error_test'],
      customTechNote: 'ใช้ Component Modal นำเข้าลายเซ็นตัวเดียวกับหน้า ผู้ดูแลระบบ/แก้ไขผู้ใช้งาน เพื่อลดโค้ดซ้ำซ้อน',
      screens: [
        {
          id: 'scr_demo_1',
          subScreenTitle: 'ผู้ดูแลระบบ / Main Setting (ตัวอย่าง: ปักหมุด + Spotlight + ลูกศรโค้งประ + ข้อความ + กรอบเปล่า)',
          imageDataUrl: shot1,
          imageWidth: 1920,
          imageHeight: 1080,
          spotlight: true,
          annotations: [
            {
              id: 'ar_demo_1',
              type: 'arrow',
              tone: 'fix',
              headStyle: 'single',
              lineStyle: 'dashed',
              x1: 0.925,
              y1: 0.055,
              cx: 0.965,
              cy: 0.195,
              x2: 0.918,
              y2: 0.245
            },
            {
              id: 'co_demo_1',
              type: 'callout',
              tone: 'fix',
              x: 0.67,
              y: 0.145,
              text: 'ลบปุ่ม Logout ด้านบนออก (ซ้ำกับเมนูด้านล่าง)'
            },
            {
              id: 'rc_demo_1',
              type: 'rect',
              tone: 'change',
              fillMode: 'tinted',
              x: 0.895,
              y: 0.962,
              w: 0.10,
              h: 0.036
            }
          ],
          pins: [
            {
              id: 'pin_demo_1',
              kind: 'fix',
              x: 0.79,
              y: 0.01,
              w: 0.175,
              h: 0.275,
              menuName: 'แถบเมนูมุมขวาบน / ปุ่ม Logout',
              shortTitle: 'แก้ไขปุ่ม Logout ซ้ำซ้อน 2 จุดในหน้าเดียว',
              detail: 'ที่หน้าจอ ผู้ดูแลระบบ / Main Setting มีปุ่ม "Logout" บนแถบด้านบน และปุ่ม "ออกจากระบบ" ในเมนูโปรไฟล์ซ้ำซ้อนกัน 2 จุดในหน้าเดียว ให้เอาปุ่ม "Logout" บนแถบมุมขวาบนออก คงไว้เฉพาะปุ่ม "ออกจากระบบ" ในเมนู Dropdown',
              conditionNote: 'เมื่อกดออกจากระบบต้องเคลียร์ Session และบันทึก Audit Log การ Logout ทุกครั้ง',
              refImageDataUrl: ''
            }
          ]
        },
        {
          id: 'scr_demo_2',
          subScreenTitle: 'ผู้ดูแลระบบ / Main Setting / แก้ไข Profile (ตัวอย่าง: ปักหมุด + ลูกศรสองหัว + กรอบใส/ทึบ + ข้อความ + เบลอ + ภาพต้นแบบ)',
          imageDataUrl: shot2,
          imageWidth: 1920,
          imageHeight: 1080,
          spotlight: false,
          annotations: [
            {
              id: 'ar_demo_2',
              type: 'arrow',
              tone: 'add',
              headStyle: 'double',
              lineStyle: 'solid',
              x1: 0.345,
              y1: 0.685,
              cx: 0.382,
              cy: 0.725,
              x2: 0.422,
              y2: 0.685
            },
            {
              id: 'co_demo_2',
              type: 'callout',
              tone: 'add',
              x: 0.39,
              y: 0.77,
              text: 'เพิ่มปุ่มนำเข้าลายเซ็นขนาดเท่ากันข้างปุ่มเดิม'
            },
            {
              id: 'rc_demo_2',
              type: 'rect',
              tone: 'info',
              fillMode: 'outline',
              x: 0.312,
              y: 0.478,
              w: 0.128,
              h: 0.132
            },
            {
              id: 'bl_demo_1',
              type: 'blur',
              x: 0.468,
              y: 0.482,
              w: 0.215,
              h: 0.045
            }
          ],
          pins: [
            {
              id: 'pin_demo_2',
              kind: 'add',
              x: 0.305,
              y: 0.605,
              w: 0.165,
              h: 0.072,
              menuName: 'หน้าต่างแก้ไข Profile / ปุ่มนำเข้าลายเซ็น',
              shortTitle: 'ปรับปรุงให้สามารถอัปโหลดลายเซ็นได้เหมือนหน้าแก้ไขผู้ใช้งาน',
              detail: 'ในหน้าต่าง "แก้ไข Profile" ข้างปุ่ม "สร้างลายเซ็น" ให้เพิ่มปุ่ม "นำเข้าลายเซ็น" เมื่อกดแล้วเปิด Modal เลือกไฟล์รูปภาพลายเซ็นและแสดงตัวอย่างก่อนบันทึก เหมือนหน้า ผู้ดูแลระบบ / แก้ไขผู้ใช้งาน',
              conditionNote: 'อนุญาตเฉพาะไฟล์ .png, .jpg ขนาดไม่เกิน 2 MB และบันทึกได้เฉพาะเจ้าของบัญชีตัวเอง (Self Profile)',
              refImageDataUrl: refModal
            }
          ]
        },
        {
          id: 'scr_demo_3',
          subScreenTitle: 'ข้อกำหนดเพิ่มเติมแบบข้อความ (ตัวอย่างหัวข้อที่ไม่มีภาพประกอบ)',
          imageDataUrl: '',
          imageWidth: 0,
          imageHeight: 0,
          spotlight: false,
          annotations: [],
          pins: [
            {
              id: 'pin_demo_3',
              kind: 'change',
              x: 0.1,
              y: 0.1,
              w: 0.2,
              h: 0.15,
              menuName: 'สิทธิ์ผู้ใช้งาน & Audit Log',
              shortTitle: 'กำหนดสิทธิ์และบันทึกประวัติการใช้งาน',
              detail: 'ตรวจสอบสิทธิ์เจ้าของบัญชีฝั่ง Server ก่อนอนุญาตให้อัปโหลดหรือเปลี่ยนลายเซ็น และบันทึกประวัติการแก้ไข (User ID, เวลา, ชื่อไฟล์) ลงตาราง Audit Log ทุกครั้ง',
              conditionNote: 'ทดสอบบน Test Environment ด้วยข้อมูลจำลองเท่านั้นตามมาตรฐาน IP-MS-15',
              refImageDataUrl: ''
            }
          ]
        }
      ]
    };

    return project;
  }

  window.NeoSRS = window.NeoSRS || {};
  window.NeoSRS.Demo = {
    createDemoProject: createDemoProject
  };
})();
