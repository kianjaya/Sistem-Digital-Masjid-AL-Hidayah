/* ============================================================================
 * js/ikon.js — Sprite Ikon SVG Lucide (Stroke 1.5px) & Generator QR Code Murni
 * Tanpa CDN eksternal agar muat seketika & bekerja penuh saat offline/PWA
 * ============================================================================ */
(function (global) {
  'use strict';

  var PATHS = {
    masjid: '<path d="M12 3c-2.5 2-4 3.8-4 6h8c0-2.2-1.5-4-4-6Z"/><path d="M5 21V11a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10"/><path d="M3 21h18"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/><path d="M4 21v-7l1-2"/><path d="M20 21v-7l-1-2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/>',
    'plus-circle': '<circle cx="12" cy="12" r="9"/><path d="M12 8v8"/><path d="M8 12h8"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'user-plus': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
    wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
    'arrow-up': '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
    'arrow-down': '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z"/><circle cx="12" cy="13" r="3"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    refresh: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
    'file-text': '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    'file-spreadsheet': '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8"/><path d="M8 17h8"/><path d="M12 11v8"/>',
    'file-check': '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/>',
    'shield-check': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.81.32 1.6.57 2.35a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.73-1.14a2 2 0 0 1 2.11-.45c.75.25 1.54.45 2.35.57A2 2 0 0 1 22 16.92z"/>',
    folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>',
    coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/>',
    'heart-handshake': '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    banknote: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    'book-open': '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 19h2v2h-2zM19 14h2v2h-2z"/>',
    smartphone: '<rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
    tag: '<path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/>'
  };

  function ikon(nama, cls, size) {
    var sz = size || 18;
    var p = PATHS[nama] || PATHS.tag;
    return '<svg class="ico ' + (cls || '') + '" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  /* ==========================================================================
   * Generator QR Code Standar ISO/IEC 18004 (Byte Mode, Level L, Versi 1-10)
   * Menghasilkan SVG QR Code murni yang dapat dipindai kamera HP tanpa internet
   * ========================================================================== */
  var QR_CAP_L = [0, 17, 32, 53, 78, 106, 134, 154, 192, 230, 271];
  var QR_EC_L = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18];
  var QR_BLK_L = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4];
  var QR_ALIGN = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

  var GF_EXP = new Array(512);
  var GF_LOG = new Array(256);
  (function initGF() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255];
  })();

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsEncode(data, nsym) {
    var gen = [1];
    for (var i = 0; i < nsym; i++) {
      var next = new Array(gen.length + 1).fill(0);
      for (var j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        next[j + 1] ^= gfMul(gen[j], GF_EXP[i]);
      }
      gen = next;
    }
    var msg = data.concat(new Array(nsym).fill(0));
    for (var k = 0; k < data.length; k++) {
      var coef = msg[k];
      if (coef !== 0) {
        for (var g = 1; g < gen.length; g++) {
          msg[k + g] ^= gfMul(gen[g], coef);
        }
      }
    }
    return msg.slice(data.length);
  }

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function buatQrSvg(teks, ukuranPx) {
    var sizePx = ukuranPx || 140;
    var bytes = utf8Bytes(String(teks || ' ').slice(0, 260));
    var ver = 1;
    while (ver < 10 && bytes.length > QR_CAP_L[ver]) ver++;

    var dim = ver * 4 + 17;
    var grid = Array.from({ length: dim }, function () { return new Array(dim).fill(0); });
    var used = Array.from({ length: dim }, function () { return new Array(dim).fill(false); });

    function pasangFinder(r0, c0) {
      for (var r = -1; r <= 7; r++) {
        for (var c = -1; c <= 7; c++) {
          var rr = r0 + r, cc = c0 + c;
          if (rr < 0 || rr >= dim || cc < 0 || cc >= dim) continue;
          var hidup = (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
                      (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
                      (r >= 2 && r <= 4 && c >= 2 && c <= 4);
          grid[rr][cc] = hidup ? 1 : 0;
          used[rr][cc] = true;
        }
      }
    }
    pasangFinder(0, 0);
    pasangFinder(0, dim - 7);
    pasangFinder(dim - 7, 0);

    var al = QR_ALIGN[ver];
    for (var ai = 0; ai < al.length; ai++) {
      for (var aj = 0; aj < al.length; aj++) {
        var ar = al[ai], ac = al[aj];
        if (used[ar][ac]) continue;
        for (var dr = -2; dr <= 2; dr++) {
          for (var dc = -2; dc <= 2; dc++) {
            grid[ar + dr][ac + dc] = (Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0)) ? 1 : 0;
            used[ar + dr][ac + dc] = true;
          }
        }
      }
    }

    for (var t = 8; t < dim - 8; t++) {
      if (!used[6][t]) { grid[6][t] = (t % 2 === 0) ? 1 : 0; used[6][t] = true; }
      if (!used[t][6]) { grid[t][6] = (t % 2 === 0) ? 1 : 0; used[t][6] = true; }
    }

    for (var fi = 0; fi < 9; fi++) {
      if (fi !== 6) { used[8][fi] = true; used[fi][8] = true; }
    }
    for (var fj = 0; fj < 8; fj++) {
      used[8][dim - 1 - fj] = true;
      used[dim - 1 - fj][8] = true;
    }
    grid[dim - 8][8] = 1;
    used[dim - 8][8] = true;

    /* Hitung kapasitas modul data total */
    var freeModules = 0;
    for (var mr = 0; mr < dim; mr++) {
      for (var mc = 0; mc < dim; mc++) if (!used[mr][mc]) freeModules++;
    }
    var totalCodewords = Math.floor(freeModules / 8);
    var numBlocks = QR_BLK_L[ver];
    var ecPerBlock = QR_EC_L[ver];
    var totalDataCw = totalCodewords - numBlocks * ecPerBlock;

    var bits = [];
    function pushBits(val, len) {
      for (var b = len - 1; b >= 0; b--) bits.push((val >> b) & 1);
    }
    pushBits(4, 4); /* Byte mode */
    pushBits(bytes.length, ver >= 10 ? 16 : 8);
    for (var bi = 0; bi < bytes.length; bi++) pushBits(bytes[bi], 8);
    for (var term = 0; term < 4 && bits.length < totalDataCw * 8; term++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    var dataCw = [];
    for (var ci = 0; ci < bits.length; ci += 8) {
      var byteVal = 0;
      for (var cb = 0; cb < 8; cb++) byteVal = (byteVal << 1) | bits[ci + cb];
      dataCw.push(byteVal);
    }
    var padIdx = 0;
    while (dataCw.length < totalDataCw) {
      dataCw.push(padIdx % 2 === 0 ? 0xec : 0x11);
      padIdx++;
    }

    var shortBlkLen = Math.floor(totalDataCw / numBlocks);
    var numLongBlks = totalDataCw % numBlocks;
    var dataBlocks = [], ecBlocks = [], offset = 0;
    for (var blk = 0; blk < numBlocks; blk++) {
      var blen = shortBlkLen + (blk >= numBlocks - numLongBlks ? 1 : 0);
      var slice = dataCw.slice(offset, offset + blen);
      offset += blen;
      dataBlocks.push(slice);
      ecBlocks.push(rsEncode(slice, ecPerBlock));
    }

    var finalCw = [];
    var maxDataLen = shortBlkLen + (numLongBlks > 0 ? 1 : 0);
    for (var di = 0; di < maxDataLen; di++) {
      for (var db = 0; db < numBlocks; db++) {
        if (di < dataBlocks[db].length) finalCw.push(dataBlocks[db][di]);
      }
    }
    for (var ei = 0; ei < ecPerBlock; ei++) {
      for (var eb = 0; eb < numBlocks; eb++) finalCw.push(ecBlocks[eb][ei]);
    }

    var streamBits = [];
    for (var sci = 0; sci < finalCw.length; sci++) {
      for (var scb = 7; scb >= 0; scb--) streamBits.push((finalCw[sci] >> scb) & 1);
    }

    var bitPtr = 0, upward = true;
    for (var col = dim - 1; col >= 1; col -= 2) {
      if (col === 6) col = 5;
      for (var step = 0; step < dim; step++) {
        var row = upward ? (dim - 1 - step) : step;
        for (var dx = 0; dx < 2; dx++) {
          var cx = col - dx;
          if (!used[row][cx]) {
            var bit = bitPtr < streamBits.length ? streamBits[bitPtr++] : 0;
            if ((row + cx) % 2 === 0) bit ^= 1; /* Mask 0 */
            grid[row][cx] = bit;
          }
        }
      }
      upward = !upward;
    }

    /* Format info Level L (01) + Mask 0 (000) -> BCH = 0x77c4 */
    var fmt = 0x77c4;
    var fbits = [];
    for (var fb = 0; fb < 15; fb++) fbits.push((fmt >> fb) & 1);
    var posA = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
    var posB = [[dim - 1, 8], [dim - 2, 8], [dim - 3, 8], [dim - 4, 8], [dim - 5, 8], [dim - 6, 8], [dim - 7, 8], [8, dim - 8], [8, dim - 7], [8, dim - 6], [8, dim - 5], [8, dim - 4], [8, dim - 3], [8, dim - 2], [8, dim - 1]];
    for (var fp = 0; fp < 15; fp++) {
      grid[posA[fp][0]][posA[fp][1]] = fbits[14 - fp];
      grid[posB[fp][0]][posB[fp][1]] = fbits[14 - fp];
    }

    var margin = 2;
    var vb = dim + margin * 2;
    var rects = '';
    for (var yr = 0; yr < dim; yr++) {
      for (var xc = 0; xc < dim; xc++) {
        if (grid[yr][xc]) rects += '<rect x="' + (xc + margin) + '" y="' + (yr + margin) + '" width="1" height="1"/>';
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + sizePx + '" height="' + sizePx + '" viewBox="0 0 ' + vb + ' ' + vb + '" shape-rendering="crispEdges"><rect width="' + vb + '" height="' + vb + '" fill="#FFFFFF"/><g fill="#111827">' + rects + '</g></svg>';
  }

  global.Ikon = {
    svg: ikon,
    qrSvg: buatQrSvg
  };
})(window);
