/* DompetKu — data.js
   Satu-satunya tempat state aplikasi tinggal: kategori, pemasukan, daftar
   pengeluaran, batas anggaran tiap kategori, dan penyimpanan localStorage.
   Semua angka dihitung di sini; views hanya menampilkan. */

'use strict';

/** Kunci localStorage. */
var STORAGE_KEY = 'dompetku.v1';

/** Empat kategori pengeluaran rumah tangga, lengkap dengan warna. */
var CATEGORIES = [
  { id: 'pokok',    name: 'Kebutuhan Pokok',        color: '#12805f', light: '#e0f2e9' },
  { id: 'tagihan',  name: 'Tagihan',                color: '#1d4ed8', light: '#e0e9fb' },
  { id: 'tabungan', name: 'Tabungan & Dana Darurat', color: '#b45309', light: '#fef3c7' },
  { id: 'hiburan',  name: 'Hiburan & Lainnya',      color: '#be185d', light: '#fce7f3' },
];

/** Batas aman: tolak nominal di atas nilai ini sebagai kemungkinan salah ketik. */
var MAX_AMOUNT = 1000000000000; // Rp1 triliun

/** Data contoh yang realistis untuk satu bulan keluarga. */
function sampleItems() {
  return [
    { id: 'c1',  name: 'Belanja bulanan supermarket', category: 'pokok',    amount: 2400000, date: '2026-11-02', note: 'Beras, minyak, telur, sabun' },
    { id: 'c2',  name: 'Tabungan pendidikan anak',    category: 'tabungan', amount: 1000000, date: '2026-11-01', note: 'Auto-debet awal bulan' },
    { id: 'c3',  name: 'Internet rumah',             category: 'tagihan',  amount: 350000,  date: '2026-11-03', note: 'Paket 50 Mbps' },
    { id: 'c4',  name: 'Listrik & air',              category: 'tagihan',  amount: 650000,  date: '2026-11-05', note: 'Token + PDAM' },
    { id: 'c5',  name: 'Bensin & transport',         category: 'pokok',    amount: 800000,  date: '2026-11-07', note: 'Motor + ojek sesekali' },
    { id: 'c6',  name: 'Dana darurat',               category: 'tabungan', amount: 500000,  date: '2026-11-10', note: 'Disisihkan tiap bulan' },
    { id: 'c7',  name: 'Pulsa & langganan',           category: 'tagihan',  amount: 185000,  date: '2026-11-12', note: 'Pulsa + streaming musik' },
    { id: 'c8',  name: 'Hiburan keluarga',           category: 'hiburan',  amount: 400000,  date: '2026-11-15', note: 'Bioskop & taman bermain' },
    { id: 'c9',  name: 'Sayur & buah pasar',         category: 'pokok',    amount: 320000,  date: '2026-11-18', note: 'Belanja mingguan' },
    { id: 'c10', name: 'Jajan & makan di luar',       category: 'hiburan',  amount: 275000,  date: '2026-11-21', note: 'Akhir pekan' },
  ];
}

function sampleBudgets() {
  return { pokok: 4000000, tagihan: 1500000, tabungan: 1500000, hiburan: 800000 };
}

function sampleState() {
  return {
    income: 8500000,
    items: sampleItems(),
    budgets: sampleBudgets(),
    sample: true,
  };
}

/** State kosong: tanpa pemasukan, tanpa item, tanpa batas anggaran. */
function emptyState() {
  return { income: 0, items: [], budgets: {}, sample: false };
}

/** Muat state dari localStorage; kunjungan pertama memakai data contoh. */
function loadState() {
  try {
    var raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return sampleState();
    var parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return sampleState();
    return normalizeState(parsed);
  } catch (err) {
    return sampleState();
  }
}

/** Rapikan state hasil impor/load agar selalu berbentuk valid. */
function normalizeState(s) {
  var out = emptyState();
  out.income = validMoney(s.income) ? Math.floor(s.income) : 0;
  out.sample = s.sample === true;
  out.items = Array.isArray(s.items)
    ? s.items
        .filter(function (it) {
          return it && typeof it.name === 'string' && validCategory(it.category)
            && validMoney(it.amount) && it.amount > 0 && typeof it.date === 'string';
        })
        .map(function (it) {
          return {
            id: typeof it.id === 'string' && it.id ? it.id : uid(),
            name: it.name,
            category: it.category,
            amount: Math.floor(it.amount),
            date: it.date,
            note: typeof it.note === 'string' ? it.note : '',
          };
        })
    : [];
  out.budgets = {};
  if (s.budgets && typeof s.budgets === 'object') {
    CATEGORIES.forEach(function (c) {
      if (validMoney(s.budgets[c.id]) && s.budgets[c.id] > 0) {
        out.budgets[c.id] = Math.floor(s.budgets[c.id]);
      }
    });
  }
  return out;
}

