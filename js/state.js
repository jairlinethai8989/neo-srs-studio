/* ==========================================================================
   Neo Network — Smart SRS Studio
   Module: State, Security Sanitizers, ISO Presets & IndexedDB Storage
   ========================================================================== */
(function () {
  'use strict';

  var APP_VERSION = 'v1.3.0';
  var ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
  var MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25 MB per lossless screenshot

  var MODULE_PRESETS = [
    'ผู้ดูแลระบบ',
    'NeoHosOPD',
    'NeoHosIPD',
    'เวชระเบียน',
    'Triage / คัดกรอง',
    'ห้องแพทย์',
    'ห้องยา / เภสัชกรรม',
    'การเงิน / ห้องบัตร',
    'LAB / ห้องปฏิบัติการ',
    'X-RAY / รังสีวิทยา',
    'ห้องทันตกรรม',
    'แพทย์แผนไทย / กายภาพ'
  ];

  var SCREEN_PATH_PRESETS = [
    'ผู้ดูแลระบบ / Main Setting',
    'ผู้ดูแลระบบ / Main Setting / Profile',
    'ผู้ดูแลระบบ / แก้ไขผู้ใช้งาน',
    'เวชระเบียน / ลงทะเบียนผู้ป่วยใหม่',
    'Triage / ซักประวัติคัดกรองเบื้องต้น',
    'ห้องแพทย์ / บันทึกการตรวจรักษา (OPD)',
    'NeoHosIPD / บันทึกเวชระเบียนผู้ป่วยใน'
  ];

  /* ISO/IEC 27001:2022 (Neo Network IP-MS-15) 1-Click Security Presets */
  var ISO_SECURITY_PRESETS = [
    {
      id: 'upload_val',
      label: 'อัปโหลดไฟล์ / รูปภาพ',
      clause: 'Input Validation (IP-MS-15 ข้อ 5.2 / 5.4.1)',
      detail: 'ตรวจสอบไฟล์นำเข้าฝั่ง Server ทุกครั้ง จำกัดเฉพาะนามสกุล .png, .jpg ขนาดไม่เกิน 2 MB และตรวจสอบ MIME Type จริงก่อนบันทึก'
    },
    {
      id: 'rbac_auth',
      label: 'สิทธิ์ผู้ใช้งาน (Auth & RBAC)',
      clause: 'Authentication & Authorization (IP-MS-15 ข้อ 5.2)',
      detail: 'ตรวจสอบสถานะการยืนยันตัวตน (Session) และสิทธิ์ตามบทบาทหน้าที่ (Role) ทั้งการแสดงผลปุ่มบนหน้าจอและการเรียก API'
    },
    {
      id: 'audit_log',
      label: 'บันทึกประวัติ (Audit Log)',
      clause: 'Security Audit Logging (IP-MS-15 ข้อ 5.2)',
      detail: 'บันทึก Log เหตุการณ์สำคัญ ได้แก่ การเข้า-ออกจากระบบ (Login/Logout) และการเพิ่มหรือแก้ไขข้อมูลผู้ใช้งาน/ไฟล์ลายเซ็น'
    },
    {
      id: 'pdpa_storage',
      label: 'ข้อมูลส่วนบุคคล / ลายเซ็น (PDPA)',
      clause: 'Data Protection & Least Privilege (IP-MS-15 ข้อ 5.2 / 5.3)',
      detail: 'แยกจัดเก็บไฟล์ลายเซ็นและข้อมูลส่วนบุคคลในพื้นที่จำกัดสิทธิ์ (Private Storage) ห้ามเปิดเข้าถึงผ่าน Public URL โดยไม่ตรวจสอบสิทธิ์'
    },
    {
      id: 'safe_error_test',
      label: 'จัดการ Error & ข้อมูลทดสอบจำลอง',
      clause: 'Safe Error Handling & Test Data (IP-MS-15 ข้อ 5.4.3 / 5.5)',
      detail: 'ไม่แสดงข้อความ Technical Error/Stack Trace แก่ผู้ใช้งาน และทดสอบบนสภาพแวดล้อม Test ด้วยข้อมูลจำลอง (Synthetic/Masked Data) เท่านั้น'
    }
  ];

  var PIN_KINDS = {
    fix: { label: 'แก้ไข / ลบจุดซ้ำซ้อน', shortLabel: 'แก้ไข/ลบออก' },
    add: { label: 'เพิ่มปุ่ม / ฟีเจอร์ใหม่', shortLabel: 'เพิ่มใหม่' },
    change: { label: 'ปรับเงื่อนไข / การแสดงผล', shortLabel: 'ปรับเงื่อนไข' }
  };

  /* Strict XSS-safe HTML escaping (IP-MS-15 Rule 1) */
  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* Safe JSON serialization for embedding inside <script> tags */
  function safeJsonEmbed(obj) {
    return JSON.stringify(obj)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
  }

  function formatThaiDateToday() {
    var now = new Date();
    var dd = String(now.getDate()).padStart(2, '0');
    var mm = String(now.getMonth() + 1).padStart(2, '0');
    var yyyy = now.getFullYear() + 543;
    return dd + '/' + mm + '/' + yyyy;
  }

  function generateReqCode() {
    var now = new Date();
    var yy = String(now.getFullYear() + 543).slice(-2);
    var mm = String(now.getMonth() + 1).padStart(2, '0');
    var dd = String(now.getDate()).padStart(2, '0');
    return 'SRS-' + yy + mm + dd + '-01';
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  /* Validate uploaded/pasted image file before reading */
  function validateImageFile(file) {
    if (!file) {
      return { ok: false, message: 'ไม่พบไฟล์รูปภาพใน Clipboard หรือการอัปโหลด' };
    }
    if (ALLOWED_IMAGE_TYPES.indexOf(file.type) === -1) {
      return { ok: false, message: 'รองรับเฉพาะไฟล์ภาพ PNG, JPG หรือ WebP เท่านั้น' };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, message: 'ขนาดไฟล์ภาพเกิน 25 MB กรุณาแคปเฉพาะหน้าจอที่ต้องการ' };
    }
    return { ok: true };
  }

  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var check = validateImageFile(file);
      if (!check.ok) {
        reject(new Error(check.message));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var dataUrl = reader.result;
        var img = new Image();
        img.onload = function () {
          resolve({
            dataUrl: dataUrl,
            width: img.naturalWidth,
            height: img.naturalHeight,
            mimeType: file.type
          });
        };
        img.onerror = function () {
          reject(new Error('ไม่สามารถอ่านข้อมูลพิกเซลของรูปภาพนี้ได้'));
        };
        img.src = dataUrl;
      };
      reader.onerror = function () {
        reject(new Error('เกิดข้อผิดพลาดระหว่างอ่านไฟล์รูปภาพ'));
      };
      reader.readAsDataURL(file);
    });
  }

  var DEFAULT_HEADER_FOOTER = {
    companyTh: 'บริษัท นีโอเน็ตเวิร์ค จำกัด',
    companyEn: 'NEO NETWORK',
    companyEnCover: 'Neo network Co.,Ltd',
    headerSubtitle: 'Software Requirement Specification',
    confidentiality: 'Internal Use Only',
    footerText: 'บริษัท นีโอเน็ตเวิร์ค จำกัด  261/95 ถนนจรัญสนิทวงศ์ 29/1 แขวงบางขุนศรี เขตบางกอกน้อย กรุงเทพมหานคร 10700  โทร. 02-866-7818',
    showHeader: true,
    showFooter: true,
    showPageNumber: true,
    showReqIdInHeader: true,
    customLogoDataUrl: ''
  };

  function getSavedHeaderFooter() {
    var base = JSON.parse(JSON.stringify(DEFAULT_HEADER_FOOTER));
    try {
      var raw = localStorage.getItem('neo_srs_header_footer');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          Object.keys(base).forEach(function (k) {
            if (parsed[k] !== undefined) base[k] = parsed[k];
          });
        }
      }
    } catch (_e) { /* ignore */ }
    return base;
  }

  function saveDefaultHeaderFooter(hf) {
    try {
      localStorage.setItem('neo_srs_header_footer', JSON.stringify(hf));
      return true;
    } catch (_e) {
      return false;
    }
  }

  function createBlankProject() {
    var savedAuthor = '';
    try {
      savedAuthor = localStorage.getItem('neo_srs_author') || 'ยชญ์สุธา น่วมสกนธ์';
    } catch (_e) {
      savedAuthor = 'ยชญ์สุธา น่วมสกนธ์';
    }

    var hf = getSavedHeaderFooter();
    return {
      docNo: 'FM-SA-01-01 (REV.00)',
      reqId: generateReqCode(),
      confidentiality: hf.confidentiality || 'Internal Use Only',
      version: '1.0',
      author: savedAuthor,
      docDate: formatThaiDateToday(),
      status: 'พร้อมส่งโปรแกรมเมอร์',
      moduleName: 'ผู้ดูแลระบบ',
      screenPath: 'ผู้ดูแลระบบ / Main Setting',
      summary: '',
      autoSyncSummary: true,
      selectedIsoIds: ['rbac_auth', 'audit_log', 'safe_error_test'],
      customTechNote: '',
      headerFooter: hf,
      screens: []
    };
  }

  /* Auto-build single summary string from all pin items so SA never types twice */
  function buildAutoSummary(project) {
    var phrases = [];
    (project.screens || []).forEach(function (scr) {
      (scr.pins || []).forEach(function (pin) {
        var text = (pin.shortTitle || pin.detail || '').trim();
        if (text && phrases.indexOf(text) === -1) {
          phrases.push(text);
        }
      });
    });
    return phrases.join(', ');
  }

  /* ========================================================================
     IndexedDB Storage for Large Uncompressed Full-HD / 4K Screenshots
     ======================================================================== */
  var DB_NAME = 'NeoSmartSRS_StandaloneDB';
  var DB_VERSION = 1;
  var STORE_NAME = 'projects';

  function openDb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      var req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = function (e) {
        resolve(e.target.result);
      };
      req.onerror = function () {
        reject(new Error('Failed to open IndexedDB'));
      };
    });
  }

  function saveDraftToDb(project) {
    try {
      if (project && project.author) {
        localStorage.setItem('neo_srs_author', project.author);
      }
    } catch (_e) { /* ignore storage restrictions */ }

    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        var store = tx.objectStore(STORE_NAME);
        store.put(project, 'current_draft');
        tx.oncomplete = function () {
          db.close();
          resolve(true);
        };
        tx.onerror = function () {
          db.close();
          reject(new Error('Failed to save draft'));
        };
      });
    }).catch(function () {
      return false;
    });
  }

  function loadDraftFromDb() {
    return openDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(STORE_NAME, 'readonly');
        var store = tx.objectStore(STORE_NAME);
        var getReq = store.get('current_draft');
        getReq.onsuccess = function () {
          db.close();
          resolve(getReq.result || null);
        };
        getReq.onerror = function () {
          db.close();
          resolve(null);
        };
      });
    }).catch(function () {
      return null;
    });
  }

  window.NeoSRS = window.NeoSRS || {};
  window.NeoSRS.State = {
    APP_VERSION: APP_VERSION,
    MODULE_PRESETS: MODULE_PRESETS,
    SCREEN_PATH_PRESETS: SCREEN_PATH_PRESETS,
    ISO_SECURITY_PRESETS: ISO_SECURITY_PRESETS,
    PIN_KINDS: PIN_KINDS,
    DEFAULT_HEADER_FOOTER: DEFAULT_HEADER_FOOTER,
    getSavedHeaderFooter: getSavedHeaderFooter,
    saveDefaultHeaderFooter: saveDefaultHeaderFooter,
    escapeHtml: escapeHtml,
    safeJsonEmbed: safeJsonEmbed,
    formatThaiDateToday: formatThaiDateToday,
    uid: uid,
    readFileAsDataUrl: readFileAsDataUrl,
    createBlankProject: createBlankProject,
    buildAutoSummary: buildAutoSummary,
    saveDraftToDb: saveDraftToDb,
    loadDraftFromDb: loadDraftFromDb
  };
})();
