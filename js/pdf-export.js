/* ============================================================================
 * js/pdf-export.js — Generator PDF Vektor Murni (Undangan A4 Lanskap 2-Up
 * 2-Kotak Berornamen Sudut Klasik & Laporan Kas A4 Portrait) + Ekspor Excel
 * ============================================================================ */
(function (global) {
  'use strict';

  var HARI_INDO = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var BULAN_INDO = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  /* Ubah format ISO "2026-10-25" menjadi "Minggu, 25 Oktober 2026" bila terlanjur tersimpan sebagai ISO */
  function rapikanHariTanggal(str) {
    var s = String(str || '').trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return s || '-';
    var dt = new Date(+m[1], +m[2] - 1, +m[3]);
    return HARI_INDO[dt.getDay()] + ', ' + (+m[3]) + ' ' + BULAN_INDO[+m[2] - 1] + ' ' + m[1];
  }

  function pdfEscape(str) {
    var clean = String(str === undefined || str === null ? '' : str)
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
    return clean
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  function lebarTeks(str, fontSize, isBold) {
    var s = String(str || '');
    var faktor = isBold ? 0.54 : 0.50;
    var w = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if ('ilI.,:;\'!| '.indexOf(ch) !== -1) w += fontSize * 0.27;
      else if ('MW@%'.indexOf(ch) !== -1) w += fontSize * 0.78;
      else if (ch >= 'A' && ch <= 'Z') w += fontSize * 0.62;
      else w += fontSize * faktor;
    }
    return w;
  }

  function bungkusBaris(teks, maxWidthPt, fontSize, isBold) {
    var paragraf = String(teks || '').split(/\r?\n/);
    var hasil = [];
    paragraf.forEach(function (par) {
      var kata = par.trim().split(/\s+/).filter(Boolean);
      if (!kata.length) { hasil.push(''); return; }
      var baris = kata[0];
      for (var i = 1; i < kata.length; i++) {
        var calon = baris + ' ' + kata[i];
        if (lebarTeks(calon, fontSize, isBold) <= maxWidthPt) {
          baris = calon;
        } else {
          hasil.push(baris);
          baris = kata[i];
        }
      }
      hasil.push(baris);
    });
    return hasil;
  }

  function rakitDokumenPdf(pageWidth, pageHeight, contentStreams) {
    var objs = [];
    function addObj(body) { objs.push(body); return objs.length; }

    var catalogId = addObj('');
    var pagesId = addObj('');
    var fTimesR = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>');
    var fTimesB = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>');
    var fTimesI = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-BoldItalic /Encoding /WinAnsiEncoding >>');
    var fHelv = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    var fHelvB = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

    var resDict = '<< /Font << /F1 ' + fTimesR + ' 0 R /F2 ' + fTimesB + ' 0 R /F3 ' + fTimesI + ' 0 R /F4 ' + fHelv + ' 0 R /F5 ' + fHelvB + ' 0 R >> >>';
    var kids = [];

    contentStreams.forEach(function (stream) {
      var contentId = addObj('<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream');
      var pageId = addObj(
        '<< /Type /Page /Parent ' + pagesId + ' 0 R ' +
        '/MediaBox [0 0 ' + pageWidth.toFixed(2) + ' ' + pageHeight.toFixed(2) + '] ' +
        '/Resources ' + resDict + ' /Contents ' + contentId + ' 0 R >>'
      );
      kids.push(pageId + ' 0 R');
    });

    objs[catalogId - 1] = '<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>';
    objs[pagesId - 1] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + kids.length + ' >>';

    var out = '%PDF-1.4\n';
    var offsets = [0];
    for (var i = 0; i < objs.length; i++) {
      offsets.push(out.length);
      out += (i + 1) + ' 0 obj\n' + objs[i] + '\nendobj\n';
    }
    var xrefPos = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n';
    out += '0000000000 65535 f \n';
    for (var j = 1; j < offsets.length; j++) {
      out += ('0000000000' + offsets[j]).slice(-10) + ' 00000 n \n';
    }
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + catalogId + ' 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';

    var bytes = new Uint8Array(out.length);
    for (var b = 0; b < out.length; b++) bytes[b] = out.charCodeAt(b) & 0xff;

    var bin = '';
    for (var k = 0; k < bytes.length; k++) bin += String.fromCharCode(bytes[k]);
    return {
      bytes: bytes,
      blob: new Blob([bytes], { type: 'application/pdf' }),
      base64: btoa(bin)
    };
  }

  function unduhBlob(blob, namaFile) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = namaFile;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      a.remove();
      URL.revokeObjectURL(url);
    }, 800);
  }

  /* ==========================================================================
   * 1. GENERATOR PDF UNDANGAN A4 LANDSCAPE 2-UP (2 KOTAK BERORNAMEN SUDUT)
   * Mengikuti persis layout contoh pengguna:
   * - Kotak Atas: Judul "Undangan" klasik di kiri + Kotak sudut membulat
   *   "Kepada Yth. / Bapak / Saudara : [Nama] / Di Tempat" di kanan
   * - Kotak Bawah: ASSALAMU'ALAIKUM WR. WB., pembuka, "Judul Acara",
   *   Hari/Tanggal, Pukul, Tempat, penutup, Wassalamu'alaikum, Hormat Kami
   * ========================================================================== */
  function gambarKotakBerornamenPdf(cmd, x, y, w, h) {
    cmd.push('0 0 0 RG 0 0 0 rg');
    /* Bingkai ganda luar & dalam */
    cmd.push('0.9 w ' + x.toFixed(1) + ' ' + y.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1) + ' re S');
    var p = 4.5;
    cmd.push('0.55 w ' + (x + p).toFixed(1) + ' ' + (y + p).toFixed(1) + ' ' + (w - p * 2).toFixed(1) + ' ' + (h - p * 2).toFixed(1) + ' re S');

    /* 4 Ornamen Sudut Floral Vektor Klasik (Kurva Bezier + Daun + Medali Sudut) */
    var corners = [
      [x + 6, y + h - 6, 1, -1],
      [x + w - 6, y + h - 6, -1, -1],
      [x + 6, y + 6, 1, 1],
      [x + w - 6, y + 6, -1, 1]
    ];
    corners.forEach(function (c) {
      var cx = c[0], cy = c[1], dx = c[2], dy = c[3];
      var pt = function (ux, uy) { return (cx + dx * ux).toFixed(1) + ' ' + (cy + dy * uy).toFixed(1); };

      /* Medali bunga pojok */
      cmd.push('0.9 w');
      cmd.push(pt(4, 2) + ' m ' + pt(9, 2) + ' ' + pt(12, 5) + ' ' + pt(12, 9) + ' c ' + pt(12, 13) + ' ' + pt(8, 15) + ' ' + pt(5, 12) + ' c ' + pt(2, 9) + ' ' + pt(2, 4) + ' ' + pt(4, 2) + ' c S');
      cmd.push(pt(6, 5) + ' m ' + pt(9, 5) + ' ' + pt(9, 9) + ' ' + pt(6, 9) + ' c ' + pt(4, 9) + ' ' + pt(4, 5) + ' ' + pt(6, 5) + ' c f');

      /* Sulur horizontal */
      cmd.push('0.85 w ' + pt(12, 5) + ' m ' + pt(20, 2) + ' ' + pt(29, 9) + ' ' + pt(36, 4) + ' c S');
      cmd.push(pt(14, 9) + ' m ' + pt(21, 14) + ' ' + pt(27, 8) + ' ' + pt(31, 11) + ' c S');
      cmd.push(pt(24, 5) + ' m ' + pt(27, 2) + ' ' + pt(31, 4) + ' ' + pt(28, 7) + ' c f');

      /* Sulur vertikal */
      cmd.push(pt(5, 12) + ' m ' + pt(2, 20) + ' ' + pt(9, 29) + ' ' + pt(4, 36) + ' c S');
      cmd.push(pt(9, 14) + ' m ' + pt(14, 21) + ' ' + pt(8, 27) + ' ' + pt(11, 31) + ' c S');
      cmd.push(pt(5, 24) + ' m ' + pt(2, 27) + ' ' + pt(4, 31) + ' ' + pt(7, 28) + ' c f');

      /* Daun diagonal dalam */
      cmd.push('0.75 w ' + pt(11, 11) + ' m ' + pt(17, 13) + ' ' + pt(20, 17) + ' ' + pt(22, 22) + ' c ' + pt(17, 20) + ' ' + pt(13, 17) + ' ' + pt(11, 11) + ' c S');
      cmd.push(pt(16, 16) + ' m ' + pt(18.5, 16) + ' ' + pt(18.5, 18.5) + ' ' + pt(16, 18.5) + ' c f');
    });
  }

  function gambarKotakRoundedPdf(cmd, x, y, w, h, r) {
    var k = r * 0.5523;
    cmd.push('0.7 w ' + (x + r).toFixed(1) + ' ' + y.toFixed(1) + ' m');
    cmd.push((x + w - r).toFixed(1) + ' ' + y.toFixed(1) + ' l');
    cmd.push((x + w - r + k).toFixed(1) + ' ' + y.toFixed(1) + ' ' + (x + w).toFixed(1) + ' ' + (y + r - k).toFixed(1) + ' ' + (x + w).toFixed(1) + ' ' + (y + r).toFixed(1) + ' c');
    cmd.push((x + w).toFixed(1) + ' ' + (y + h - r).toFixed(1) + ' l');
    cmd.push((x + w).toFixed(1) + ' ' + (y + h - r + k).toFixed(1) + ' ' + (x + w - r + k).toFixed(1) + ' ' + (y + h).toFixed(1) + ' ' + (x + w - r).toFixed(1) + ' ' + (y + h).toFixed(1) + ' c');
    cmd.push((x + r).toFixed(1) + ' ' + (y + h).toFixed(1) + ' l');
    cmd.push((x + r - k).toFixed(1) + ' ' + (y + h).toFixed(1) + ' ' + x.toFixed(1) + ' ' + (y + h - r + k).toFixed(1) + ' ' + x.toFixed(1) + ' ' + (y + h - r).toFixed(1) + ' c');
    cmd.push(x.toFixed(1) + ' ' + (y + r).toFixed(1) + ' l');
    cmd.push(x.toFixed(1) + ' ' + (y + r - k).toFixed(1) + ' ' + (x + r - k).toFixed(1) + ' ' + y.toFixed(1) + ' ' + (x + r).toFixed(1) + ' ' + y.toFixed(1) + ' c S');
  }

  function gambarSatuUndanganPdf(x0, y0, w, h, data, penerima) {
    var cmd = [];
    var gapKotak = 11;
    var topH = Math.round(h * 0.285);
    var botH = h - topH - gapKotak;
    var topY = y0 + botH + gapKotak;
    var botY = y0;

    var teksTengah = function (txt, yPos, fontRef, size, bold) {
      var tw = lebarTeks(txt, size, bold);
      var tx = x0 + (w - tw) / 2;
      cmd.push('BT /' + fontRef + ' ' + size + ' Tf ' + tx.toFixed(1) + ' ' + yPos.toFixed(1) + ' Td (' + pdfEscape(txt) + ') Tj ET');
    };
    var teksKiri = function (txt, xPos, yPos, fontRef, size) {
      cmd.push('BT /' + fontRef + ' ' + size + ' Tf ' + xPos.toFixed(1) + ' ' + yPos.toFixed(1) + ' Td (' + pdfEscape(txt) + ') Tj ET');
    };

    /* === KOTAK 1 (ATAS): Judul "Undangan" + Kotak Kepada Yth === */
    gambarKotakBerornamenPdf(cmd, x0, topY, w, topH);

    /* Judul "Undangan" di kiri tengah */
    var yJudulAtas = topY + topH * 0.45;
    teksKiri('Undangan', x0 + 30, yJudulAtas, 'F2', 26);

    /* Kotak sudut membulat Kepada Yth di kanan */
    var rBoxW = w * 0.43;
    var rBoxH = topH * 0.56;
    var rBoxX = x0 + w - rBoxW - 32;
    var rBoxY = topY + (topH - rBoxH) / 2;
    gambarKotakRoundedPdf(cmd, rBoxX, rBoxY, rBoxW, rBoxH, 7);

    teksKiri('Kepada Yth.', rBoxX + 10, rBoxY + rBoxH - 16, 'F1', 9.5);
    teksKiri('Bapak / Saudara :', rBoxX + 10, rBoxY + rBoxH - 28, 'F1', 9.5);

    var namaWarga = String((penerima && penerima.nama) || penerima || '');
    var garisY = rBoxY + 21;
    if (namaWarga && namaWarga.indexOf('[') !== 0) {
      teksKiri(namaWarga.slice(0, 26), rBoxX + 10, garisY + 4, 'F2', 10.5);
    }
    cmd.push('0.5 w ' + (rBoxX + 10).toFixed(1) + ' ' + garisY.toFixed(1) + ' m ' + (rBoxX + rBoxW - 10).toFixed(1) + ' ' + garisY.toFixed(1) + ' l S');
    teksKiri('Di Tempat', rBoxX + 10, rBoxY + 8, 'F1', 9.5);

    /* === KOTAK 2 (BAWAH): Isi Undangan Terpusat Klasik === */
    gambarKotakBerornamenPdf(cmd, x0, botY, w, botH);

    var curY = botY + botH - 36;
    teksTengah("ASSALAMU'ALAIKUM WR. WB.", curY, 'F2', 11.5, true);
    curY -= 28;

    teksTengah('Dengan memohon Rahmat dan Ridho Allah SWT,', curY, 'F1', 10.5, false);
    curY -= 14;
    teksTengah('kami mengharap kehadiran Bapak/Saudara dalam acara :', curY, 'F1', 10.5, false);
    curY -= 21;

    var judulBungkus = bungkusBaris('"' + String(data.judulAcara || 'Rapat Takmir Masjid').trim() + '"', w - 84, 13.5, true);
    judulBungkus.slice(0, 3).forEach(function (ln) {
      teksTengah(ln, curY, 'F2', 13.5, true);
      curY -= 17;
    });

    curY -= 10;
    teksTengah('Yang Insya Allah dilaksanakan pada :', curY, 'F1', 10.5, false);
    curY -= 15;
    teksTengah('Hari / Tanggal : ' + rapikanHariTanggal(data.hariTanggal), curY, 'F1', 10.5, false);
    curY -= 15;
    teksTengah('Pukul : ' + String(data.jam || '-'), curY, 'F1', 10.5, false);
    curY -= 15;
    teksTengah('Tempat : ' + String(data.tempat || '-'), curY, 'F1', 10.5, false);

    curY -= 24;
    teksTengah('Demikian atas perhatian serta kehadiran Bapak/Saudara', curY, 'F1', 10.5, false);
    curY -= 14;
    teksTengah('kami menghaturkan terima kasih', curY, 'F1', 10.5, false);

    curY -= 22;
    teksTengah("Wassalamu'alaikum Wr.Wb.", curY, 'F1', 10.5, false);

    curY -= 22;
    teksTengah('Hormat Kami,', curY, 'F1', 10.5, false);

    var nmMasjid = String(data.namaMasjid || 'Masjid Al - Hidayah');
    var hormatBaris = nmMasjid.toLowerCase().indexOf('takmir') === 0 ? nmMasjid : ('Takmir ' + nmMasjid);
    teksTengah(hormatBaris, botY + 18, 'F1', 10.5, false);

    return cmd.join('\n');
  }

  function buatPdfUndangan2Up(dataUndangan, daftarPenerima, langsungUnduh) {
    var PW = 841.89; /* A4 Landscape Width (297 mm) */
    var PH = 595.28; /* A4 Landscape Height (210 mm) */
    var marginX = 28;
    var marginY = 26;
    var gap = 28;
    var cardW = (PW - marginX * 2 - gap) / 2;
    var cardH = PH - marginY * 2;

    var list = (daftarPenerima && daftarPenerima.length) ? daftarPenerima : [{ nama: '[Nama Warga]' }];
    var streams = [];

    for (var i = 0; i < list.length; i += 2) {
      var s = [];
      s.push(gambarSatuUndanganPdf(marginX, marginY, cardW, cardH, dataUndangan, list[i]));
      if (i + 1 < list.length) {
        s.push(gambarSatuUndanganPdf(marginX + cardW + gap, marginY, cardW, cardH, dataUndangan, list[i + 1]));
      }
      streams.push(s.join('\n'));
    }

    var hasil = rakitDokumenPdf(PW, PH, streams);
    var judulBersih = String(dataUndangan.judulAcara || 'Undangan-Rapat').replace(/[^A-Za-z0-9_-]+/g, '-').slice(0, 45);
    var namaFile = 'Undangan-A4-' + judulBersih + '-' + list.length + '-Warga.pdf';

    if (langsungUnduh !== false) {
      unduhBlob(hasil.blob, namaFile);
    }
    return {
      fileName: namaFile,
      base64: hasil.base64,
      blob: hasil.blob,
      lembar: streams.length
    };
  }

  /* Ornamen Floral Sudut SVG Klasik (Identik gaya ukiran sudut gambar contoh) */
  var ORNAMEN_SVG =
    '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<circle cx="11" cy="11" r="7" stroke="#111" stroke-width="1.8" fill="#FFF"/>' +
      '<circle cx="11" cy="11" r="3" fill="#111"/>' +
      '<path d="M18 8 C28 3, 38 14, 52 7 C45 14, 34 15, 22 14 Z" fill="#111"/>' +
      '<path d="M8 18 C3 28, 14 38, 7 52 C14 45, 15 34, 14 22 Z" fill="#111"/>' +
      '<path d="M18 16 C28 18, 35 25, 42 36 C32 31, 24 27, 16 18 Z" fill="#111"/>' +
      '<path d="M22 12 C28 20, 36 16, 44 18" stroke="#111" stroke-width="1.5" stroke-linecap="round"/>' +
      '<path d="M12 22 C20 28, 16 36, 18 44" stroke="#111" stroke-width="1.5" stroke-linecap="round"/>' +
      '<circle cx="29" cy="29" r="2.2" fill="#111"/>' +
      '<circle cx="48" cy="12" r="1.8" fill="#111"/>' +
      '<circle cx="12" cy="48" r="1.8" fill="#111"/>' +
    '</svg>';

  function empatOrnamenHtml() {
    return (
      '<span class="inv-orn tl" aria-hidden="true">' + ORNAMEN_SVG + '</span>' +
      '<span class="inv-orn tr" aria-hidden="true">' + ORNAMEN_SVG + '</span>' +
      '<span class="inv-orn bl" aria-hidden="true">' + ORNAMEN_SVG + '</span>' +
      '<span class="inv-orn br" aria-hidden="true">' + ORNAMEN_SVG + '</span>'
    );
  }

  /* Render HTML Pratinjau Lembar A4 Lanskap 2-Up (Persis Gambar Contoh, Skala Penuh Tanpa Terpotong) */
  function renderHtmlLembarUndangan(dataUndangan, kiri, kanan) {
    var esc = global.UI.esc;
    var hariRapi = rapikanHariTanggal(dataUndangan.hariTanggal);
    var nmMasjid = String(dataUndangan.namaMasjid || 'Masjid Al – Hidayah');
    var hormatBaris = nmMasjid.toLowerCase().indexOf('takmir') === 0 ? nmMasjid : ('Takmir ' + nmMasjid);

    function kartu(penerima) {
      if (!penerima) {
        return '<div class="inv-col inv-empty"><span>Kolom kanan dikosongkan<br>(jumlah penerima ganjil)</span></div>';
      }
      var nama = typeof penerima === 'string' ? penerima : (penerima.nama || '');
      var tampilNama = (nama && nama.indexOf('[') !== 0) ? nama : '';

      return (
        '<div class="inv-col">' +
          /* Kotak Atas: Undangan + Kepada Yth */
          '<div class="inv-box inv-box-top">' +
            empatOrnamenHtml() +
            '<div class="inv-top-inner">' +
              '<div class="inv-gothic-title">Undangan</div>' +
              '<div class="inv-to-rounded">' +
                '<div class="inv-to-lbl">Kepada Yth.<br>Bapak / Saudara :</div>' +
                '<div class="inv-to-line">' + esc(tampilNama) + '</div>' +
                '<div class="inv-to-place">Di Tempat</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          /* Kotak Bawah: Isi Acara Terpusat */
          '<div class="inv-box inv-box-bot">' +
            empatOrnamenHtml() +
            '<div class="inv-bot-inner">' +
              '<div class="inv-salam-center">ASSALAMU’ALAIKUM WR. WB.</div>' +
              '<p class="inv-center-p">Dengan memohon Rahmat dan Ridho Allah SWT,<br>kami mengharap kehadiran Bapak/Saudara dalam acara :</p>' +
              '<div class="inv-event-quote">“' + esc(dataUndangan.judulAcara || 'Rapat Takmir Masjid') + '”</div>' +
              '<div class="inv-schedule-center">' +
                '<div>Yang Insya Allah dilaksanakan pada :</div>' +
                '<div>Hari / Tanggal : ' + esc(hariRapi) + '</div>' +
                '<div>Pukul : ' + esc(dataUndangan.jam || '-') + '</div>' +
                '<div>Tempat : ' + esc(dataUndangan.tempat || '-') + '</div>' +
              '</div>' +
              '<p class="inv-center-p">Demikian atas perhatian serta kehadiran Bapak/Saudara<br>kami menghaturkan terima kasih</p>' +
              '<div class="inv-wassalam">Wassalamu’alaikum Wr.Wb.</div>' +
              '<div class="inv-hormat">Hormat Kami,</div>' +
              '<div class="inv-takmir-foot">' + esc(hormatBaris) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    return (
      '<div class="a4-scale-viewport">' +
        '<div class="inv-sheet-a4">' +
          kartu(kiri) +
          kartu(kanan) +
        '</div>' +
      '</div>'
    );
  }

  /* Skalakan lembar A4 (840x594) agar pas 100% di lebar HP maupun Desktop tanpa pernah terpotong */
  function sesuaikanSkalaPreview(root) {
    var container = root || document;
    container.querySelectorAll('.a4-scale-viewport').forEach(function (vp) {
      var sheet = vp.querySelector('.inv-sheet-a4');
      if (!sheet) return;
      var availW = vp.clientWidth || (vp.parentElement ? vp.parentElement.clientWidth - 20 : 340);
      if (availW <= 0) return;
      var baseW = 840;
      var baseH = 594;
      var scale = Math.min(1, availW / baseW);
      sheet.style.transform = 'scale(' + scale.toFixed(4) + ')';
      vp.style.height = Math.ceil(baseH * scale) + 'px';
    });
  }

  /* ==========================================================================
   * 2. EKSPOR LAPORAN KEUANGAN BULANAN — EXCEL (.xls) & PDF VEKTOR (A4)
   * ========================================================================== */
  function unduhExcelKeuangan(meta) {
    var esc = global.UI.esc;
    var rowsHtml = (meta.items || []).map(function (it, idx) {
      var masuk = it.jenis === 'Pemasukan' ? it.nominal : 0;
      var keluar = it.jenis === 'Pengeluaran' ? it.nominal : 0;
      return (
        '<tr>' +
          '<td style="text-align:center">' + (idx + 1) + '</td>' +
          '<td>' + esc(it.tanggal) + '</td>' +
          '<td>' + esc(it.jenis) + '</td>' +
          '<td>' + esc(it.kategori) + '</td>' +
          '<td>' + esc(it.keterangan || '-') + '</td>' +
          '<td style="text-align:right;mso-number-format:\'\\#\\,\\#\\#0\'">' + masuk + '</td>' +
          '<td style="text-align:right;mso-number-format:\'\\#\\,\\#\\#0\'">' + keluar + '</td>' +
        '</tr>'
      );
    }).join('');

    var html =
      '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">' +
      '<head><meta charset="UTF-8"></head><body>' +
      '<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:11pt">' +
        '<tr><th colspan="7" style="background:#14532D;color:#FFFFFF;font-size:13pt">LAPORAN KEUANGAN KAS ' + esc((meta.namaMasjid || 'MASJID AL-HIDAYAH SIPRING').toUpperCase()) + '</th></tr>' +
        '<tr><th colspan="7" style="background:#F4F8F5">Periode: ' + esc(meta.labelPeriode || '-') + '</th></tr>' +
        '<tr><td colspan="5"><b>Saldo Awal Periode</b></td><td colspan="2" style="text-align:right;mso-number-format:\'\\#\\,\\#\\#0\'"><b>' + (meta.saldoAwal || 0) + '</b></td></tr>' +
        '<tr style="background:#E5E9E6;font-weight:bold">' +
          '<th>No</th><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Keterangan</th><th>Pemasukan (Rp)</th><th>Pengeluaran (Rp)</th>' +
        '</tr>' +
        rowsHtml +
        '<tr style="background:#F4F8F5;font-weight:bold">' +
          '<td colspan="5">TOTAL MUTASI PERIODE</td>' +
          '<td style="text-align:right;color:#166534;mso-number-format:\'\\#\\,\\#\\#0\'">' + (meta.totalPemasukan || 0) + '</td>' +
          '<td style="text-align:right;color:#991B1B;mso-number-format:\'\\#\\,\\#\\#0\'">' + (meta.totalPengeluaran || 0) + '</td>' +
        '</tr>' +
        '<tr style="background:#DCFCE7;font-weight:bold">' +
          '<td colspan="5">SALDO AKHIR KAS</td>' +
          '<td colspan="2" style="text-align:right;mso-number-format:\'\\#\\,\\#\\#0\'">' + (meta.saldoAkhir || 0) + '</td>' +
        '</tr>' +
      '</table></body></html>';

    var blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    var slug = String(meta.labelPeriode || 'Bulanan').replace(/[^A-Za-z0-9_-]+/g, '-');
    unduhBlob(blob, 'Laporan-Kas-Masjid-' + slug + '.xls');
  }

  function unduhPdfKeuangan(meta) {
    var PW = 595.28;
    var PH = 841.89;
    var items = meta.items || [];
    var perHal = 24;
    var totalHal = Math.max(1, Math.ceil(items.length / perHal));
    var streams = [];

    var rp = function (n) {
      var v = Math.round(Number(n) || 0);
      var t = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      return (v < 0 ? '-Rp ' : 'Rp ') + t;
    };

    for (var p = 0; p < totalHal; p++) {
      var c = [];
      var slice = items.slice(p * perHal, (p + 1) * perHal);

      c.push('0.08 0.32 0.18 rg 36 ' + (PH - 84).toFixed(1) + ' ' + (PW - 72).toFixed(1) + ' 48 re f');
      c.push('1 1 1 rg BT /F5 13 Tf 48 ' + (PH - 56).toFixed(1) + ' Td (' + pdfEscape('LAPORAN KEUANGAN KAS ' + String(meta.namaMasjid || 'MASJID AL-HIDAYAH SIPRING').toUpperCase()) + ') Tj ET');
      c.push('BT /F4 9.5 Tf 48 ' + (PH - 72).toFixed(1) + ' Td (' + pdfEscape('Periode: ' + (meta.labelPeriode || '-') + '   |   Halaman ' + (p + 1) + ' dari ' + totalHal) + ') Tj ET');

      var curY = PH - 106;
      if (p === 0) {
        c.push('0.95 0.97 0.96 rg 36 ' + (curY - 34).toFixed(1) + ' ' + (PW - 72).toFixed(1) + ' 38 re f');
        c.push('0.82 0.85 0.83 RG 0.6 w 36 ' + (curY - 34).toFixed(1) + ' ' + (PW - 72).toFixed(1) + ' 38 re S');
        var ringkas = [
          ['Saldo Awal', rp(meta.saldoAwal)],
          ['Total Pemasukan', rp(meta.totalPemasukan)],
          ['Total Pengeluaran', rp(meta.totalPengeluaran)],
          ['Saldo Akhir', rp(meta.saldoAkhir)]
        ];
        ringkas.forEach(function (rk, idx) {
          var rx = 46 + idx * 130;
          c.push('0.35 0.38 0.36 rg BT /F4 8 Tf ' + rx + ' ' + (curY - 11).toFixed(1) + ' Td (' + pdfEscape(rk[0]) + ') Tj ET');
          c.push('0.08 0.12 0.10 rg BT /F5 10 Tf ' + rx + ' ' + (curY - 25).toFixed(1) + ' Td (' + pdfEscape(rk[1]) + ') Tj ET');
        });
        curY -= 50;
      }

      c.push('0.90 0.93 0.91 rg 36 ' + (curY - 16).toFixed(1) + ' ' + (PW - 72).toFixed(1) + ' 20 re f');
      c.push('0.1 0.14 0.12 rg');
      [[42, 'No'], [66, 'Tanggal'], [130, 'Jenis'], [195, 'Kategori'], [292, 'Keterangan'], [482, 'Nominal']].forEach(function (cl) {
        c.push('BT /F5 8.5 Tf ' + cl[0] + ' ' + (curY - 10).toFixed(1) + ' Td (' + cl[1] + ') Tj ET');
      });
      curY -= 22;

      if (!slice.length) {
        c.push('0.4 0.4 0.4 rg BT /F4 9.5 Tf 44 ' + (curY - 12).toFixed(1) + ' Td (Tidak ada transaksi pada periode ini.) Tj ET');
      } else {
        slice.forEach(function (it, idx) {
          var no = p * perHal + idx + 1;
          var yRow = curY - idx * 21;
          if (idx % 2 === 1) c.push('0.98 0.99 0.98 rg 36 ' + (yRow - 15).toFixed(1) + ' ' + (PW - 72).toFixed(1) + ' 20 re f');
          c.push('0.88 0.90 0.89 RG 0.4 w 36 ' + (yRow - 15).toFixed(1) + ' m ' + (PW - 36).toFixed(1) + ' ' + (yRow - 15).toFixed(1) + ' l S');
          c.push('0.12 0.15 0.13 rg');
          c.push('BT /F4 8.5 Tf 42 ' + (yRow - 9).toFixed(1) + ' Td (' + no + ') Tj ET');
          c.push('BT /F4 8.5 Tf 66 ' + (yRow - 9).toFixed(1) + ' Td (' + pdfEscape(it.tanggal) + ') Tj ET');
          c.push('BT /F4 8.5 Tf 130 ' + (yRow - 9).toFixed(1) + ' Td (' + pdfEscape(it.jenis) + ') Tj ET');
          c.push('BT /F4 8.5 Tf 195 ' + (yRow - 9).toFixed(1) + ' Td (' + pdfEscape(String(it.kategori || '').slice(0, 18)) + ') Tj ET');
          c.push('BT /F4 8.5 Tf 292 ' + (yRow - 9).toFixed(1) + ' Td (' + pdfEscape(String(it.keterangan || '-').slice(0, 36)) + ') Tj ET');

          var nomTxt = (it.jenis === 'Pengeluaran' ? '- ' : '+ ') + rp(it.nominal);
          if (it.jenis === 'Pengeluaran') c.push('0.80 0.14 0.14 rg');
          else c.push('0.08 0.55 0.24 rg');
          var nw = lebarTeks(nomTxt, 8.5, true);
          c.push('BT /F5 8.5 Tf ' + (PW - 42 - nw).toFixed(1) + ' ' + (yRow - 9).toFixed(1) + ' Td (' + pdfEscape(nomTxt) + ') Tj ET');
        });
      }

      c.push('0.45 0.48 0.46 rg BT /F4 8 Tf 36 26 Td (' + pdfEscape('Dicetak otomatis dari Sistem Takmir Digital ' + (meta.namaMasjid || 'Masjid Al-Hidayah Sipring')) + ') Tj ET');
      streams.push(c.join('\n'));
    }

    var pdf = rakitDokumenPdf(PW, PH, streams);
    var slug = String(meta.labelPeriode || 'Bulanan').replace(/[^A-Za-z0-9_-]+/g, '-');
    unduhBlob(pdf.blob, 'Laporan-Kas-Masjid-' + slug + '.pdf');
  }

  window.addEventListener('resize', function () {
    sesuaikanSkalaPreview(document);
  });

  global.PdfExport = {
    rapikanHariTanggal: rapikanHariTanggal,
    buatPdfUndangan2Up: buatPdfUndangan2Up,
    renderHtmlLembarUndangan: renderHtmlLembarUndangan,
    sesuaikanSkalaPreview: sesuaikanSkalaPreview,
    unduhExcelKeuangan: unduhExcelKeuangan,
    unduhPdfKeuangan: unduhPdfKeuangan
  };
})(window);
