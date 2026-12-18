/* ============================================================================
 * js/app.js — Aplikasi Utama Sistem Takmir Digital Masjid Al-Hidayah Sipring
 * Seluruh Halaman: Dashboard Keuangan, Rincian Transaksi, Input Transaksi,
 * Kelola Penerima, Buat Undangan A4 2-Up, Riwayat Undangan, Dokumen Resmi QR,
 * Verifikasi QR Publik, Pengaturan & Migrasi Database
 * ============================================================================ */
(function () {
  'use strict';

  var API = TMCore.API;
  var Data = TMCore.Data;
  var Sesi = TMCore.Sesi;
  var Router = TMCore.Router;
  var UI = TMCore.UI;
  var Q = TMCore.Q;
  var T = TMCore.T;
  var esc = UI.esc;

  var skrgDefault = new Date();
  var PERIODE = {
    bulan: skrgDefault.getMonth() + 1,
    tahun: skrgDefault.getFullYear()
  };

  var DONUT_COLORS = ['#0B532D', '#16A34A', '#C9A227', '#DC2626', '#2563EB', '#7C3AED', '#0D9488'];

  function isAdmin() {
    return !!(Sesi.me && Sesi.me.role === 'Admin');
  }

  var JABATAN_FALLBACK = ['Ketua Takmir', 'Wakil Ketua', 'Sekretaris', 'Bendahara', 'Seksi Ibadah', 'Seksi Pembangunan', 'Seksi Sosial', 'Penasihat'];

  function daftarJabatan() {
    var list = (Sesi.boot && Array.isArray(Sesi.boot.jabatan) && Sesi.boot.jabatan.length)
      ? Sesi.boot.jabatan
      : JABATAN_FALLBACK;
    return list;
  }

  function opsiJabatanHtml(terpilih, labelKosong, izinkanKustom) {
    var list = daftarJabatan();
    var html = labelKosong !== null
      ? '<option value="">' + esc(labelKosong || 'Pilih Jabatan...') + '</option>'
      : '';
    var adaDiList = false;
    html += list.map(function (jb) {
      var sel = terpilih && jb.toLowerCase() === String(terpilih).toLowerCase();
      if (sel) adaDiList = true;
      return '<option value="' + esc(jb) + '"' + (sel ? ' selected' : '') + '>' + esc(jb) + '</option>';
    }).join('');
    if (terpilih && !adaDiList) {
      html += '<option value="' + esc(terpilih) + '" selected>' + esc(terpilih) + '</option>';
    }
    if (izinkanKustom !== false) {
      html += '<option value="__KUSTOM__">+ Tambah Jabatan Kustom...</option>';
    }
    return html;
  }

  function ikatJabatanKustom(selEl, inputEl) {
    if (!selEl || !inputEl) return;
    function segarkan() {
      var kustom = selEl.value === '__KUSTOM__';
      inputEl.hidden = !kustom;
      inputEl.required = kustom;
      if (kustom) inputEl.focus();
      else inputEl.value = '';
    }
    selEl.addEventListener('change', segarkan);
    segarkan();
  }

  function ambilNilaiJabatan(selEl, inputEl) {
    if (!selEl) return '';
    if (selEl.value === '__KUSTOM__') {
      return inputEl ? inputEl.value.trim() : '';
    }
    return selEl.value;
  }

  function simpanJabatanKustomLatar(namaJab) {
    var nm = String(namaJab || '').replace(/\s+/g, ' ').trim();
    if (!nm || nm.length < 2) return;
    var sudahAda = daftarJabatan().some(function (j) { return j.toLowerCase() === nm.toLowerCase(); });
    if (sudahAda) return;
    if (Sesi.boot && Array.isArray(Sesi.boot.jabatan)) {
      Sesi.boot.jabatan.push(nm);
    }
    T('jabatan.simpan', { nama: nm }).then(function (res) {
      if (res && res.jabatan && Sesi.boot) Sesi.boot.jabatan = res.jabatan;
    }).catch(function () { /* non-blocking */ });
  }

  function daftarKategori(jenisFilter) {
    var semua = (Sesi.boot && Sesi.boot.kategori) || [];
    if (!jenisFilter || jenisFilter === 'Semua') return semua;
    var hasil = semua.filter(function (k) {
      return !k.jenis || k.jenis === 'Semua' || k.jenis === jenisFilter;
    });
    return hasil.length ? hasil : semua;
  }

  function ikonKategori(namaKat, jenis) {
    var s = String(namaKat || '').toLowerCase();
    if (/jumat|infaq|shodaqoh/.test(s)) return 'heart-handshake';
    if (/listrik|air|pdam|operasional/.test(s)) return 'zap';
    if (/donasi/.test(s)) return 'banknote';
    if (/pemeliharaan|servis|sound|renovasi/.test(s)) return 'wrench';
    if (/kebersihan/.test(s)) return 'sparkles';
    if (/honor|dakwah|khotib/.test(s)) return 'book-open';
    if (/pembangunan/.test(s)) return 'building';
    return jenis === 'Pengeluaran' ? 'arrow-up' : 'coins';
  }

  /* ==========================================================================
   * KOMPONEN PEMILIH BULAN & TAHUN (< Oktober 2026 >)
   * ========================================================================== */
  function renderPemilihBulan(bulan, tahun, daftarTahun, izinkanSemuaBulan) {
    var thnSet = {};
    thnSet[tahun] = 1;
    thnSet[skrgDefault.getFullYear()] = 1;
    thnSet[skrgDefault.getFullYear() - 1] = 1;
    (daftarTahun || []).forEach(function (y) { if (y) thnSet[y] = 1; });
    var thnList = Object.keys(thnSet).map(Number).sort(function (a, b) { return b - a; });

    var optBulan = izinkanSemuaBulan
      ? '<option value="0"' + (bulan === 0 ? ' selected' : '') + '>Semua Bulan</option>'
      : '';
    UI.BULAN_PANJANG.forEach(function (nm, idx) {
      var m = idx + 1;
      optBulan += '<option value="' + m + '"' + (m === bulan ? ' selected' : '') + '>' + nm + '</option>';
    });

    var optTahun = thnList.map(function (y) {
      return '<option value="' + y + '"' + (y === tahun ? ' selected' : '') + '>' + y + '</option>';
    }).join('');

    return (
      '<div class="month-pill">' +
        '<button type="button" data-nav-bulan="-1" title="Bulan sebelumnya" aria-label="Bulan sebelumnya">' + Ikon.svg('chevron-left', '', 16) + '</button>' +
        '<div class="month-select-group">' +
          Ikon.svg('calendar', '', 15) +
          '<select data-pilih-bulan aria-label="Pilih bulan">' + optBulan + '</select>' +
          '<select data-pilih-tahun aria-label="Pilih tahun">' + optTahun + '</select>' +
        '</div>' +
        '<button type="button" data-nav-bulan="1" title="Bulan berikutnya" aria-label="Bulan berikutnya">' + Ikon.svg('chevron-right', '', 16) + '</button>' +
      '</div>'
    );
  }

  function pasangEventPemilihBulan(root, stateRef, onUbah) {
    var selB = root.querySelector('[data-pilih-bulan]');
    var selT = root.querySelector('[data-pilih-tahun]');
    if (selB) {
      selB.onchange = function () {
        stateRef.bulan = Number(selB.value);
        onUbah();
      };
    }
    if (selT) {
      selT.onchange = function () {
        stateRef.tahun = Number(selT.value);
        onUbah();
      };
    }
    root.querySelectorAll('[data-nav-bulan]').forEach(function (btn) {
      btn.onclick = function () {
        var arah = Number(btn.getAttribute('data-nav-bulan'));
        var b = stateRef.bulan || (skrgDefault.getMonth() + 1);
        var y = stateRef.tahun;
        b += arah;
        if (b < 1) { b = 12; y--; }
        if (b > 12) { b = 1; y++; }
        stateRef.bulan = b;
        stateRef.tahun = y;
        onUbah();
      };
    });
  }

  /* ==========================================================================
   * MODAL DETAIL TRANSAKSI & FOTO NOTA / BUKTI TRANSAKSI
   * ========================================================================== */
  function bukaModalDetailTransaksi(trx, onAfterDelete) {
    if (!trx) return;
    var isM = trx.jenis === 'Pemasukan';
    var admin = isAdmin();
    var punyaBukti = !!(trx.linkBukti && String(trx.linkBukti).trim());
    var isDriveView = punyaBukti && trx.linkBukti.indexOf('/view') !== -1;

    var buktiHtml = punyaBukti
      ? ('<div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border);text-align:center">' +
          '<div style="font-size:12.5px;font-weight:600;color:var(--text-muted);margin-bottom:8px;text-align:left">Foto Nota / Bukti Transaksi</div>' +
          (!isDriveView
            ? '<img src="' + esc(trx.linkBukti) + '" alt="Bukti Transaksi" style="max-width:100%;max-height:46vh;border-radius:10px;border:1px solid var(--border);object-fit:contain;background:#F8FAF9">'
            : '<p class="form-hint">Berkas bukti tersimpan di Google Drive.</p>') +
          (trx.linkBukti.indexOf('http') === 0
            ? '<div style="margin-top:10px"><a class="btn btn-outline btn-sm" href="' + esc(trx.linkBukti) + '" target="_blank" rel="noopener">Buka Ukuran Penuh ↗</a></div>'
            : '') +
        '</div>')
      : '<div style="margin-top:12px;padding:10px 12px;border-radius:8px;background:var(--bg-canvas);color:var(--text-muted);font-size:12.5px;text-align:center">Belum ada foto nota/bukti terlampir untuk transaksi ini.</div>';

    UI.modal({
      judul: 'Rincian Transaksi',
      subjudul: UI.tglIndo(trx.tanggal) + ' · ' + trx.kategori,
      html:
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:10px;background:' + (isM ? 'var(--income-bg)' : 'var(--expense-bg)') + ';margin-bottom:14px">' +
          '<span class="badge ' + (isM ? 'badge-in' : 'badge-out') + '" style="background:#FFF">' + esc(trx.jenis) + '</span>' +
          '<span class="tabular ' + (isM ? 'amount-in' : 'amount-out') + '" style="font-size:21px;font-weight:700">' + esc(UI.rupiah(trx.nominal, true, trx.jenis)) + '</span>' +
        '</div>' +
        '<table class="data-table" style="font-size:13px">' +
          '<tr><td style="width:118px;color:var(--text-muted);padding:8px 6px">Tanggal</td><td class="tabular" style="padding:8px 6px;font-weight:600">' + esc(UI.tglIndo(trx.tanggal)) + '</td></tr>' +
          '<tr><td style="color:var(--text-muted);padding:8px 6px">Kategori</td><td style="padding:8px 6px;font-weight:600">' + esc(trx.kategori) + '</td></tr>' +
          '<tr><td style="color:var(--text-muted);padding:8px 6px">Keterangan</td><td style="padding:8px 6px">' + esc(trx.keterangan || '-') + '</td></tr>' +
          (trx.dicatatOleh ? '<tr><td style="color:var(--text-muted);padding:8px 6px">Dicatat Oleh</td><td style="padding:8px 6px">' + esc(trx.dicatatOleh) + '</td></tr>' : '') +
        '</table>' +
        buktiHtml +
        '<div class="modal-actions">' +
          (admin
            ? '<button type="button" class="btn btn-outline btn-sm" id="btnModEditTrx">' + Ikon.svg('edit', '', 15) + ' Ubah</button>' +
              '<button type="button" class="btn btn-danger btn-sm" id="btnModDelTrx">' + Ikon.svg('trash', '', 15) + ' Hapus</button>'
            : '') +
          '<button type="button" class="btn btn-primary btn-sm" data-close-modal>Tutup</button>' +
        '</div>',
      onMount: function (mEl, tutup) {
        var bEdit = mEl.querySelector('#btnModEditTrx');
        if (bEdit) {
          bEdit.onclick = function () {
            tutup();
            Router.state('input').editItem = Object.assign({}, trx);
            Router.ke('input');
          };
        }
        var bDel = mEl.querySelector('#btnModDelTrx');
        if (bDel) {
          bDel.onclick = function () {
            tutup();
            UI.konfirmasi({
              judul: 'Hapus Transaksi?',
              pesan: 'Transaksi ' + trx.jenis + ' "' + (trx.keterangan || trx.kategori) + '" sebesar ' + UI.rupiah(trx.nominal) + ' akan dihapus dari buku kas.',
              bahaya: true,
              labelYa: 'Hapus Transaksi'
            }).then(function (ya) {
              if (!ya) return;
              var blnRef = PERIODE.bulan || (skrgDefault.getMonth() + 1);
              T('keuangan.hapus', { id: trx.id }, {
                sesudah: [
                  ['keuangan.list', { bulan: PERIODE.bulan, tahun: PERIODE.tahun }],
                  ['keuangan.dashboard', { bulan: blnRef, tahun: PERIODE.tahun }]
                ]
              }).then(function () {
                UI.toast('Transaksi berhasil dihapus.');
                if (typeof onAfterDelete === 'function') onAfterDelete();
                else Router.tampilkan({ redup: true });
              }).catch(function (er) { UI.toast(er.message, 'err'); });
            });
          };
        }
      }
    });
  }

  /* ==========================================================================
   * 1. HALAMAN DASHBOARD KEUANGAN (screen 01 & screen 02)
   * ========================================================================== */
  function svgGrafikBatang12(data12, bulanAktif) {
    var maks = 1000000;
    (data12 || []).forEach(function (m) {
      if (m.pemasukan > maks) maks = m.pemasukan;
      if (m.pengeluaran > maks) maks = m.pengeluaran;
    });

    var W = 560, H = 220, baseY = 184, maxBarH = 144;
    var colW = W / 12;
    var shapes = '';

    /* Garis bantu horizontal tipis */
    [0.25, 0.5, 0.75, 1].forEach(function (fr) {
      var gy = (baseY - maxBarH * fr).toFixed(1);
      shapes += '<line x1="8" y1="' + gy + '" x2="' + (W - 8) + '" y2="' + gy + '" stroke="#EEF2EF" stroke-width="1"/>';
    });

    (data12 || []).forEach(function (item, idx) {
      var xCenter = idx * colW + colW / 2;
      var aktif = item.bulan === bulanAktif;
      var hIn = item.pemasukan > 0 ? Math.max(6, Math.round((item.pemasukan / maks) * maxBarH)) : 8;
      var hOut = item.pengeluaran > 0 ? Math.max(6, Math.round((item.pengeluaran / maks) * maxBarH)) : 8;
      var kosong = item.pemasukan === 0 && item.pengeluaran === 0;

      if (aktif) {
        shapes += '<rect x="' + (xCenter - 19).toFixed(1) + '" y="18" width="38" height="194" rx="8" fill="#F6FAF7" stroke="#C9A227" stroke-width="1.2"/>';
      } else {
        shapes += '<rect class="bar-hover-bg" x="' + (xCenter - 18).toFixed(1) + '" y="22" width="36" height="188" rx="8" fill="#F4F8F5" opacity="0"/>';
      }

      var fillIn = kosong ? '#E5E9E6' : (aktif ? '#16A34A' : '#4ADE80');
      var fillOut = kosong ? '#ECEFED' : (aktif ? '#DC2626' : '#F87171');

      shapes +=
        '<g class="bar-month-group" data-klik-bulan="' + item.bulan + '">' +
          '<title>' + esc(item.label) + ' — Masuk: ' + UI.rupiah(item.pemasukan) + ' | Keluar: ' + UI.rupiah(item.pengeluaran) + '</title>' +
          '<rect x="' + (xCenter - 11).toFixed(1) + '" y="' + (baseY - hIn) + '" width="9.5" height="' + hIn + '" rx="4.5" fill="' + fillIn + '"/>' +
          '<rect x="' + (xCenter + 1.5).toFixed(1) + '" y="' + (baseY - hOut) + '" width="9.5" height="' + hOut + '" rx="4.5" fill="' + fillOut + '"/>' +
          '<text x="' + xCenter.toFixed(1) + '" y="203" text-anchor="middle" font-size="11" font-weight="' + (aktif ? '700' : '500') + '" fill="' + (aktif ? '#14532D' : '#6B7280') + '">' + esc(item.label) + '</text>' +
        '</g>';
    });

    return '<svg class="bar-chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Grafik Pemasukan vs Pengeluaran 12 Bulan">' + shapes + '</svg>';
  }

  function svgDonutKomposisi(daftar, total) {
    var R = 60, C = 2 * Math.PI * R;
    if (!daftar || !daftar.length || total <= 0) {
      return (
        '<div class="donut-layout">' +
          '<svg width="160" height="160" viewBox="0 0 160 160">' +
            '<circle cx="80" cy="80" r="' + R + '" fill="none" stroke="#E5E9E6" stroke-width="22"/>' +
            '<text x="80" y="76" text-anchor="middle" font-size="11" fill="#6B7280">Total</text>' +
            '<text x="80" y="94" text-anchor="middle" font-size="13" font-weight="700" fill="#181D1B">Rp 0</text>' +
          '</svg>' +
          '<p class="text-muted" style="font-size:13px;margin:0">Belum ada transaksi pada kategori ini untuk bulan terpilih.</p>' +
        '</div>'
      );
    }

    var offset = 0;
    var circles = '';
    var legendItems = '';

    daftar.slice(0, 6).forEach(function (item, idx) {
      var warna = DONUT_COLORS[idx % DONUT_COLORS.length];
      var porsi = item.nominal / total;
      var dash = (porsi * C).toFixed(2);
      circles +=
        '<circle cx="80" cy="80" r="' + R + '" fill="none" stroke="' + warna + '" stroke-width="22" ' +
        'stroke-dasharray="' + dash + ' ' + C.toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 80 80)"/>';
      offset += porsi * C;

      legendItems +=
        '<li>' +
          '<span class="donut-cat"><i class="legend-dot" style="background:' + warna + ';border-radius:50%"></i><span title="' + esc(item.kategori) + '">' + esc(item.kategori) + '</span></span>' +
          '<span class="donut-pct">' + item.persen + '%</span>' +
        '</li>';
    });

    return (
      '<div class="donut-layout">' +
        '<svg width="164" height="164" viewBox="0 0 160 160" role="img" aria-label="Diagram Komposisi Kategori">' +
          '<circle cx="80" cy="80" r="' + R + '" fill="none" stroke="#EEF2EF" stroke-width="22"/>' +
          circles +
          '<text x="80" y="74" text-anchor="middle" font-size="11" fill="#6B7280">Total</text>' +
          '<text x="80" y="93" text-anchor="middle" font-size="13.5" font-weight="700" fill="#181D1B">' + esc(UI.rupiahSingkat(total)) + '</text>' +
        '</svg>' +
        '<ul class="donut-list">' + legendItems + '</ul>' +
      '</div>'
    );
  }

  Router.daftar('dashboard', {
    judul: 'Dashboard Keuangan',
    kerangka: 'dashboard',
    muat: function () {
      return [['keuangan.dashboard', { bulan: PERIODE.bulan, tahun: PERIODE.tahun }]];
    },
    render: function (ctx) {
      var st = Router.state('dashboard', { modeDonut: 'Pengeluaran' });
      return Q('keuangan.dashboard', { bulan: PERIODE.bulan, tahun: PERIODE.tahun }).then(function (d) {
        if (ctx.basi()) return;
        var rk = d.ringkasan || {};
        var nmBulan = UI.BULAN_PANJANG[d.bulan - 1] + ' ' + d.tahun;
        var branding = (Sesi.boot && Sesi.boot.branding) || {};
        var isDonutKeluar = st.modeDonut !== 'Pemasukan';
        var listDonut = isDonutKeluar ? d.komposisiPengeluaran : d.komposisiPemasukan;
        var totDonut = isDonutKeluar ? rk.totalPengeluaran : rk.totalPemasukan;

        var rowsDesktop = (d.transaksiTerbaru || []).map(function (t) {
          var isM = t.jenis === 'Pemasukan';
          return (
            '<tr class="trx-clickable" data-dash-trx="' + esc(t.id) + '">' +
              '<td class="tabular" style="color:var(--text-muted);white-space:nowrap">' + esc(UI.tglIndo(t.tanggal, true)) + '</td>' +
              '<td style="font-weight:600">' + esc(t.keterangan || t.kategori) + (t.linkBukti ? ' <span title="Ada foto nota" style="color:var(--primary)">' + Ikon.svg('receipt', '', 13) + '</span>' : '') + '</td>' +
              '<td style="color:var(--text-muted)">' + esc(t.kategori) + '</td>' +
              '<td><span class="badge ' + (isM ? 'badge-in' : 'badge-out') + '">' + esc(t.jenis) + '</span></td>' +
              '<td class="text-right ' + (isM ? 'amount-in' : 'amount-out') + '">' + esc(UI.rupiah(t.nominal, true, t.jenis)) + '</td>' +
            '</tr>'
          );
        }).join('');

        var cardsMobile = (d.transaksiTerbaru || []).map(function (t) {
          var isM = t.jenis === 'Pemasukan';
          return (
            '<div class="trx-m-item" data-dash-trx="' + esc(t.id) + '">' +
              '<div class="trx-m-left">' +
                '<div class="metric-ico ' + (isM ? 'in' : 'out') + '" style="border-radius:10px;width:36px;height:36px;flex-shrink:0">' +
                  Ikon.svg(ikonKategori(t.kategori, t.jenis), '', 17) +
                '</div>' +
                '<div style="min-width:0">' +
                  '<div class="trx-m-title">' + esc(t.keterangan || t.kategori) + '</div>' +
                  '<div class="trx-m-sub">' + esc(UI.tglIndo(t.tanggal, true)) + ' • ' + esc(t.kategori) + (t.linkBukti ? ' • <span style="color:var(--primary);font-weight:600">Nota</span>' : '') + '</div>' +
                '</div>' +
              '</div>' +
              '<div class="trx-m-right ' + (isM ? 'amount-in' : 'amount-out') + '">' + esc(UI.rupiah(t.nominal, true, t.jenis).replace(' ', '')) + '</div>' +
            '</div>'
          );
        }).join('');

        ctx.el.innerHTML =
          '<div class="page-header">' +
            '<div>' +
              '<h1>Dashboard Keuangan</h1>' +
              '<p>Ringkasan transparansi kas dan arus dana ' + esc(branding.NAMA_MASJID || 'Masjid Al-Hidayah Sipring') + '</p>' +
            '</div>' +
            renderPemilihBulan(d.bulan, d.tahun, d.daftarTahun, false) +
          '</div>' +

          '<div class="summary-grid">' +
            '<div class="card metric-card">' +
              '<div class="metric-top"><span class="metric-lbl">Saldo Awal Bulan</span><span class="metric-ico">' + Ikon.svg('wallet', '', 16) + '</span></div>' +
              '<div class="metric-val">' + esc(UI.rupiah(rk.saldoAwalBulan)) + '</div>' +
            '</div>' +
            '<div class="card metric-card">' +
              '<div class="metric-top"><span class="metric-lbl">Total Pemasukan</span><span class="metric-ico in">' + Ikon.svg('arrow-up', '', 16) + '</span></div>' +
              '<div class="metric-val in">' + esc(UI.rupiah(rk.totalPemasukan)) + '</div>' +
            '</div>' +
            '<div class="card metric-card">' +
              '<div class="metric-top"><span class="metric-lbl">Total Pengeluaran</span><span class="metric-ico out">' + Ikon.svg('arrow-down', '', 16) + '</span></div>' +
              '<div class="metric-val out">' + esc(UI.rupiah(rk.totalPengeluaran)) + '</div>' +
            '</div>' +
            '<div class="card metric-card gold-accent">' +
              '<div class="metric-top"><span class="metric-lbl">Saldo Akhir</span><span class="metric-ico gold">' + Ikon.svg('coins', '', 16) + '</span></div>' +
              '<div class="metric-val final">' + esc(UI.rupiah(rk.saldoAkhir)) + '</div>' +
            '</div>' +
          '</div>' +

          '<div class="charts-grid">' +
            '<div class="card">' +
              '<div class="card-head">' +
                '<div><h2>Pemasukan vs Pengeluaran (12 Bulan)</h2><p>Perbandingan arus kas bulanan tahun ' + d.tahun + ' (klik bulan untuk berpindah)</p></div>' +
                '<div class="chart-legend">' +
                  '<span><i class="legend-dot" style="background:#16A34A"></i>Pemasukan</span>' +
                  '<span><i class="legend-dot" style="background:#DC2626"></i>Pengeluaran</span>' +
                '</div>' +
              '</div>' +
              '<div class="bar-chart-wrap">' + svgGrafikBatang12(d.grafik12Bulan, d.bulan) + '</div>' +
            '</div>' +

            '<div class="card">' +
              '<div class="card-head">' +
                '<div><h2>Komposisi ' + (isDonutKeluar ? 'Pengeluaran' : 'Pemasukan') + '</h2><p>Distribusi kategori bulan ' + esc(nmBulan) + '</p></div>' +
                '<button type="button" class="btn btn-outline btn-sm" data-toggle-donut>' + (isDonutKeluar ? 'Lihat Pemasukan' : 'Lihat Pengeluaran') + '</button>' +
              '</div>' +
              svgDonutKomposisi(listDonut, totDonut) +
            '</div>' +
          '</div>' +

          '<div class="card" style="padding:18px 0 6px">' +
            '<div class="card-head" style="padding:0 20px 8px">' +
              '<div><h2>5 Transaksi Terbaru</h2><p>Catatan mutasi kas terkini bulan ' + esc(nmBulan) + '</p></div>' +
              '<a href="#/transaksi" class="link-btn" style="display:inline-flex;align-items:center;gap:5px;font-weight:600">Lihat semua ' + Ikon.svg('arrow-right', '', 15) + '</a>' +
            '</div>' +
            ((d.transaksiTerbaru && d.transaksiTerbaru.length)
              ? '<div class="table-wrap desktop-table-only"><table class="data-table">' +
                  '<thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th>Jenis</th><th class="text-right">Nominal</th></tr></thead>' +
                  '<tbody>' + rowsDesktop + '</tbody></table></div>' +
                '<div class="mobile-cards" style="padding:0 14px 10px">' + cardsMobile + '</div>'
              : '<p style="padding:16px 20px;color:var(--text-muted);margin:0">Belum ada transaksi tercatat pada bulan ' + esc(nmBulan) + '.</p>') +
          '</div>';

        ctx.nanti(function (el) {
          pasangEventPemilihBulan(el, PERIODE, function () { Router.tampilkan(); });
          var btnDonut = el.querySelector('[data-toggle-donut]');
          if (btnDonut) {
            btnDonut.onclick = function () {
              st.modeDonut = isDonutKeluar ? 'Pemasukan' : 'Pengeluaran';
              Router.tampilkan({ diam: true });
            };
          }
          el.querySelectorAll('[data-klik-bulan]').forEach(function (g) {
            g.onclick = function () {
              PERIODE.bulan = Number(g.getAttribute('data-klik-bulan'));
              Router.tampilkan();
            };
          });
          el.querySelectorAll('[data-dash-trx]').forEach(function (row) {
            row.onclick = function () {
              var idT = row.getAttribute('data-dash-trx');
              var itemT = (d.transaksiTerbaru || []).find(function (x) { return x.id === idT; });
              if (itemT) bukaModalDetailTransaksi(itemT);
            };
          });

          /* Prefetch cerdas: rincian transaksi bulan ini & dashboard bulan sebelumnya */
          var prevB = d.bulan === 1 ? 12 : d.bulan - 1;
          var prevY = d.bulan === 1 ? d.tahun - 1 : d.tahun;
          Data.prefetch([
            ['keuangan.list', { bulan: d.bulan, tahun: d.tahun }],
            ['keuangan.dashboard', { bulan: prevB, tahun: prevY }]
          ]);
        });
      });
    }
  });

  /* ==========================================================================
   * 2. HALAMAN RINCIAN TRANSAKSI (screen 10 & screen 11)
   * ========================================================================== */
  Router.daftar('transaksi', {
    judul: 'Rincian Transaksi',
    kerangka: 'tabel',
    muat: function () {
      return [['keuangan.list', { bulan: PERIODE.bulan, tahun: PERIODE.tahun }]];
    },
    render: function (ctx) {
      var st = Router.state('transaksi', {
        q: '',
        jenis: 'Semua',
        kategori: 'Semua',
        sortBy: 'tanggal',
        sortDir: 'desc',
        page: 1
      });
      if (ctx.q && ctx.q.q !== undefined) {
        st.q = ctx.q.q;
      }

      return Q('keuangan.list', { bulan: PERIODE.bulan, tahun: PERIODE.tahun }).then(function (data) {
        if (ctx.basi()) return;
        var admin = isAdmin();
        var branding = (Sesi.boot && Sesi.boot.branding) || {};
        var semuaKat = daftarKategori('Semua');

        var optKat = '<option value="Semua">Semua Kategori</option>' + semuaKat.map(function (k) {
          return '<option value="' + esc(k.nama) + '"' + (st.kategori === k.nama ? ' selected' : '') + '>' + esc(k.nama) + '</option>';
        }).join('');

        var labelPeriode = PERIODE.bulan === 0
          ? ('Tahun ' + PERIODE.tahun)
          : (UI.BULAN_PANJANG[PERIODE.bulan - 1] + ' ' + PERIODE.tahun);

        ctx.el.innerHTML =
          '<div class="page-header">' +
            '<div>' +
              '<h1>Rincian Transaksi</h1>' +
              '<p>Catatan arus kas pemasukan dan pengeluaran ' + esc(branding.NAMA_MASJID || 'Masjid Al-Hidayah Sipring') + '.</p>' +
            '</div>' +
            (admin ? '<a href="#/input" class="btn btn-primary">' + Ikon.svg('plus-circle', '', 17) + ' Input Transaksi</a>' : '') +
          '</div>' +

          '<div class="card trx-toolbar">' +
            '<div class="trx-toolbar-row1">' +
              '<div class="search-field">' +
                Ikon.svg('search', '', 15) +
                '<input type="search" class="input" id="trxSearch" placeholder="Cari keterangan atau kategori..." value="' + esc(st.q) + '">' +
              '</div>' +
            '</div>' +
            '<div class="trx-toolbar-filters">' +
              '<select id="trxJenis" class="select select-auto" aria-label="Filter jenis">' +
                '<option value="Semua"' + (st.jenis === 'Semua' ? ' selected' : '') + '>Semua Jenis</option>' +
                '<option value="Pemasukan"' + (st.jenis === 'Pemasukan' ? ' selected' : '') + '>Pemasukan</option>' +
                '<option value="Pengeluaran"' + (st.jenis === 'Pengeluaran' ? ' selected' : '') + '>Pengeluaran</option>' +
              '</select>' +
              '<select id="trxKategori" class="select select-auto" aria-label="Filter kategori">' + optKat + '</select>' +
              renderPemilihBulan(PERIODE.bulan, PERIODE.tahun, [PERIODE.tahun, skrgDefault.getFullYear()], true) +
              '<div class="trx-export-btns">' +
                '<button type="button" class="btn btn-outline btn-sm" id="btnExportExcel">' + Ikon.svg('file-spreadsheet', '', 15) + ' Excel</button>' +
                '<button type="button" class="btn btn-outline btn-sm" id="btnExportPdf">' + Ikon.svg('file-text', '', 15) + ' PDF</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card" style="padding:0;overflow:hidden">' +
            '<div id="trxListMount"></div>' +
          '</div>';

        function gambarIsiTabel() {
          var mount = ctx.el.querySelector('#trxListMount');
          if (!mount) return;
          var kw = st.q.toLowerCase().trim();

          var terfilter = (data.items || []).filter(function (it) {
            if (st.jenis !== 'Semua' && it.jenis !== st.jenis) return false;
            if (st.kategori !== 'Semua' && it.kategori !== st.kategori) return false;
            if (kw) {
              var gab = (it.keterangan + ' ' + it.kategori + ' ' + it.tanggal + ' ' + it.nominal).toLowerCase();
              if (gab.indexOf(kw) === -1) return false;
            }
            return true;
          });

          terfilter.sort(function (a, b) {
            var va = a[st.sortBy], vb = b[st.sortBy];
            if (st.sortBy === 'nominal') { va = Number(va) || 0; vb = Number(vb) || 0; }
            else { va = String(va || '').toLowerCase(); vb = String(vb || '').toLowerCase(); }
            if (va === vb) return 0;
            var cmp = va < vb ? -1 : 1;
            return st.sortDir === 'asc' ? cmp : -cmp;
          });

          var sumMasuk = 0, sumKeluar = 0;
          terfilter.forEach(function (it) {
            if (it.jenis === 'Pemasukan') sumMasuk += it.nominal;
            else sumKeluar += it.nominal;
          });

          var perPage = 10;
          var totalPages = Math.max(1, Math.ceil(terfilter.length / perPage));
          if (st.page > totalPages) st.page = totalPages;
          var slice = terfilter.slice((st.page - 1) * perPage, st.page * perPage);

          var panah = function (kol) {
            if (st.sortBy !== kol) return '';
            return st.sortDir === 'asc' ? ' ↑' : ' ↓';
          };

          var rowsHtml = slice.map(function (t) {
            var isM = t.jenis === 'Pemasukan';
            return (
              '<tr class="trx-clickable" data-detail-trx="' + esc(t.id) + '">' +
                '<td class="tabular" style="white-space:nowrap">' + esc(UI.tglIndo(t.tanggal, true)) + '</td>' +
                '<td><span class="badge ' + (isM ? 'badge-in' : 'badge-out') + '">' + esc(t.jenis) + '</span></td>' +
                '<td style="font-weight:500">' + esc(t.kategori) + '</td>' +
                '<td style="color:var(--text-secondary)">' + esc(t.keterangan || '-') + '</td>' +
                '<td class="text-right ' + (isM ? 'amount-in' : 'amount-out') + '" style="white-space:nowrap">' + esc(UI.rupiah(t.nominal, true, t.jenis)) + '</td>' +
                '<td class="text-center">' +
                  (t.linkBukti
                    ? '<button type="button" class="icon-btn" data-bukti="' + esc(t.id) + '" title="Lihat Bukti &amp; Rincian" style="color:var(--primary)">' + Ikon.svg('receipt', '', 17) + '</button>'
                    : '<span style="color:var(--text-muted)">-</span>') +
                '</td>' +
                (admin
                  ? '<td class="text-right" style="white-space:nowrap">' +
                      '<button type="button" class="icon-btn" data-edit="' + esc(t.id) + '" title="Ubah">' + Ikon.svg('edit', '', 16) + '</button>' +
                      '<button type="button" class="icon-btn danger" data-hapus="' + esc(t.id) + '" title="Hapus">' + Ikon.svg('trash', '', 16) + '</button>' +
                    '</td>'
                  : '') +
              '</tr>'
            );
          }).join('');

          var mobileHtml = slice.map(function (t) {
            var isM = t.jenis === 'Pemasukan';
            return (
              '<div class="trx-m-item" data-detail-trx="' + esc(t.id) + '">' +
                '<div class="trx-m-left">' +
                  '<div class="metric-ico ' + (isM ? 'in' : 'out') + '" style="border-radius:9px;width:34px;height:34px;flex-shrink:0">' +
                    Ikon.svg(ikonKategori(t.kategori, t.jenis), '', 16) +
                  '</div>' +
                  '<div style="min-width:0">' +
                    '<div class="trx-m-title">' + esc(t.keterangan || t.kategori) + '</div>' +
                    '<div class="trx-m-sub">' +
                      '<span>' + esc(UI.tglIndo(t.tanggal, true)) + '</span>' +
                      '<span>•</span><span>' + esc(t.kategori) + '</span>' +
                      (t.linkBukti ? '<span>•</span><span style="color:var(--primary);font-weight:600">' + Ikon.svg('receipt', '', 12) + ' Nota</span>' : '') +
                    '</div>' +
                  '</div>' +
                '</div>' +
                '<div class="trx-m-right">' +
                  '<div class="' + (isM ? 'amount-in' : 'amount-out') + '" style="font-size:13.5px;white-space:nowrap">' + esc(UI.rupiah(t.nominal, true, t.jenis).replace(' ', '')) + '</div>' +
                '</div>' +
              '</div>'
            );
          }).join('');

          var pageBtns = '';
          for (var p = 1; p <= totalPages; p++) {
            if (totalPages <= 7 || p === 1 || p === totalPages || Math.abs(p - st.page) <= 1) {
              pageBtns += '<button type="button" class="page-btn' + (p === st.page ? ' active' : '') + '" data-hal="' + p + '">' + p + '</button>';
            }
          }

          mount.innerHTML =
            (slice.length
              ? '<div class="table-wrap desktop-table-only">' +
                  '<table class="data-table">' +
                    '<thead><tr>' +
                      '<th class="sortable" data-sort="tanggal">Tanggal' + panah('tanggal') + '</th>' +
                      '<th class="sortable" data-sort="jenis">Jenis' + panah('jenis') + '</th>' +
                      '<th class="sortable" data-sort="kategori">Kategori' + panah('kategori') + '</th>' +
                      '<th class="sortable" data-sort="keterangan">Keterangan' + panah('keterangan') + '</th>' +
                      '<th class="sortable text-right" data-sort="nominal">Nominal' + panah('nominal') + '</th>' +
                      '<th class="text-center">Bukti</th>' +
                      (admin ? '<th class="text-right">Aksi</th>' : '') +
                    '</tr></thead>' +
                    '<tbody>' + rowsHtml + '</tbody>' +
                  '</table>' +
                '</div>' +
                '<div class="mobile-cards" style="padding:0">' + mobileHtml + '</div>'
              : '<div style="padding:36px 20px;text-align:center;color:var(--text-muted)">Tidak ada transaksi yang cocok dengan filter pada periode <b>' + esc(labelPeriode) + '</b>.</div>') +

            '<div class="table-footer">' +
              '<div class="totals-inline tabular">' +
                '<span>Pemasukan: <b class="amount-in">' + esc(UI.rupiah(sumMasuk)) + '</b></span>' +
                '<span>Pengeluaran: <b class="amount-out">' + esc(UI.rupiah(sumKeluar)) + '</b></span>' +
                '<span>Saldo Bersih: <b>' + esc(UI.rupiah(sumMasuk - sumKeluar)) + '</b></span>' +
              '</div>' +
              '<div class="pagination">' +
                '<button type="button" class="page-btn" data-hal="' + (st.page - 1) + '"' + (st.page <= 1 ? ' disabled' : '') + '>Sebelumnya</button>' +
                pageBtns +
                '<button type="button" class="page-btn" data-hal="' + (st.page + 1) + '"' + (st.page >= totalPages ? ' disabled' : '') + '>Berikutnya</button>' +
              '</div>' +
            '</div>';

          /* Simpan referensi data terfilter terkini untuk tombol Unduh Excel & PDF */
          mount._terfilter = terfilter;
          mount._sumMasuk = sumMasuk;
          mount._sumKeluar = sumKeluar;
        }

        gambarIsiTabel();

        ctx.nanti(function (el) {
          pasangEventPemilihBulan(el, PERIODE, function () {
            st.page = 1;
            Router.tampilkan();
          });

          var inSearch = el.querySelector('#trxSearch');
          var selJenis = el.querySelector('#trxJenis');
          var selKat = el.querySelector('#trxKategori');

          inSearch.oninput = function () { st.q = inSearch.value; st.page = 1; gambarIsiTabel(); };
          selJenis.onchange = function () { st.jenis = selJenis.value; st.page = 1; gambarIsiTabel(); };
          selKat.onchange = function () { st.kategori = selKat.value; st.page = 1; gambarIsiTabel(); };

          el.querySelector('#btnExportExcel').onclick = function () {
            var m = el.querySelector('#trxListMount');
            var semuaPeriode = st.jenis === 'Semua' && st.kategori === 'Semua' && !st.q.trim();
            PdfExport.unduhExcelKeuangan({
              namaMasjid: branding.NAMA_MASJID,
              labelPeriode: labelPeriode,
              saldoAwal: semuaPeriode ? data.saldoAwalPeriode : 0,
              totalPemasukan: m._sumMasuk,
              totalPengeluaran: m._sumKeluar,
              saldoAkhir: (semuaPeriode ? data.saldoAwalPeriode : 0) + m._sumMasuk - m._sumKeluar,
              items: m._terfilter || []
            });
            UI.toast('Laporan Excel berhasil diunduh.');
          };

          el.querySelector('#btnExportPdf').onclick = function () {
            var m = el.querySelector('#trxListMount');
            var semuaPeriode = st.jenis === 'Semua' && st.kategori === 'Semua' && !st.q.trim();
            PdfExport.unduhPdfKeuangan({
              namaMasjid: branding.NAMA_MASJID,
              labelPeriode: labelPeriode,
              saldoAwal: semuaPeriode ? data.saldoAwalPeriode : 0,
              totalPemasukan: m._sumMasuk,
              totalPengeluaran: m._sumKeluar,
              saldoAkhir: (semuaPeriode ? data.saldoAwalPeriode : 0) + m._sumMasuk - m._sumKeluar,
              items: m._terfilter || []
            });
            UI.toast('Laporan PDF berhasil diunduh.');
          };

          el.querySelector('#trxListMount').onclick = function (e) {
            var th = e.target.closest('[data-sort]');
            if (th) {
              var kol = th.getAttribute('data-sort');
              if (st.sortBy === kol) st.sortDir = st.sortDir === 'asc' ? 'desc' : 'asc';
              else { st.sortBy = kol; st.sortDir = 'desc'; }
              gambarIsiTabel();
              return;
            }
            var pg = e.target.closest('[data-hal]');
            if (pg && !pg.disabled) {
              var halBaru = Number(pg.getAttribute('data-hal'));
              if (halBaru >= 1) {
                st.page = halBaru;
                gambarIsiTabel();
              }
              return;
            }
            var bEdit = e.target.closest('[data-edit]');
            if (bEdit) {
              var idE = bEdit.getAttribute('data-edit');
              var itemE = (data.items || []).find(function (x) { return x.id === idE; });
              if (itemE) {
                Router.state('input').editItem = Object.assign({}, itemE);
                Router.ke('input');
              }
              return;
            }
            var bHapus = e.target.closest('[data-hapus]');
            if (bHapus) {
              var idH = bHapus.getAttribute('data-hapus');
              var itemH = (data.items || []).find(function (x) { return x.id === idH; });
              if (!itemH) return;
              UI.konfirmasi({
                judul: 'Hapus Transaksi?',
                pesan: 'Transaksi ' + itemH.jenis + ' "' + (itemH.keterangan || itemH.kategori) + '" sebesar ' + UI.rupiah(itemH.nominal) + ' akan dihapus dari buku kas.',
                bahaya: true,
                labelYa: 'Hapus Transaksi'
              }).then(function (ya) {
                if (!ya) return;
                var blnRef = PERIODE.bulan || (skrgDefault.getMonth() + 1);
                T('keuangan.hapus', { id: itemH.id }, {
                  sesudah: [
                    ['keuangan.list', { bulan: PERIODE.bulan, tahun: PERIODE.tahun }],
                    ['keuangan.dashboard', { bulan: blnRef, tahun: PERIODE.tahun }]
                  ]
                }).then(function () {
                  UI.toast('Transaksi berhasil dihapus.');
                  Router.tampilkan({ redup: true });
                }).catch(function (er) {
                  UI.toast(er.message, 'err');
                });
              });
              return;
            }
            var bBukti = e.target.closest('[data-bukti]');
            var rowDetail = e.target.closest('[data-detail-trx]');
            if (bBukti || rowDetail) {
              var idD = (bBukti || rowDetail).getAttribute(bBukti ? 'data-bukti' : 'data-detail-trx');
              var itemD = (data.items || []).find(function (x) { return x.id === idD; });
              if (itemD) bukaModalDetailTransaksi(itemD);
            }
          };
        });
      });
    }
  });

  /* ==========================================================================
   * 3. HALAMAN INPUT / UBAH TRANSAKSI (screen 05 — Khusus Admin)
   * ========================================================================== */
  Router.daftar('input', {
    judul: 'Input Transaksi',
    roles: ['Admin'],
    kerangka: 'form',
    muat: function () { return []; },
    render: function (ctx) {
      var st = Router.state('input');
      var edit = st.editItem || null;
      var jenisAwal = edit ? edit.jenis : 'Pemasukan';
      var tglAwal = edit ? edit.tanggal : UI.hariIniYmd();
      var nomAwal = edit ? UI.ribuan(edit.nominal) : '';
      var ketAwal = edit ? (edit.keterangan || '') : '';
      var katAwal = edit ? edit.kategori : '';
      var buktiAda = edit ? (edit.linkBukti || '') : '';
      var branding = (Sesi.boot && Sesi.boot.branding) || {};

      function opsiKategoriHtml(jns, terpilih) {
        var list = daftarKategori(jns);
        return '<option value="">Pilih kategori transaksi</option>' + list.map(function (k) {
          return '<option value="' + esc(k.nama) + '"' + (k.nama === terpilih ? ' selected' : '') + '>' + esc(k.nama) + '</option>';
        }).join('');
      }

      ctx.el.innerHTML =
        '<div style="max-width:560px;margin:0 auto">' +
          '<div class="page-header">' +
            '<div>' +
              '<h1>' + (edit ? 'Ubah Transaksi' : 'Input Transaksi') + '</h1>' +
              '<p>' + esc(branding.NAMA_MASJID || 'Masjid Al-Hidayah Sipring') + '</p>' +
            '</div>' +
            (edit ? '<button type="button" class="btn btn-outline btn-sm" id="btnResetInput">Mode Tambah Baru</button>' : '') +
          '</div>' +

          '<form id="formTransaksi" class="card">' +
            '<div class="form-group">' +
              '<label>Jenis Transaksi</label>' +
              '<div class="seg-group full" role="group">' +
                '<button type="button" class="seg-btn' + (jenisAwal === 'Pemasukan' ? ' active' : '') + '" data-set-jenis="Pemasukan">' +
                  Ikon.svg('arrow-down', '', 15) + ' Pemasukan' +
                '</button>' +
                '<button type="button" class="seg-btn' + (jenisAwal === 'Pengeluaran' ? ' active-expense' : '') + '" data-set-jenis="Pengeluaran">' +
                  Ikon.svg('arrow-up', '', 15) + ' Pengeluaran' +
                '</button>' +
              '</div>' +
            '</div>' +

            '<div class="form-group">' +
              '<label for="inTrxTanggal">Tanggal</label>' +
              '<input id="inTrxTanggal" type="date" class="input" value="' + esc(tglAwal) + '" required>' +
            '</div>' +

            '<div class="form-group">' +
              '<label for="inTrxKategori">Kategori</label>' +
              '<select id="inTrxKategori" class="select" required>' + opsiKategoriHtml(jenisAwal, katAwal) + '</select>' +
            '</div>' +

            '<div class="form-group">' +
              '<label for="inTrxNominal">Nominal</label>' +
              '<div class="currency-wrap">' +
                '<span class="currency-prefix">Rp</span>' +
                '<input id="inTrxNominal" type="text" inputmode="numeric" class="input" placeholder="0" value="' + esc(nomAwal) + '" autocomplete="off" required>' +
              '</div>' +
              '<span class="form-hint">Masukkan nominal angka positif (otomatis diformat ribuan).</span>' +
            '</div>' +

            '<div class="form-group">' +
              '<label for="inTrxKet">Keterangan</label>' +
              '<textarea id="inTrxKet" class="input input-autogrow" rows="1" placeholder="Tuliskan catatan atau rincian transaksi...">' + esc(ketAwal) + '</textarea>' +
            '</div>' +

            '<div class="form-group">' +
              '<label>Bukti Transaksi <span style="font-weight:400;color:var(--text-muted)">(Opsional)</span></label>' +
              '<input type="file" id="inTrxFile" accept="image/*" hidden>' +
              '<div class="upload-box" id="dropBukti" role="button" tabindex="0">' +
                '<div id="previewBuktiWrap">' +
                  (buktiAda
                    ? '<img src="' + esc(buktiAda) + '" class="upload-preview-img" alt="Pratinjau bukti"><div style="font-size:12.5px;color:var(--primary);font-weight:600">Klik untuk mengganti foto struk/nota</div>'
                    : '<div class="upload-ico-circle">' + Ikon.svg('camera', '', 20) + '</div>' +
                      '<div style="font-weight:600;margin-bottom:2px">Unggah atau Ambil Foto Struk</div>' +
                      '<div class="form-hint">Format JPG, PNG (Otomatis dikompresi ringan &lt; 200 KB)</div>') +
                '</div>' +
              '</div>' +
              (buktiAda ? '<button type="button" class="link-btn" id="btnHapusBuktiLama" style="justify-self:start;color:var(--expense);font-size:12.5px">Hapus lampiran bukti saat ini</button>' : '') +
            '</div>' +

            '<div style="display:grid;gap:8px;margin-top:18px">' +
              '<button type="submit" id="btnSimpanTrx" class="btn btn-primary btn-lg btn-block">' + (edit ? 'Simpan Perubahan' : 'Simpan') + '</button>' +
              '<button type="button" id="btnBatalTrx" class="btn btn-ghost btn-block">Batal</button>' +
            '</div>' +
          '</form>' +
        '</div>';

      ctx.nanti(function (el) {
        var jenisTerpilih = jenisAwal;
        var fotoBaru = null;
        var hapusBukti = false;

        var selKat = el.querySelector('#inTrxKategori');
        var inNom = el.querySelector('#inTrxNominal');
        var inFile = el.querySelector('#inTrxFile');
        var drop = el.querySelector('#dropBukti');
        var prevWrap = el.querySelector('#previewBuktiWrap');

        el.querySelectorAll('[data-set-jenis]').forEach(function (btn) {
          btn.onclick = function () {
            jenisTerpilih = btn.getAttribute('data-set-jenis');
            el.querySelectorAll('[data-set-jenis]').forEach(function (b) {
              var j = b.getAttribute('data-set-jenis');
              b.className = 'seg-btn' + (j === jenisTerpilih ? (j === 'Pengeluaran' ? ' active-expense' : ' active') : '');
            });
            selKat.innerHTML = opsiKategoriHtml(jenisTerpilih, '');
          };
        });

        var taKetTrx = el.querySelector('#inTrxKet');
        if (taKetTrx) {
          var sesuaikanKetTrx = function () {
            if (!taKetTrx.value.trim()) {
              taKetTrx.style.height = '40px';
              return;
            }
            taKetTrx.style.height = '1px';
            taKetTrx.style.height = Math.max(40, taKetTrx.scrollHeight + 2) + 'px';
          };
          sesuaikanKetTrx();
          taKetTrx.oninput = sesuaikanKetTrx;
        }

        inNom.oninput = function () {
          var angka = inNom.value.replace(/[^\d]/g, '');
          inNom.value = angka ? Number(angka).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
        };

        drop.onclick = function () { inFile.click(); };
        inFile.onchange = function () {
          var f = inFile.files && inFile.files[0];
          if (!f) return;
          UI.kompresGambar(f).then(function (hasil) {
            fotoBaru = hasil;
            hapusBukti = false;
            prevWrap.innerHTML =
              '<img src="' + hasil.dataUrl + '" class="upload-preview-img" alt="Pratinjau foto">' +
              '<div style="font-size:12.5px;color:var(--primary);font-weight:600">' + esc(hasil.fileName) + ' siap diunggah</div>';
          }).catch(function (er) {
            UI.toast(er.message, 'err');
          });
        };

        var btnHapusBukti = el.querySelector('#btnHapusBuktiLama');
        if (btnHapusBukti) {
          btnHapusBukti.onclick = function () {
            hapusBukti = true;
            fotoBaru = null;
            btnHapusBukti.remove();
            prevWrap.innerHTML = '<div class="form-hint">Lampiran bukti akan dihapus saat disimpan. Klik untuk memilih foto baru.</div>';
          };
        }

        var keluarForm = function () {
          st.editItem = null;
          Router.ke('transaksi');
        };

        var btnReset = el.querySelector('#btnResetInput');
        if (btnReset) btnReset.onclick = function () { st.editItem = null; Router.tampilkan(); };
        el.querySelector('#btnBatalTrx').onclick = keluarForm;

        el.querySelector('#formTransaksi').onsubmit = function (e) {
          e.preventDefault();
          var tgl = el.querySelector('#inTrxTanggal').value;
          var kat = selKat.value;
          var nom = Number(inNom.value.replace(/[^\d]/g, ''));
          var ket = el.querySelector('#inTrxKet').value.trim();

          if (!tgl || !kat || !nom || nom <= 0) {
            UI.toast('Pastikan tanggal, kategori, dan nominal positif (> Rp 0) sudah terisi.', 'warn');
            return;
          }

          var btnS = el.querySelector('#btnSimpanTrx');
          btnS.disabled = true;
          btnS.textContent = fotoBaru ? 'Mengunggah bukti & menyimpan...' : 'Menyimpan...';

          /* Set periode aktif ke bulan transaksi yang baru diinput agar langsung terlihat */
          var yBaru = +tgl.slice(0, 4), mBaru = +tgl.slice(5, 7);
          if (yBaru && mBaru) {
            PERIODE.tahun = yBaru;
            PERIODE.bulan = mBaru;
          }

          var langkahUnggah = fotoBaru
            ? T('keuangan.unggahBukti', { base64: fotoBaru.base64, mimeType: fotoBaru.mimeType, fileName: fotoBaru.fileName })
            : Promise.resolve(null);

          langkahUnggah
            .then(function (up) {
              return T('keuangan.simpan', {
                id: edit ? edit.id : '',
                tanggal: tgl,
                jenis: jenisTerpilih,
                kategori: kat,
                nominal: nom,
                keterangan: ket,
                linkBukti: up ? up.url : (edit ? edit.linkBukti : ''),
                fileIdBukti: up ? up.fileId : (edit ? edit.fileIdBukti : ''),
                hapusBukti: hapusBukti
              }, {
                sesudah: [
                  ['keuangan.dashboard', { bulan: PERIODE.bulan, tahun: PERIODE.tahun }],
                  ['keuangan.list', { bulan: PERIODE.bulan, tahun: PERIODE.tahun }]
                ]
              });
            })
            .then(function (res) {
              st.editItem = null;
              UI.toast((res && res.message) || 'Transaksi berhasil disimpan.');
              Router.ke('transaksi');
            })
            .catch(function (er) {
              btnS.disabled = false;
              btnS.textContent = edit ? 'Simpan Perubahan' : 'Simpan';
              UI.toast(er.message || 'Gagal menyimpan transaksi.', 'err');
            });
        };
      });
    }
  });

  /* ==========================================================================
   * 4. HALAMAN KELOLA PENERIMA / WARGA (screen 06 & screen 07 — Khusus Admin)
   * ========================================================================== */
  Router.daftar('warga', {
    judul: 'Kelola Penerima',
    roles: ['Admin'],
    kerangka: 'tabel',
    muat: function () { return [['warga.list', {}]]; },
    render: function (ctx) {
      var st = Router.state('warga', { q: '', rt: 'Semua', jabatanFilter: 'Semua', editId: '' });

      return Q('warga.list', {}).then(function (data) {
        if (ctx.basi()) return;
        var items = data.items || [];
        var editW = st.editId ? items.find(function (w) { return w.id === st.editId; }) : null;

        var optJabatanForm = opsiJabatanHtml(editW ? editW.jabatan : '', 'Warga Biasa (-)');

        ctx.el.innerHTML =
          '<div class="page-header">' +
            '<div>' +
              '<h1>Kelola Penerima</h1>' +
              '<p>Daftar warga RT 1 &amp; RT 2 serta struktur pengurus takmir untuk distribusi undangan rapat.</p>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
              '<span class="badge badge-in" style="padding:6px 13px;font-size:13px">● Total Aktif: <b>' + data.totalAktif + '</b></span>' +
              '<span class="badge badge-neutral" style="padding:6px 13px;font-size:13px">' + Ikon.svg('users', '', 15) + ' Total Warga: <b>' + data.totalWarga + '</b></span>' +
            '</div>' +
          '</div>' +

          '<div class="card toolbar-card">' +
            '<div class="search-field">' +
              Ikon.svg('search', '', 16) +
              '<input type="search" id="wrgSearch" class="input" placeholder="Cari nama warga atau nomor HP..." value="' + esc(st.q) + '">' +
            '</div>' +
            '<div class="seg-group" id="wrgRtGroup">' +
              '<button type="button" class="seg-btn' + (st.rt === 'Semua' ? ' active' : '') + '" data-rt="Semua">Semua</button>' +
              '<button type="button" class="seg-btn' + (st.rt === '1' ? ' active' : '') + '" data-rt="1">RT 1</button>' +
              '<button type="button" class="seg-btn' + (st.rt === '2' ? ' active' : '') + '" data-rt="2">RT 2</button>' +
            '</div>' +
            '<select id="wrgJabFilter" class="select select-auto" aria-label="Filter jabatan">' +
              '<option value="Semua"' + (st.jabatanFilter === 'Semua' ? ' selected' : '') + '>Semua Jabatan</option>' +
              '<option value="Struktur"' + (st.jabatanFilter === 'Struktur' ? ' selected' : '') + '>Struktur Takmir</option>' +
              '<option value="Warga"' + (st.jabatanFilter === 'Warga' ? ' selected' : '') + '>Warga Biasa</option>' +
            '</select>' +
            '<button type="button" class="btn btn-primary" id="btnFokusTambahWarga">' + Ikon.svg('plus', '', 16) + ' Tambah Warga</button>' +
          '</div>' +

          '<div class="warga-split">' +
            '<div class="card" style="padding:0;overflow:hidden" id="wargaTableMount"></div>' +

            '<form id="formWarga" class="card warga-form-sticky">' +
              '<div class="card-head">' +
                '<div><h3>' + (editW ? 'Ubah Data Warga' : 'Tambah Warga') + '</h3><p>Lengkapi data penerima undangan takmir.</p></div>' +
                '<span class="metric-ico">' + Ikon.svg('user-plus', '', 17) + '</span>' +
              '</div>' +

              '<div class="form-group">' +
                '<label for="inWrgNama">Nama Lengkap</label>' +
                '<input id="inWrgNama" type="text" class="input" placeholder="Contoh: H. Ahmad Fauzi" value="' + esc(editW ? editW.nama : '') + '" required>' +
              '</div>' +

              '<div class="form-group">' +
                '<label>RT</label>' +
                '<div class="radio-cards">' +
                  '<label class="radio-card' + ((!editW || editW.rt === '1') ? ' selected' : '') + '">' +
                    '<input type="radio" name="wrgRt" value="1"' + ((!editW || editW.rt === '1') ? ' checked' : '') + '> RT 1' +
                  '</label>' +
                  '<label class="radio-card' + ((editW && editW.rt === '2') ? ' selected' : '') + '">' +
                    '<input type="radio" name="wrgRt" value="2"' + ((editW && editW.rt === '2') ? ' checked' : '') + '> RT 2' +
                  '</label>' +
                '</div>' +
              '</div>' +

              '<div class="form-group">' +
                '<label for="inWrgJabatan">Jabatan Struktur</label>' +
                '<select id="inWrgJabatan" class="select">' + optJabatanForm + '</select>' +
                '<input id="inWrgJabatanKustom" type="text" class="input" style="margin-top:6px" placeholder="Ketik nama jabatan kustom (mis. Seksi Kebersihan)..." hidden>' +
              '</div>' +

              '<div class="form-group">' +
                '<label for="inWrgHp">No. HP / WhatsApp</label>' +
                '<input id="inWrgHp" type="tel" class="input" placeholder="0812-3456-7890" value="' + esc(editW ? editW.hp : '') + '">' +
              '</div>' +

              '<div class="form-group">' +
                '<div class="switch-row">' +
                  '<div><label style="display:block">Status Aktif</label><span class="form-hint">Warga aktif menerima undangan rapat</span></div>' +
                  '<label class="switch"><input type="checkbox" id="inWrgAktif"' + ((!editW || editW.aktif) ? ' checked' : '') + '><span class="switch-slider"></span></label>' +
                '</div>' +
              '</div>' +

              '<div style="display:flex;gap:8px;margin-top:16px">' +
                '<button type="submit" id="btnSimpanWarga" class="btn btn-primary" style="flex:1">' + Ikon.svg('save', '', 16) + ' ' + (editW ? 'Perbarui Warga' : 'Simpan Warga') + '</button>' +
                '<button type="button" id="btnBatalWarga" class="btn btn-outline">Batal</button>' +
              '</div>' +
            '</form>' +
          '</div>';

        function renderDaftarWarga() {
          var mount = ctx.el.querySelector('#wargaTableMount');
          var kw = st.q.toLowerCase().trim();
          var list = items.filter(function (w) {
            if (st.rt !== 'Semua' && w.rt !== st.rt) return false;
            if (st.jabatanFilter === 'Struktur' && !w.jabatan) return false;
            if (st.jabatanFilter === 'Warga' && !!w.jabatan) return false;
            if (kw) {
              var s = (w.nama + ' ' + w.jabatan + ' ' + w.hp + ' rt ' + w.rt).toLowerCase();
              if (s.indexOf(kw) === -1) return false;
            }
            return true;
          });

          if (!list.length) {
            mount.innerHTML = '<div style="padding:32px 18px;text-align:center;color:var(--text-muted)">Tidak ada warga yang sesuai filter pencarian.</div>';
            return;
          }

          var rows = list.map(function (w) {
            return (
              '<tr>' +
                '<td style="font-weight:600">' + esc(w.nama) + '</td>' +
                '<td><span class="badge badge-neutral">RT ' + esc(w.rt) + '</span></td>' +
                '<td>' + (w.jabatan ? '<span class="badge badge-mint">' + esc(w.jabatan) + '</span>' : '<span style="color:var(--text-muted)">-</span>') + '</td>' +
                '<td class="tabular" style="color:var(--text-secondary)">' + esc(UI.formatHpTampil(w.hp)) + '</td>' +
                '<td><span class="badge ' + (w.aktif ? 'badge-in' : 'badge-neutral') + '">● ' + (w.aktif ? 'Aktif' : 'Nonaktif') + '</span></td>' +
                '<td class="text-right" style="white-space:nowrap">' +
                  '<button type="button" class="icon-btn" data-edit-warga="' + esc(w.id) + '" title="Ubah">' + Ikon.svg('edit', '', 16) + '</button>' +
                  '<button type="button" class="icon-btn danger" data-toggle-warga="' + esc(w.id) + '" title="' + (w.aktif ? 'Nonaktifkan' : 'Aktifkan / Hapus') + '">' + Ikon.svg('trash', '', 16) + '</button>' +
                '</td>' +
              '</tr>'
            );
          }).join('');

          var cards = list.map(function (w) {
            return (
              '<div class="m-card">' +
                '<div class="m-card-top">' +
                  '<div>' +
                    '<div style="font-weight:700;font-size:15px">' + esc(w.nama) + '</div>' +
                    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' +
                      '<span class="badge badge-neutral">RT ' + esc(w.rt) + '</span>' +
                      (w.jabatan ? '<span class="badge badge-mint">' + esc(w.jabatan) + '</span>' : '<span class="badge badge-neutral">Warga</span>') +
                    '</div>' +
                  '</div>' +
                  '<span class="badge ' + (w.aktif ? 'badge-in' : 'badge-neutral') + '">' + (w.aktif ? 'Aktif' : 'Nonaktif') + '</span>' +
                '</div>' +
                '<div class="m-card-foot">' +
                  '<span class="tabular">' + Ikon.svg('phone', '', 14) + ' ' + esc(UI.formatHpTampil(w.hp)) + '</span>' +
                  '<div>' +
                    '<button type="button" class="icon-btn" data-edit-warga="' + esc(w.id) + '">' + Ikon.svg('edit', '', 16) + '</button>' +
                    '<button type="button" class="icon-btn danger" data-toggle-warga="' + esc(w.id) + '">' + Ikon.svg('trash', '', 16) + '</button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            );
          }).join('');

          mount.innerHTML =
            '<div class="table-wrap desktop-table-only">' +
              '<table class="data-table">' +
                '<thead><tr><th>Nama</th><th>RT</th><th>Jabatan Struktur</th><th>No. HP</th><th>Status</th><th class="text-right">Aksi</th></tr></thead>' +
                '<tbody>' + rows + '</tbody>' +
              '</table>' +
            '</div>' +
            '<div class="mobile-cards" style="padding:12px">' + cards + '</div>';
        }

        renderDaftarWarga();

        ctx.nanti(function (el) {
          el.querySelector('#wrgSearch').oninput = function (e) { st.q = e.target.value; renderDaftarWarga(); };
          el.querySelector('#wrgJabFilter').onchange = function (e) { st.jabatanFilter = e.target.value; renderDaftarWarga(); };
          el.querySelectorAll('#wrgRtGroup [data-rt]').forEach(function (b) {
            b.onclick = function () {
              st.rt = b.getAttribute('data-rt');
              el.querySelectorAll('#wrgRtGroup [data-rt]').forEach(function (x) {
                x.classList.toggle('active', x.getAttribute('data-rt') === st.rt);
              });
              renderDaftarWarga();
            };
          });

          el.querySelectorAll('input[name="wrgRt"]').forEach(function (rad) {
            rad.onchange = function () {
              el.querySelectorAll('.radio-card').forEach(function (lbl) {
                lbl.classList.toggle('selected', lbl.querySelector('input').checked);
              });
            };
          });

          el.querySelector('#btnFokusTambahWarga').onclick = function () {
            st.editId = '';
            Router.tampilkan({ diam: true }).then(function () {
              var inp = document.getElementById('inWrgNama');
              if (inp) { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); inp.focus(); }
            });
          };

          el.querySelector('#btnBatalWarga').onclick = function () {
            st.editId = '';
            Router.tampilkan({ diam: true });
          };

          el.querySelector('#wargaTableMount').onclick = function (e) {
            var bEd = e.target.closest('[data-edit-warga]');
            if (bEd) {
              st.editId = bEd.getAttribute('data-edit-warga');
              Router.tampilkan({ diam: true }).then(function () {
                var inp = document.getElementById('inWrgNama');
                if (inp) { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); inp.focus(); }
              });
              return;
            }
            var bTg = e.target.closest('[data-toggle-warga]');
            if (bTg) {
              var idW = bTg.getAttribute('data-toggle-warga');
              var wrg = items.find(function (x) { return x.id === idW; });
              if (!wrg) return;
              UI.modal({
                judul: 'Hapus Warga Penerima?',
                subjudul: wrg.nama + ' (RT ' + wrg.rt + (wrg.jabatan ? ' · ' + wrg.jabatan : '') + ')',
                html:
                  '<p style="margin:0 0 14px;line-height:1.55">Pilih <b>Hapus Permanen</b> untuk menghapus baris warga ini sepenuhnya dari Google Spreadsheet, atau <b>' + (wrg.aktif ? 'Nonaktifkan' : 'Aktifkan') + '</b> bila hanya ingin mengubah status.</p>' +
                  '<div class="modal-actions" style="flex-wrap:wrap">' +
                    '<button type="button" class="btn btn-outline btn-sm" data-close-modal>Batal</button>' +
                    '<button type="button" class="btn btn-outline btn-sm" id="btnWrgNonaktif">' + (wrg.aktif ? 'Nonaktifkan Saja' : 'Aktifkan Kembali') + '</button>' +
                    '<button type="button" class="btn btn-danger btn-sm" id="btnWrgHapusPerm">' + Ikon.svg('trash', '', 14) + ' Hapus Permanen</button>' +
                  '</div>',
                onMount: function (mEl, tutup) {
                  mEl.querySelector('#btnWrgNonaktif').onclick = function () {
                    tutup();
                    T('warga.hapus', { id: wrg.id, permanen: false }, { sesudah: [['warga.list', {}]] }).then(function (res) {
                      UI.toast(res.message || 'Status warga diperbarui.');
                      Router.tampilkan({ redup: true });
                    }).catch(function (er) { UI.toast(er.message, 'err'); });
                  };
                  mEl.querySelector('#btnWrgHapusPerm').onclick = function () {
                    tutup();
                    T('warga.hapus', { id: wrg.id, permanen: true }, { sesudah: [['warga.list', {}]] }).then(function (res) {
                      if (st.editId === wrg.id) st.editId = '';
                      UI.toast(res.message || 'Warga dihapus permanen dari spreadsheet.');
                      Router.tampilkan({ redup: true });
                    }).catch(function (er) { UI.toast(er.message, 'err'); });
                  };
                }
              });
            }
          };

          ikatJabatanKustom(el.querySelector('#inWrgJabatan'), el.querySelector('#inWrgJabatanKustom'));

          el.querySelector('#formWarga').onsubmit = function (e) {
            e.preventDefault();
            var nama = el.querySelector('#inWrgNama').value.trim();
            var rtEl = el.querySelector('input[name="wrgRt"]:checked');
            var rt = rtEl ? rtEl.value : '1';
            var selJabW = el.querySelector('#inWrgJabatan');
            var inJabW = el.querySelector('#inWrgJabatanKustom');
            var jabatan = ambilNilaiJabatan(selJabW, inJabW);
            if (selJabW && selJabW.value === '__KUSTOM__' && !jabatan) {
              UI.toast('Tuliskan nama jabatan kustom terlebih dahulu.', 'warn');
              return;
            }
            var hp = el.querySelector('#inWrgHp').value.trim();
            var aktif = el.querySelector('#inWrgAktif').checked;

            var btn = el.querySelector('#btnSimpanWarga');
            btn.disabled = true;
            if (selJabW && selJabW.value === '__KUSTOM__' && jabatan) {
              simpanJabatanKustomLatar(jabatan);
            }
            T('warga.simpan', {
              id: editW ? editW.id : '',
              nama: nama,
              rt: rt,
              jabatan: jabatan,
              hp: hp,
              aktif: aktif
            }, {
              sesudah: [['warga.list', {}]]
            }).then(function (res) {
              st.editId = '';
              UI.toast(res.message || 'Data warga berhasil disimpan.');
              Router.tampilkan({ redup: true });
            }).catch(function (er) {
              btn.disabled = false;
              UI.toast(er.message, 'err');
            });
          };
        });
      });
    }
  });

  /* ==========================================================================
   * 5. HALAMAN BUAT UNDANGAN OTOMATIS — A4 LANSKAP 2-UP (screen.png — Admin)
   * ========================================================================== */
  Router.daftar('undangan', {
    judul: 'Buat Undangan',
    roles: ['Admin'],
    kerangka: 'form',
    muat: function () { return [['warga.list', {}]]; },
    render: function (ctx) {
      var branding = (Sesi.boot && Sesi.boot.branding) || {};
      var NAMA_HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      var NAMA_BULAN_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      var OPSI_KET_WAKTU = [
        '',
        'Ba\'da Subuh',
        'Pagi',
        'Ba\'da Dzuhur',
        'Siang',
        'Ba\'da Ashar',
        'Sore',
        'Ba\'da Maghrib',
        'Ba\'da Isya',
        'Malam'
      ];

      function keIsoTanggal(tgl, bln, thn) {
        return String(thn).padStart(4, '0') + '-' + String(bln).padStart(2, '0') + '-' + String(tgl).padStart(2, '0');
      }
      function formatIsoKeHariTanggalId(iso) {
        var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return String(iso || '');
        var thn = Number(m[1]), bln = Number(m[2]), tgl = Number(m[3]);
        var dt = new Date(thn, bln - 1, tgl);
        return NAMA_HARI_ID[dt.getDay()] + ', ' + tgl + ' ' + NAMA_BULAN_ID[bln - 1] + ' ' + thn;
      }
      function uraiTanggalKeIso(str) {
        var s = String(str || '').trim();
        var mIso = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (mIso) return keIsoTanggal(Number(mIso[3]), Number(mIso[2]), Number(mIso[1]));
        var mId = s.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
        if (mId) {
          var idxB = NAMA_BULAN_ID.findIndex(function (b) { return b.toLowerCase() === mId[2].toLowerCase(); });
          if (idxB !== -1) return keIsoTanggal(Number(mId[1]), idxB + 1, Number(mId[3]));
        }
        var now = new Date();
        return keIsoTanggal(now.getDate(), now.getMonth() + 1, now.getFullYear());
      }
      function uraiWaktuUndangan(str) {
        var s = String(str || '').trim();
        var mJam = s.match(/(\d{1,2})[:.](\d{2})/);
        var jam = mJam ? String(Math.min(23, Math.max(0, Number(mJam[1])))).padStart(2, '0') : '19';
        var menit = mJam ? String(Math.min(59, Math.max(0, Number(mJam[2])))).padStart(2, '0') : '30';
        var mKet = s.match(/\(([^)]+)\)/);
        var ket = mKet ? mKet[1].trim() : '';
        if (ket.toLowerCase() === 'ba\'da isyak') ket = 'Ba\'da Isya';
        return { waktu: jam + ':' + menit, ket: ket };
      }
      function formatWaktuUndangan(waktuHHMM, ket) {
        var m = String(waktuHHMM || '19:30').match(/(\d{1,2}):(\d{2})/);
        var base = m ? (String(m[1]).padStart(2, '0') + '.' + m[2] + ' WIB') : '19.30 WIB';
        return ket ? (base + ' (' + ket + ')') : base;
      }
      function aturTinggiAuto(el) {
        if (!el) return;
        if (!el.value.trim()) {
          el.style.height = '40px';
          return;
        }
        el.style.height = '1px';
        el.style.height = Math.max(40, el.scrollHeight + 2) + 'px';
      }

      var awalIso = uraiTanggalKeIso(branding.HARI_TANGGAL_ACARA || 'Rabu, 23 September 2026');
      var awalJam = uraiWaktuUndangan(branding.JAM_ACARA || '19.30 WIB (Ba\'da Isya)');
      var st = Router.state('undangan', {
        step: 2,
        kategori: 'Semua Warga',
        manualMap: {},
        cariManual: '',
        lembar: 1,
        judulAcara: branding.JUDUL_ACARA || 'Perihal Evaluasi dan Pembahasan Program Kerja',
        tglIso: awalIso,
        waktuHHMM: awalJam.waktu,
        jamKet: awalJam.ket,
        hariTanggal: formatIsoKeHariTanggalId(awalIso),
        jam: formatWaktuUndangan(awalJam.waktu, awalJam.ket),
        tempat: branding.TEMPAT_ACARA || 'Masjid Al - Hidayah Sipring'
      });

      if (!st.tglIso) {
        st.tglIso = uraiTanggalKeIso(st.hariTanggal);
        st.hariTanggal = formatIsoKeHariTanggalId(st.tglIso);
      }
      if (!st.waktuHHMM) {
        var uJ = uraiWaktuUndangan(st.jam);
        st.waktuHHMM = uJ.waktu;
        st.jamKet = uJ.ket;
        st.jam = formatWaktuUndangan(st.waktuHHMM, st.jamKet);
      }

      function opsiKetWaktuHtml(terpilih) {
        var daftar = OPSI_KET_WAKTU.slice();
        if (terpilih && daftar.indexOf(terpilih) === -1) daftar.push(terpilih);
        return daftar.map(function (k) {
          var lbl = k || 'Tanpa keterangan';
          return '<option value="' + esc(k) + '"' + (k === terpilih ? ' selected' : '') + '>' + esc(lbl) + '</option>';
        }).join('');
      }

      return Q('warga.list', {}).then(function (data) {
        if (ctx.basi()) return;
        var wargaAktif = (data.items || []).filter(function (w) { return w.aktif; });

        /* Bila pertama kali pilih manual belum ada centang, centang struktur takmir sbg awal */
        if (Object.keys(st.manualMap).length === 0 && wargaAktif.length) {
          wargaAktif.slice(0, Math.min(4, wargaAktif.length)).forEach(function (w) { st.manualMap[w.id] = true; });
        }

        function ambilPenerimaTerpilih() {
          if (st.kategori === 'Semua Warga') return wargaAktif;
          if (st.kategori === 'Struktur Takmir') return wargaAktif.filter(function (w) { return !!w.jabatan; });
          return wargaAktif.filter(function (w) { return !!st.manualMap[w.id]; });
        }

        ctx.el.innerHTML =
          '<div class="page-header">' +
            '<div>' +
              '<h1>Buat Undangan</h1>' +
              '<p>Cetak otomatis undangan rapat warga format PDF A4 lanskap (2 undangan per lembar, siap potong).</p>' +
            '</div>' +
            '<div style="display:flex;gap:8px;align-items:center">' +
              '<a href="#/warga" class="btn btn-outline btn-sm">' + Ikon.svg('users', '', 15) + ' Kelola Warga</a>' +
              '<a href="#/riwayat" class="btn btn-outline btn-sm">' + Ikon.svg('history', '', 15) + ' Riwayat</a>' +
            '</div>' +
          '</div>' +

          '<div class="stepper-bar">' +
            '<button type="button" class="step-pill done' + (st.step === 1 ? ' active' : '') + '" data-step-go="1">' + Ikon.svg('check', '', 15) + ' 1. Penerima</button>' +
            '<button type="button" class="step-pill' + (st.step === 2 ? ' active' : ' done') + '" data-step-go="2">2. Pratinjau</button>' +
            '<button type="button" class="step-pill' + (st.step === 3 ? ' active' : '') + '" data-step-go="3">3. Unduh</button>' +
          '</div>' +

          '<div class="undangan-layout">' +
            /* Kolom Kiri: Pilih Kategori Penerima & Detail Acara */
            '<div style="display:grid;gap:16px">' +
              '<div class="card">' +
                '<div class="card-head"><h3>' + Ikon.svg('users', '', 17) + ' 1. Kategori Penerima</h3></div>' +
                '<div style="display:grid;gap:8px">' +
                  ['Semua Warga', 'Struktur Takmir', 'Pilihan Manual'].map(function (kat) {
                    var ket = kat === 'Semua Warga'
                      ? ('Seluruh warga aktif RT 1 & RT 2 (' + wargaAktif.length + ' orang)')
                      : (kat === 'Struktur Takmir'
                          ? ('Pengurus yang memiliki jabatan struktur (' + wargaAktif.filter(function (w) { return !!w.jabatan; }).length + ' orang)')
                          : 'Centang nama warga tertentu secara manual');
                    return (
                      '<label class="radio-card' + (st.kategori === kat ? ' selected' : '') + '">' +
                        '<input type="radio" name="katUndangan" value="' + esc(kat) + '"' + (st.kategori === kat ? ' checked' : '') + '>' +
                        '<div><div style="font-weight:600">' + esc(kat) + '</div><div class="form-hint">' + esc(ket) + '</div></div>' +
                      '</label>'
                    );
                  }).join('') +
                '</div>' +

                '<div id="manualBoxWrap" style="margin-top:12px"' + (st.kategori === 'Pilihan Manual' ? '' : ' hidden') + '>' +
                  '<div style="display:flex;gap:6px;margin-bottom:8px">' +
                    '<input type="search" id="inCariManual" class="input" placeholder="Cari nama warga..." value="' + esc(st.cariManual) + '">' +
                    '<button type="button" class="btn btn-outline btn-sm" id="btnPilihSemuaManual">Semua</button>' +
                    '<button type="button" class="btn btn-outline btn-sm" id="btnKosongManual">Reset</button>' +
                  '</div>' +
                  '<div class="recipient-checklist" id="manualChecklist"></div>' +
                '</div>' +
              '</div>' +

              '<div class="card">' +
                '<div class="card-head"><h3>' + Ikon.svg('calendar', '', 17) + ' Detail Acara</h3></div>' +
                '<div class="form-group">' +
                  '<label for="inUndJudul">Judul Acara</label>' +
                  '<textarea id="inUndJudul" class="input input-autogrow" rows="1" placeholder="Tuliskan judul atau perihal acara...">' + esc(st.judulAcara) + '</textarea>' +
                '</div>' +
                '<div class="form-group">' +
                  '<label for="inUndDate">Hari / Tanggal</label>' +
                  '<input id="inUndDate" type="date" class="input" value="' + esc(st.tglIso) + '">' +
                  '<div><span id="lblPreviewTgl" class="picker-preview-pill">' + Ikon.svg('calendar', '', 13) + ' ' + esc(st.hariTanggal) + '</span></div>' +
                '</div>' +
                '<div class="form-group">' +
                  '<label for="btnUndTime24">Pukul / Waktu (24 Jam)</label>' +
                  '<div class="picker-row-time-native">' +
                    '<div class="time24-wrap" id="undTime24Wrap">' +
                      '<button type="button" id="btnUndTime24" class="time24-trigger" aria-haspopup="listbox" aria-expanded="false">' +
                        '<span id="lblUndTime24" class="tabular">' + esc(st.waktuHHMM.replace(':', '.')) + '</span>' +
                        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' +
                      '</button>' +
                      '<div id="undTime24Pop" class="time24-popover" hidden>' +
                        '<div class="time24-cols">' +
                          '<div class="time24-col" id="undTime24Jam">' +
                            Array.from({ length: 24 }, function (_, h) {
                              var v = String(h).padStart(2, '0');
                              var akt = st.waktuHHMM.slice(0, 2) === v;
                              return '<button type="button" class="time24-opt' + (akt ? ' active' : '') + '" data-t24-h="' + v + '">' + v + '</button>';
                            }).join('') +
                          '</div>' +
                          '<div class="time24-col" id="undTime24Menit">' +
                            Array.from({ length: 60 }, function (_, m) {
                              var v = String(m).padStart(2, '0');
                              var akt = st.waktuHHMM.slice(3, 5) === v;
                              return '<button type="button" class="time24-opt' + (akt ? ' active' : '') + '" data-t24-m="' + v + '">' + v + '</button>';
                            }).join('') +
                          '</div>' +
                        '</div>' +
                      '</div>' +
                    '</div>' +
                    '<select id="inUndJamKet" class="select" aria-label="Keterangan Waktu">' + opsiKetWaktuHtml(st.jamKet) + '</select>' +
                  '</div>' +
                  '<div><span id="lblPreviewJam" class="picker-preview-pill">' + esc(st.jam) + '</span></div>' +
                '</div>' +
                '<div class="form-group">' +
                  '<label for="inUndTempat">Tempat</label>' +
                  '<textarea id="inUndTempat" class="input input-autogrow" rows="1" placeholder="Tuliskan lokasi pelaksanaan acara...">' + esc(st.tempat) + '</textarea>' +
                '</div>' +
                '<div class="form-group" style="margin-bottom:0">' +
                  '<label>Penerima Terpilih</label>' +
                  '<div id="lblJmlPenerima" style="padding:10px 12px;border-radius:10px;background:var(--primary-soft);color:var(--primary-dark);font-weight:700;display:flex;align-items:center;gap:8px"></div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            /* Kolom Kanan: Pratinjau Lembar A4 Lanskap 2-Up & Tombol Unduh PDF */
            '<div style="display:grid;gap:14px">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
                '<h2 style="margin:0;font-size:17px">Pratinjau Lembar PDF (A4 Lanskap)</h2>' +
                '<div style="display:inline-flex;align-items:center;gap:8px">' +
                  '<button type="button" class="btn btn-outline btn-sm" id="btnPrevSheet">' + Ikon.svg('chevron-left', '', 15) + '</button>' +
                  '<span id="lblHalA4" class="tabular" style="font-size:13px;color:var(--text-muted);font-weight:600">Hal. 1 dari 1</span>' +
                  '<button type="button" class="btn btn-outline btn-sm" id="btnNextSheet">' + Ikon.svg('chevron-right', '', 15) + '</button>' +
                '</div>' +
              '</div>' +

              '<div class="a4-preview-outer">' +
                '<div id="a4PreviewMount"></div>' +
                '<div style="text-align:center;color:var(--text-muted);font-size:12.5px;margin-top:10px">' +
                  'Format: 2 undangan per lembar A4 lanskap (siap potong · kolom kanan otomatis kosong bila penerima ganjil)' +
                '</div>' +
              '</div>' +

              '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
                '<button type="button" id="btnUnduhPdfUndangan" class="btn btn-primary btn-lg" style="flex:1">' +
                  Ikon.svg('download', '', 19) + ' <span id="lblBtnUnduh">Unduh PDF</span>' +
                '</button>' +
                '<button type="button" id="btnCetakLangsung" class="btn btn-outline btn-lg" title="Cetak langsung ke printer">' +
                  Ikon.svg('printer', '', 18) + ' Cetak' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div id="printAreaA4" hidden></div>';

        function renderChecklistManual() {
          var box = ctx.el.querySelector('#manualChecklist');
          if (!box) return;
          var kw = st.cariManual.toLowerCase().trim();
          var terfilter = wargaAktif.filter(function (w) {
            if (!kw) return true;
            return (w.nama + ' ' + w.jabatan + ' rt ' + w.rt).toLowerCase().indexOf(kw) !== -1;
          });
          box.innerHTML = terfilter.map(function (w) {
            return (
              '<label class="recipient-item">' +
                '<span><b>' + esc(w.nama) + '</b> <small style="color:var(--text-muted)">(RT ' + esc(w.rt) + (w.jabatan ? ' · ' + esc(w.jabatan) : '') + ')</small></span>' +
                '<input type="checkbox" data-cek-manual="' + esc(w.id) + '"' + (st.manualMap[w.id] ? ' checked' : '') + '>' +
              '</label>'
            );
          }).join('') || '<div class="form-hint" style="padding:8px">Warga tidak ditemukan.</div>';
        }

        function segarkanPratinjau() {
          var penerima = ambilPenerimaTerpilih();
          var totalLembar = Math.max(1, Math.ceil(penerima.length / 2));
          if (st.lembar > totalLembar) st.lembar = totalLembar;
          if (st.lembar < 1) st.lembar = 1;

          var idxMulai = (st.lembar - 1) * 2;
          var kiri = penerima[idxMulai] || (penerima.length === 0 ? { nama: '[Pilih minimal 1 warga]' } : null);
          var kanan = penerima[idxMulai + 1] || null;

          var dataAcara = {
            namaMasjid: branding.NAMA_MASJID || 'Masjid Al-Hidayah Sipring',
            alamatMasjid: branding.ALAMAT_MASJID || '',
            namaTakmir: branding.NAMA_TAKMIR || 'Ketua Takmir',
            judulAcara: st.judulAcara,
            hariTanggal: st.hariTanggal,
            jam: st.jam,
            tempat: st.tempat
          };

          ctx.el.querySelector('#a4PreviewMount').innerHTML = PdfExport.renderHtmlLembarUndangan(dataAcara, kiri, kanan);
          PdfExport.sesuaikanSkalaPreview(ctx.el);
          ctx.el.querySelector('#lblHalA4').textContent = 'Hal. ' + st.lembar + ' dari ' + totalLembar;
          ctx.el.querySelector('#lblJmlPenerima').innerHTML = Ikon.svg('users', '', 16) + ' ' + penerima.length + ' Warga';
          ctx.el.querySelector('#lblBtnUnduh').textContent = 'Unduh PDF (' + penerima.length + ' Penerima)';
          ctx.el.querySelector('#btnPrevSheet').disabled = st.lembar <= 1;
          ctx.el.querySelector('#btnNextSheet').disabled = st.lembar >= totalLembar;
          ctx.el.querySelector('#btnUnduhPdfUndangan').disabled = penerima.length === 0;
        }

        renderChecklistManual();
        segarkanPratinjau();

        ctx.nanti(function (el) {
          PdfExport.sesuaikanSkalaPreview(el);
          requestAnimationFrame(function () { PdfExport.sesuaikanSkalaPreview(el); });
          el.querySelectorAll('[data-step-go]').forEach(function (b) {
            b.onclick = function () {
              st.step = Number(b.getAttribute('data-step-go'));
              el.querySelectorAll('[data-step-go]').forEach(function (x) {
                x.classList.toggle('active', Number(x.getAttribute('data-step-go')) === st.step);
              });
              if (st.step === 3) el.querySelector('#btnUnduhPdfUndangan').scrollIntoView({ behavior: 'smooth', block: 'center' });
            };
          });

          el.querySelectorAll('input[name="katUndangan"]').forEach(function (rad) {
            rad.onchange = function () {
              st.kategori = rad.value;
              st.lembar = 1;
              el.querySelectorAll('input[name="katUndangan"]').forEach(function (r) {
                r.closest('.radio-card').classList.toggle('selected', r.checked);
              });
              el.querySelector('#manualBoxWrap').hidden = st.kategori !== 'Pilihan Manual';
              segarkanPratinjau();
            };
          });

          el.querySelector('#inCariManual').oninput = function (e) { st.cariManual = e.target.value; renderChecklistManual(); };
          el.querySelector('#manualChecklist').onchange = function (e) {
            var cb = e.target.closest('[data-cek-manual]');
            if (!cb) return;
            var id = cb.getAttribute('data-cek-manual');
            if (cb.checked) st.manualMap[id] = true;
            else delete st.manualMap[id];
            st.lembar = 1;
            segarkanPratinjau();
          };
          el.querySelector('#btnPilihSemuaManual').onclick = function () {
            wargaAktif.forEach(function (w) { st.manualMap[w.id] = true; });
            renderChecklistManual();
            segarkanPratinjau();
          };
          el.querySelector('#btnKosongManual').onclick = function () {
            st.manualMap = {};
            renderChecklistManual();
            segarkanPratinjau();
          };

          [['#inUndJudul', 'judulAcara'], ['#inUndTempat', 'tempat']].forEach(function (pair) {
            var ta = el.querySelector(pair[0]);
            if (!ta) return;
            aturTinggiAuto(ta);
            ta.oninput = function (e) {
              st[pair[1]] = e.target.value;
              aturTinggiAuto(e.target);
              segarkanPratinjau();
            };
          });

          var inDate = el.querySelector('#inUndDate');
          if (inDate) {
            inDate.onclick = function () { if (this.showPicker) { try { this.showPicker(); } catch (e) {} } };
            inDate.onchange = function (e) {
              if (!e.target.value) return;
              st.tglIso = e.target.value;
              st.hariTanggal = formatIsoKeHariTanggalId(st.tglIso);
              var lbl = el.querySelector('#lblPreviewTgl');
              if (lbl) lbl.innerHTML = Ikon.svg('calendar', '', 13) + ' ' + esc(st.hariTanggal);
              segarkanPratinjau();
            };
          }

          function sinkronWaktuAcara() {
            var selK = el.querySelector('#inUndJamKet');
            if (selK) st.jamKet = selK.value;
            st.jam = formatWaktuUndangan(st.waktuHHMM, st.jamKet);
            var lblBtn = el.querySelector('#lblUndTime24');
            if (lblBtn) lblBtn.textContent = st.waktuHHMM.replace(':', '.');
            var lbl = el.querySelector('#lblPreviewJam');
            if (lbl) lbl.textContent = st.jam;
            segarkanPratinjau();
          }

          var t24Wrap = el.querySelector('#undTime24Wrap');
          var t24Btn = el.querySelector('#btnUndTime24');
          var t24Pop = el.querySelector('#undTime24Pop');
          if (t24Wrap && t24Btn && t24Pop) {
            function tutupPopWaktu() {
              t24Pop.hidden = true;
              t24Wrap.classList.remove('open');
              t24Btn.setAttribute('aria-expanded', 'false');
            }
            t24Btn.onclick = function (e) {
              e.stopPropagation();
              var akanBuka = t24Pop.hidden;
              t24Pop.hidden = !akanBuka;
              t24Wrap.classList.toggle('open', akanBuka);
              t24Btn.setAttribute('aria-expanded', akanBuka ? 'true' : 'false');
              if (akanBuka) {
                var actH = t24Pop.querySelector('[data-t24-h].active');
                var actM = t24Pop.querySelector('[data-t24-m].active');
                if (actH) actH.scrollIntoView({ block: 'center' });
                if (actM) actM.scrollIntoView({ block: 'center' });
              }
            };
            t24Pop.onclick = function (e) {
              e.stopPropagation();
              var bH = e.target.closest('[data-t24-h]');
              if (bH) {
                var jamBaru = bH.getAttribute('data-t24-h');
                var menitLama = st.waktuHHMM.slice(3, 5) || '00';
                st.waktuHHMM = jamBaru + ':' + menitLama;
                t24Pop.querySelectorAll('[data-t24-h]').forEach(function (x) {
                  x.classList.toggle('active', x === bH);
                });
                sinkronWaktuAcara();
                return;
              }
              var bM = e.target.closest('[data-t24-m]');
              if (bM) {
                var jamLama = st.waktuHHMM.slice(0, 2) || '19';
                var menitBaru = bM.getAttribute('data-t24-m');
                st.waktuHHMM = jamLama + ':' + menitBaru;
                t24Pop.querySelectorAll('[data-t24-m]').forEach(function (x) {
                  x.classList.toggle('active', x === bM);
                });
                sinkronWaktuAcara();
                tutupPopWaktu();
              }
            };
            el.addEventListener('click', function (ev) {
              if (!t24Wrap.contains(ev.target)) tutupPopWaktu();
            });
          }
          var selKetEl = el.querySelector('#inUndJamKet');
          if (selKetEl) selKetEl.onchange = sinkronWaktuAcara;

          el.querySelector('#btnPrevSheet').onclick = function () { st.lembar--; segarkanPratinjau(); };
          el.querySelector('#btnNextSheet').onclick = function () { st.lembar++; segarkanPratinjau(); };

          el.querySelector('#btnCetakLangsung').onclick = function () {
            var penerima = ambilPenerimaTerpilih();
            if (!penerima.length) { UI.toast('Pilih minimal 1 warga penerima.', 'warn'); return; }
            var dataAcara = {
              namaMasjid: branding.NAMA_MASJID || 'Masjid Al-Hidayah Sipring',
              namaTakmir: branding.NAMA_TAKMIR || 'Ketua Takmir',
              judulAcara: st.judulAcara,
              hariTanggal: st.hariTanggal,
              jam: st.jam,
              tempat: st.tempat
            };
            var htmlSemua = '';
            for (var i = 0; i < penerima.length; i += 2) {
              htmlSemua += '<div style="page-break-after:always">' + PdfExport.renderHtmlLembarUndangan(dataAcara, penerima[i], penerima[i + 1] || null) + '</div>';
            }
            var area = el.querySelector('#printAreaA4');
            area.hidden = false;
            area.innerHTML = htmlSemua;
            window.print();
            setTimeout(function () { area.hidden = true; area.innerHTML = ''; }, 500);
          };

          el.querySelector('#btnUnduhPdfUndangan').onclick = function () {
            var penerima = ambilPenerimaTerpilih();
            if (!penerima.length) { UI.toast('Pilih minimal 1 penerima undangan.', 'warn'); return; }
            if (!st.judulAcara.trim() || !st.hariTanggal.trim()) {
              UI.toast('Judul acara dan hari/tanggal wajib diisi.', 'warn');
              return;
            }

            var btn = el.querySelector('#btnUnduhPdfUndangan');
            btn.disabled = true;

            var dataAcara = {
              namaMasjid: branding.NAMA_MASJID || 'Masjid Al-Hidayah Sipring',
              alamatMasjid: branding.ALAMAT_MASJID || '',
              namaTakmir: branding.NAMA_TAKMIR || 'Ketua Takmir',
              judulAcara: st.judulAcara.trim(),
              hariTanggal: st.hariTanggal.trim(),
              jam: st.jam.trim(),
              tempat: st.tempat.trim()
            };

            /* 1) Render & unduh PDF A4 lanskap seketika di browser */
            var hasilPdf = PdfExport.buatPdfUndangan2Up(dataAcara, penerima, true);
            UI.toast('PDF Undangan (' + hasilPdf.lembar + ' lembar A4) berhasil diunduh! Menyimpan salinan ke arsip...');

            /* 2) Unggah salinan PDF ke folder Drive "Arsip Undangan" & catat ke Sheet Undangan */
            T('undangan.unggahPdf', {
              judulAcara: dataAcara.judulAcara,
              pdfBase64: hasilPdf.base64
            }, { diam: true })
              .catch(function () { return { fileId: '', url: '' }; })
              .then(function (up) {
                return T('undangan.buat', {
                  judulAcara: dataAcara.judulAcara,
                  hariTanggal: dataAcara.hariTanggal,
                  jam: dataAcara.jam,
                  tempat: dataAcara.tempat,
                  kategoriPenerima: st.kategori,
                  daftarPenerima: penerima.map(function (w) { return { nama: w.nama, rt: w.rt, jabatan: w.jabatan }; }),
                  linkPdf: up.url || '',
                  fileIdPdf: up.fileId || '',
                  simpanKePengaturan: true
                }, {
                  sesudah: [['undangan.list', {}]]
                });
              })
              .then(function () {
                btn.disabled = false;
                if (Sesi.boot && Sesi.boot.branding) {
                  Sesi.boot.branding.JUDUL_ACARA = dataAcara.judulAcara;
                  Sesi.boot.branding.HARI_TANGGAL_ACARA = dataAcara.hariTanggal;
                  Sesi.boot.branding.JAM_ACARA = dataAcara.jam;
                  Sesi.boot.branding.TEMPAT_ACARA = dataAcara.tempat;
                }
                UI.toast('Arsip undangan tersimpan di Riwayat & Google Drive.');
              })
              .catch(function (er) {
                btn.disabled = false;
                UI.toast('PDF terunduh, namun pencatatan arsip gagal: ' + er.message, 'warn');
              });
          };
        });
      });
    }
  });

  /* ==========================================================================
   * 6. HALAMAN RIWAYAT UNDANGAN (screen 12 & screen 13 — Khusus Admin)
   * ========================================================================== */
  Router.daftar('riwayat', {
    judul: 'Riwayat Undangan',
    roles: ['Admin'],
    kerangka: 'tabel',
    muat: function () { return [['undangan.list', {}]]; },
    render: function (ctx) {
      var st = Router.state('riwayat', { q: '', kategori: 'Semua' });

      return Q('undangan.list', {}).then(function (data) {
        if (ctx.basi()) return;
        var stat = data.statistik || {};
        var items = data.items || [];
        var branding = (Sesi.boot && Sesi.boot.branding) || {};

        ctx.el.innerHTML =
          '<div class="page-header">' +
            '<div>' +
              '<h1>Riwayat Undangan</h1>' +
              '<p>Daftar arsip undangan rapat dan kegiatan masjid yang pernah dibuat untuk dicetak atau ditinjau kembali.</p>' +
            '</div>' +
            '<a href="#/undangan" class="btn btn-primary">' + Ikon.svg('plus', '', 16) + ' Buat Undangan Baru</a>' +
          '</div>' +

          '<div class="summary-grid-3">' +
            '<div class="card metric-card">' +
              '<div class="metric-top"><span class="metric-lbl">Total Arsip Undangan</span><span class="metric-ico in">' + Ikon.svg('folder', '', 16) + '</span></div>' +
              '<div class="metric-val">' + (stat.totalArsip || 0) + '</div>' +
            '</div>' +
            '<div class="card metric-card">' +
              '<div class="metric-top"><span class="metric-lbl">Undangan Bulan Ini</span><span class="metric-ico in">' + Ikon.svg('calendar', '', 16) + '</span></div>' +
              '<div class="metric-val in">' + (stat.undanganBulanIni || 0) + '</div>' +
            '</div>' +
            '<div class="card metric-card">' +
              '<div class="metric-top"><span class="metric-lbl">Total Penerima Terjangkau</span><span class="metric-ico in">' + Ikon.svg('users', '', 16) + '</span></div>' +
              '<div class="metric-val">' + (stat.totalPenerimaTerjangkau || 0) + '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card toolbar-card">' +
            '<div class="search-field">' +
              Ikon.svg('search', '', 16) +
              '<input type="search" id="riwSearch" class="input" placeholder="Cari judul acara..." value="' + esc(st.q) + '">' +
            '</div>' +
            '<select id="riwKategori" class="select select-auto">' +
              '<option value="Semua"' + (st.kategori === 'Semua' ? ' selected' : '') + '>Semua Kategori</option>' +
              '<option value="Semua Warga"' + (st.kategori === 'Semua Warga' ? ' selected' : '') + '>Semua Warga</option>' +
              '<option value="Struktur Takmir"' + (st.kategori === 'Struktur Takmir' ? ' selected' : '') + '>Struktur Takmir</option>' +
              '<option value="Pilihan Manual"' + (st.kategori === 'Pilihan Manual' ? ' selected' : '') + '>Pilihan Manual</option>' +
            '</select>' +
          '</div>' +

          '<div class="card" style="padding:0;overflow:hidden" id="riwayatMount"></div>';

        function badgeKat(k) {
          var cls = k === 'Pilihan Manual' ? 'badge-gold' : 'badge-mint';
          return '<span class="badge ' + cls + '">' + esc(k) + '</span>';
        }

        function renderTabelRiwayat() {
          var mount = ctx.el.querySelector('#riwayatMount');
          var kw = st.q.toLowerCase().trim();
          var list = items.filter(function (u) {
            if (st.kategori !== 'Semua' && u.kategoriPenerima !== st.kategori) return false;
            if (kw && String(u.judulAcara || '').toLowerCase().indexOf(kw) === -1) return false;
            return true;
          });

          if (!list.length) {
            mount.innerHTML = '<div style="padding:32px 18px;text-align:center;color:var(--text-muted)">Belum ada arsip undangan yang sesuai.</div>';
            return;
          }

          var rows = list.map(function (u) {
            return (
              '<tr>' +
                '<td class="tabular" style="color:var(--text-muted);white-space:nowrap">' + esc(UI.tglIndo(u.tanggalDibuat, true)) + '</td>' +
                '<td style="font-weight:600">' + esc(u.judulAcara) + '</td>' +
                '<td>' + badgeKat(u.kategoriPenerima) + '</td>' +
                '<td class="tabular">' + u.jumlahPenerima + ' orang</td>' +
                '<td class="text-right" style="white-space:nowrap">' +
                  '<button type="button" class="btn btn-outline btn-sm" data-lihat-und="' + esc(u.id) + '" title="Pratinjau">' + Ikon.svg('eye', '', 15) + '</button> ' +
                  '<button type="button" class="btn btn-outline btn-sm" data-pdf-und="' + esc(u.id) + '" title="Unduh Ulang PDF">' + Ikon.svg('file-text', '', 15) + '</button>' +
                '</td>' +
              '</tr>'
            );
          }).join('');

          var cards = list.map(function (u) {
            return (
              '<div class="m-card">' +
                '<div class="m-card-top">' +
                  '<span style="font-size:12px;color:var(--text-muted)">' + esc(UI.tglIndo(u.tanggalDibuat, true)) + '</span>' +
                  badgeKat(u.kategoriPenerima) +
                '</div>' +
                '<div style="font-weight:700;font-size:15px">' + esc(u.judulAcara) + '</div>' +
                '<div class="m-card-foot">' +
                  '<span>' + Ikon.svg('users', '', 14) + ' ' + u.jumlahPenerima + ' orang</span>' +
                  '<div style="display:flex;gap:6px">' +
                    '<button type="button" class="btn btn-outline btn-sm" data-lihat-und="' + esc(u.id) + '">' + Ikon.svg('eye', '', 15) + '</button>' +
                    '<button type="button" class="btn btn-outline btn-sm" data-pdf-und="' + esc(u.id) + '">' + Ikon.svg('download', '', 15) + ' Unduh PDF</button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            );
          }).join('');

          mount.innerHTML =
            '<div class="table-wrap desktop-table-only">' +
              '<table class="data-table">' +
                '<thead><tr><th>Tanggal Dibuat</th><th>Judul Acara</th><th>Kategori Penerima</th><th>Jumlah Penerima</th><th class="text-right">Aksi</th></tr></thead>' +
                '<tbody>' + rows + '</tbody>' +
              '</table>' +
            '</div>' +
            '<div class="mobile-cards" style="padding:12px">' + cards + '</div>';
        }

        renderTabelRiwayat();

        ctx.nanti(function (el) {
          el.querySelector('#riwSearch').oninput = function (e) { st.q = e.target.value; renderTabelRiwayat(); };
          el.querySelector('#riwKategori').onchange = function (e) { st.kategori = e.target.value; renderTabelRiwayat(); };

          el.querySelector('#riwayatMount').onclick = function (e) {
            var bLihat = e.target.closest('[data-lihat-und]');
            var bPdf = e.target.closest('[data-pdf-und]');
            if (!bLihat && !bPdf) return;
            var id = (bLihat || bPdf).getAttribute(bLihat ? 'data-lihat-und' : 'data-pdf-und');
            var u = items.find(function (x) { return x.id === id; });
            if (!u) return;

            var meta = {
              namaMasjid: branding.NAMA_MASJID || 'Masjid Al-Hidayah Sipring',
              namaTakmir: branding.NAMA_TAKMIR || 'Ketua Takmir',
              judulAcara: u.judulAcara,
              hariTanggal: u.hariTanggal || branding.HARI_TANGGAL_ACARA,
              jam: u.jam || branding.JAM_ACARA,
              tempat: u.tempat || branding.TEMPAT_ACARA
            };
            var daftar = (u.daftarPenerima && u.daftarPenerima.length)
              ? u.daftarPenerima
              : [{ nama: 'Jamaah Masjid Al-Hidayah' }];

            if (bPdf) {
              if (u.linkPdf && u.linkPdf.indexOf('http') === 0) {
                window.open(u.linkPdf, '_blank', 'noopener');
              } else {
                PdfExport.buatPdfUndangan2Up(meta, daftar, true);
                UI.toast('PDF arsip undangan berhasil diunduh.');
              }
              return;
            }

            UI.modal({
              judul: u.judulAcara,
              subjudul: u.kategoriPenerima + ' · ' + daftar.length + ' penerima',
              lebar: 'lg',
              html:
                '<div class="a4-preview-outer">' +
                  PdfExport.renderHtmlLembarUndangan(meta, daftar[0], daftar[1] || null) +
                '</div>' +
                '<div class="modal-actions">' +
                  (u.linkPdf ? '<a class="btn btn-outline" href="' + esc(u.linkPdf) + '" target="_blank" rel="noopener">Buka Arsip Drive ↗</a>' : '') +
                  '<button type="button" class="btn btn-primary" id="btnModalDownloadUnd">' + Ikon.svg('download', '', 16) + ' Unduh PDF Lengkap</button>' +
                '</div>',
              onMount: function (mEl) {
                PdfExport.sesuaikanSkalaPreview(mEl);
                requestAnimationFrame(function () { PdfExport.sesuaikanSkalaPreview(mEl); });
                mEl.querySelector('#btnModalDownloadUnd').onclick = function () {
                  PdfExport.buatPdfUndangan2Up(meta, daftar, true);
                };
              }
            });
          };
        });
      });
    }
  });

  /* ==========================================================================
   * 7. HALAMAN DOKUMEN RESMI BER-QR (GAS DOC ENGINE — Khusus Admin)
   * ========================================================================== */
  Router.daftar('dokumen', {
    judul: 'Dokumen Resmi (QR)',
    roles: ['Admin'],
    kerangka: 'tabel',
    muat: function () { return [['doc.init', {}]]; },
    render: function (ctx) {
      var st = Router.state('dokumen', { tab: 'dokumen', tplTerpilih: '' });

      return Q('doc.init', {}).then(function (data) {
        if (ctx.basi()) return;
        var templates = data.templates || [];
        var pejabat = data.pejabat || [];
        var dokumen = data.dokumen || [];
        if (!st.tplTerpilih && templates[0]) st.tplTerpilih = templates[0].id;

        var tabHtml =
          '<div class="tabs-row">' +
            '<button type="button" class="tab-btn' + (st.tab === 'dokumen' ? ' active' : '') + '" data-doc-tab="dokumen">Daftar &amp; Terbitkan Dokumen (' + dokumen.length + ')</button>' +
            '<button type="button" class="tab-btn' + (st.tab === 'buat' ? ' active' : '') + '" data-doc-tab="buat">+ Buat Surat dari Template</button>' +
            '<button type="button" class="tab-btn' + (st.tab === 'template' ? ' active' : '') + '" data-doc-tab="template">Template Scanner (' + templates.length + ')</button>' +
            '<button type="button" class="tab-btn' + (st.tab === 'pejabat' ? ' active' : '') + '" data-doc-tab="pejabat">Pejabat &amp; PIN TTD (' + pejabat.length + ')</button>' +
          '</div>';

        var bodyHtml = '';

        if (st.tab === 'dokumen') {
          var rows = dokumen.map(function (d) {
            var badgeCls = d.status === 'TERBIT' ? 'badge-in' : (d.status === 'DITARIK' ? 'badge-out' : 'badge-gold');
            return (
              '<tr>' +
                '<td class="tabular" style="font-weight:600">' + esc(d.nomor) + '</td>' +
                '<td>' + esc(d.perihal) + '</td>' +
                '<td><span class="badge ' + badgeCls + '">' + esc(d.status) + '</span></td>' +
                '<td class="tabular" style="font-size:12.5px;color:var(--text-muted)">' + esc(d.terbit || d.dibuat) + '</td>' +
                '<td class="text-right" style="white-space:nowrap">' +
                  (d.status !== 'TERBIT' && d.status !== 'DITARIK'
                    ? '<button type="button" class="btn btn-primary btn-sm" data-terbitkan="' + esc(d.id) + '">' + Ikon.svg('shield-check', '', 14) + ' Setujui &amp; Terbit</button> '
                    : '') +
                  (d.kodeVerifikasi
                    ? '<button type="button" class="btn btn-outline btn-sm" data-qr-dok="' + esc(d.id) + '">' + Ikon.svg('qr', '', 14) + ' QR</button> '
                    : '') +
                  (d.berkas && d.berkas.pdfUrl
                    ? '<a class="btn btn-outline btn-sm" href="' + esc(d.berkas.pdfUrl) + '" target="_blank" rel="noopener">PDF ↗</a>'
                    : '') +
                '</td>' +
              '</tr>'
            );
          }).join('');

          bodyHtml =
            '<div class="card" style="padding:0;overflow:hidden">' +
              (dokumen.length
                ? '<div class="table-wrap"><table class="data-table">' +
                    '<thead><tr><th>Nomor Surat</th><th>Perihal</th><th>Status</th><th>Waktu</th><th class="text-right">Aksi</th></tr></thead>' +
                    '<tbody>' + rows + '</tbody></table></div>'
                : '<div style="padding:36px 20px;text-align:center;color:var(--text-muted)">Belum ada dokumen resmi. Klik tab <b>+ Buat Surat dari Template</b> untuk mulai menerbitkan surat ber-QR.</div>') +
            '</div>';
        } else if (st.tab === 'buat') {
          var tplAktif = templates.find(function (t) { return t.id === st.tplTerpilih; }) || templates[0];
          if (!tplAktif) {
            bodyHtml =
              '<div class="card">' +
                '<h3>Belum Ada Template Terdaftar</h3>' +
                '<p class="text-muted">Buka tab <b>Template Scanner</b> lalu klik <b>Buat Template Contoh Otomatis di Drive</b> agar sistem memindai placeholder secara otomatis.</p>' +
              '</div>';
          } else {
            var optTpl = templates.map(function (t) {
              return '<option value="' + esc(t.id) + '"' + (t.id === tplAktif.id ? ' selected' : '') + '>' + esc(t.nama) + ' (' + esc(t.kode) + ')</option>';
            }).join('');
            var optPjb = pejabat.map(function (pj) {
              return '<option value="' + esc(pj.id) + '">' + esc(pj.nama) + ' — ' + esc(pj.jabatan) + (pj.punyaPin ? '' : ' (PIN belum diatur)') + '</option>';
            }).join('');
            var formFields = (tplAktif.bidang || []).map(function (f) {
              var idIn = 'de_f_' + f.kunci;
              return (
                '<div class="form-group">' +
                  '<label for="' + idIn + '">' + esc(f.label) + ' <code>{{' + esc(f.kunci) + '}}</code></label>' +
                  (f.tipe === 'textarea'
                    ? '<textarea class="textarea" id="' + idIn + '" data-de-field="' + esc(f.kunci) + '">' + esc(f.bawaan || '') + '</textarea>'
                    : '<input class="input" type="' + esc(f.tipe || 'text') + '" id="' + idIn + '" data-de-field="' + esc(f.kunci) + '" value="' + esc(f.bawaan || '') + '">') +
                '</div>'
              );
            }).join('');

            bodyHtml =
              '<form id="formBuatDok" class="card" style="max-width:680px">' +
                '<div class="form-group">' +
                  '<label for="selDeTpl">Pilih Template Dokumen</label>' +
                  '<select id="selDeTpl" class="select">' + optTpl + '</select>' +
                '</div>' +
                '<div class="form-group">' +
                  '<label for="selDePjb">Pejabat Penanda Tangan</label>' +
                  '<select id="selDePjb" class="select">' + optPjb + '</select>' +
                '</div>' +
                '<hr style="border:0;border-top:1px solid var(--border);margin:14px 0">' +
                formFields +
                '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
                  '<button type="submit" class="btn btn-primary">' + Ikon.svg('save', '', 16) + ' Simpan &amp; Ajukan Tanda Tangan</button>' +
                '</div>' +
              '</form>';
          }
        } else if (st.tab === 'template') {
          var listTplHtml = templates.map(function (t) {
            var daftarPh = (t.bidang || []).map(function (b) { return '<code>{{' + esc(b.kunci) + '}}</code>'; }).join(' ');
            return (
              '<div class="admin-row" style="align-items:flex-start">' +
                '<div>' +
                  '<strong>' + esc(t.nama) + '</strong> <span class="badge badge-neutral">' + esc(t.kode) + ' · v' + t.versi + '</span>' +
                  '<div class="form-hint" style="margin-top:4px">Placeholder terpindai: ' + (daftarPh || '<i>Hanya placeholder sistem</i>') + '</div>' +
                '</div>' +
                (t.fileId && t.fileId.indexOf('LOCAL') !== 0
                  ? '<a class="btn btn-outline btn-sm" href="https://docs.google.com/document/d/' + esc(t.fileId) + '/edit" target="_blank" rel="noopener">Buka Master ↗</a>'
                  : '') +
              '</div>'
            );
          }).join('');

          bodyHtml =
            '<div class="settings-stack">' +
              '<div class="card">' +
                '<div class="card-head">' +
                  '<div><h3>Buat Template Master Otomatis (1 Klik)</h3><p>Sistem membuatkan dokumen Google Docs ber-placeholder resmi di Google Drive Anda lalu langsung memindainya.</p></div>' +
                '</div>' +
                '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
                  '<button type="button" class="btn btn-primary" data-buat-contoh="SURAT_TUGAS">+ Buat Template Surat Resmi Takmir</button>' +
                  '<button type="button" class="btn btn-outline" data-buat-contoh="BERITA_ACARA">+ Buat Template Berita Acara Kas</button>' +
                '</div>' +
              '</div>' +

              '<form id="formPindaiTpl" class="card">' +
                '<div class="card-head"><div><h3>Pindai Template Google Docs / Sheets / Slides</h3><p>Tempel URL atau File ID template yang memiliki penanda <code>{{PERIHAL}}</code>, <code>{{ISI}}</code>, dsb.</p></div></div>' +
                '<div style="display:grid;grid-template-columns:1fr 140px 130px;gap:10px">' +
                  '<div class="form-group"><label>Nama Template</label><input id="inTplNama" class="input" placeholder="Surat Keterangan Takmir" required></div>' +
                  '<div class="form-group"><label>Kode Nomor</label><input id="inTplKode" class="input" value="SRT-TM" required></div>' +
                  '<div class="form-group"><label>Engine</label><select id="inTplEng" class="select"><option value="docs">Google Docs</option><option value="sheets">Google Sheets</option><option value="slides">Google Slides</option></select></div>' +
                '</div>' +
                '<div class="form-group"><label>URL atau File ID Google Drive</label><input id="inTplFile" class="input" placeholder="https://docs.google.com/document/d/1AbCdEf.../edit" required></div>' +
                '<button type="submit" class="btn btn-primary">Pindai Placeholder &amp; Simpan Skema</button>' +
              '</form>' +

              '<div class="card"><div class="card-head"><h3>Template Terdaftar</h3></div><div class="admin-list">' + (listTplHtml || '<p class="text-muted">Belum ada template.</p>') + '</div></div>' +
            '</div>';
        } else if (st.tab === 'pejabat') {
          var listPjb = pejabat.map(function (pj) {
            return (
              '<div class="admin-row">' +
                '<div><strong>' + esc(pj.nama) + '</strong><div class="form-hint">' + esc(pj.jabatan) + ' · ' + esc(pj.email || '-') + '</div></div>' +
                '<span class="badge ' + (pj.punyaPin ? 'badge-in' : 'badge-gold') + '">' + (pj.punyaPin ? 'PIN 6 Digit Aktif' : 'PIN Belum Diatur') + '</span>' +
              '</div>'
            );
          }).join('');

          bodyHtml =
            '<div class="settings-stack">' +
              '<form id="formPejabat" class="card">' +
                '<div class="card-head"><div><h3>Atur Pejabat Penanda Tangan &amp; PIN 6 Digit</h3><p>PIN disimpan dalam bentuk hash iteratif + salt (tidak pernah disimpan mentah).</p></div></div>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
                  '<div class="form-group"><label>Nama Pejabat</label><input id="inPjbNama" class="input" value="' + esc(pejabat[0] ? pejabat[0].nama : 'H. Ahmad Fauzi') + '" required></div>' +
                  '<div class="form-group"><label>Jabatan</label><input id="inPjbJab" class="input" value="' + esc(pejabat[0] ? pejabat[0].jabatan : 'Ketua Takmir') + '" required></div>' +
                '</div>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
                  '<div class="form-group"><label>Email Google</label><input id="inPjbEmail" type="email" class="input" value="' + esc(pejabat[0] ? pejabat[0].email : '') + '"></div>' +
                  '<div class="form-group"><label>PIN Persetujuan (6 Digit Angka)</label><input id="inPjbPin" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" class="input" placeholder="6 digit angka" required></div>' +
                '</div>' +
                '<input type="hidden" id="inPjbId" value="' + esc(pejabat[0] ? pejabat[0].id : '') + '">' +
                '<button type="submit" class="btn btn-primary">Simpan Pejabat &amp; PIN</button>' +
              '</form>' +
              '<div class="card"><div class="card-head"><h3>Daftar Pejabat Aktif</h3></div><div class="admin-list">' + listPjb + '</div></div>' +
            '</div>';
        }

        ctx.el.innerHTML =
          '<div class="page-header">' +
            '<div>' +
              '<h1>Dokumen Resmi &amp; Surat Ber-QR</h1>' +
              '<p>Mesin pemindai template otomatis, persetujuan PIN pejabat, dan penerbitan surat resmi ber-QR HMAC.</p>' +
            '</div>' +
            '<a href="#/verifikasi" class="btn btn-outline">' + Ikon.svg('shield-check', '', 16) + ' Portal Verifikasi QR</a>' +
          '</div>' +
          tabHtml +
          bodyHtml;

        ctx.nanti(function (el) {
          el.querySelectorAll('[data-doc-tab]').forEach(function (b) {
            b.onclick = function () { st.tab = b.getAttribute('data-doc-tab'); Router.tampilkan({ diam: true }); };
          });

          var selTpl = el.querySelector('#selDeTpl');
          if (selTpl) {
            selTpl.onchange = function () { st.tplTerpilih = selTpl.value; Router.tampilkan({ diam: true }); };
          }

          var formBuat = el.querySelector('#formBuatDok');
          if (formBuat) {
            formBuat.onsubmit = function (e) {
              e.preventDefault();
              var isian = {};
              formBuat.querySelectorAll('[data-de-field]').forEach(function (inp) {
                isian[inp.getAttribute('data-de-field')] = inp.value.trim();
              });
              T('doc.dokumenSimpan', {
                templateId: el.querySelector('#selDeTpl').value,
                pejabatId: el.querySelector('#selDePjb').value,
                dataIsian: isian,
                ajukan: true
              }, { sesudah: [['doc.init', {}]] }).then(function (res) {
                UI.toast(res.message || 'Dokumen diajukan untuk tanda tangan.');
                st.tab = 'dokumen';
                Router.tampilkan({ redup: true });
              }).catch(function (er) { UI.toast(er.message, 'err'); });
            };
          }

          el.querySelectorAll('[data-buat-contoh]').forEach(function (btn) {
            btn.onclick = function () {
              var jns = btn.getAttribute('data-buat-contoh');
              btn.disabled = true;
              T('doc.templateBuatContoh', { jenis: jns })
                .then(function (c) {
                  if (!c.fileId) { UI.toast(c.message || 'Hubungkan ke GAS_URL untuk membuat Google Docs di Drive.', 'warn'); btn.disabled = false; return null; }
                  return T('doc.templatePindai', { nama: c.nama, kode: c.kode, engine: c.engine, fileId: c.fileId }, { sesudah: [['doc.init', {}]] });
                })
                .then(function (r) {
                  if (!r) return;
                  UI.toast(r.message || 'Template contoh berhasil dibuat & dipindai!');
                  Router.tampilkan({ redup: true });
                })
                .catch(function (er) { btn.disabled = false; UI.toast(er.message, 'err'); });
            };
          });

          var formPindai = el.querySelector('#formPindaiTpl');
          if (formPindai) {
            formPindai.onsubmit = function (e) {
              e.preventDefault();
              T('doc.templatePindai', {
                nama: el.querySelector('#inTplNama').value.trim(),
                kode: el.querySelector('#inTplKode').value.trim(),
                engine: el.querySelector('#inTplEng').value,
                fileId: el.querySelector('#inTplFile').value.trim()
              }, { sesudah: [['doc.init', {}]] }).then(function (res) {
                UI.toast(res.message);
                Router.tampilkan({ redup: true });
              }).catch(function (er) { UI.toast(er.message, 'err'); });
            };
          }

          var formPjb = el.querySelector('#formPejabat');
          if (formPjb) {
            formPjb.onsubmit = function (e) {
              e.preventDefault();
              T('doc.pejabatSimpan', {
                id: el.querySelector('#inPjbId').value,
                nama: el.querySelector('#inPjbNama').value.trim(),
                jabatan: el.querySelector('#inPjbJab').value.trim(),
                email: el.querySelector('#inPjbEmail').value.trim(),
                pin: el.querySelector('#inPjbPin').value.trim()
              }, { sesudah: [['doc.init', {}]] }).then(function (res) {
                UI.toast(res.message);
                Router.tampilkan({ redup: true });
              }).catch(function (er) { UI.toast(er.message, 'err'); });
            };
          }

          el.querySelectorAll('[data-terbitkan]').forEach(function (b) {
            b.onclick = function () {
              var idD = b.getAttribute('data-terbitkan');
              var dok = dokumen.find(function (x) { return x.id === idD; });
              if (!dok) return;
              UI.modal({
                judul: 'Persetujuan Tanda Tangan & Penerbitan QR',
                subjudul: dok.perihal,
                html:
                  '<form id="formSetujuPin">' +
                    '<div class="form-group">' +
                      '<label for="inApprovePin">Masukkan PIN 6 Digit Pejabat Penanda Tangan</label>' +
                      '<input id="inApprovePin" type="password" inputmode="numeric" maxlength="6" class="input" placeholder="••••••">' +
                    '</div>' +
                    '<label style="display:flex;align-items:center;gap:8px;font-size:13px;margin-bottom:10px">' +
                      '<input type="checkbox" id="chkBypassPin"> Bypass Darurat Ketua/Superadmin (Wajib isi alasan audit)' +
                    '</label>' +
                    '<div class="form-group" id="wrapAlasanBypass" hidden>' +
                      '<label>Alasan Bypass Audit</label>' +
                      '<input id="inAlasanBypass" class="input" placeholder="Contoh: Persetujuan rapat pleno pengurus tanggal hari ini">' +
                    '</div>' +
                    '<div class="modal-actions">' +
                      '<button type="button" class="btn btn-outline" data-close-modal>Batal</button>' +
                      '<button type="submit" class="btn btn-primary">' + Ikon.svg('shield-check', '', 16) + ' Terbitkan Resmi</button>' +
                    '</div>' +
                  '</form>',
                onMount: function (mEl, tutup) {
                  var chk = mEl.querySelector('#chkBypassPin');
                  chk.onchange = function () { mEl.querySelector('#wrapAlasanBypass').hidden = !chk.checked; };
                  mEl.querySelector('#formSetujuPin').onsubmit = function (ev) {
                    ev.preventDefault();
                    var base = location.origin + location.pathname.replace(/\/index\.html$/, '');
                    T('doc.dokumenTerbitkan', {
                      id: dok.id,
                      pin: mEl.querySelector('#inApprovePin').value.trim(),
                      bypass: chk.checked,
                      catatan: mEl.querySelector('#inAlasanBypass').value.trim(),
                      clientBaseUrl: base
                    }, { sesudah: [['doc.init', {}]] }).then(function (res) {
                      tutup();
                      UI.toast(res.message || 'Dokumen resmi diterbitkan!');
                      Router.tampilkan({ redup: true });
                    }).catch(function (er) { UI.toast(er.message, 'err'); });
                  };
                }
              });
            };
          });

          el.querySelectorAll('[data-qr-dok]').forEach(function (b) {
            b.onclick = function () {
              var idD = b.getAttribute('data-qr-dok');
              var dok = dokumen.find(function (x) { return x.id === idD; });
              if (!dok) return;
              var urlV = location.origin + location.pathname + '#/verifikasi?kode=' + encodeURIComponent(dok.kodeVerifikasi);
              UI.modal({
                judul: 'QR Verifikasi Keaslian Dokumen',
                subjudul: dok.nomor,
                html:
                  '<div style="text-align:center;display:grid;justify-items:center;gap:10px">' +
                    '<div style="padding:12px;border:1px solid var(--border);border-radius:12px;background:#FFF">' + Ikon.qrSvg(urlV, 176) + '</div>' +
                    '<div style="font-family:monospace;font-weight:700;font-size:14px;letter-spacing:0.06em">' + esc(dok.kodeVerifikasi) + '</div>' +
                    '<div class="form-hint" style="word-break:break-all">SHA-256 PDF: ' + esc(dok.hashPdf || '-') + '</div>' +
                    '<a class="btn btn-primary" href="#/verifikasi?kode=' + encodeURIComponent(dok.kodeVerifikasi) + '" data-close-modal>Uji Verifikasi Publik</a>' +
                  '</div>'
              });
            };
          });
        });
      });
    }
  });

  /* ==========================================================================
   * 8. HALAMAN VERIFIKASI DOKUMEN QR PUBLIK (Ber-HMAC SHA-256)
   * ========================================================================== */
  Router.daftar('verifikasi', {
    judul: 'Verifikasi Dokumen QR',
    kerangka: 'form',
    muat: function (q) {
      return (q && q.kode) ? [['verifikasi.cek', { kode: q.kode }]] : [];
    },
    render: function (ctx) {
      var kodeAwal = (ctx.q && ctx.q.kode) || '';
      var janji = kodeAwal ? Q('verifikasi.cek', { kode: kodeAwal }) : Promise.resolve(null);

      return janji.then(function (hasil) {
        if (ctx.basi()) return;
        var boxHasil = '';
        if (hasil) {
          boxHasil =
            '<div class="card" style="margin-top:16px;border-left:4px solid ' + (hasil.valid ? 'var(--income)' : 'var(--expense)') + '">' +
              '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">' +
                '<span class="badge ' + (hasil.valid ? 'badge-in' : 'badge-out') + '" style="font-size:13px;padding:5px 12px">' +
                  (hasil.valid ? '✓ DOKUMEN ASLI & SAH (HMAC TERVERIFIKASI)' : '✗ TIDAK VALID / ' + esc(hasil.status)) +
                '</span>' +
              '</div>' +
              '<p style="margin:0 0 12px;font-weight:500">' + esc(hasil.message) + '</p>' +
              (hasil.nomor
                ? '<table class="data-table" style="font-size:13px">' +
                    '<tr><td style="width:150px;color:var(--text-muted)">Institusi Penerbit</td><td><b>' + esc(hasil.institusi) + '</b></td></tr>' +
                    '<tr><td style="color:var(--text-muted)">Nomor Resmi</td><td class="tabular"><b>' + esc(hasil.nomor) + '</b></td></tr>' +
                    '<tr><td style="color:var(--text-muted)">Perihal</td><td>' + esc(hasil.perihal) + '</td></tr>' +
                    '<tr><td style="color:var(--text-muted)">Waktu Terbit</td><td class="tabular">' + esc(hasil.terbit || '-') + '</td></tr>' +
                    '<tr><td style="color:var(--text-muted)">Penanda Tangan</td><td>' + esc(((hasil.penandatangan || [])[0] || {}).nama || '-') + ' (' + esc(((hasil.penandatangan || [])[0] || {}).jabatan || '-') + ')</td></tr>' +
                    '<tr><td style="color:var(--text-muted)">Hash Integritas PDF</td><td style="font-family:monospace;font-size:11.5px;word-break:break-all">' + esc(hasil.hashPdf || '-') + '</td></tr>' +
                  '</table>'
                : '') +
            '</div>';
        }

        ctx.el.innerHTML =
          '<div style="max-width:620px;margin:0 auto">' +
            '<div class="page-header">' +
              '<div><h1>Verifikasi Keaslian Dokumen QR</h1><p>Masukkan 20 karakter kode verifikasi yang tertera di bawah QR dokumen resmi Takmir Masjid Al-Hidayah.</p></div>' +
            '</div>' +
            '<form id="formCekQr" class="card">' +
              '<div class="form-group">' +
                '<label for="inKodeQr">Kode Verifikasi Dokumen</label>' +
                '<input id="inKodeQr" class="input" style="font-family:monospace;font-weight:700;letter-spacing:0.05em;text-transform:uppercase" placeholder="Contoh: ALHIDAYAH2026QR99VALID" value="' + esc(kodeAwal) + '" required>' +
              '</div>' +
              '<button type="submit" class="btn btn-primary">' + Ikon.svg('shield-check', '', 16) + ' Periksa Keaslian Dokumen</button>' +
            '</form>' +
            boxHasil +
          '</div>';

        ctx.nanti(function (el) {
          el.querySelector('#formCekQr').onsubmit = function (e) {
            e.preventDefault();
            var kd = el.querySelector('#inKodeQr').value.trim().toUpperCase();
            if (!kd) return;
            Router.ke('verifikasi', { kode: kd });
          };
        });
      });
    }
  });

  /* ==========================================================================
   * 9. HALAMAN PENGATURAN, KEAMANAN & MIGRASI DATABASE (screen 08 & 09 — Admin)
   * ========================================================================== */
  Router.daftar('pengaturan', {
    judul: 'Pengaturan',
    roles: ['Admin'],
    kerangka: 'form',
    muat: function () { return [['pengaturan.get', {}]]; },
    render: function (ctx) {
      var st = Router.state('pengaturan', { tab: 'umum', hasilMigrasi: null, sourceSheetId: '' });

      return Q('pengaturan.get', {}).then(function (data) {
        if (ctx.basi()) return;
        var pg = data.pengaturan || {};
        var kategori = data.kategori || [];
        var jabatanList = (Array.isArray(data.jabatan) && data.jabatan.length) ? data.jabatan : daftarJabatan();
        if (Sesi.boot) Sesi.boot.jabatan = jabatanList;
        var pengguna = data.pengguna || [];
        var rahasia = data.rahasia || {};

        var tabs =
          '<div class="tabs-row">' +
            '<button type="button" class="tab-btn' + (st.tab === 'umum' ? ' active' : '') + '" data-set-tab="umum">Profil Masjid</button>' +
            '<button type="button" class="tab-btn' + (st.tab === 'kategori' ? ' active' : '') + '" data-set-tab="kategori">Kategori Transaksi</button>' +
            '<button type="button" class="tab-btn' + (st.tab === 'jabatan' ? ' active' : '') + '" data-set-tab="jabatan">Jabatan</button>' +
            '<button type="button" class="tab-btn' + (st.tab === 'akun' ? ' active' : '') + '" data-set-tab="akun">Akun Admin</button>' +
            '<button type="button" class="tab-btn' + (st.tab === 'keamanan' ? ' active' : '') + '" data-set-tab="keamanan">Keamanan &amp; OAuth</button>' +
            '<button type="button" class="tab-btn' + (st.tab === 'migrasi' ? ' active' : '') + '" data-set-tab="migrasi">Migrasi Database</button>' +
          '</div>';

        var konten = '';

        if (st.tab === 'umum') {
          konten =
            '<div class="settings-stack">' +
              '<form id="formInfoTakmir" class="card">' +
                '<div class="card-head"><div><h3>' + Ikon.svg('masjid', '', 17) + ' Informasi Takmir &amp; Masjid</h3><p>Identitas masjid dan saldo kas awal master.</p></div></div>' +
                '<div class="grid-2-mobile-stack" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
                  '<div class="form-group"><label for="setNamaTakmir">Nama Ketua / Takmir</label><input id="setNamaTakmir" class="input" value="' + esc(pg.NAMA_TAKMIR || '') + '" required></div>' +
                  '<div class="form-group"><label for="setNamaMasjid">Nama Masjid</label><input id="setNamaMasjid" class="input" value="' + esc(pg.NAMA_MASJID || '') + '" required></div>' +
                '</div>' +
                '<div class="grid-2-mobile-stack" style="display:grid;grid-template-columns:1.3fr 0.9fr;gap:12px">' +
                  '<div class="form-group"><label for="setAlamat">Alamat Singkat Masjid</label><input id="setAlamat" class="input" value="' + esc(pg.ALAMAT_MASJID || '') + '"></div>' +
                  '<div class="form-group">' +
                    '<label for="setSaldoAwal">Saldo Awal Master (Rp)</label>' +
                    '<div class="currency-wrap"><span class="currency-prefix">Rp</span><input id="setSaldoAwal" class="input" inputmode="numeric" value="' + esc(UI.ribuan(pg.SALDO_AWAL || 0)) + '"></div>' +
                  '</div>' +
                '</div>' +
                '<div style="display:flex;justify-content:flex-end;margin-top:4px">' +
                  '<button type="submit" class="btn btn-primary">' + Ikon.svg('save', '', 16) + ' Simpan Perubahan</button>' +
                '</div>' +
              '</form>' +
            '</div>';
        } else if (st.tab === 'kategori') {
          var listKatHtml = kategori.map(function (k) {
            var bCls = k.jenis === 'Pemasukan' ? 'badge-in' : (k.jenis === 'Pengeluaran' ? 'badge-out' : 'badge-neutral');
            return (
              '<div class="admin-row">' +
                '<div style="display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap">' +
                  '<strong style="font-size:13.5px">' + esc(k.nama) + '</strong>' +
                  '<span class="badge ' + bCls + '" style="font-size:11px">' + esc(k.jenis || 'Semua') + '</span>' +
                '</div>' +
                '<div style="display:flex;gap:4px;flex-shrink:0">' +
                  '<button type="button" class="icon-btn" data-edit-kat="' + esc(k.id) + '" title="Ubah kategori">' + Ikon.svg('edit', '', 15) + '</button>' +
                  '<button type="button" class="icon-btn danger" data-del-kat="' + esc(k.id) + '" title="Hapus kategori">' + Ikon.svg('trash', '', 15) + '</button>' +
                '</div>' +
              '</div>'
            );
          }).join('');

          konten =
            '<div class="settings-stack">' +
              '<div class="card">' +
                '<div class="card-head"><div><h3>Kategori Transaksi</h3><p>Kelola kategori pemasukan &amp; pengeluaran kas masjid (tambah, ubah, hapus).</p></div></div>' +
                '<div class="admin-list" id="chipKategoriWrap">' + (listKatHtml || '<p class="form-hint">Belum ada kategori.</p>') + '</div>' +
                '<form id="formTambahKat" style="display:grid;gap:8px;margin-top:12px">' +
                  '<input id="inKatBaru" class="input" placeholder="Nama kategori baru..." required>' +
                  '<div style="display:flex;gap:8px">' +
                    '<select id="inKatJenis" class="select" style="flex:1"><option value="Pemasukan">Pemasukan</option><option value="Pengeluaran">Pengeluaran</option><option value="Semua">Semua</option></select>' +
                    '<button type="submit" class="btn btn-primary">+ Tambah</button>' +
                  '</div>' +
                '</form>' +
              '</div>' +
            '</div>';
        } else if (st.tab === 'jabatan') {
          var listJabHtml = jabatanList.map(function (jb) {
            return (
              '<div class="admin-row">' +
                '<div style="display:flex;align-items:center;gap:10px;min-width:0">' +
                  '<span class="metric-ico in" style="width:30px;height:30px;flex-shrink:0">' + Ikon.svg('users', '', 14) + '</span>' +
                  '<strong style="font-size:13.5px">' + esc(jb) + '</strong>' +
                '</div>' +
                '<div style="display:flex;gap:4px;flex-shrink:0">' +
                  '<button type="button" class="icon-btn" data-edit-jab="' + esc(jb) + '" title="Ubah jabatan">' + Ikon.svg('edit', '', 15) + '</button>' +
                  (jabatanList.length > 1
                    ? '<button type="button" class="icon-btn danger" data-del-jab="' + esc(jb) + '" title="Hapus jabatan">' + Ikon.svg('trash', '', 15) + '</button>'
                    : '') +
                '</div>' +
              '</div>'
            );
          }).join('');

          konten =
            '<div class="settings-stack">' +
              '<div class="card">' +
                '<div class="card-head"><div><h3>Daftar Jabatan Struktur Takmir</h3><p>Pilihan jabatan ini otomatis tampil sebagai dropdown pada menu <b>Akun Admin</b> dan <b>Kelola Penerima</b>.</p></div></div>' +
                '<div class="admin-list" id="jabListWrap">' + listJabHtml + '</div>' +
                '<form id="formTambahJab" style="display:flex;gap:8px;margin-top:12px">' +
                  '<input id="inJabBaru" class="input" style="flex:1" placeholder="Nama jabatan baru (mis. Koordinator Remaja)..." required>' +
                  '<button type="submit" class="btn btn-primary">+ Tambah</button>' +
                '</form>' +
              '</div>' +
            '</div>';
        } else if (st.tab === 'akun') {
          var listAdmin = pengguna.map(function (u) {
            return (
              '<div class="admin-row">' +
                '<div style="display:flex;align-items:center;gap:10px;min-width:0">' +
                  '<span class="metric-ico in" style="width:32px;height:32px;flex-shrink:0">' + Ikon.svg('mail', '', 15) + '</span>' +
                  '<div style="min-width:0">' +
                    '<div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;word-break:break-all">' + esc(u.email) + '</div>' +
                    '<div class="form-hint">' + esc(u.nama ? (u.nama + ' · ') : '') + esc(u.jabatan || u.peran) + '</div>' +
                  '</div>' +
                '</div>' +
                '<div style="display:flex;gap:4px;flex-shrink:0">' +
                  '<button type="button" class="icon-btn" data-edit-admin="' + esc(u.id) + '" title="Ubah akun">' + Ikon.svg('edit', '', 15) + '</button>' +
                  (pengguna.length > 1
                    ? '<button type="button" class="icon-btn danger" data-del-admin="' + esc(u.id) + '" title="Hapus akun">' + Ikon.svg('trash', '', 15) + '</button>'
                    : '') +
                '</div>' +
              '</div>'
            );
          }).join('');

          konten =
            '<div class="settings-stack">' +
              '<div class="card">' +
                '<div class="card-head"><div><h3>Akun Admin Pengurus</h3><p>Daftar email Google pengurus takmir yang memiliki akses penuh (email lain otomatis berperan Warga).</p></div></div>' +
                '<div class="admin-list" id="adminListWrap">' + listAdmin + '</div>' +
                '<form id="formTambahAdmin" style="display:grid;gap:8px;margin-top:12px">' +
                  '<input id="inAdminEmail" type="email" class="input" placeholder="Masukkan email Google admin..." required>' +
                  '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                    '<input id="inAdminNama" class="input" style="flex:1;min-width:130px" placeholder="Nama pengurus...">' +
                    '<select id="inAdminJab" class="select" style="flex:1;min-width:140px" required>' + opsiJabatanHtml('', 'Pilih Jabatan...') + '</select>' +
                    '<button type="submit" class="btn btn-primary">+ Tambah</button>' +
                  '</div>' +
                  '<input id="inAdminJabKustom" type="text" class="input" placeholder="Ketik nama jabatan kustom (mis. Sekretaris 2)..." hidden>' +
                '</form>' +
              '</div>' +
            '</div>';
        } else if (st.tab === 'keamanan') {
          var cidMeta = rahasia.GOOGLE_CLIENT_ID || {};
          var fonnteMeta = rahasia.FONNTE_TOKEN || {};
          var verifyMeta = rahasia.DOC_VERIFY_BASE_URL || {};

          konten =
            '<div class="settings-stack">' +
              '<form id="formSimpanRahasia" class="card">' +
                '<div class="card-head"><div><h3>' + Ikon.svg('lock', '', 17) + ' Konfigurasi Script Properties (Aman di Server)</h3><p>Rahasia kritis disimpan hanya di Script Properties Google Apps Script dan tidak pernah dikirim mentah ke browser.</p></div></div>' +
                '<div class="form-group">' +
                  '<label for="secClientId">Google OAuth Client ID</label>' +
                  '<input id="secClientId" class="input" placeholder="1234567890-abc.apps.googleusercontent.com" value="' + esc(cidMeta.tampil || '') + '">' +
                  '<span class="form-hint">Dipakai untuk tombol Masuk dengan Google. Kosongkan bila tidak ingin mengubah.</span>' +
                '</div>' +
                '<div class="form-group">' +
                  '<label for="secFonnte">Token API WhatsApp Fonnte <span class="badge ' + (fonnteMeta.ada ? 'badge-in' : 'badge-neutral') + '">' + (fonnteMeta.ada ? ('Tersimpan: ' + esc(fonnteMeta.tampil)) : 'Belum diatur') + '</span></label>' +
                  '<input id="secFonnte" type="password" class="input" placeholder="Biarkan kosong jika tidak diubah (ketik __HAPUS__ untuk menghapus)">' +
                '</div>' +
                '<div class="form-group">' +
                  '<label for="secVerifyUrl">URL Dasar Verifikasi QR Dokumen</label>' +
                  '<input id="secVerifyUrl" class="input" placeholder="https://username.github.io/takmir-al-hidayah" value="' + esc(verifyMeta.tampil || '') + '">' +
                '</div>' +
                '<button type="submit" class="btn btn-primary">' + Ikon.svg('save', '', 16) + ' Simpan ke Script Properties</button>' +
              '</form>' +

              '<form id="formGantiDarurat" class="card">' +
                '<div class="card-head"><div><h3>Akses Darurat Pengurus</h3><p>Nama pengguna: <code>darurat</code>. Disimpan sebagai hash HMAC-SHA256 300x iterasi + salt unik.</p></div></div>' +
                '<div class="form-group">' +
                  '<label for="inSandiDaruratBaru">Kata Sandi Darurat Baru (Min. 10 karakter huruf &amp; angka)</label>' +
                  '<input id="inSandiDaruratBaru" type="password" class="input" minlength="10" placeholder="Masukkan kata sandi darurat baru..." required>' +
                '</div>' +
                '<button type="submit" class="btn btn-outline">Ganti Kata Sandi Darurat</button>' +
              '</form>' +
            '</div>';
        } else if (st.tab === 'migrasi') {
          var hasilMigHtml = '';
          if (st.hasilMigrasi) {
            var hm = st.hasilMigrasi;
            var barisMig = (hm.ringkasan || []).map(function (r) {
              return (
                '<tr>' +
                  '<td><b>' + esc(r.sheet) + '</b></td>' +
                  '<td class="tabular">' + r.ditemukanSumber + '</td>' +
                  '<td class="tabular amount-in">+' + r.inserted + '</td>' +
                  '<td class="tabular" style="color:var(--accent-gold-ink)">' + r.updated + '</td>' +
                  '<td class="tabular">' + r.skipped + '</td>' +
                '</tr>'
              );
            }).join('');
            hasilMigHtml =
              '<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border)">' +
                '<p style="font-weight:600;margin:0 0 10px">' + esc(hm.message) + '</p>' +
                (barisMig
                  ? '<div class="table-wrap"><table class="data-table">' +
                      '<thead><tr><th>Sheet Target</th><th>Baris Sumber</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead>' +
                      '<tbody>' + barisMig + '</tbody></table></div>'
                  : '') +
              '</div>';
          }

          konten =
            '<div class="settings-stack">' +
              '<div class="card">' +
                '<div class="card-head"><div><h3>' + Ikon.svg('database', '', 17) + ' Migrasi &amp; Sinkronisasi Spreadsheet Lama</h3><p>Memindahkan data Warga, Keuangan, Kategori, dan Pengguna dari spreadsheet versi lama secara baca-saja (idempoten, anti data ganda, tanpa menyentuh spreadsheet lama).</p></div></div>' +
                '<div class="form-group">' +
                  '<label for="inSourceSheet">ID atau URL Google Spreadsheet Lama</label>' +
                  '<input id="inSourceSheet" class="input" placeholder="https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOp.../edit" value="' + esc(st.sourceSheetId) + '">' +
                  '<span class="form-hint">Pastikan spreadsheet lama berada pada akun Google yang sama dengan pemilik backend ini.</span>' +
                '</div>' +
                '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
                  '<button type="button" class="btn btn-outline" id="btnMigrasiPindai">1. Pindai Simulasi (Dry-Run)</button>' +
                  '<button type="button" class="btn btn-primary" id="btnMigrasiJalankan">2. Jalankan Sinkronisasi (Delta-Sync)</button>' +
                '</div>' +
                hasilMigHtml +
              '</div>' +
            '</div>';
        }

        ctx.el.innerHTML =
          '<div class="page-header">' +
            '<div>' +
              '<h1>Pengaturan</h1>' +
              '<p>Kelola konfigurasi undangan rapat, informasi profil masjid, kategori transaksi, keamanan, dan migrasi database.</p>' +
            '</div>' +
          '</div>' +
          tabs +
          konten;

        ctx.nanti(function (el) {
          el.querySelectorAll('[data-set-tab]').forEach(function (b) {
            b.onclick = function () { st.tab = b.getAttribute('data-set-tab'); Router.tampilkan({ diam: true }); };
          });

          var inSaldo = el.querySelector('#setSaldoAwal');
          if (inSaldo) {
            inSaldo.oninput = function () {
              var a = inSaldo.value.replace(/[^\d]/g, '');
              inSaldo.value = a ? Number(a).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
            };
          }

          var formInfo = el.querySelector('#formInfoTakmir');
          if (formInfo) {
            formInfo.onsubmit = function (e) {
              e.preventDefault();
              var payload = {
                NAMA_TAKMIR: el.querySelector('#setNamaTakmir').value.trim(),
                NAMA_MASJID: el.querySelector('#setNamaMasjid').value.trim(),
                ALAMAT_MASJID: el.querySelector('#setAlamat').value.trim(),
                SALDO_AWAL: el.querySelector('#setSaldoAwal').value.replace(/[^\d]/g, '') || '0'
              };
              T('pengaturan.simpan', payload, {
                sesudah: [['pengaturan.get', {}], ['auth.boot', {}]]
              }).then(function (res) {
                if (Sesi.boot && Sesi.boot.branding) Object.assign(Sesi.boot.branding, payload);
                Shell.perbaruiBranding();
                UI.toast(res.message || 'Pengaturan berhasil disimpan.');
              }).catch(function (er) { UI.toast(er.message, 'err'); });
            };
          }

          var formKat = el.querySelector('#formTambahKat');
          if (formKat) {
            formKat.onsubmit = function (e) {
              e.preventDefault();
              var nm = el.querySelector('#inKatBaru').value.trim();
              var jns = el.querySelector('#inKatJenis').value;
              if (!nm) return;
              T('kategori.simpan', { nama: nm, jenis: jns }, {
                sesudah: [['pengaturan.get', {}]]
              }).then(function () {
                return API.panggil('auth.boot', {}, { diam: true });
              }).then(function (b) {
                if (b) Sesi.terapkanBoot(b);
                UI.toast('Kategori "' + nm + '" ditambahkan.');
                Router.tampilkan({ redup: true });
              }).catch(function (er) { UI.toast(er.message, 'err'); });
            };
          }

          var chipWrap = el.querySelector('#chipKategoriWrap');
          if (chipWrap) {
            chipWrap.onclick = function (e) {
              var bEdit = e.target.closest('[data-edit-kat]');
              if (bEdit) {
                var idE = bEdit.getAttribute('data-edit-kat');
                var katE = kategori.find(function (x) { return x.id === idE; });
                if (!katE) return;
                UI.modal({
                  judul: 'Ubah Kategori Transaksi',
                  html:
                    '<form id="formEditKatModal">' +
                      '<div class="form-group"><label>Nama Kategori</label><input id="edKatNama" class="input" value="' + esc(katE.nama) + '" required></div>' +
                      '<div class="form-group"><label>Jenis</label><select id="edKatJenis" class="select">' +
                        '<option value="Pemasukan"' + (katE.jenis === 'Pemasukan' ? ' selected' : '') + '>Pemasukan</option>' +
                        '<option value="Pengeluaran"' + (katE.jenis === 'Pengeluaran' ? ' selected' : '') + '>Pengeluaran</option>' +
                        '<option value="Semua"' + (!katE.jenis || katE.jenis === 'Semua' ? ' selected' : '') + '>Semua</option>' +
                      '</select></div>' +
                      '<div class="modal-actions">' +
                        '<button type="button" class="btn btn-outline" data-close-modal>Batal</button>' +
                        '<button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
                      '</div>' +
                    '</form>',
                  onMount: function (mEl, tutup) {
                    mEl.querySelector('#formEditKatModal').onsubmit = function (ev) {
                      ev.preventDefault();
                      T('kategori.simpan', {
                        id: katE.id,
                        nama: mEl.querySelector('#edKatNama').value.trim(),
                        jenis: mEl.querySelector('#edKatJenis').value
                      }, { sesudah: [['pengaturan.get', {}]] })
                        .then(function () { return API.panggil('auth.boot', {}, { diam: true }); })
                        .then(function (bootBaru) {
                          if (bootBaru) Sesi.terapkanBoot(bootBaru);
                          tutup();
                          UI.toast('Kategori berhasil diperbarui.');
                          Router.tampilkan({ redup: true });
                        })
                        .catch(function (er) { UI.toast(er.message, 'err'); });
                    };
                  }
                });
                return;
              }
              var b = e.target.closest('[data-del-kat]');
              if (!b) return;
              var id = b.getAttribute('data-del-kat');
              var katH = kategori.find(function (x) { return x.id === id; });
              UI.konfirmasi({
                judul: 'Hapus Kategori?',
                pesan: 'Kategori "' + (katH ? katH.nama : '') + '" akan dihapus permanen dari daftar kategori.',
                bahaya: true,
                labelYa: 'Hapus Kategori'
              }).then(function (ya) {
                if (!ya) return;
                T('kategori.hapus', { id: id }, { sesudah: [['pengaturan.get', {}]] })
                  .then(function () { return API.panggil('auth.boot', {}, { diam: true }); })
                  .then(function (bootBaru) {
                    if (bootBaru) Sesi.terapkanBoot(bootBaru);
                    UI.toast('Kategori berhasil dihapus.');
                    Router.tampilkan({ redup: true });
                  })
                  .catch(function (er) { UI.toast(er.message, 'err'); });
              });
            };
          }

          var formJab = el.querySelector('#formTambahJab');
          if (formJab) {
            formJab.onsubmit = function (e) {
              e.preventDefault();
              var nmJ = el.querySelector('#inJabBaru').value.trim();
              if (!nmJ) return;
              T('jabatan.simpan', { nama: nmJ }, { sesudah: [['pengaturan.get', {}]] }).then(function (res) {
                if (res && res.jabatan && Sesi.boot) Sesi.boot.jabatan = res.jabatan;
                UI.toast((res && res.message) || 'Jabatan ditambahkan.');
                Router.tampilkan({ redup: true });
              }).catch(function (er) { UI.toast(er.message, 'err'); });
            };
          }

          var jabWrap = el.querySelector('#jabListWrap');
          if (jabWrap) {
            jabWrap.onclick = function (e) {
              var bEditJ = e.target.closest('[data-edit-jab]');
              if (bEditJ) {
                var jbLama = bEditJ.getAttribute('data-edit-jab');
                UI.modal({
                  judul: 'Ubah Nama Jabatan',
                  html:
                    '<form id="formEditJabModal">' +
                      '<div class="form-group"><label>Nama Jabatan</label><input id="edJabNama" class="input" value="' + esc(jbLama) + '" required></div>' +
                      '<div class="modal-actions">' +
                        '<button type="button" class="btn btn-outline" data-close-modal>Batal</button>' +
                        '<button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
                      '</div>' +
                    '</form>',
                  onMount: function (mEl, tutup) {
                    mEl.querySelector('#formEditJabModal').onsubmit = function (ev) {
                      ev.preventDefault();
                      T('jabatan.simpan', {
                        namaLama: jbLama,
                        nama: mEl.querySelector('#edJabNama').value.trim()
                      }, { sesudah: [['pengaturan.get', {}]] }).then(function (res) {
                        if (res && res.jabatan && Sesi.boot) Sesi.boot.jabatan = res.jabatan;
                        tutup();
                        UI.toast((res && res.message) || 'Jabatan diperbarui.');
                        Router.tampilkan({ redup: true });
                      }).catch(function (er) { UI.toast(er.message, 'err'); });
                    };
                  }
                });
                return;
              }
              var bDelJ = e.target.closest('[data-del-jab]');
              if (!bDelJ) return;
              var jbH = bDelJ.getAttribute('data-del-jab');
              UI.konfirmasi({
                judul: 'Hapus Jabatan?',
                pesan: 'Jabatan "' + jbH + '" akan dihapus dari pilihan dropdown.',
                bahaya: true,
                labelYa: 'Hapus Jabatan'
              }).then(function (ya) {
                if (!ya) return;
                T('jabatan.hapus', { nama: jbH }, { sesudah: [['pengaturan.get', {}]] }).then(function (res) {
                  if (res && res.jabatan && Sesi.boot) Sesi.boot.jabatan = res.jabatan;
                  UI.toast((res && res.message) || 'Jabatan dihapus.');
                  Router.tampilkan({ redup: true });
                }).catch(function (er) { UI.toast(er.message, 'err'); });
              });
            };
          }

          var formAdm = el.querySelector('#formTambahAdmin');
          if (formAdm) {
            var selAdmJab = el.querySelector('#inAdminJab');
            var inAdmJabK = el.querySelector('#inAdminJabKustom');
            ikatJabatanKustom(selAdmJab, inAdmJabK);
            formAdm.onsubmit = function (e) {
              e.preventDefault();
              var em = el.querySelector('#inAdminEmail').value.trim();
              var nm = el.querySelector('#inAdminNama').value.trim();
              var jb = ambilNilaiJabatan(selAdmJab, inAdmJabK) || 'Pengurus Takmir';
              if (selAdmJab && selAdmJab.value === '__KUSTOM__' && !inAdmJabK.value.trim()) {
                UI.toast('Tuliskan nama jabatan kustom terlebih dahulu.', 'warn');
                return;
              }
              if (selAdmJab && selAdmJab.value === '__KUSTOM__') {
                simpanJabatanKustomLatar(jb);
              }
              T('pengguna.simpan', { email: em, nama: nm, jabatan: jb, peran: 'Admin' }, {
                sesudah: [['pengaturan.get', {}]]
              }).then(function (res) {
                UI.toast(res.message || 'Email admin ditambahkan.');
                Router.tampilkan({ redup: true });
              }).catch(function (er) { UI.toast(er.message, 'err'); });
            };
          }

          var admWrap = el.querySelector('#adminListWrap');
          if (admWrap) {
            admWrap.onclick = function (e) {
              var bEdit = e.target.closest('[data-edit-admin]');
              if (bEdit) {
                var idE = bEdit.getAttribute('data-edit-admin');
                var usrE = pengguna.find(function (x) { return x.id === idE; });
                if (!usrE) return;
                UI.modal({
                  judul: 'Ubah Akun Admin',
                  html:
                    '<form id="formEditAdmModal">' +
                      '<div class="form-group"><label>Email Google</label><input id="edAdmEmail" type="email" class="input" value="' + esc(usrE.email) + '" required></div>' +
                      '<div class="form-group"><label>Nama Pengurus</label><input id="edAdmNama" class="input" value="' + esc(usrE.nama || '') + '"></div>' +
                      '<div class="form-group">' +
                        '<label>Jabatan</label>' +
                        '<select id="edAdmJab" class="select" required>' + opsiJabatanHtml(usrE.jabatan || '', 'Pilih Jabatan...') + '</select>' +
                        '<input id="edAdmJabKustom" type="text" class="input" style="margin-top:6px" placeholder="Ketik nama jabatan kustom..." hidden>' +
                      '</div>' +
                      '<div class="modal-actions">' +
                        '<button type="button" class="btn btn-outline" data-close-modal>Batal</button>' +
                        '<button type="submit" class="btn btn-primary">Simpan Perubahan</button>' +
                      '</div>' +
                    '</form>',
                  onMount: function (mEl, tutup) {
                    var selEdJab = mEl.querySelector('#edAdmJab');
                    var inEdJabK = mEl.querySelector('#edAdmJabKustom');
                    ikatJabatanKustom(selEdJab, inEdJabK);
                    mEl.querySelector('#formEditAdmModal').onsubmit = function (ev) {
                      ev.preventDefault();
                      var jbEd = ambilNilaiJabatan(selEdJab, inEdJabK);
                      if (selEdJab && selEdJab.value === '__KUSTOM__' && !jbEd) {
                        UI.toast('Tuliskan nama jabatan kustom terlebih dahulu.', 'warn');
                        return;
                      }
                      if (selEdJab && selEdJab.value === '__KUSTOM__') {
                        simpanJabatanKustomLatar(jbEd);
                      }
                      T('pengguna.simpan', {
                        id: usrE.id,
                        email: mEl.querySelector('#edAdmEmail').value.trim(),
                        nama: mEl.querySelector('#edAdmNama').value.trim(),
                        jabatan: jbEd,
                        peran: 'Admin'
                      }, { sesudah: [['pengaturan.get', {}]] }).then(function (res) {
                        tutup();
                        UI.toast(res.message || 'Akun admin diperbarui.');
                        Router.tampilkan({ redup: true });
                      }).catch(function (er) { UI.toast(er.message, 'err'); });
                    };
                  }
                });
                return;
              }
              var b = e.target.closest('[data-del-admin]');
              if (!b) return;
              var id = b.getAttribute('data-del-admin');
              var usrH = pengguna.find(function (x) { return x.id === id; });
              UI.konfirmasi({
                judul: 'Hapus Akun Admin?',
                pesan: 'Akun "' + (usrH ? usrH.email : '') + '" akan dihapus permanen dari daftar pengurus takmir.',
                bahaya: true,
                labelYa: 'Hapus Akun'
              }).then(function (ya) {
                if (!ya) return;
                T('pengguna.hapus', { id: id }, { sesudah: [['pengaturan.get', {}]] }).then(function (res) {
                  UI.toast(res.message);
                  Router.tampilkan({ redup: true });
                }).catch(function (er) { UI.toast(er.message, 'err'); });
              });
            };
          }

          var formRahasia = el.querySelector('#formSimpanRahasia');
          if (formRahasia) {
            formRahasia.onsubmit = function (e) {
              e.preventDefault();
              T('pengaturan.simpanRahasia', {
                items: {
                  GOOGLE_CLIENT_ID: el.querySelector('#secClientId').value.trim(),
                  FONNTE_TOKEN: el.querySelector('#secFonnte').value.trim(),
                  DOC_VERIFY_BASE_URL: el.querySelector('#secVerifyUrl').value.trim()
                }
              }, { sesudah: [['pengaturan.get', {}]] }).then(function (res) {
                UI.toast(res.message || 'Konfigurasi keamanan disimpan.');
                Router.tampilkan({ redup: true });
              }).catch(function (er) { UI.toast(er.message, 'err'); });
            };
          }

          var formDar = el.querySelector('#formGantiDarurat');
          if (formDar) {
            formDar.onsubmit = function (e) {
              e.preventDefault();
              var sb = el.querySelector('#inSandiDaruratBaru').value.trim();
              T('auth.gantiDarurat', { sandiBaru: sb }).then(function (res) {
                el.querySelector('#inSandiDaruratBaru').value = '';
                UI.toast(res.message || 'Kata sandi darurat diperbarui.');
              }).catch(function (er) { UI.toast(er.message, 'err'); });
            };
          }

          var btnPindai = el.querySelector('#btnMigrasiPindai');
          var btnSync = el.querySelector('#btnMigrasiJalankan');
          if (btnPindai && btnSync) {
            btnPindai.onclick = function () {
              st.sourceSheetId = el.querySelector('#inSourceSheet').value.trim();
              if (!st.sourceSheetId) { UI.toast('Masukkan ID atau URL Spreadsheet lama terlebih dahulu.', 'warn'); return; }
              API.panggil('migrasi.pindai', { sourceId: st.sourceSheetId }).then(function (res) {
                st.hasilMigrasi = res;
                UI.toast('Pindai simulasi selesai.');
                Router.tampilkan({ diam: true });
              }).catch(function (er) { UI.toast(er.message, 'err'); });
            };
            btnSync.onclick = function () {
              st.sourceSheetId = el.querySelector('#inSourceSheet').value.trim();
              if (!st.sourceSheetId) { UI.toast('Masukkan ID atau URL Spreadsheet lama terlebih dahulu.', 'warn'); return; }
              UI.konfirmasi({
                judul: 'Jalankan Sinkronisasi Database?',
                pesan: 'Data dari spreadsheet lama akan di-upsert secara aman ke aplikasi ini tanpa mengubah spreadsheet lama.',
                labelYa: 'Jalankan Sinkronisasi'
              }).then(function (ya) {
                if (!ya) return;
                T('migrasi.jalankan', { sourceId: st.sourceSheetId }).then(function (res) {
                  st.hasilMigrasi = res;
                  UI.toast(res.message || 'Sinkronisasi berhasil!');
                  Router.tampilkan({ redup: true });
                }).catch(function (er) { UI.toast(er.message, 'err'); });
              });
            };
          }
        });
      });
    }
  });

  /* ==========================================================================
   * SHELL APLIKASI, LOGIN 1 PANGGILAN, F5 0-MENUNGGU, PREFETCH & PWA
   * ========================================================================== */
  var deferredInstallPrompt = null;

  var Shell = {
    pasangIkonStatis: function () {
      document.getElementById('authLogoBox').innerHTML = Ikon.svg('masjid', '', 28);
      document.getElementById('sideLogo').innerHTML = Ikon.svg('masjid', '', 20);
      document.getElementById('mobLogo').innerHTML = Ikon.svg('masjid', '', 19);
      document.getElementById('icoTopSearch').innerHTML = Ikon.svg('search', '', 15);
      document.getElementById('icoTopRefresh').innerHTML = Ikon.svg('refresh', '', 17);
      document.getElementById('icoTopUser').innerHTML = Ikon.svg('user', '', 16);
      document.getElementById('icoLogoutSide').innerHTML = Ikon.svg('log-out', '', 16);
      document.getElementById('icoSideInstall').innerHTML = Ikon.svg('smartphone', '', 15);
    },
    perbaruiBranding: function () {
      var b = (Sesi.boot && Sesi.boot.branding) || {};
      var nmMasjid = b.NAMA_MASJID || 'Masjid Al-Hidayah Sipring';
      document.getElementById('sideBrandTitle').textContent = nmMasjid;
      var isMobile = window.innerWidth < 1024;
      document.getElementById('topAppTitle').textContent = isMobile ? nmMasjid : ('Sistem Takmir Digital ' + nmMasjid);
      document.getElementById('topAppSub').textContent = 'Sistem Takmir Digital';
      document.getElementById('demoBarShell').hidden = API.isConfigured() && !API.modeDemo;
    },
    gambarMenu: function () {
      var boot = Sesi.boot || {};
      var menu = boot.menu || [];
      var me = Sesi.me || { nama: 'Warga', role: 'Warga' };

      document.getElementById('sideUserName').textContent = me.nama || me.email;
      document.getElementById('sideUserRole').textContent = me.jabatan || me.role;
      document.getElementById('sideAvatar').textContent = String(me.nama || 'T').charAt(0).toUpperCase();
      document.getElementById('topUserLabel').textContent = me.role === 'Admin' ? 'Pengurus' : 'Warga';

      this.perbaruiBranding();

      /* Sidebar Desktop */
      var sideNav = document.getElementById('sideNav');
      sideNav.innerHTML = menu.map(function (m) {
        var bdg = '';
        if (m.id === 'warga' && boot.badge && boot.badge.wargaAktif) {
          bdg = '<span class="side-badge">' + boot.badge.wargaAktif + '</span>';
        }
        return (
          '<a href="#/' + esc(m.id) + '" class="side-link" data-nav-id="' + esc(m.id) + '">' +
            Ikon.svg(m.ikon, '', 18) +
            '<span>' + esc(m.judul) + '</span>' +
            bdg +
          '</a>'
        );
      }).join('');

      /* Bottom Nav Mobile (maks. 5 menu utama agar ergonomis di layar HP 390px) */
      var menuHp = me.role === 'Admin'
        ? [
            { id: 'dashboard', label: 'Dashboard', ikon: 'grid' },
            { id: 'transaksi', label: 'Transaksi', ikon: 'receipt' },
            { id: 'input', label: 'Input', ikon: 'plus-circle' },
            { id: 'undangan', label: 'Undangan', ikon: 'mail' },
            { id: 'pengaturan', label: 'Pengaturan', ikon: 'settings' }
          ]
        : menu.map(function (m) { return { id: m.id, label: m.labelHp || m.judul, ikon: m.ikon }; });

      document.getElementById('bottomNav').innerHTML = menuHp.map(function (m) {
        return (
          '<a href="#/' + esc(m.id) + '" class="bnav-item" data-nav-id="' + esc(m.id) + '">' +
            Ikon.svg(m.ikon, '', 19) +
            '<span>' + esc(m.label) + '</span>' +
          '</a>'
        );
      }).join('');

      this.tandaiMenuAktif(Router.aktifId || 'dashboard');
    },
    tandaiMenuAktif: function (idAktif) {
      document.querySelectorAll('#sideNav [data-nav-id]').forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('data-nav-id') === idAktif);
      });
      var grupUndanganHp = ['undangan', 'warga', 'riwayat', 'dokumen'];
      document.querySelectorAll('#bottomNav [data-nav-id]').forEach(function (a) {
        var navId = a.getAttribute('data-nav-id');
        var on = navId === idAktif || (navId === 'undangan' && grupUndanganHp.indexOf(idAktif) !== -1);
        a.classList.toggle('active', on);
      });
    },
    tampilkanLogin: function (modeDarurat) {
      document.getElementById('appShell').hidden = true;
      document.getElementById('authScreen').hidden = false;
      document.getElementById('authMainPane').hidden = !!modeDarurat;
      document.getElementById('authDaruratPane').hidden = !modeDarurat;

      var belumConfig = !API.isConfigured();
      document.getElementById('demoBannerAuth').hidden = !belumConfig;
      document.getElementById('btnDemoAdmin').hidden = !belumConfig;

      API.hangatkan('login');
      API.panggil('auth.config', {}, { diam: true }).then(function (cfg) {
        if (!cfg) return;
        if (cfg.org) document.getElementById('authSub').textContent = cfg.org;
        document.getElementById('btnMasukWarga').hidden = cfg.aksesPublikWarga === false;
        if (cfg.googleClientId) {
          pasangTombolGoogleOAuth(cfg.googleClientId);
        }
      }).catch(function () {});
    },
    masukDenganAksi: function (namaAksi, payload, modeDemo) {
      Data.hapusSemua();
      var parsed = Router.parseHash();
      var tujuan = (parsed.id && Router.get(parsed.id) && parsed.id !== 'darurat') ? parsed.id : 'dashboard';
      var defTujuan = Router.get(tujuan) || Router.get('dashboard');
      var daftarMuat = [['auth.boot', {}]].concat(defTujuan.muat ? defTujuan.muat(parsed.q) : []);

      API.modeDemo = !!modeDemo;
      return API.panggil(namaAksi, payload, { lengkap: true, sesudah: daftarMuat }).then(function (res) {
        Sesi.simpan(res.data.token, res.data.me, modeDemo);
        var bootRes = res.sesudah && res.sesudah[0];
        if (bootRes && bootRes.ok) {
          Sesi.terapkanBoot(bootRes.data);
          Data.isiDariSesudah(daftarMuat, res.sesudah);
          return bootRes.data;
        }
        return API.panggil('auth.boot', {});
      }).then(function (bootData) {
        if (!Sesi.boot) Sesi.terapkanBoot(bootData);
        Shell.bukaShellSesudahBoot();
        if (location.hash === '#darurat' || location.hash === '#/darurat' || !location.hash) {
          Router.ke('dashboard');
        } else {
          Router.tampilkan();
        }
      });
    },
    bukaShellSesudahBoot: function () {
      document.getElementById('authScreen').hidden = true;
      document.getElementById('appShell').hidden = false;
      this.gambarMenu();

      /* Prefetch idle untuk 4 menu teratas milik peran pengguna */
      var menuPeran = (Sesi.boot && Sesi.boot.menu) || [];
      var daftarIdle = menuPeran.slice(0, 4).reduce(function (acc, m) {
        var d = Router.get(m.id);
        return (d && d.muat) ? acc.concat(d.muat({})) : acc;
      }, []);
      Data.prefetch(daftarIdle, false);
    }
  };

  /* ---------- Google Identity Services (OAuth Resmi bila Client ID tersedia) ---------- */
  var gisLoaded = false;
  function pasangTombolGoogleOAuth(clientId) {
    var mount = document.getElementById('googleBtnMount');
    var fallback = document.getElementById('btnGoogleFallback');
    if (!clientId || !mount) return;

    function renderGis() {
      if (!window.google || !window.google.accounts || !window.google.accounts.id) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: function (resp) {
          if (!resp || !resp.credential) return;
          Shell.masukDenganAksi('auth.google', { credential: resp.credential }, false)
            .then(function () { UI.toast('Selamat datang, ' + (Sesi.me ? Sesi.me.nama : '') + '!'); })
            .catch(function (er) { UI.toast(er.message, 'err'); });
        }
      });
      mount.innerHTML = '';
      var lebarCard = (mount.parentElement && mount.parentElement.clientWidth) || (window.innerWidth - 68);
      var btnW = Math.min(340, Math.max(220, Math.floor(lebarCard)));
      window.google.accounts.id.renderButton(mount, {
        theme: 'outline',
        size: 'large',
        width: btnW,
        text: 'signin_with',
        locale: 'id'
      });
      fallback.hidden = true;
    }

    if (gisLoaded) { renderGis(); return; }
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = function () { gisLoaded = true; renderGis(); };
    document.head.appendChild(s);
  }

  /* ---------- Prefetch Niat (Hover / Touch / Keyboard Focus pada Menu) ---------- */
  var niatTerakhir = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (evName) {
    document.addEventListener(evName, function (e) {
      if (!Sesi.me) return;
      var a = e.target && e.target.closest && e.target.closest('a[href^="#/"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0];
      var def = Router.get(id);
      if (!def || !def.muat) return;
      if (def.roles && def.roles.indexOf(Sesi.me.role) === -1) return;
      if (Date.now() - (niatTerakhir[id] || 0) < 30000) return;
      niatTerakhir[id] = Date.now();
      Data.prefetch(def.muat({}), true);
    }, { passive: true });
  });

  /* ---------- Registrasi PWA Service Worker & Tombol Install ---------- */
  function siapkanPwa() {
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      document.getElementById('btnTopInstall').hidden = false;
      document.getElementById('btnSideInstall').hidden = false;
    });
    var picuInstall = function () {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(function (c) {
        if (c && c.outcome === 'accepted') {
          document.getElementById('btnTopInstall').hidden = true;
          document.getElementById('btnSideInstall').hidden = true;
        }
        deferredInstallPrompt = null;
      });
    };
    document.getElementById('btnTopInstall').onclick = picuInstall;
    document.getElementById('btnSideInstall').onclick = picuInstall;
  }

  /* ---------- Inisialisasi Utama Aplikasi ---------- */
  function initApp() {
    Shell.pasangIkonStatis();
    siapkanPwa();

    Router.onAfterNav = function (id) {
      Shell.tandaiMenuAktif(id);
    };

    Sesi.onBerakhir = function (pesan) {
      if (pesan) UI.toast(pesan, 'warn');
      Shell.tampilkanLogin(false);
    };

    /* Event Tombol Login & Profil */
    document.getElementById('btnToggleDarurat').onclick = function () {
      document.getElementById('authMainPane').hidden = true;
      document.getElementById('authDaruratPane').hidden = false;
      document.getElementById('inDaruratPass').focus();
    };
    document.getElementById('btnKembaliLogin').onclick = function () {
      document.getElementById('authDaruratPane').hidden = true;
      document.getElementById('authMainPane').hidden = false;
    };
    document.getElementById('btnGoogleFallback').onclick = function () {
      if (!API.isConfigured()) {
        Shell.masukDenganAksi('auth.demoAdmin', {}, true)
          .then(function () { UI.toast('Masuk sebagai Pengurus Takmir (Mode Pratinjau).'); });
        return;
      }
      UI.toast('Google Client ID belum diatur. Masuk melalui Akses Darurat Pengurus terlebih dahulu, lalu isi Client ID di Pengaturan → Keamanan.', 'warn');
      document.getElementById('btnToggleDarurat').click();
    };
    document.getElementById('btnMasukWarga').onclick = function () {
      Shell.masukDenganAksi('auth.publik', { nama: 'Warga / Jamaah' }, !API.isConfigured())
        .then(function () { UI.toast('Selamat datang di Portal Transparansi Kas Masjid Al-Hidayah.'); })
        .catch(function (er) { UI.toast(er.message, 'err'); });
    };
    document.getElementById('btnDemoAdmin').onclick = function () {
      Shell.masukDenganAksi('auth.demoAdmin', {}, true)
        .then(function () { UI.toast('Masuk sebagai Admin Pengurus (Mode Pratinjau).'); });
    };
    document.getElementById('btnKeVerifikasiPublik').onclick = function () {
      Shell.masukDenganAksi('auth.publik', { nama: 'Pengunjung Verifikasi' }, !API.isConfigured())
        .then(function () { Router.ke('verifikasi'); });
    };

    document.getElementById('authDaruratPane').onsubmit = function (e) {
      e.preventDefault();
      var u = document.getElementById('inDaruratUser').value.trim();
      var p = document.getElementById('inDaruratPass').value;
      var btn = document.getElementById('btnSubmitDarurat');
      btn.disabled = true;
      Shell.masukDenganAksi('auth.darurat', { username: u, password: p }, !API.isConfigured())
        .then(function () {
          document.getElementById('inDaruratPass').value = '';
          UI.toast('Berhasil masuk sebagai Pengurus Takmir.');
        })
        .catch(function (er) { UI.toast(er.message, 'err'); })
        .finally(function () { btn.disabled = false; });
    };

    document.getElementById('btnTopRefresh').onclick = function () {
      Router.muatUlang(true);
      UI.toast('Menyegarkan data terbaru dari server...');
    };

    var bukaMenuAkun = function () {
      var me = Sesi.me || {};
      var subMenuHp = isAdmin()
        ? '<div style="display:grid;gap:6px;margin:12px 0;padding:10px 0;border-block:1px solid var(--border)">' +
            '<div class="form-hint">Pintasan Menu Pengurus:</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
              '<a href="#/warga" class="btn btn-outline btn-sm" data-close-modal>Kelola Warga</a>' +
              '<a href="#/undangan" class="btn btn-outline btn-sm" data-close-modal>Buat Undangan</a>' +
              '<a href="#/riwayat" class="btn btn-outline btn-sm" data-close-modal>Riwayat Undangan</a>' +
              '<a href="#/dokumen" class="btn btn-outline btn-sm" data-close-modal>Dokumen QR</a>' +
              '<a href="#/verifikasi" class="btn btn-outline btn-sm" data-close-modal>Verifikasi QR</a>' +
            '</div>' +
          '</div>'
        : '';

      UI.modal({
        judul: me.nama || 'Akun Pengguna',
        subjudul: (me.jabatan || me.role) + ' · ' + (me.email || ''),
        html:
          '<div>' +
            '<span class="badge ' + (isAdmin() ? 'badge-in' : 'badge-neutral') + '">Peran Aktif: ' + esc(me.role) + '</span>' +
            (API.lastMs ? '<span class="form-hint" style="margin-left:10px">Respons server terakhir: ' + API.lastMs + ' ms</span>' : '') +
            subMenuHp +
            '<div class="modal-actions">' +
              '<button type="button" class="btn btn-outline" data-close-modal>Tutup</button>' +
              '<button type="button" class="btn btn-danger" id="btnKonfirmKeluar">' + Ikon.svg('log-out', '', 15) + ' Keluar Sesi</button>' +
            '</div>' +
          '</div>',
        onMount: function (mEl, tutup) {
          mEl.querySelector('#btnKonfirmKeluar').onclick = function () {
            API.panggil('auth.logout', {}, { diam: true }).catch(function () {});
            tutup();
            Sesi.hapus();
            Shell.tampilkanLogin(false);
          };
        }
      });
    };
    document.getElementById('btnTopUser').onclick = bukaMenuAkun;
    document.getElementById('btnProfileDesktop').onclick = bukaMenuAkun;

    /* Pencarian Cepat dari Topbar */
    var inGlobalSearch = document.getElementById('globalSearchInput');
    inGlobalSearch.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var kw = inGlobalSearch.value.trim();
        Router.state('transaksi').q = kw;
        Router.ke('transaksi', kw ? { q: kw } : {});
      }
    });

    window.addEventListener('hashchange', function () {
      if (location.hash === '#darurat' || location.hash === '#/darurat') {
        if (!Sesi.me) { Shell.tampilkanLogin(true); return; }
      }
      if (Sesi.me) Router.tampilkan();
    });

    /* Rute khusus: #darurat membuka form akses darurat langsung (sesuai panduan instalasi) */
    var hashAwal = String(location.hash || '');
    if ((hashAwal === '#darurat' || hashAwal === '#/darurat') && !Sesi.muatLokal()) {
      Shell.tampilkanLogin(true);
      return;
    }

    /* Rute khusus: link publik QR #/verifikasi?kode=... dapat dibuka langsung tanpa login */
    if (hashAwal.indexOf('#/verifikasi') === 0 && !Sesi.muatLokal()) {
      Shell.masukDenganAksi('auth.publik', { nama: 'Pengunjung Verifikasi QR' }, !API.isConfigured())
        .catch(function () { Shell.tampilkanLogin(false); });
      return;
    }

    /* [Perbaikan Turbo2] F5 Tanpa Menunggu Server: Gambar dari sessionStorage seketika! */
    var punyaSesi = Sesi.muatLokal();
    var bootLama = punyaSesi ? Sesi.bootTersimpan() : null;

    if (punyaSesi && bootLama) {
      Sesi.terapkanBoot(bootLama);
      Data.pulihkanSesi();
      Shell.bukaShellSesudahBoot();
      Router.tampilkan();

      /* Revalidasi auth.boot diam-diam di latar belakang */
      API.panggil('auth.boot', {}, { diam: true }).then(function (bBaru) {
        if (TMCore.hashData(bBaru) !== TMCore.hashData(bootLama)) {
          Sesi.terapkanBoot(bBaru);
          Shell.gambarMenu();
        }
      }).catch(function (er) {
        if (er && er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message);
      });
    } else if (punyaSesi) {
      API.panggil('auth.boot', {}).then(function (b) {
        Sesi.terapkanBoot(b);
        Shell.bukaShellSesudahBoot();
        Router.tampilkan();
      }).catch(function () {
        Sesi.hapus();
        Shell.tampilkanLogin(false);
      });
    } else {
      Shell.tampilkanLogin(hashAwal === '#darurat' || hashAwal === '#/darurat');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
