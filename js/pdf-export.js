/* ============================================================================
 * js/pdf-export.js — Generator PDF Vektor Murni (A4 Lanskap 2-Up Berornamen &
 * Laporan Kas A4 Portrait) + Ekspor Excel (.xls) Tanpa Pustaka CDN Eksternal
 * ============================================================================ */
(function (global) {
  'use strict';

  function pdfEscape(str) {
    var clean = String(str === undefined || str === null ? '' : str)
      /* Normalisasi karakter Unicode umum ke WinAnsi agar font PDF standar tajam */
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
    return clean
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  /* Estimasi lebar teks (pt) untuk perataan tengah & pembungkusan baris */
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

  /* Rakit Dokumen PDF 1.4 Vektor Multi-Halaman */
  function rakitDokumenPdf(pageWidth, pageHeight, contentStreams) {
    /* Objek 1: Catalog, 2: Pages, 3..6: Font Standar (Times & Helvetica) */
    var objs = [];
    function addObj(body) {
      objs.push(body);
      return objs.length;
    }

    var catalogId = addObj(''); /* 1 */
    var pagesId = addObj('');   /* 2 */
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
   * 1. GENERATOR PDF UNDANGAN A4 LANDSCAPE (2 UNDANGAN PER LEMBAR, BERORNAMEN)
   * Ukuran A4 Landscape: 841.89 pt x 595.28 pt
   * ========================================================================== */
  function gambarSatuUndanganPdf(x0, y0, w, h, data, penerima) {
    var cmd = [];
    /* Bingkai Luar Ganda Klasik Hitam Putih */
    cmd.push('0 0 0 RG 0 0 0 rg');
    cmd.push('1.4 w ' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1) + ' re S');
    var pad1 = 5;
    cmd.push('0.5 w ' + (x0 + pad1).toFixed(1) + ' ' + (y0 + pad1).toFixed(1) + ' ' + (w - pad1 * 2).toFixed(1) + ' ' + (h - pad1 * 2).toFixed(1) + ' re S');

    /* Ornamen Sudut Klasik (4 Pojok Siku & Berlian Simetris) */
    var m = 13, L = 22;
    var corners = [
      [x0 + m, y0 + h - m, 1, -1],
      [x0 + w - m, y0 + h - m, -1, -1],
      [x0 + m, y0 + m, 1, 1],
      [x0 + w - m, y0 + m, -1, 1]
    ];
    cmd.push('1.6 w');
    corners.forEach(function (c) {
      var cx = c[0], cy = c[1], dx = c[2], dy = c[3];
      cmd.push(cx.toFixed(1) + ' ' + (cy + dy * L).toFixed(1) + ' m ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' l ' + (cx + dx * L).toFixed(1) + ' ' + cy.toFixed(1) + ' l S');
      /* Ornamen titik siku dalam */
      var ix = cx + dx * 5, iy = cy + dy * 5;
      cmd.push('0.8 w ' + ix.toFixed(1) + ' ' + (iy + dy * 11).toFixed(1) + ' m ' + ix.toFixed(1) + ' ' + iy.toFixed(1) + ' l ' + (ix + dx * 11).toFixed(1) + ' ' + iy.toFixed(1) + ' l S 1.6 w');
    });

    var teksTengah = function (txt, yPos, fontRef, size, bold) {
      var tw = lebarTeks(txt, size, bold);
      var tx = x0 + (w - tw) / 2;
      cmd.push('BT /' + fontRef + ' ' + size + ' Tf ' + tx.toFixed(1) + ' ' + yPos.toFixed(1) + ' Td (' + pdfEscape(txt) + ') Tj ET');
    };
    var teksKiri = function (txt, xPos, yPos, fontRef, size) {
      cmd.push('BT /' + fontRef + ' ' + size + ' Tf ' + xPos.toFixed(1) + ' ' + yPos.toFixed(1) + ' Td (' + pdfEscape(txt) + ') Tj ET');
    };

    var topY = y0 + h - 42;
    var namaMasjidAtas = String(data.namaMasjid || 'MASJID AL-HIDAYAH SIPRING').toUpperCase();
    var barisKop1 = namaMasjidAtas.indexOf('TAKMIR') === 0 ? namaMasjidAtas : ('TAKMIR ' + namaMasjidAtas);
    teksTengah(barisKop1, topY, 'F5', 11.5, true);
    if (data.alamatMasjid) {
      teksTengah(String(data.alamatMasjid), topY - 14, 'F1', 8.5, false);
    }

    /* Judul Klasik "Undangan" Bergaris Bawah */
    var yUnd = topY - 38;
    teksTengah('Undangan', yUnd, 'F2', 19, true);
    var uw = lebarTeks('Undangan', 19, true);
    cmd.push('1.1 w ' + (x0 + (w - uw) / 2 - 4).toFixed(1) + ' ' + (yUnd - 4).toFixed(1) + ' m ' + (x0 + (w + uw) / 2 + 4).toFixed(1) + ' ' + (yUnd - 4).toFixed(1) + ' l S');

    /* Garis Pemisah Tipis */
    var marginX = x0 + 26;
    var innerW = w - 52;
    cmd.push('0.5 w ' + marginX.toFixed(1) + ' ' + (yUnd - 14).toFixed(1) + ' m ' + (marginX + innerW).toFixed(1) + ' ' + (yUnd - 14).toFixed(1) + ' l S');

    /* Kotak "Kepada Yth. Bapak/Saudara: [Nama Warga] / Di Tempat" */
    var boxH = 62;
    var boxY = yUnd - 24 - boxH;
    cmd.push('0.96 0.97 0.96 rg ' + marginX.toFixed(1) + ' ' + boxY.toFixed(1) + ' ' + innerW.toFixed(1) + ' ' + boxH + ' re f');
    cmd.push('0 0 0 rg 0.7 w ' + marginX.toFixed(1) + ' ' + boxY.toFixed(1) + ' ' + innerW.toFixed(1) + ' ' + boxH + ' re S');

    teksKiri('Kepada Yth. Bapak/Saudara:', marginX + 10, boxY + boxH - 16, 'F1', 9.5);
    var namaWarga = String((penerima && penerima.nama) || penerima || '');
    var ketTambahan = '';
    if (penerima && typeof penerima === 'object') {
      var parts = [];
      if (penerima.jabatan) parts.push(penerima.jabatan);
      if (penerima.rt) parts.push('RT ' + String(penerima.rt).replace(/[^\d]/g, ''));
      if (parts.length) ketTambahan = ' (' + parts.join(' - ') + ')';
    }
    teksKiri(namaWarga + ketTambahan, marginX + 10, boxY + boxH - 34, 'F2', 12);
    teksKiri('Di Tempat', marginX + 10, boxY + 10, 'F1', 9.5);

    /* Isi Surat Undangan */
    var curY = boxY - 22;
    teksKiri("ASSALAMU'ALAIKUM WR. WB.", marginX, curY, 'F3', 10);
    curY -= 16;

    var pembuka = bungkusBaris(
      'Dengan memohon Rahmat dan Ridho Allah SWT, kami mengharap dengan hormat kehadiran Bapak/Saudara pada acara yang insyaAllah akan dilaksanakan pada:',
      innerW,
      9.8,
      false
    );
    pembuka.forEach(function (ln) {
      teksKiri(ln, marginX, curY, 'F1', 9.8);
      curY -= 13.5;
    });

    curY -= 5;
    var labelX = marginX + 10;
    var titikX = marginX + 82;
    var isiX = marginX + 90;
    var lebarIsi = innerW - 92;

    var rincian = [
      ['Hari / Tanggal', data.hariTanggal || '-'],
      ['Pukul', data.jam || '-'],
      ['Tempat', data.tempat || '-'],
      ['Acara', data.judulAcara || '-']
    ];
    rincian.forEach(function (row, idxRow) {
      var barisVal = bungkusBaris(row[1], lebarIsi, 10, idxRow === 3);
      teksKiri(row[0], labelX, curY, 'F2', 9.8);
      teksKiri(':', titikX, curY, 'F1', 9.8);
      barisVal.forEach(function (bv, bi) {
        teksKiri(bv, isiX, curY - bi * 13, idxRow === 3 ? 'F2' : 'F1', 10);
      });
      curY -= Math.max(1, barisVal.length) * 13 + 3;
    });

    curY -= 5;
    var penutup = bungkusBaris(
      'Demikian undangan ini kami sampaikan. Atas perhatian dan kehadiran Bapak/Saudara tepat pada waktunya, kami ucapkan terima kasih. Jazakumullahu khairan katsiran.',
      innerW,
      9.5,
      false
    );
    penutup.forEach(function (ln) {
      teksKiri(ln, marginX, curY, 'F1', 9.5);
      curY -= 13;
    });

    curY -= 3;
    teksKiri("WASSALAMU'ALAIKUM WR. WB.", marginX, curY, 'F3', 9.5);

    /* Blok Tanda Tangan Kanan Bawah */
    var sigY = y0 + 78;
    cmd.push('0.4 w ' + marginX.toFixed(1) + ' ' + (sigY + 18).toFixed(1) + ' m ' + (marginX + innerW).toFixed(1) + ' ' + (sigY + 18).toFixed(1) + ' l S');
    var sigCenterX = x0 + w - 95;
    var tulisSigTengah = function (t, yS, fn, sz, bld) {
      var tw = lebarTeks(t, sz, bld);
      teksKiri(t, sigCenterX - tw / 2, yS, fn, sz);
    };
    tulisSigTengah('Hormat kami,', sigY + 2, 'F1', 9.5, false);
    tulisSigTengah('Takmir ' + (data.namaMasjid || 'Masjid Al-Hidayah'), sigY - 11, 'F2', 9.5, true);
    var ketua = data.namaTakmir ? String(data.namaTakmir) : 'Ketua Takmir';
    tulisSigTengah(ketua, y0 + 26, 'F2', 10, true);

    return cmd.join('\n');
  }

  function buatPdfUndangan2Up(dataUndangan, daftarPenerima, langsungUnduh) {
    var PW = 841.89; /* A4 Landscape Width (297 mm) */
    var PH = 595.28; /* A4 Landscape Height (210 mm) */
    var margin = 24;
    var gap = 28;
    var cardW = (PW - margin * 2 - gap) / 2;
    var cardH = PH - margin * 2;

    var list = (daftarPenerima && daftarPenerima.length) ? daftarPenerima : [{ nama: '[Nama Warga]' }];
    var streams = [];

    for (var i = 0; i < list.length; i += 2) {
      var s = [];
      /* Undangan Kolom Kiri */
      s.push(gambarSatuUndanganPdf(margin, margin, cardW, cardH, dataUndangan, list[i]));

      /* Garis Putus-Putus Potong Tengah */
      var midX = PW / 2;
      s.push('0.55 0.58 0.55 RG 0.6 w [4 4] 0 d ' + midX.toFixed(1) + ' 14 m ' + midX.toFixed(1) + ' ' + (PH - 14).toFixed(1) + ' l S [] 0 d');

      /* Undangan Kolom Kanan (Kosong apabila jumlah penerima ganjil pada lembar terakhir) */
      if (i + 1 < list.length) {
        s.push(gambarSatuUndanganPdf(margin + cardW + gap, margin, cardW, cardH, dataUndangan, list[i + 1]));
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

  /* Render HTML Pratinjau Lembar A4 Lanskap 2-Up di Layar (Persis Hasil PDF) */
  function renderHtmlLembarUndangan(dataUndangan, kiri, kanan) {
    var esc = global.UI.esc;
    function kartu(penerima) {
      if (!penerima) {
        return '<div class="inv-half inv-empty"><span>Kolom kanan dikosongkan (jumlah penerima ganjil)</span></div>';
      }
      var nama = typeof penerima === 'string' ? penerima : (penerima.nama || '[Nama Warga]');
      var sub = [];
      if (penerima && penerima.jabatan) sub.push(penerima.jabatan);
      if (penerima && penerima.rt) sub.push('RT ' + penerima.rt);
      var namaMasjid = String(dataUndangan.namaMasjid || 'Masjid Al-Hidayah Sipring');
      var kop = namaMasjid.toUpperCase().indexOf('TAKMIR') === 0
        ? namaMasjid.toUpperCase()
        : ('TAKMIR ' + namaMasjid.toUpperCase());

      return (
        '<div class="inv-half">' +
          '<div class="inv-frame">' +
            '<span class="inv-corner tl"></span><span class="inv-corner tr"></span>' +
            '<span class="inv-corner bl"></span><span class="inv-corner br"></span>' +
            '<div class="inv-kop">' + esc(kop) + '</div>' +
            '<div class="inv-title"><span>Undangan</span></div>' +
            '<div class="inv-to-box">' +
              '<div class="inv-to-lbl">Kepada Yth. Bapak/Saudara:</div>' +
              '<div class="inv-to-name">' + esc(nama) + (sub.length ? ' <small>(' + esc(sub.join(' · ')) + ')</small>' : '') + '</div>' +
              '<div class="inv-to-place">Di Tempat</div>' +
            '</div>' +
            '<div class="inv-salam">ASSALAMU\'ALAIKUM WR. WB.</div>' +
            '<p class="inv-p">Dengan memohon Rahmat dan Ridho Allah SWT, mengharap dengan hormat kehadiran Bapak/Saudara pada:</p>' +
            '<table class="inv-meta">' +
              '<tr><td>Acara</td><td>: <b>' + esc(dataUndangan.judulAcara || '-') + '</b></td></tr>' +
              '<tr><td>Hari/Tgl</td><td>: ' + esc(dataUndangan.hariTanggal || '-') + '</td></tr>' +
              '<tr><td>Pukul</td><td>: ' + esc(dataUndangan.jam || '-') + '</td></tr>' +
              '<tr><td>Tempat</td><td>: ' + esc(dataUndangan.tempat || '-') + '</td></tr>' +
            '</table>' +
            '<p class="inv-p">Atas perhatian dan kehadirannya tepat waktu kami ucapkan terima kasih.</p>' +
            '<div class="inv-foot">' +
              '<div class="inv-sig">' +
                '<div>Hormat kami,</div>' +
                '<b>' + esc(dataUndangan.namaTakmir || 'Ketua Takmir') + '</b>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
    return (
      '<div class="inv-sheet-a4">' +
        kartu(kiri) +
        '<div class="inv-cut-line" title="Garis potong tengah A4"></div>' +
        kartu(kanan) +
      '</div>'
    );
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
    var PW = 595.28; /* A4 Portrait */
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

      /* Kop Hijau Masjid */
      c.push('0.08 0.32 0.18 rg 36 ' + (PH - 84).toFixed(1) + ' ' + (PW - 72).toFixed(1) + ' 48 re f');
      c.push('1 1 1 rg BT /F5 13 Tf 48 ' + (PH - 56).toFixed(1) + ' Td (' + pdfEscape('LAPORAN KEUANGAN KAS ' + String(meta.namaMasjid || 'MASJID AL-HIDAYAH SIPRING').toUpperCase()) + ') Tj ET');
      c.push('BT /F4 9.5 Tf 48 ' + (PH - 72).toFixed(1) + ' Td (' + pdfEscape('Periode: ' + (meta.labelPeriode || '-') + '   |   Halaman ' + (p + 1) + ' dari ' + totalHal) + ') Tj ET');

      var curY = PH - 106;
      if (p === 0) {
        /* Kotak Ringkasan Saldo */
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

      /* Header Tabel */
      c.push('0.90 0.93 0.91 rg 36 ' + (curY - 16).toFixed(1) + ' ' + (PW - 72).toFixed(1) + ' 20 re f');
      c.push('0.1 0.14 0.12 rg');
      var cols = [
        [42, 'No'],
        [66, 'Tanggal'],
        [130, 'Jenis'],
        [195, 'Kategori'],
        [292, 'Keterangan'],
        [482, 'Nominal']
      ];
      cols.forEach(function (cl) {
        c.push('BT /F5 8.5 Tf ' + cl[0] + ' ' + (curY - 10).toFixed(1) + ' Td (' + cl[1] + ') Tj ET');
      });
      curY -= 22;

      if (!slice.length) {
        c.push('0.4 0.4 0.4 rg BT /F4 9.5 Tf 44 ' + (curY - 12).toFixed(1) + ' Td (Tidak ada transaksi pada periode ini.) Tj ET');
      } else {
        slice.forEach(function (it, idx) {
          var no = p * perHal + idx + 1;
          var yRow = curY - idx * 21;
          if (idx % 2 === 1) {
            c.push('0.98 0.99 0.98 rg 36 ' + (yRow - 15).toFixed(1) + ' ' + (PW - 72).toFixed(1) + ' 20 re f');
          }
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

      /* Footer halaman */
      c.push('0.45 0.48 0.46 rg BT /F4 8 Tf 36 26 Td (' + pdfEscape('Dicetak otomatis dari Sistem Takmir Digital ' + (meta.namaMasjid || 'Masjid Al-Hidayah Sipring')) + ') Tj ET');
      streams.push(c.join('\n'));
    }

    var pdf = rakitDokumenPdf(PW, PH, streams);
    var slug = String(meta.labelPeriode || 'Bulanan').replace(/[^A-Za-z0-9_-]+/g, '-');
    unduhBlob(pdf.blob, 'Laporan-Kas-Masjid-' + slug + '.pdf');
  }

  global.PdfExport = {
    buatPdfUndangan2Up: buatPdfUndangan2Up,
    renderHtmlLembarUndangan: renderHtmlLembarUndangan,
    unduhExcelKeuangan: unduhExcelKeuangan,
    unduhPdfKeuangan: unduhPdfKeuangan
  };
})(window);