/** Simpan state ke localStorage (diam-diam gagal bila penyimpanan penuh). */
function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // Penyimpanan penuh atau diblokir: aplikasi tetap jalan di memori.
  }
}

function categoryById(id) {
  for (var i = 0; i < CATEGORIES.length; i++) {
    if (CATEGORIES[i].id === id) return CATEGORIES[i];
  }
  return CATEGORIES[0];
}

function validCategory(id) {
  return CATEGORIES.some(function (c) { return c.id === id; });
}

/** Nominal uang valid: angka berhingga, bukan NaN, tidak negatif, tidak raksasa. */
function validMoney(v) {
  return typeof v === 'number' && isFinite(v) && !isNaN(v) && v >= 0 && v <= MAX_AMOUNT;
}

function uid() {
  return 'i' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
}

/** Format angka menjadi Rupiah, misal 8500000 -> "Rp8.500.000". */
function fmtRupiah(n) {
  var v = Number(n);
  if (!isFinite(v) || isNaN(v)) v = 0;
  var neg = v < 0;
  var abs = Math.abs(Math.round(v));
  var grouped = String(abs).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '-Rp' : 'Rp') + grouped;
}

/** Format tanggal ISO (YYYY-MM-DD) menjadi "2 Nov 2026". */
function fmtDate(iso) {
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var parts = String(iso || '').split('-');
  if (parts.length !== 3) return String(iso || '');
  var d = parseInt(parts[2], 10);
  var m = parseInt(parts[1], 10);
  var y = parts[0];
  if (!m || m < 1 || m > 12 || !d) return String(iso || '');
  return d + ' ' + months[m - 1] + ' ' + y;
}

/** "2026-11-02" -> "2026-11". */
function monthOf(dateStr) {
  return String(dateStr || '').slice(0, 7);
}

/** "2026-11" -> "November 2026". */
function fmtMonth(monthKey) {
  var months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var parts = String(monthKey || '').split('-');
  if (parts.length !== 2) return String(monthKey || '');
  var m = parseInt(parts[1], 10);
  if (!m || m < 1 || m > 12) return String(monthKey || '');
  return months[m - 1] + ' ' + parts[0];
}

/** Bulan kalender saat ini, "YYYY-MM". */
function todayMonth() {
  var d = new Date();
  var m = d.getMonth() + 1;
  return d.getFullYear() + '-' + (m < 10 ? '0' + m : '' + m);
}

/** Tanggal hari ini, "YYYY-MM-DD". */
function todayISO() {
  var d = new Date();
  var m = d.getMonth() + 1;
  var day = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' + m : '' + m) + '-' + (day < 10 ? '0' + day : '' + day);
}

/** Bulan-bulan yang punya data, ditambah bulan berjalan, urut terbaru dulu. */
function availableMonths(state) {
  var set = {};
  state.items.forEach(function (it) { set[monthOf(it.date)] = true; });
  set[todayMonth()] = true;
  return Object.keys(set).sort().reverse();
}

/** Bulan default: bulan terbaru yang punya data, atau bulan berjalan. */
function defaultMonth(state) {
  var months = availableMonths(state);
  return months.length ? months[0] : todayMonth();
}

/** Ringkasan satu bulan: pemasukan, pengeluaran, sisa, persen terpakai. */
function monthSummary(state, monthKey) {
  var spent = 0;
  var byCat = {};
  CATEGORIES.forEach(function (c) { byCat[c.id] = 0; });
  state.items.forEach(function (it) {
    if (monthOf(it.date) === monthKey) {
      spent += it.amount;
      byCat[it.category] += it.amount;
    }
  });
  var income = state.income;
  var remaining = income - spent;
  var pct = income > 0 ? (spent / income) * 100 : 0;
  return { income: income, spent: spent, remaining: remaining, pct: pct, byCat: byCat };
}

/** 3 pengeluaran terbesar pada bulan tertentu. */
function topExpenses(state, monthKey, n) {
  return state.items
    .filter(function (it) { return monthOf(it.date) === monthKey; })
    .slice()
    .sort(function (a, b) { return b.amount - a.amount; })
    .slice(0, n || 3);
}

/** Pengeluaran per minggu (minggu 1-5) dalam satu bulan, untuk tren. */
function weeklySpend(state, monthKey) {
  var weeks = [0, 0, 0, 0, 0];
  state.items.forEach(function (it) {
    if (monthOf(it.date) !== monthKey) return;
    var day = parseInt(String(it.date).split('-')[2], 10) || 1;
    var w = Math.min(4, Math.floor((day - 1) / 7));
    weeks[w] += it.amount;
  });
  return weeks;
}

