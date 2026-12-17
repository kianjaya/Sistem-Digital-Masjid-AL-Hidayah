/* ============================================================================
 * js/core.js — Mesin Kecepatan Frontend GAS Scale Turbo 2
 * Mencakup: API (POST text/plain tanpa preflight), Data (SWR 30 dtk + Dedupe +
 * Batcher per Tik + Epoch Tulis + _sesudah + Prefetch + sessionStorage),
 * Sesi (F5 0-menunggu), Router (Skeleton tunda 90 ms + Segarkan Diam), & UI
 * ============================================================================ */
(function (global) {
  'use strict';

  function debounce(fn, ms) {
    var t;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, ms);
    };
  }

  function jeda(ms) {
    return new Promise(function (ok) { setTimeout(ok, ms); });
  }

  function hashData(d) {
    var s = JSON.stringify(d === undefined ? null : d);
    var h = 5381;
    for (var i = 0; i < s.length; i++) {
      h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    }
    return h;
  }

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ---------- Daftar Aksi Baca (Boleh Diulang Otomatis & Digabung Batch) ---------- */
  var BACA = {};
  function aksiBaca(daftar) {
    daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; });
  }
  aksiBaca(
    'auth.config auth.boot keuangan.dashboard keuangan.list ' +
    'warga.list undangan.list undangan.detail pengaturan.get ' +
    'doc.init verifikasi.cek migrasi.pindai'
  );

  function ApiError(code, message, fields) {
    this.code = code || 'SERVER';
    this.message = message || 'Terjadi kesalahan.';
    this.fields = fields || null;
  }
  ApiError.prototype = Object.create(Error.prototype);

  /* ---------- Bilah Progres Atas (Tertunda 100 ms agar klik cache bebas kedip) ---------- */
  var Muat = {
    aktif: 0,
    timer: null,
    mulai: function () {
      this.aktif++;
      if (this.aktif === 1) {
        clearTimeout(this.timer);
        this.timer = setTimeout(function () {
          var el = document.getElementById('topProgress');
          if (el) el.classList.add('on');
        }, 100);
      }
    },
    selesai: function () {
      this.aktif = Math.max(0, this.aktif - 1);
      if (this.aktif === 0) {
        clearTimeout(this.timer);
        var el = document.getElementById('topProgress');
        if (el) el.classList.remove('on');
      }
    }
  };

  /* ---------- Cek Apakah GAS_URL Sudah Diisi ---------- */
  function gasUrlAktif() {
    var cfg = global.APP_CONFIG || global.CONFIG || {};
    var u = String(cfg.GAS_URL || cfg.GAS_API_URL || '').trim();
    if (!u || u.indexOf('TEMPEL_URL') !== -1 || u.indexOf('XXXX') !== -1) return '';
    return u;
  }

  /* ---------- Klien API (POST text/plain tanpa CORS Preflight) ---------- */
  var API = {
    token: '',
    putus: false,
    modeDemo: false,
    lastMs: 0,
    versiServer: '',
    isConfigured: function () { return !!gasUrlAktif(); },
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this;
      var pl = Object.assign({}, payload || {});
      if (o.sesudah) pl._sesudah = o.sesudah;
      var req = { action: action, token: this.token, payload: pl };

      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) {
          self.token = res.tokenBaru;
          Sesi.simpanToken(res.tokenBaru);
        }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.v) self.versiServer = res.v;
        if (res.nq > 0) kurasNotif();

        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action.indexOf('auth.') !== 0) {
            Sesi.berakhir(er.message);
          }
          throw new ApiError(er.code, er.message, er.fields);
        }

        var isAksiTulis = !BACA[action] && action !== 'batch' && action.indexOf('auth.') !== 0;
        if (isAksiTulis) {
          Data.setelahTulis(o.sesudah, res.sesudah);
        }
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw (err instanceof ApiError) ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this;
      var url = gasUrlAktif();

      /* Jika GAS_URL belum dikonfigurasi, gunakan adaptor pratinjau/demo lokal */
      if (!url || this.modeDemo) {
        if (global.DemoServer) {
          return global.DemoServer.handle(req);
        }
        return Promise.reject(new ApiError('NOT_CONFIGURED', 'Alamat server GAS_URL belum diisi di js/config.js.'));
      }

      var ctrl = global.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';

      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, /* Tanpa preflight OPTIONS */
        body: JSON.stringify(req),
        redirect: 'follow',
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (r) {
          clearTimeout(batas);
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.text();
        })
        .then(function (t) {
          try {
            return JSON.parse(t);
          } catch (e) {
            throw new Error('Respons server bukan JSON. Pastikan URL berakhiran /exec dan akses "Siapa saja".');
          }
        })
        .then(function (res) {
          self.putus = false;
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) {
            return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          }
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) {
            return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          }
          self.putus = true;
          throw new ApiError(
            'JARINGAN',
            err && err.name === 'AbortError'
              ? 'Server tidak merespons (melebihi batas waktu). Coba lagi.'
              : ((err && err.message) || 'Tidak dapat terhubung ke server Google Apps Script.')
          );
        });
    },
    hangatkan: function (lingkup) {
      var url = gasUrlAktif();
      if (!url || this.modeDemo) return;
      try {
        var k = 'warm_' + (lingkup || 'boot');
        var t = +sessionStorage.getItem(k) || 0;
        if (Date.now() - t < 240000) return;
        sessionStorage.setItem(k, String(Date.now()));
        fetch(url + '?w=' + encodeURIComponent(lingkup || 'boot'), { mode: 'no-cors' }).catch(function () {});
      } catch (e) {}
    }
  };

  var kurasNotif = debounce(function () {
    API.panggil('notif.kuras', {}, { diam: true }).catch(function () {});
  }, 600);

  /* ---------- Lapisan Data SWR + Dedupe + Batcher per Tik + Prefetch ---------- */
  var Data = {
    c: {},
    inflight: {},
    epoch: 0,
    dipakai: {},
    antre: null,
    SEGAR: 30000,
    kunci: function (a, p) {
      var bersih = {};
      if (p && typeof p === 'object') {
        Object.keys(p).sort().forEach(function (k) {
          if (k !== '_fresh') bersih[k] = p[k];
        });
      }
      return a + '|' + JSON.stringify(bersih);
    },
    ambil: function (a, p, o) {
      o = o || {};
      var k = this.kunci(a, p);
      var e = this.c[k];
      var segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;

      if (e && !o.paksa && !e.tulis) {
        if (e.basi || (Date.now() - e.t > segar)) {
          this._jaringan(a, p || {}, k, true);
        }
        return Promise.resolve(e.d);
      }
      var pl = Object.assign({}, p || {});
      if (o.paksa) pl._fresh = true;
      return this._jaringan(a, pl, k, false);
    },
    _jaringan: function (a, p, k, latar) {
      var self = this;
      var ep = this.epoch;
      var inflightKey = k + (p && p._fresh ? ':fresh' : '');
      if (this.inflight[inflightKey]) return this.inflight[inflightKey];

      var pr = this._antre(a, p, latar).then(function (d) {
        delete self.inflight[inflightKey];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k];
        var h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) {
          Router.segarkanDiam();
        }
        return d;
      }, function (er) {
        delete self.inflight[inflightKey];
        if (latar) return null;
        throw er;
      });
      this.inflight[inflightKey] = pr;
      return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      if (p && p._fresh) {
        return API.panggil(a, p, { diam: diam });
      }
      return new Promise(function (ok, gagal) {
        if (!self.antre) {
          self.antre = [];
          setTimeout(function () { self._kirimAntre(); }, 0);
        }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre;
      this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) {
          var j = paket[0];
          API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal);
          continue;
        }
        (function (pkt) {
          var semuaDiam = pkt.every(function (item) { return item.diam; });
          API.panggil('batch', {
            calls: pkt.map(function (item) { return { action: item.a, payload: item.p }; })
          }, { diam: semuaDiam }).then(function (hasil) {
            pkt.forEach(function (item, i) {
              var r = (hasil && hasil[i]) || {};
              if (r.tokenBaru) {
                API.token = r.tokenBaru;
                Sesi.simpanToken(r.tokenBaru);
              }
              if (r.ok) item.ok(r.data);
              else {
                var er = r.error || {};
                if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message);
                item.gagal(new ApiError(er.code, er.message, er.fields));
              }
            });
          }, function (er) {
            pkt.forEach(function (item) { item.gagal(er); });
          });
        })(paket);
      }
    },
    isiDariSesudah: function (minta, hasil) {
      var self = this;
      (hasil || []).forEach(function (r, i) {
        var q = minta && minta[i];
        if (r && r.ok && q && q[0] !== 'auth.boot') {
          var k = self.kunci(q[0], q[1] || {});
          self.c[k] = { d: r.data, t: Date.now(), h: hashData(r.data) };
        }
      });
      this.simpanSesi();
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++;
      var c = this.c;
      Object.keys(c).forEach(function (k) {
        c[k].basi = true;
        c[k].tulis = true;
      });
      this.isiDariSesudah(minta, hasil);
    },
    hapusSemua: function () {
      this.c = {};
      this.inflight = {};
      this.epoch++;
      try {
        if (Sesi.uid) sessionStorage.removeItem('tm_swr_' + Sesi.uid);
      } catch (e) {}
    },
    prefetch: function (daftar, segera) {
      var self = this;
      if (!Array.isArray(daftar) || !daftar.length) return;
      var kerja = function () {
        daftar.forEach(function (x) {
          if (!x || !x[0]) return;
          var k = self.kunci(x[0], x[1] || {});
          if (!self.c[k] && !self.inflight[k]) {
            self._jaringan(x[0], x[1] || {}, k, true);
          }
        });
      };
      if (segera) kerja();
      else if (global.requestIdleCallback) global.requestIdleCallback(kerja, { timeout: 2200 });
      else setTimeout(kerja, 700);
    },
    simpanSesi: debounce(function () {
      try {
        if (!Sesi.uid) return;
        var o = {};
        Object.keys(Data.c)
          .sort(function (a, b) { return Data.c[b].t - Data.c[a].t; })
          .slice(0, 30)
          .forEach(function (k) { o[k] = Data.c[k]; });
        sessionStorage.setItem('tm_swr_' + Sesi.uid, JSON.stringify(o));
      } catch (e) {}
    }, 900),
    pulihkanSesi: function () {
      try {
        if (!Sesi.uid) return;
        var o = JSON.parse(sessionStorage.getItem('tm_swr_' + Sesi.uid) || '{}');
        Object.keys(o).forEach(function (k) {
          o[k].basi = true;
          Data.c[k] = o[k];
        });
      } catch (e) {}
    }
  };

  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }

  /* ---------- Manajemen Sesi & Boot 1 Panggilan / F5 Tanpa Menunggu ---------- */
  var KEY_TOKEN = 'tm_alhidayah_sesi';
  var Sesi = {
    uid: '',
    me: null,
    boot: null,
    onBerakhir: null,
    muatLokal: function () {
      try {
        var raw = sessionStorage.getItem(KEY_TOKEN);
        if (!raw) return false;
        var parsed = JSON.parse(raw);
        if (!parsed || !parsed.token || !parsed.me) return false;
        API.token = parsed.token;
        API.modeDemo = !!parsed.modeDemo;
        this.me = parsed.me;
        this.uid = parsed.me.role + '_' + parsed.me.email;
        return true;
      } catch (e) {
        return false;
      }
    },
    simpan: function (token, me, modeDemo) {
      API.token = token;
      API.modeDemo = !!modeDemo;
      this.me = me;
      this.uid = me.role + '_' + me.email;
      try {
        sessionStorage.setItem(KEY_TOKEN, JSON.stringify({ token: token, me: me, modeDemo: !!modeDemo }));
      } catch (e) {}
    },
    simpanToken: function (tokenBaru) {
      if (!this.me) return;
      this.simpan(tokenBaru, this.me, API.modeDemo);
    },
    terapkanBoot: function (b) {
      this.boot = b;
      if (b && b.me) {
        this.me = b.me;
        this.uid = b.me.role + '_' + b.me.email;
      }
      try {
        if (this.uid) sessionStorage.setItem('tm_boot_' + this.uid, JSON.stringify(b));
      } catch (e) {}
    },
    bootTersimpan: function () {
      try {
        if (!this.uid) return null;
        var raw = sessionStorage.getItem('tm_boot_' + this.uid);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },
    hapus: function () {
      var uidLama = this.uid;
      Data.hapusSemua();
      API.token = '';
      this.me = null;
      this.boot = null;
      this.uid = '';
      try {
        sessionStorage.removeItem(KEY_TOKEN);
        if (uidLama) {
          sessionStorage.removeItem('tm_boot_' + uidLama);
          sessionStorage.removeItem('tm_swr_' + uidLama);
        }
      } catch (e) {}
      Router.resetState();
    },
    berakhir: function (pesan) {
      this.hapus();
      if (typeof this.onBerakhir === 'function') this.onBerakhir(pesan);
    }
  };

  /* ---------- Router Instan (Skeleton Tunda 90 ms, Penjaga Seq & Segarkan Diam) ---------- */
  var Halaman = {};
  var HST = {};

  var Router = {
    seq: 0,
    aktifId: '',
    aktifQuery: {},
    wadah: null,
    onAfterNav: null,
    daftar: function (id, def) { Halaman[id] = def; },
    get: function (id) { return Halaman[id]; },
    semua: function () { return Halaman; },
    state: function (id, initObj) {
      if (!HST[id]) HST[id] = Object.assign({}, initObj || {});
      return HST[id];
    },
    resetState: function () { HST = {}; },
    parseHash: function () {
      var h = String(location.hash || '').replace(/^#\/?/, '');
      if (!h || h === 'login' || h === 'darurat') {
        return { id: h || 'dashboard', q: {} };
      }
      var parts = h.split('?');
      var id = parts[0].split('/')[0] || 'dashboard';
      var q = {};
      if (parts[1]) {
        parts[1].split('&').forEach(function (kv) {
          var p = kv.split('=');
          if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
        });
      }
      return { id: id, q: q };
    },
    ke: function (id, q) {
      var qs = '';
      if (q && Object.keys(q).length) {
        qs = '?' + Object.keys(q).map(function (k) {
          return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]);
        }).join('&');
      }
      var target = '#/' + id + qs;
      if (location.hash === target) this.tampilkan();
      else location.hash = target;
    },
    tampilkan: function (opsi) {
      opsi = opsi || {};
      var wadah = this.wadah || document.getElementById('pageMount');
      if (!wadah) return Promise.resolve();
      this.wadah = wadah;

      var parsed = this.parseHash();
      var id = parsed.id;
      if (!Halaman[id]) id = 'dashboard';

      var def = Halaman[id];
      if (def.roles && (!Sesi.me || def.roles.indexOf(Sesi.me.role) === -1)) {
        if (id !== 'verifikasi') {
          UI.toast('Menu tersebut khusus Pengurus Takmir (Admin).', 'warn');
          id = 'dashboard';
          def = Halaman.dashboard;
        }
      }

      var mySeq = ++this.seq;
      this.aktifId = id;
      this.aktifQuery = parsed.q;
      Data.dipakai = {};

      if (typeof this.onAfterNav === 'function') this.onAfterNav(id, parsed.q);

      /* Tunda skeleton 90 ms: bila cache tersedia, halaman langsung bertukar dalam <15 ms tanpa kedip! */
      var skelTimer = null;
      if (!opsi.diam) {
        if (opsi.redup && wadah.firstElementChild) {
          wadah.firstElementChild.classList.add('is-reloading');
        } else {
          skelTimer = setTimeout(function () {
            if (mySeq !== Router.seq) return;
            wadah.innerHTML = UI.skeleton(def.kerangka || 'dashboard');
          }, 90);
        }
      }

      var elBaru = document.createElement('div');
      elBaru.className = 'isi-hal' + (opsi.diam ? '' : ' hal-masuk');
      elBaru.setAttribute('data-page', id);

      var tugasNanti = [];
      var ctx = {
        id: id,
        q: parsed.q,
        el: elBaru,
        diam: !!opsi.diam,
        basi: function () { return mySeq !== Router.seq; },
        nanti: function (fn) { tugasNanti.push(fn); }
      };

      var scrollLama = opsi.diam ? window.scrollY : 0;

      return Promise.resolve()
        .then(function () { return def.render(ctx); })
        .then(function () {
          clearTimeout(skelTimer);
          if (ctx.basi()) return;
          wadah.innerHTML = '';
          wadah.appendChild(elBaru);
          if (opsi.diam) {
            window.scrollTo(0, scrollLama);
          } else {
            window.scrollTo({ top: 0, behavior: 'auto' });
          }
          tugasNanti.forEach(function (fn) {
            try { fn(elBaru); } catch (e) { console.error(e); }
          });
        })
        .catch(function (err) {
          clearTimeout(skelTimer);
          if (ctx.basi()) return;
          wadah.innerHTML =
            '<div class="card err-box">' +
              '<h3>Gagal Memuat Halaman</h3>' +
              '<p>' + esc(err && err.message ? err.message : 'Terjadi gangguan koneksi.') + '</p>' +
              '<button type="button" class="btn btn-primary" onclick="Router.muatUlang()">' +
                Ikon.svg('refresh') + ' Coba Lagi' +
              '</button>' +
            '</div>';
        });
    },
    segarkanDiam: debounce(function () {
      /* Jangan timpa halaman saat pengguna sedang mengetik di input / textarea */
      var ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT')) return;
      if (document.querySelector('.modal-backdrop.open')) return;
      Router.tampilkan({ diam: true });
    }, 120),
    muatUlang: function (paksaServer) {
      var def = Halaman[this.aktifId];
      if (paksaServer && def && def.muat) {
        Promise.all(def.muat(this.aktifQuery).map(function (m) {
          return Q(m[0], m[1] || {}, { paksa: true });
        })).then(function () {
          Router.tampilkan({ redup: true });
        }).catch(function (e) {
          UI.toast(e.message || 'Gagal menyegarkan data.', 'err');
        });
        return;
      }
      this.tampilkan({ redup: true });
    }
  };

  /* ---------- Utilitas UI, Format Rupiah/Tanggal & Kompresi Foto Bukti ---------- */
  var BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  var UI = {
    esc: esc,
    BULAN_PANJANG: BULAN_PANJANG,
    BULAN_PENDEK: BULAN_PENDEK,
    rupiah: function (n, pakaiPlusMinus, jenis) {
      var val = Math.round(Number(n) || 0);
      var abs = Math.abs(val).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      var tanda = val < 0 ? '- ' : '';
      if (pakaiPlusMinus) {
        tanda = jenis === 'Pengeluaran' ? '- ' : '+ ';
      }
      return tanda + 'Rp ' + abs;
    },
    rupiahSingkat: function (n) {
      var val = Math.abs(Number(n) || 0);
      if (val >= 1e9) return 'Rp ' + (val / 1e9).toFixed(2).replace('.', ',') + ' M';
      if (val >= 1e6) return 'Rp ' + (val / 1e6).toFixed(2).replace('.', ',') + ' Jt';
      if (val >= 1e3) return 'Rp ' + Math.round(val / 1e3) + ' Rb';
      return 'Rp ' + val;
    },
    ribuan: function (n) {
      var val = Math.round(Math.abs(Number(n) || 0));
      return val ? val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
    },
    tglIndo: function (ymd, pendek) {
      var s = String(ymd || '').slice(0, 10);
      var m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return s || '-';
      var bln = pendek ? BULAN_PENDEK[+m[2] - 1] : BULAN_PANJANG[+m[2] - 1];
      return m[3] + ' ' + (bln || m[2]) + ' ' + m[1];
    },
    hariIniYmd: function () {
      var d = new Date();
      return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    },
    formatHpTampil: function (hp) {
      var d = String(hp || '').replace(/[^\d]/g, '');
      if (d.length >= 11) return d.slice(0, 4) + '-' + d.slice(4, 8) + '-' + d.slice(8);
      return hp || '-';
    },
    toast: function (pesan, tipe) {
      var box = document.getElementById('toastStack');
      if (!box) return;
      var item = document.createElement('div');
      item.className = 'toast-item toast-' + (tipe || 'ok');
      item.innerHTML = '<span>' + esc(pesan) + '</span>';
      box.appendChild(item);
      requestAnimationFrame(function () { item.classList.add('show'); });
      setTimeout(function () {
        item.classList.remove('show');
        setTimeout(function () { item.remove(); }, 220);
      }, 3200);
    },
    modal: function (opsi) {
      var wrap = document.getElementById('appModal');
      if (!wrap) return;
      wrap.className = 'modal-backdrop open' + (opsi.lebar ? (' modal-' + opsi.lebar) : '');
      wrap.innerHTML =
        '<div class="modal-card" role="dialog" aria-modal="true">' +
          '<div class="modal-head">' +
            '<div><h3>' + esc(opsi.judul || '') + '</h3>' +
              (opsi.subjudul ? '<p class="text-muted text-sm">' + esc(opsi.subjudul) + '</p>' : '') +
            '</div>' +
            '<button type="button" class="icon-btn" data-close-modal aria-label="Tutup">' + Ikon.svg('x') + '</button>' +
          '</div>' +
          '<div class="modal-body">' + (opsi.html || '') + '</div>' +
        '</div>';
      var tutup = function () {
        wrap.classList.remove('open');
        setTimeout(function () { wrap.innerHTML = ''; }, 180);
      };
      wrap.onclick = function (e) {
        if (e.target === wrap || e.target.closest('[data-close-modal]')) tutup();
      };
      if (typeof opsi.onMount === 'function') opsi.onMount(wrap, tutup);
      return tutup;
    },
    konfirmasi: function (opsi) {
      return new Promise(function (resolve) {
        var tutup = UI.modal({
          judul: opsi.judul || 'Konfirmasi Tindakan',
          html:
            '<p style="margin:0 0 18px;color:var(--text-primary);line-height:1.6">' + esc(opsi.pesan || 'Apakah Anda yakin?') + '</p>' +
            '<div class="modal-actions">' +
              '<button type="button" class="btn btn-outline" data-batal>Batal</button>' +
              '<button type="button" class="btn ' + (opsi.bahaya ? 'btn-danger' : 'btn-primary') + '" data-ya>' + esc(opsi.labelYa || 'Ya, Lanjutkan') + '</button>' +
            '</div>',
          onMount: function (el, closeFn) {
            el.querySelector('[data-batal]').onclick = function () { closeFn(); resolve(false); };
            el.querySelector('[data-ya]').onclick = function () { closeFn(); resolve(true); };
          }
        });
        void tutup;
      });
    },
    /* Kompres Gambar Bukti Transaksi di Browser (< 180 KB JPEG) sebelum unggah ke Drive */
    kompresGambar: function (file, maxDim, quality) {
      maxDim = maxDim || 1200;
      quality = quality || 0.78;
      return new Promise(function (resolve, reject) {
        if (!file || !file.type || file.type.indexOf('image/') !== 0) {
          return reject(new Error('Pilih berkas gambar berformat JPG, PNG, atau WebP.'));
        }
        if (file.size > 10 * 1024 * 1024) {
          return reject(new Error('Ukuran foto terlalu besar (maksimal 10 MB sebelum kompresi).'));
        }
        var reader = new FileReader();
        reader.onerror = function () { reject(new Error('Gagal membaca berkas foto.')); };
        reader.onload = function (ev) {
          var img = new Image();
          img.onerror = function () { reject(new Error('Berkas gambar rusak atau tidak didukung.')); };
          img.onload = function () {
            var w = img.width, h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
              else { w = Math.round((w * maxDim) / h); h = maxDim; }
            }
            var canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            var ctx = canvas.getContext('2d');
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            var dataUrl = canvas.toDataURL('image/jpeg', quality);
            resolve({
              dataUrl: dataUrl,
              base64: dataUrl.split(',')[1],
              mimeType: 'image/jpeg',
              fileName: (file.name || 'bukti.jpg').replace(/\.[^.]+$/, '') + '.jpg',
              width: w,
              height: h
            });
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
    },
    skeleton: function (tipe) {
      if (tipe === 'form') {
        return '<div class="skel-wrap"><div class="skel skel-title"></div><div class="card"><div class="skel skel-line"></div><div class="skel skel-box"></div><div class="skel skel-box"></div></div></div>';
      }
      return (
        '<div class="skel-wrap">' +
          '<div class="skel skel-title"></div>' +
          '<div class="summary-grid">' +
            '<div class="card"><div class="skel skel-sm"></div><div class="skel skel-lg"></div></div>' +
            '<div class="card"><div class="skel skel-sm"></div><div class="skel skel-lg"></div></div>' +
            '<div class="card"><div class="skel skel-sm"></div><div class="skel skel-lg"></div></div>' +
            '<div class="card"><div class="skel skel-sm"></div><div class="skel skel-lg"></div></div>' +
          '</div>' +
          '<div class="card" style="margin-top:16px"><div class="skel skel-chart"></div></div>' +
        '</div>'
      );
    }
  };

  global.TMCore = {
    debounce: debounce,
    hashData: hashData,
    ApiError: ApiError,
    BACA: BACA,
    aksiBaca: aksiBaca,
    Muat: Muat,
    API: API,
    Data: Data,
    Sesi: Sesi,
    Router: Router,
    UI: UI,
    Q: Q,
    T: T
  };
  global.Router = Router;
  global.Q = Q;
  global.T = T;
  global.UI = UI;
})(window);
