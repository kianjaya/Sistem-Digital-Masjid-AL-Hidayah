/* ============================================================================
 * js/demo.js — Adaptor Mode Pratinjau / Demo Lokal (Memori + sessionStorage)
 * Aktif otomatis bila GAS_URL di js/config.js belum diisi, sehingga aplikasi
 * langsung dapat dicoba penuh 100% sebelum dihubungkan ke Google Apps Script.
 * ============================================================================ */
(function (global) {
  'use strict';

  var DEMO_KEY = 'tm_demo_db_v1';
  var ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  var BLN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  function buatSeedDemo() {
    var skrg = new Date();
    var thn = skrg.getFullYear();
    var bln = skrg.getMonth() + 1;
    var pad = function (n) { return ('0' + n).slice(-2); };
    var tgl = function (m, d) { return thn + '-' + pad(m) + '-' + pad(Math.min(28, d)); };

    var keuangan = [];
    var no = 1;
    for (var m = 1; m < bln; m++) {
      keuangan.push(
        { id: 'TRX-D' + pad(no++), tanggal: tgl(m, 6), jenis: 'Pemasukan', kategori: 'Infaq Jumat', nominal: 4100000 + (m % 4) * 450000, keterangan: 'Infaq Kotak Jumat Bulan ' + BLN_PENDEK[m - 1], linkBukti: '', dicatatOleh: 'Bpk. Slamet Riyadi', waktuInput: tgl(m, 6) + ' 13:20:00' },
        { id: 'TRX-D' + pad(no++), tanggal: tgl(m, 19), jenis: 'Pengeluaran', kategori: 'Operasional & Listrik', nominal: 1650000 + (m % 3) * 280000, keterangan: 'Token Listrik PLN, Air & Operasional ' + BLN_PENDEK[m - 1], linkBukti: '', dicatatOleh: 'Bpk. Slamet Riyadi', waktuInput: tgl(m, 19) + ' 09:00:00' }
      );
    }
    var bulanIniData = [
      { d: 3, j: 'Pemasukan', k: 'Infaq Jumat', n: 2150000, ket: 'Infaq Kotak Jumat Pekan I' },
      { d: 6, j: 'Pengeluaran', k: 'Kebersihan', n: 320000, ket: 'Pembelian Cairan Pembersih & Pewangi Karpet' },
      { d: 10, j: 'Pemasukan', k: 'Donasi Rutin', n: 1500000, ket: 'Donasi Warga RT 02 (Bpk. H. Ahmad)' },
      { d: 12, j: 'Pengeluaran', k: 'Honorarium & Dakwah', n: 600000, ket: 'Honorarium Khotib & Imam Sholat Jumat' },
      { d: 14, j: 'Pemasukan', k: 'Infaq & Shodaqoh', n: 2400000, ket: 'Infaq Kotak Amal Mingguan & Shodaqoh Subuh' },
      { d: 15, j: 'Pengeluaran', k: 'Pemeliharaan', n: 880000, ket: 'Servis AC Ruang Utama & Sound System' },
      { d: 16, j: 'Pengeluaran', k: 'Operasional & Listrik', n: 920000, ket: 'Pembayaran Listrik & PDAM Masjid' },
      { d: 17, j: 'Pemasukan', k: 'Donasi Pembangunan', n: 1200000, ket: 'Donasi Hamba Allah Peremajaan Tempat Wudhu' },
      { d: 17, j: 'Pengeluaran', k: 'Sosial & Santunan', n: 400000, ket: 'Santunan Jamaah & Konsumsi Pengajian Rutin' }
    ];
    bulanIniData.forEach(function (x) {
      keuangan.push({
        id: 'TRX-D' + pad(no++),
        tanggal: tgl(bln, x.d),
        jenis: x.j,
        kategori: x.k,
        nominal: x.n,
        keterangan: x.ket,
        linkBukti: '',
        dicatatOleh: 'Bpk. Slamet Riyadi',
        waktuInput: tgl(bln, x.d) + ' 14:10:00'
      });
    });

    return {
      pengaturan: {
        NAMA_TAKMIR: 'H. Ahmad Fauzi',
        NAMA_MASJID: 'Masjid Al-Hidayah Sipring',
        ALAMAT_MASJID: 'Dukuh Sipring, Desa/Kelurahan Setempat',
        JUDUL_ACARA: 'Rapat Koordinasi Persiapan Ramadhan',
        HARI_TANGGAL_ACARA: 'Sabtu, 25 Oktober 2026',
        JAM_ACARA: '19.30 WIB',
        TEMPAT_ACARA: 'Serambi Masjid Al-Hidayah Sipring',
        SALDO_AWAL: '15000000',
        AKSES_PUBLIK_WARGA: 'YA'
      },
      kategori: [
        { id: 'KAT-1', nama: 'Infaq Jumat', jenis: 'Pemasukan', ikon: 'heart-handshake', urutan: 1, aktif: 'YA' },
        { id: 'KAT-2', nama: 'Donasi Rutin', jenis: 'Pemasukan', ikon: 'banknote', urutan: 2, aktif: 'YA' },
        { id: 'KAT-3', nama: 'Infaq & Shodaqoh', jenis: 'Pemasukan', ikon: 'coins', urutan: 3, aktif: 'YA' },
        { id: 'KAT-4', nama: 'Donasi Pembangunan', jenis: 'Pemasukan', ikon: 'building', urutan: 4, aktif: 'YA' },
        { id: 'KAT-5', nama: 'Operasional & Listrik', jenis: 'Pengeluaran', ikon: 'zap', urutan: 5, aktif: 'YA' },
        { id: 'KAT-6', nama: 'Pemeliharaan', jenis: 'Pengeluaran', ikon: 'wrench', urutan: 6, aktif: 'YA' },
        { id: 'KAT-7', nama: 'Honorarium & Dakwah', jenis: 'Pengeluaran', ikon: 'book-open', urutan: 7, aktif: 'YA' },
        { id: 'KAT-8', nama: 'Kebersihan', jenis: 'Pengeluaran', ikon: 'sparkles', urutan: 8, aktif: 'YA' },
        { id: 'KAT-9', nama: 'Sosial & Santunan', jenis: 'Pengeluaran', ikon: 'users', urutan: 9, aktif: 'YA' }
      ],
      jabatan: ['Ketua Takmir', 'Wakil Ketua', 'Sekretaris', 'Bendahara', 'Seksi Ibadah', 'Seksi Pembangunan', 'Seksi Sosial', 'Penasihat'],
      pengguna: [
        { id: 'USR-1', email: 'takmir.alhidayah@gmail.com', nama: 'H. Ahmad Fauzi', peran: 'Admin', jabatan: 'Ketua Takmir', aktif: true },
        { id: 'USR-2', email: 'bendahara.sipring@gmail.com', nama: 'Bpk. Slamet Riyadi', peran: 'Admin', jabatan: 'Bendahara', aktif: true }
      ],
      warga: [
        { id: 'WRG-1', nama: 'H. Ahmad Fauzi', rt: '1', jabatan: 'Ketua Takmir', hp: '081234567890', aktif: true, dibuat: tgl(1, 1) },
        { id: 'WRG-2', nama: 'Ust. Budi Santoso', rt: '1', jabatan: 'Seksi Ibadah', hp: '081398765432', aktif: true, dibuat: tgl(1, 1) },
        { id: 'WRG-3', nama: 'Bpk. Slamet Riyadi', rt: '2', jabatan: 'Bendahara', hp: '085611223344', aktif: true, dibuat: tgl(1, 1) },
        { id: 'WRG-4', nama: 'Sdr. Rizky Pratama', rt: '2', jabatan: 'Sekretaris', hp: '087844556677', aktif: true, dibuat: tgl(1, 1) },
        { id: 'WRG-5', nama: 'Bpk. Hendro Wijaya', rt: '1', jabatan: 'Seksi Pembangunan', hp: '081122334455', aktif: true, dibuat: tgl(1, 1) },
        { id: 'WRG-6', nama: 'Drs. M. Yusuf', rt: '2', jabatan: 'Penasihat', hp: '081944556677', aktif: true, dibuat: tgl(1, 1) },
        { id: 'WRG-7', nama: 'Bpk. Agus Salim', rt: '1', jabatan: '', hp: '085299001122', aktif: true, dibuat: tgl(1, 1) },
        { id: 'WRG-8', nama: 'Bpk. H. Ridwan', rt: '1', jabatan: '', hp: '081288990011', aktif: true, dibuat: tgl(1, 1) },
        { id: 'WRG-9', nama: 'Bpk. Joko Susilo', rt: '2', jabatan: '', hp: '085733445566', aktif: true, dibuat: tgl(1, 1) },
        { id: 'WRG-10', nama: 'Bpk. Sutrisno', rt: '2', jabatan: '', hp: '082155667788', aktif: false, dibuat: tgl(1, 1) }
      ],
      keuangan: keuangan,
      undangan: [
        {
          id: 'UND-1',
          tanggalDibuat: tgl(bln, 10),
          judulAcara: 'Rapat Koordinasi Persiapan Ramadhan',
          hariTanggal: 'Sabtu, 25 Oktober 2026',
          jam: '19.30 WIB',
          tempat: 'Serambi Masjid Al-Hidayah Sipring',
          kategoriPenerima: 'Semua Warga',
          jumlahPenerima: 9,
          daftarPenerima: [
            { nama: 'H. Ahmad Fauzi', rt: '1', jabatan: 'Ketua Takmir' },
            { nama: 'Ust. Budi Santoso', rt: '1', jabatan: 'Seksi Ibadah' },
            { nama: 'Bpk. Slamet Riyadi', rt: '2', jabatan: 'Bendahara' },
            { nama: 'Sdr. Rizky Pratama', rt: '2', jabatan: 'Sekretaris' },
            { nama: 'Bpk. Hendro Wijaya', rt: '1', jabatan: 'Seksi Pembangunan' },
            { nama: 'Drs. M. Yusuf', rt: '2', jabatan: 'Penasihat' },
            { nama: 'Bpk. Agus Salim', rt: '1', jabatan: '' },
            { nama: 'Bpk. H. Ridwan', rt: '1', jabatan: '' },
            { nama: 'Bpk. Joko Susilo', rt: '2', jabatan: '' }
          ],
          linkPdf: ''
        },
        {
          id: 'UND-2',
          tanggalDibuat: tgl(Math.max(1, bln - 1), 15),
          judulAcara: 'Rapat Evaluasi Laporan Kas Bulanan',
          hariTanggal: 'Sabtu, 15 September 2026',
          jam: '19.30 WIB',
          tempat: 'Serambi Masjid Al-Hidayah Sipring',
          kategoriPenerima: 'Struktur Takmir',
          jumlahPenerima: 6,
          daftarPenerima: [
            { nama: 'H. Ahmad Fauzi', rt: '1', jabatan: 'Ketua Takmir' },
            { nama: 'Ust. Budi Santoso', rt: '1', jabatan: 'Seksi Ibadah' },
            { nama: 'Bpk. Slamet Riyadi', rt: '2', jabatan: 'Bendahara' },
            { nama: 'Sdr. Rizky Pratama', rt: '2', jabatan: 'Sekretaris' },
            { nama: 'Bpk. Hendro Wijaya', rt: '1', jabatan: 'Seksi Pembangunan' },
            { nama: 'Drs. M. Yusuf', rt: '2', jabatan: 'Penasihat' }
          ],
          linkPdf: ''
        }
      ],
      templates: [
        {
          id: 'TPL-1',
          kode: 'SRT-TM',
          nama: 'Surat Tugas & Keterangan Resmi Takmir',
          modul: 'Kesekretariatan',
          engine: 'docs',
          fileId: 'LOCAL-DEMO-DOCS',
          versi: 1,
          diperbarui: tgl(bln, 1),
          bidang: [
            { kunci: 'PERIHAL', label: 'Perihal', tipe: 'text', bawaan: 'Penugasan Panitia Kegiatan Masjid', wajib: true },
            { kunci: 'TUJUAN', label: 'Tujuan', tipe: 'text', bawaan: 'Jamaah & Pengurus Masjid Al-Hidayah', wajib: true },
            { kunci: 'ISI', label: 'Isi', tipe: 'textarea', bawaan: 'Menugaskan pengurus terlampir untuk melaksanakan koordinasi kegiatan ibadah dan sosial di Masjid Al-Hidayah Sipring.', wajib: true }
          ],
          slotTtd: [{ slot: 1, label: 'Penanda Tangan 1' }]
        }
      ],
      pejabat: [
        { id: 'PJB-1', nama: 'H. Ahmad Fauzi', gelar: '', nip: '-', jabatan: 'Ketua Takmir Masjid Al-Hidayah', email: 'takmir.alhidayah@gmail.com', punyaPin: true, pinDemo: '123456' }
      ],
      dokumen: [
        {
          id: 'DOK-DEMO1',
          templateId: 'TPL-1',
          nomor: '001/SRT-TM/TM-AH/' + ROMAWI[bln - 1] + '/' + thn,
          perihal: 'Berita Acara Pengesahan Saldo Kas Bulanan',
          status: 'TERBIT',
          dataIsian: { PERIHAL: 'Berita Acara Pengesahan Saldo Kas Bulanan', TUJUAN: 'Seluruh Jamaah Masjid Al-Hidayah Sipring', ISI: 'Laporan kas bulanan telah diperiksa bersama oleh Ketua Takmir dan Bendahara serta dinyatakan sesuai.' },
          penandatangan: [{ slot: 1, pejabatId: 'PJB-1', nama: 'H. Ahmad Fauzi', jabatan: 'Ketua Takmir Masjid Al-Hidayah', status: 'DISETUJUI', waktu: tgl(bln, 12) + ' 20:00:00' }],
          kodeVerifikasi: 'ALHIDAYAH2026QR99VALID',
          hashPdf: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
          berkas: {},
          dibuat: tgl(bln, 12) + ' 19:45:00',
          terbit: tgl(bln, 12) + ' 20:00:00',
          oleh: 'takmir.alhidayah@gmail.com'
        }
      ]
    };
  }

  function loadDb() {
    try {
      var raw = sessionStorage.getItem(DEMO_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    var d = buatSeedDemo();
    saveDb(d);
    return d;
  }

  function saveDb(d) {
    try { sessionStorage.setItem(DEMO_KEY, JSON.stringify(d)); } catch (e) {}
  }

  function roleDariToken(tok) {
    return String(tok || '').indexOf('ADMIN') !== -1 ? 'Admin' : 'Warga';
  }

  function menuPeran(role) {
    var m = [
      { id: 'dashboard', judul: 'Dashboard Keuangan', labelHp: 'Dashboard', ikon: 'grid' },
      { id: 'transaksi', judul: 'Rincian Transaksi', labelHp: 'Transaksi', ikon: 'receipt' }
    ];
    if (role === 'Admin') {
      m.push(
        { id: 'input', judul: 'Input Transaksi', labelHp: 'Input', ikon: 'plus-circle' },
        { id: 'warga', judul: 'Kelola Penerima', labelHp: 'Warga', ikon: 'users' },
        { id: 'undangan', judul: 'Buat Undangan', labelHp: 'Undangan', ikon: 'mail' },
        { id: 'riwayat', judul: 'Riwayat Undangan', labelHp: 'Riwayat', ikon: 'history' },
        { id: 'dokumen', judul: 'Dokumen Resmi (QR)', labelHp: 'Dokumen', ikon: 'file-check' },
        { id: 'pengaturan', judul: 'Pengaturan', labelHp: 'Pengaturan', ikon: 'settings' }
      );
    } else {
      m.push({ id: 'verifikasi', judul: 'Verifikasi Dokumen QR', labelHp: 'Verifikasi', ikon: 'shield-check' });
    }
    return m;
  }

  function jalankanSatu(action, token, p) {
    var db = loadDb();
    var role = roleDariToken(token);
    p = p || {};

    if (action === 'auth.config') {
      return { ok: true, data: { appName: 'Sistem Takmir Digital Masjid Al-Hidayah', org: db.pengaturan.NAMA_MASJID, version: '1.0.0', configured: false, demoMode: true, googleClientId: '', aksesPublikWarga: true, branding: db.pengaturan } };
    }
    if (action === 'auth.publik') {
      return { ok: true, data: { token: 'DEMO_WARGA_TOKEN', me: { email: 'warga@demo.lokal', role: 'Warga', nama: p.nama || 'Warga / Jamaah (Pratinjau)', jabatan: 'Jamaah Masjid' } } };
    }
    if (action === 'auth.darurat' || action === 'auth.demoAdmin') {
      return { ok: true, data: { token: 'DEMO_ADMIN_TOKEN', me: { email: 'takmir.alhidayah@gmail.com', role: 'Admin', nama: db.pengaturan.NAMA_TAKMIR || 'H. Ahmad Fauzi', jabatan: 'Ketua Takmir (Mode Pratinjau)', darurat: true } } };
    }
    if (action === 'auth.boot') {
      var me = role === 'Admin'
        ? { email: 'takmir.alhidayah@gmail.com', role: 'Admin', nama: db.pengaturan.NAMA_TAKMIR, jabatan: 'Ketua Takmir (Pratinjau)' }
        : { email: 'warga@demo.lokal', role: 'Warga', nama: 'Warga / Jamaah', jabatan: 'Jamaah Masjid' };
      return {
        ok: true,
        data: {
          me: me,
          menu: menuPeran(role),
          branding: db.pengaturan,
          kategori: db.kategori,
          jabatan: db.jabatan || ['Ketua Takmir', 'Wakil Ketua', 'Sekretaris', 'Bendahara'],
          googleClientId: '',
          demoMode: true,
          badge: {
            wargaAktif: db.warga.filter(function (w) { return w.aktif; }).length,
            totalUndangan: db.undangan.length,
            dokMenunggu: db.dokumen.filter(function (d) { return d.status === 'MENUNGGU_TTD'; }).length
          }
        }
      };
    }
    if (action === 'keuangan.dashboard') {
      var skrg = new Date();
      var tahun = Number(p.tahun) || skrg.getFullYear();
      var bulan = Number(p.bulan) || (skrg.getMonth() + 1);
      var batas = tahun + '-' + ('0' + bulan).slice(-2) + '-01';
      var saldoAwal = Number(db.pengaturan.SALDO_AWAL || 0);
      var masuk = 0, keluar = 0;
      var g12 = BLN_PENDEK.map(function (lb, i) { return { bulan: i + 1, label: lb, pemasukan: 0, pengeluaran: 0 }; });
      var kKeluar = {}, kMasuk = {}, listBulan = [];

      db.keuangan.forEach(function (r) {
        var y = +r.tanggal.slice(0, 4), m = +r.tanggal.slice(5, 7);
        var nom = Number(r.nominal) || 0;
        var isM = r.jenis === 'Pemasukan';
        if (r.tanggal < batas) saldoAwal += isM ? nom : -nom;
        if (y === tahun) {
          if (isM) g12[m - 1].pemasukan += nom;
          else g12[m - 1].pengeluaran += nom;
        }
        if (y === tahun && m === bulan) {
          if (isM) { masuk += nom; kMasuk[r.kategori] = (kMasuk[r.kategori] || 0) + nom; }
          else { keluar += nom; kKeluar[r.kategori] = (kKeluar[r.kategori] || 0) + nom; }
          listBulan.push(r);
        }
      });
      listBulan.sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
      var komposisi = function (obj, tot) {
        return Object.keys(obj).map(function (k) {
          return { kategori: k, nominal: obj[k], persen: tot ? Math.round((obj[k] / tot) * 100) : 0 };
        }).sort(function (a, b) { return b.nominal - a.nominal; });
      };
      return {
        ok: true,
        data: {
          bulan: bulan,
          tahun: tahun,
          daftarTahun: [tahun, tahun - 1],
          ringkasan: { saldoAwalBulan: saldoAwal, totalPemasukan: masuk, totalPengeluaran: keluar, saldoAkhir: saldoAwal + masuk - keluar, selisihBulan: masuk - keluar },
          grafik12Bulan: g12,
          komposisiPengeluaran: komposisi(kKeluar, keluar),
          komposisiPemasukan: komposisi(kMasuk, masuk),
          transaksiTerbaru: listBulan.slice(0, 5),
          transaksiBulan: listBulan,
          jumlahTransaksiBulan: listBulan.length
        }
      };
    }
    if (action === 'keuangan.list') {
      var blnL = Number(p.bulan) || 0, thnL = Number(p.tahun) || 0;
      var batasL = (thnL && blnL) ? (thnL + '-' + ('0' + blnL).slice(-2) + '-01') : (thnL ? (thnL + '-01-01') : '');
      var sAwal = Number(db.pengaturan.SALDO_AWAL || 0);
      var tM = 0, tK = 0;
      var items = db.keuangan.filter(function (r) {
        var y = +r.tanggal.slice(0, 4), m = +r.tanggal.slice(5, 7);
        if (batasL && r.tanggal < batasL) sAwal += r.jenis === 'Pemasukan' ? r.nominal : -r.nominal;
        if (thnL && y !== thnL) return false;
        if (blnL && m !== blnL) return false;
        return true;
      }).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
      items.forEach(function (it) { if (it.jenis === 'Pemasukan') tM += it.nominal; else tK += it.nominal; });
      return { ok: true, data: { bulan: blnL, tahun: thnL, saldoAwalPeriode: sAwal, totalPemasukan: tM, totalPengeluaran: tK, saldoAkhirPeriode: sAwal + tM - tK, items: items } };
    }
    if (action === 'keuangan.unggahBukti') {
      return { ok: true, data: { fileId: 'DEMO-IMG', url: 'data:' + (p.mimeType || 'image/jpeg') + ';base64,' + p.base64 } };
    }
    if (action === 'keuangan.simpan') {
      if (role !== 'Admin') return { ok: false, error: { code: 'FORBIDDEN', message: 'Khusus Admin.' } };
      var nomS = Number(String(p.nominal || '').replace(/[^\d]/g, ''));
      if (!p.tanggal || !p.kategori || nomS <= 0) return { ok: false, error: { code: 'VALIDATION', message: 'Lengkapi tanggal, kategori, dan nominal positif.' } };
      if (p.id) {
        var idxU = db.keuangan.findIndex(function (x) { return x.id === p.id; });
        if (idxU > -1) Object.assign(db.keuangan[idxU], { tanggal: p.tanggal, jenis: p.jenis, kategori: p.kategori, nominal: nomS, keterangan: p.keterangan || '', linkBukti: p.hapusBukti ? '' : (p.linkBukti || db.keuangan[idxU].linkBukti) });
      } else {
        db.keuangan.unshift({ id: 'TRX-' + Date.now().toString(36).toUpperCase(), tanggal: p.tanggal, jenis: p.jenis, kategori: p.kategori, nominal: nomS, keterangan: p.keterangan || '', linkBukti: p.linkBukti || '', dicatatOleh: db.pengaturan.NAMA_TAKMIR, waktuInput: p.tanggal + ' 12:00:00' });
      }
      saveDb(db);
      return { ok: true, data: { message: 'Transaksi berhasil disimpan (Mode Pratinjau).' } };
    }
    if (action === 'keuangan.hapus') {
      db.keuangan = db.keuangan.filter(function (x) { return x.id !== p.id; });
      saveDb(db);
      return { ok: true, data: { deleted: true, message: 'Transaksi dihapus.' } };
    }
    if (action === 'warga.list') {
      var wl = db.warga.slice();
      return { ok: true, data: { totalWarga: wl.length, totalAktif: wl.filter(function (w) { return w.aktif; }).length, totalStruktur: wl.filter(function (w) { return w.aktif && !!w.jabatan; }).length, items: wl } };
    }
    if (action === 'warga.simpan') {
      var rtW = String(p.rt || '1').replace(/[^\d]/g, '') || '1';
      var nmW = String(p.nama || '').trim();
      var dup = db.warga.find(function (w) { return w.id !== p.id && w.rt === rtW && w.nama.toLowerCase() === nmW.toLowerCase(); });
      if (dup) return { ok: false, error: { code: 'DUPLICATE', message: 'Nama "' + nmW + '" sudah terdaftar di RT ' + rtW + '.' } };
      var jabW = (p.jabatan === '-' || !p.jabatan) ? '' : p.jabatan;
      if (p.id) {
        var iw = db.warga.findIndex(function (w) { return w.id === p.id; });
        if (iw > -1) Object.assign(db.warga[iw], { nama: nmW, rt: rtW, jabatan: jabW, hp: p.hp || '', aktif: p.aktif !== false });
      } else {
        db.warga.push({ id: 'WRG-' + Date.now().toString(36).toUpperCase(), nama: nmW, rt: rtW, jabatan: jabW, hp: p.hp || '', aktif: p.aktif !== false, dibuat: global.UI.hariIniYmd() });
      }
      saveDb(db);
      return { ok: true, data: { message: 'Data warga disimpan.' } };
    }
    if (action === 'warga.hapus') {
      if (p.permanen !== false) db.warga = db.warga.filter(function (w) { return w.id !== p.id; });
      else {
        var fw = db.warga.find(function (w) { return w.id === p.id; });
        if (fw) fw.aktif = !fw.aktif;
      }
      saveDb(db);
      return { ok: true, data: { message: p.permanen !== false ? 'Warga dihapus permanen.' : 'Status warga diperbarui.' } };
    }
    if (action === 'undangan.list') {
      var totP = db.undangan.reduce(function (s, u) { return s + (Number(u.jumlahPenerima) || 0); }, 0);
      return { ok: true, data: { statistik: { totalArsip: db.undangan.length, undanganBulanIni: db.undangan.length, totalPenerimaTerjangkau: totP }, items: db.undangan } };
    }
    if (action === 'undangan.detail') {
      var ud = db.undangan.find(function (u) { return u.id === p.id; });
      return ud ? { ok: true, data: ud } : { ok: false, error: { code: 'NOT_FOUND', message: 'Arsip tidak ditemukan.' } };
    }
    if (action === 'undangan.unggahPdf') {
      return { ok: true, data: { fileId: '', url: '' } };
    }
    if (action === 'undangan.buat') {
      var idUnd = 'UND-' + Date.now().toString(36).toUpperCase();
      db.undangan.unshift({
        id: idUnd,
        tanggalDibuat: global.UI.hariIniYmd(),
        judulAcara: p.judulAcara,
        hariTanggal: p.hariTanggal,
        jam: p.jam,
        tempat: p.tempat,
        kategoriPenerima: p.kategoriPenerima,
        jumlahPenerima: (p.daftarPenerima || []).length,
        daftarPenerima: p.daftarPenerima || [],
        linkPdf: ''
      });
      db.pengaturan.JUDUL_ACARA = p.judulAcara;
      db.pengaturan.HARI_TANGGAL_ACARA = p.hariTanggal;
      db.pengaturan.JAM_ACARA = p.jam;
      db.pengaturan.TEMPAT_ACARA = p.tempat;
      saveDb(db);
      return { ok: true, data: { id: idUnd, message: 'Undangan tercatat di riwayat arsip.' } };
    }
    if (action === 'pengaturan.get') {
      return {
        ok: true,
        data: {
          pengaturan: db.pengaturan,
          kategori: db.kategori,
          jabatan: db.jabatan || ['Ketua Takmir', 'Wakil Ketua', 'Sekretaris', 'Bendahara'],
          pengguna: db.pengguna,
          rahasia: {
            GOOGLE_CLIENT_ID: { label: 'Google OAuth Client ID', kelas: 'B', ada: false, tampil: '' },
            FONNTE_TOKEN: { label: 'Token API WhatsApp Fonnte', kelas: 'A', ada: false, tampil: '' },
            DOC_VERIFY_BASE_URL: { label: 'URL Dasar Verifikasi QR Dokumen', kelas: 'B', ada: false, tampil: '' }
          },
          resource: { spreadsheetId: '(Mode Pratinjau Lokal)' }
        }
      };
    }
    if (action === 'pengaturan.simpan') {
      Object.keys(p).forEach(function (k) {
        if (db.pengaturan[k] !== undefined) db.pengaturan[k] = String(p[k]);
      });
      saveDb(db);
      return { ok: true, data: { message: 'Pengaturan disimpan.' } };
    }
    if (action === 'kategori.simpan') {
      if (p.id) {
        var ik = db.kategori.findIndex(function (k) { return k.id === p.id; });
        if (ik > -1) { db.kategori[ik].nama = p.nama; db.kategori[ik].jenis = p.jenis || 'Semua'; }
      } else {
        db.kategori.push({ id: 'KAT-' + Date.now().toString(36), nama: p.nama, jenis: p.jenis || 'Semua', ikon: 'tag', urutan: db.kategori.length + 1, aktif: 'YA' });
      }
      saveDb(db);
      return { ok: true, data: { message: p.id ? 'Kategori diperbarui.' : 'Kategori ditambahkan.' } };
    }
    if (action === 'kategori.hapus') {
      db.kategori = db.kategori.filter(function (k) { return k.id !== p.id; });
      saveDb(db);
      return { ok: true, data: { message: 'Kategori dihapus.' } };
    }
    if (action === 'pengguna.simpan') {
      if (p.id) {
        var iu = db.pengguna.findIndex(function (u) { return u.id === p.id; });
        if (iu > -1) {
          db.pengguna[iu].email = p.email;
          db.pengguna[iu].nama = p.nama || db.pengguna[iu].nama;
          db.pengguna[iu].jabatan = p.jabatan || 'Pengurus Takmir';
        }
      } else {
        db.pengguna.push({ id: 'USR-' + Date.now().toString(36), email: p.email, nama: p.nama || p.email.split('@')[0], peran: 'Admin', jabatan: p.jabatan || 'Pengurus Takmir', aktif: true });
      }
      saveDb(db);
      return { ok: true, data: { message: p.id ? 'Akun admin diperbarui.' : 'Akun admin ditambahkan.' } };
    }
    if (action === 'pengguna.hapus') {
      if (db.pengguna.length <= 1) return { ok: false, error: { code: 'VALIDATION', message: 'Minimal harus ada 1 akun Admin.' } };
      db.pengguna = db.pengguna.filter(function (u) { return u.id !== p.id; });
      saveDb(db);
      return { ok: true, data: { message: 'Akun admin dihapus.' } };
    }
    if (action === 'jabatan.simpan') {
      db.jabatan = db.jabatan || ['Ketua Takmir', 'Wakil Ketua', 'Sekretaris', 'Bendahara'];
      if (p.namaLama) {
        var ij = db.jabatan.findIndex(function (x) { return x.toLowerCase() === String(p.namaLama).toLowerCase(); });
        if (ij > -1) db.jabatan[ij] = p.nama;
      } else if (!db.jabatan.some(function (x) { return x.toLowerCase() === String(p.nama).toLowerCase(); })) {
        db.jabatan.push(p.nama);
      }
      saveDb(db);
      return { ok: true, data: { jabatan: db.jabatan, message: p.namaLama ? 'Jabatan diperbarui.' : 'Jabatan ditambahkan.' } };
    }
    if (action === 'jabatan.hapus') {
      db.jabatan = (db.jabatan || []).filter(function (x) { return x.toLowerCase() !== String(p.nama).toLowerCase(); });
      saveDb(db);
      return { ok: true, data: { jabatan: db.jabatan, message: 'Jabatan dihapus.' } };
    }
    if (action === 'doc.init') {
      return { ok: true, data: { templates: db.templates, pejabat: db.pejabat, dokumen: db.dokumen, verifyBaseUrl: location.origin + location.pathname } };
    }
    if (action === 'doc.dokumenSimpan') {
      var tpl = db.templates.find(function (t) { return t.id === p.templateId; }) || db.templates[0];
      var pjb = db.pejabat[0];
      var idDok = 'DOK-' + Date.now().toString(36).toUpperCase();
      db.dokumen.unshift({
        id: idDok,
        templateId: tpl.id,
        nomor: '(Belum Terbit)',
        perihal: (p.dataIsian && p.dataIsian.PERIHAL) || tpl.nama,
        status: p.ajukan ? 'MENUNGGU_TTD' : 'DRAF',
        dataIsian: p.dataIsian || {},
        penandatangan: [{ slot: 1, pejabatId: pjb.id, nama: pjb.nama, jabatan: pjb.jabatan, status: 'MENUNGGU' }],
        kodeVerifikasi: '',
        hashPdf: '',
        berkas: {},
        dibuat: global.UI.hariIniYmd() + ' 19:00:00',
        terbit: '',
        oleh: 'takmir.alhidayah@gmail.com'
      });
      saveDb(db);
      return { ok: true, data: { id: idDok, message: 'Dokumen disimpan.' } };
    }
    if (action === 'doc.dokumenTerbitkan') {
      var dk = db.dokumen.find(function (d) { return d.id === p.id; });
      if (!dk) return { ok: false, error: { code: 'NOT_FOUND', message: 'Dokumen tidak ditemukan.' } };
      if (!p.bypass && p.pin !== '123456') return { ok: false, error: { code: 'AUTH_FAILED', message: 'PIN Demo adalah 123456 (atau gunakan opsi Bypass).' } };
      var now = new Date();
      dk.nomor = ('00' + (db.dokumen.length)).slice(-3) + '/SRT-TM/TM-AH/' + ROMAWI[now.getMonth()] + '/' + now.getFullYear();
      dk.status = 'TERBIT';
      dk.kodeVerifikasi = 'ALHIDAYAH' + Date.now().toString(36).toUpperCase().slice(-7) + 'QR88';
      dk.hashPdf = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';
      dk.terbit = global.UI.hariIniYmd() + ' 20:15:00';
      dk.penandatangan[0].status = 'DISETUJUI';
      saveDb(db);
      return { ok: true, data: { id: dk.id, nomor: dk.nomor, kodeVerifikasi: dk.kodeVerifikasi, status: 'TERBIT', message: 'Dokumen resmi berhasil diterbitkan!' } };
    }
    if (action === 'verifikasi.cek') {
      var kd = String(p.kode || '').trim().toUpperCase();
      var found = db.dokumen.find(function (d) { return String(d.kodeVerifikasi || '').toUpperCase() === kd; });
      if (!found) return { ok: true, data: { valid: false, status: 'TIDAK_TERDAFTAR', message: 'Kode verifikasi tidak ditemukan.' } };
      return {
        ok: true,
        data: {
          valid: found.status === 'TERBIT',
          hmacValid: true,
          status: found.status,
          institusi: db.pengaturan.NAMA_MASJID,
          nomor: found.nomor,
          perihal: found.perihal,
          terbit: found.terbit,
          penandatangan: found.penandatangan,
          hashPdf: found.hashPdf,
          message: 'Dokumen ASLI & SAH diterbitkan oleh ' + db.pengaturan.NAMA_MASJID + '.'
        }
      };
    }
    if (action === 'pengaturan.simpanRahasia' || action === 'auth.gantiDarurat' || action === 'doc.pejabatSimpan' || action === 'migrasi.pindai' || action === 'migrasi.jalankan' || action === 'doc.templateBuatContoh' || action === 'doc.templatePindai') {
      return { ok: true, data: { message: 'Fitur ini berjalan penuh setelah terhubung ke Google Apps Script (GAS_URL).', ringkasan: [] } };
    }
    if (action === 'auth.logout') return { ok: true, data: { loggedOut: true } };

    return { ok: true, data: {} };
  }

  global.DemoServer = {
    handle: function (req) {
      var t0 = Date.now();
      return new Promise(function (resolve) {
        setTimeout(function () {
          var action = req.action;
          var token = req.token || '';
          var payload = Object.assign({}, req.payload || {});
          var sesudah = payload._sesudah;
          delete payload._sesudah;

          var res;
          if (action === 'batch') {
            var calls = payload.calls || [];
            res = {
              ok: true,
              data: calls.map(function (c) { return jalankanSatu(c.action, token, c.payload || {}); })
            };
          } else {
            res = jalankanSatu(action, token, payload);
            if (res.ok && Array.isArray(sesudah)) {
              var tokBaru = (res.data && res.data.token) || token;
              res.sesudah = sesudah.map(function (s) { return jalankanSatu(s[0], tokBaru, s[1] || {}); });
            }
          }
          res.ms = Date.now() - t0;
          res.v = '1.0.0-demo';
          resolve(res);
        }, 35);
      });
    }
  };
})(window);