/** Kategori terboros (nominal terbesar) pada bulan tertentu. */
function biggestCategory(state, monthKey) {
  var s = monthSummary(state, monthKey);
  var best = null;
  CATEGORIES.forEach(function (c) {
    if (!best || s.byCat[c.id] > s.byCat[best.id]) best = c;
  });
  if (!best || s.byCat[best.id] <= 0) return null;
  return { category: best, amount: s.byCat[best.id], share: s.spent > 0 ? (s.byCat[best.id] / s.spent) * 100 : 0 };
}

/** Pengingat: tagihan yang jatuh tempo dalam 7 hari ke depan + anggaran menipis. */
function reminders(state, monthKey) {
  var out = [];
  var today = todayISO();
  var todayDate = new Date(today + 'T00:00:00');
  // Tagihan berulang: tanggal yang sama bulan depan.
  state.items.forEach(function (it) {
    if (it.category !== 'tagihan') return;
    var parts = it.date.split('-');
    // Tanggal yang sama bulan depan: konstruktor Date memakai bulan 0-11,
    // jadi bulan 1-12 dari tanggal langsung menjadi bulan berikutnya.
    var next = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10), parseInt(parts[2], 10));
    var diffDays = Math.round((next.getTime() - todayDate.getTime()) / 86400000);
    if (diffDays >= 0 && diffDays <= 7) {
      out.push({
        kind: diffDays === 0 ? 'red' : 'amber',
        text: it.name + ' jatuh tempo ' + (diffDays === 0 ? 'hari ini' : 'dalam ' + diffDays + ' hari') + ' — ' + fmtRupiah(it.amount),
      });
    }
  });
  // Anggaran yang sudah ≥80% terpakai.
  var s = monthSummary(state, monthKey);
  CATEGORIES.forEach(function (c) {
    var limit = state.budgets[c.id];
    if (!limit || limit <= 0) return;
    var used = s.byCat[c.id];
    var pct = (used / limit) * 100;
    if (pct >= 100) {
      out.push({ kind: 'red', text: 'Anggaran ' + c.name + ' sudah terlampaui (' + fmtRupiah(used) + ' dari ' + fmtRupiah(limit) + ').' });
    } else if (pct >= 80) {
      out.push({ kind: 'amber', text: 'Anggaran ' + c.name + ' sudah ' + Math.round(pct) + '% terpakai (' + fmtRupiah(used) + ' dari ' + fmtRupiah(limit) + ').' });
    }
  });
  return out.slice(0, 5);
}

/** Validasi satu item dari form; kembalikan pesan error atau null bila valid. */
function validateItem(input) {
  if (!input.name || !String(input.name).trim()) return 'Nama pengeluaran wajib diisi.';
  if (!validCategory(input.category)) return 'Pilih kategori yang tersedia.';
  var amount = Number(input.amount);
  if (input.amount === '' || input.amount === null || input.amount === undefined) return 'Nominal wajib diisi.';
  if (isNaN(amount)) return 'Nominal harus berupa angka.';
  if (amount <= 0) return 'Nominal harus lebih dari Rp0.';
  if (!isFinite(amount)) return 'Nominal terlalu besar.';
  if (amount > MAX_AMOUNT) return 'Nominal terlalu besar (maksimal Rp1 triliun).';
  if (Math.floor(amount) !== amount && String(input.amount).split('.')[1] && String(input.amount).split('.')[1].length > 2) {
    return 'Nominal maksimal 2 angka desimal.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(input.date || ''))) return 'Tanggal wajib diisi dengan format yang benar.';
  return null;
}

/** Ekspor state menjadi JSON (string). */
function exportJSON(state) {
  return JSON.stringify({ app: 'DompetKu', version: 1, income: state.income, budgets: state.budgets, items: state.items }, null, 2);
}

/** Ekspor item menjadi CSV (string). */
function exportCSV(state) {
  var lines = ['Tanggal,Nama,Kategori,Nominal (Rp),Catatan'];
  var esc = function (v) {
    var s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  state.items
    .slice()
    .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; })
    .forEach(function (it) {
      lines.push([it.date, esc(it.name), esc(categoryById(it.category).name), it.amount, esc(it.note || '')].join(','));
    });
  return lines.join('\n');
}

/** Unduh teks sebagai file lewat blob URL (tanpa network). */
function downloadText(filename, text, mime) {
  var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

/** Validasi hasil impor JSON; kembalikan {state} atau {error}. */
function importJSONText(text) {
  var parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    return { error: 'File bukan JSON yang valid. Pastikan Anda memilih file ekspor DompetKu (.json).' };
  }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) {
    return { error: 'Format file tidak dikenali: file harus berisi daftar pengeluaran (items).' };
  }
  var state = normalizeState(parsed);
  if (state.items.length === 0 && parsed.items.length > 0) {
    return { error: 'Semua baris pada file tidak valid (nama, kategori, nominal, atau tanggal bermasalah), tidak ada data yang diimpor.' };
  }
  state.sample = false;
  return { state: state };
}
