/* DompetKu — views.js
   Satu tugas per fungsi: setiap rute (#/dashboard, #/pengeluaran, #/anggaran,
   #/laporan, #/pengaturan) punya satu fungsi render yang mengembalikan HTML,
   dan satu fungsi bind yang memasang event. Modal tambah/ubah dan dialog
   konfirmasi juga tinggal di sini. */

'use strict';

/** Status filter/sort halaman Pengeluaran (diingat selama sesi). */
var expenseUI = { category: 'semua', search: '', sort: 'tanggal-desc' };

var Views = (function () {
  /* ---------- util tampilan ---------- */

  function statusTag(pct) {
    if (pct >= 100) return '<span class="pill tag-over">Melebihi batas</span>';
    if (pct >= 80) return '<span class="pill tag-warn">Hampir habis</span>';
    return '<span class="pill tag-ok">Aman</span>';
  }

  function progressClass(pct) {
    if (pct >= 100) return 'progress over';
    if (pct >= 80) return 'progress warn';
    return 'progress';
  }

  function itemRow(it) {
    var cat = categoryById(it.category);
    return '<tr>'
      + '<td><span class="item-name">' + escHtml(it.name) + '</span>'
      + (it.note ? '<br><span class="item-note">' + escHtml(it.note) + '</span>' : '') + '</td>'
      + '<td><span class="pill pill-cat-' + CATEGORIES.indexOf(cat) + '">' + escHtml(cat.name) + '</span></td>'
      + '<td>' + escHtml(fmtDate(it.date)) + '</td>'
      + '<td class="num">' + escHtml(fmtRupiah(it.amount)) + '</td>'
      + '<td class="num"><button class="icon-btn" data-edit="' + escHtml(it.id) + '">Ubah</button>'
      + '<button class="icon-btn danger" data-delete="' + escHtml(it.id) + '">Hapus</button></td>'
      + '</tr>';
  }

  /* ---------- Dashboard ---------- */

  function renderDashboard(ctx) {
    var state = ctx.state;
    var month = ctx.month;
    var s = monthSummary(state, month);
    var remainingClass = s.remaining < 0 ? 'bad' : 'good';
    var remainingLabel = s.remaining < 0 ? 'Defisit' : 'Sisa';
    var pct = Math.min(100, s.pct);
    var rows = CATEGORIES.map(function (c) {
      return { name: c.name, value: s.byCat[c.id], color: c.color, pct: s.spent > 0 ? (s.byCat[c.id] / s.spent) * 100 : 0 };
    }).sort(function (a, b) { return b.value - a.value; });
    var top = topExpenses(state, month, 3);
    var rems = reminders(state, month);

    var sampleNote = state.sample
      ? '<div class="callout info"><p><strong>Data contoh sedang ditampilkan.</strong> Ini simulasi anggaran keluarga dengan pemasukan Rp8.500.000. Ubah atau hapus isinya sesuka Anda — data tersimpan otomatis di peramban ini. <button class="btn small ghost" data-action="reset-data">Mulai dari nol</button></p></div>'
      : '';
    var deficitNote = s.remaining < 0
      ? '<div class="callout bad"><p><strong>Defisit ' + escHtml(fmtRupiah(-s.remaining)) + '.</strong> Pengeluaran bulan ini melebihi pemasukan. Lihat <a href="#/laporan">Laporan</a> untuk tips memangkas pos terbesar.</p></div>'
      : '';

    var topHtml = top.length === 0
      ? '<div class="empty"><div class="big">—</div><p>Belum ada pengeluaran di ' + escHtml(fmtMonth(month)) + '.</p><p><button class="btn small" data-action="add-item">Tambah pengeluaran pertama</button></p></div>'
      : '<table><thead><tr><th>Pengeluaran</th><th class="num">Nominal</th></tr></thead><tbody>'
        + top.map(function (it) {
          return '<tr><td><span class="item-name">' + escHtml(it.name) + '</span><br><span class="item-note">' + escHtml(categoryById(it.category).name) + ' · ' + escHtml(fmtDate(it.date)) + '</span></td><td class="num">' + escHtml(fmtRupiah(it.amount)) + '</td></tr>';
        }).join('')
        + '</tbody></table>';

    var remHtml = rems.length === 0
      ? '<p class="muted">Tidak ada pengingat untuk bulan ini. Semua anggaran masih aman.</p>'
      : rems.map(function (r) {
        return '<div class="reminder"><span class="dot ' + r.kind + '"></span><span>' + escHtml(r.text) + '</span></div>';
      }).join('');

    return '<section class="page-head"><h1>Dashboard — ' + escHtml(fmtMonth(month)) + '</h1>'
      + '<p>Ringkasan keuangan keluarga bulan ini: pemasukan, pengeluaran, sisa anggaran, dan pengingat tagihan.</p>'
      + '<div class="btn-row"><button class="btn" data-action="add-item">+ Tambah Pengeluaran</button>'
      + '<button class="btn secondary" data-action="load-sample">Muat Contoh Anggaran</button></div></section>'
      + sampleNote + deficitNote
      + '<div class="grid grid-4">'
      + '<div class="card stat"><div class="label">Pemasukan</div><div class="value">' + escHtml(fmtRupiah(s.income)) + '</div><div class="sub">per bulan</div></div>'
      + '<div class="card stat"><div class="label">Pengeluaran</div><div class="value">' + escHtml(fmtRupiah(s.spent)) + '</div><div class="sub">' + state.items.filter(function (it) { return monthOf(it.date) === month; }).length + ' pos bulan ini</div></div>'
      + '<div class="card stat ' + remainingClass + '"><div class="label">' + remainingLabel + ' Anggaran</div><div class="value">' + escHtml(fmtRupiah(Math.abs(s.remaining))) + '</div><div class="sub">' + (s.remaining < 0 ? 'pengeluaran melebihi pemasukan' : 'tersisa dari pemasukan') + '</div></div>'
      + '<div class="card stat ' + (s.pct >= 100 ? 'bad' : s.pct >= 80 ? 'warn' : '') + '"><div class="label">Anggaran Terpakai</div><div class="value">' + (s.income > 0 ? Math.round(s.pct) + '%' : '—') + '</div><div class="sub">' + (s.income > 0 ? 'dari pemasukan bulanan' : 'isi pemasukan dulu di Pengaturan') + '</div>'
      + '<div class="' + progressClass(s.pct) + '" role="progressbar" aria-valuenow="' + Math.round(pct) + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + pct.toFixed(1) + '%"></span></div></div>'
      + '</div>'
      + '<div class="grid grid-2" style="margin-top:16px">'
      + '<div class="card"><div class="card-head"><h2>Pembagian per Kategori</h2><a href="#/anggaran">Atur anggaran →</a></div>'
      + '<div class="donut-wrap">' + donutChart(rows, 'Total keluar', fmtRupiah(s.spent)) + '<ul class="donut-legend">'
      + rows.map(function (r) {
        return '<li><span class="swatch" style="background:' + r.color + '"></span>' + escHtml(r.name) + '<span class="amt">' + escHtml(fmtRupiah(r.value)) + '</span></li>';
      }).join('')
      + '</ul></div>'
      + '<div style="margin-top:14px">' + categoryBars(rows, s.spent) + '</div></div>'
      + '<div class="card"><div class="card-head"><h2>3 Pengeluaran Terbesar</h2><a href="#/pengeluaran">Lihat semua →</a></div>' + topHtml + '</div>'
      + '</div>'
      + '<div class="grid grid-2" style="margin-top:16px">'
      + '<div class="card"><h2>Pengingat</h2>' + remHtml + '</div>'
      + '<div class="card"><h2>Cara cepat</h2>'
      + '<div class="kv"><span>Tambah pengeluaran baru</span><button class="btn small" data-action="add-item">Tambah</button></div>'
      + '<div class="kv"><span>Ubah batas anggaran kategori</span><a class="btn small secondary" href="#/anggaran">Buka Anggaran</a></div>'
      + '<div class="kv"><span>Lihat tren &amp; tips hemat</span><a class="btn small secondary" href="#/laporan">Buka Laporan</a></div>'
      + '<div class="kv"><span>Simpan / pulihkan data</span><a class="btn small secondary" href="#/pengaturan">Buka Pengaturan</a></div>'
      + '</div></div>';
  }

  /* ---------- Pengeluaran ---------- */

  function filteredItems(state, month) {
    var list = state.items.filter(function (it) { return monthOf(it.date) === month; });
    if (expenseUI.category !== 'semua') {
      list = list.filter(function (it) { return it.category === expenseUI.category; });
    }
    if (expenseUI.search.trim()) {
      var q = expenseUI.search.trim().toLowerCase();
      list = list.filter(function (it) {
        return it.name.toLowerCase().indexOf(q) !== -1 || (it.note || '').toLowerCase().indexOf(q) !== -1;
      });
    }
    var sort = expenseUI.sort;
    list.sort(function (a, b) {
      if (sort === 'tanggal-desc') return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
      if (sort === 'tanggal-asc') return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
      if (sort === 'nominal-desc') return b.amount - a.amount;
      if (sort === 'nominal-asc') return a.amount - b.amount;
      return 0;
    });
    return list;
  }

  function renderExpenses(ctx) {
    var state = ctx.state;
    var month = ctx.month;
    var list = filteredItems(state, month);
    var total = list.reduce(function (sum, it) { return sum + it.amount; }, 0);
    var catOptions = '<option value="semua">Semua kategori</option>' + CATEGORIES.map(function (c) {
      return '<option value="' + c.id + '"' + (expenseUI.category === c.id ? ' selected' : '') + '>' + escHtml(c.name) + '</option>';
    }).join('');

    var tableHtml;
    if (list.length === 0) {
      tableHtml = '<div class="empty"><div class="big">—</div><p>'
        + (state.items.filter(function (it) { return monthOf(it.date) === month; }).length === 0
          ? 'Belum ada pengeluaran di ' + escHtml(fmtMonth(month)) + '. Tambahkan yang pertama di bawah.'
          : 'Tidak ada item yang cocok dengan filter/pencarian ini.')
        + '</p><p><button class="btn small" data-action="add-item">Tambah Pengeluaran</button></p></div>';
    } else {
      tableHtml = '<table><thead><tr><th>Pengeluaran</th><th>Kategori</th><th class="hide-mobile">Tanggal</th><th class="num">Nominal</th><th class="num">Aksi</th></tr></thead><tbody>'
        + list.map(itemRow).join('')
        + '</tbody><tfoot><tr class="total-row"><td colspan="3">Total tampil</td><td class="num">' + escHtml(fmtRupiah(total)) + '</td><td></td></tr></tfoot></table>';
    }

    return '<section class="page-head"><h1>Pengeluaran — ' + escHtml(fmtMonth(month)) + '</h1>'
      + '<p>Catat setiap pengeluaran keluarga. Cari, saring per kategori, urutkan, ubah, atau hapus — semua tersimpan otomatis.</p>'
      + '<div class="btn-row"><button class="btn" data-action="add-item">+ Tambah Pengeluaran</button>'
      + '<button class="btn secondary" data-action="load-sample">Muat Contoh Anggaran</button></div></section>'
      + '<div class="card"><div class="toolbar">'
      + '<div class="field"><label for="fCat">Kategori</label><select id="fCat">' + catOptions + '</select></div>'
      + '<div class="field"><label for="fSearch">Cari</label><input id="fSearch" type="search" placeholder="Nama atau catatan…" value="' + escHtml(expenseUI.search) + '"></div>'
      + '<div class="field"><label for="fSort">Urutkan</label><select id="fSort">'
      + '<option value="tanggal-desc"' + (expenseUI.sort === 'tanggal-desc' ? ' selected' : '') + '>Tanggal terbaru</option>'
      + '<option value="tanggal-asc"' + (expenseUI.sort === 'tanggal-asc' ? ' selected' : '') + '>Tanggal terlama</option>'
      + '<option value="nominal-desc"' + (expenseUI.sort === 'nominal-desc' ? ' selected' : '') + '>Nominal terbesar</option>'
      + '<option value="nominal-asc"' + (expenseUI.sort === 'nominal-asc' ? ' selected' : '') + '>Nominal terkecil</option>'
      + '</select></div></div>'
      + tableHtml + '</div>';
  }

  /* ---------- Anggaran ---------- */

  function renderBudgets(ctx) {
    var state = ctx.state;
    var month = ctx.month;
    var s = monthSummary(state, month);
    var totalLimit = 0;
    var totalUsed = 0;
    CATEGORIES.forEach(function (c) { totalLimit += state.budgets[c.id] || 0; totalUsed += s.byCat[c.id]; });

    var cards = CATEGORIES.map(function (c) {
      var limit = state.budgets[c.id] || 0;
      var used = s.byCat[c.id];
      var pct = limit > 0 ? (used / limit) * 100 : 0;
      var left = limit - used;
      return '<div class="card"><div class="card-head"><h3>' + escHtml(c.name) + '</h3>' + statusTag(pct) + '</div>'
        + '<p class="muted">Terpakai <strong>' + escHtml(fmtRupiah(used)) + '</strong>'
        + (limit > 0 ? ' dari batas <strong>' + escHtml(fmtRupiah(limit)) + '</strong> (' + Math.round(pct) + '%)' : ' — belum ada batas anggaran') + '</p>'
        + '<div class="' + progressClass(pct) + '" role="progressbar" aria-valuenow="' + Math.round(Math.min(100, pct)) + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + Math.min(100, pct).toFixed(1) + '%"></span></div>'
        + '<div class="progress-row"><span>' + (limit > 0 ? (left >= 0 ? 'Sisa ' + fmtRupiah(left) : 'Lebih ' + fmtRupiah(-left)) : 'Atur batas untuk memantau') + '</span></div>'
        + '<div class="toolbar"><div class="field"><label for="budget-' + c.id + '">Batas bulanan (Rp)</label>'
        + '<input id="budget-' + c.id + '" type="number" min="0" step="1000" inputmode="numeric" placeholder="cth. 4000000" value="' + (limit > 0 ? limit : '') + '"></div>'
        + '<button class="btn" data-save-budget="' + c.id + '">Simpan</button></div>'
        + '<p class="tiny" data-budget-msg="' + c.id + '"></p></div>';
    }).join('');

    return '<section class="page-head"><h1>Anggaran per Kategori — ' + escHtml(fmtMonth(month)) + '</h1>'
      + '<p>Tetapkan batas bulanan tiap kategori. DompetKu memperingatkan saat pemakaian mencapai 80% dan saat batas terlampaui.</p></section>'
      + '<div class="card" style="margin-bottom:16px"><div class="kv"><span>Total batas anggaran</span><span class="v">' + escHtml(fmtRupiah(totalLimit)) + '</span></div>'
      + '<div class="kv"><span>Total terpakai bulan ini</span><span class="v">' + escHtml(fmtRupiah(totalUsed)) + '</span></div>'
      + '<div class="kv"><span>Pemasukan bulanan</span><span class="v">' + escHtml(fmtRupiah(state.income)) + '</span></div></div>'
      + '<div class="grid grid-2">' + cards + '</div>';
  }

  /* ---------- Laporan ---------- */

  function buildTips(state, month, s) {
    var tips = [];
    var income = s.income;
    var biggest = biggestCategory(state, month);
    if (s.remaining < 0 && biggest) {
      tips.push({ title: 'Atasi defisit dari pos terbesar', body: 'Pengeluaran melebihi pemasukan sebesar ' + fmtRupiah(-s.remaining) + '. Mulai dari ' + biggest.category.name + ' (' + fmtRupiah(biggest.amount) + ', ' + Math.round(biggest.share) + '% dari total keluar) — pangkas 10% saja sudah menghemat ' + fmtRupiah(Math.round(biggest.amount * 0.1)) + '.' });
    }
    if (income > 0) {
      var hiburan = s.byCat.hiburan;
      if (hiburan / income > 0.15) {
        tips.push({ title: 'Batasi hiburan di 10% pemasukan', body: 'Hiburan & Lainnya mencapai ' + fmtRupiah(hiburan) + ' (' + Math.round((hiburan / income) * 100) + '% dari pemasukan). Menurunkannya ke ' + fmtRupiah(Math.round(income * 0.1)) + ' membebaskan ' + fmtRupiah(Math.round(hiburan - income * 0.1)) + ' per bulan.' });
      }
      var saving = s.byCat.tabungan;
      if (saving / income < 0.1) {
        tips.push({ title: 'Naikkan tabungan ke minimal 10%', body: 'Tabungan & dana darurat baru ' + fmtRupiah(saving) + ' (' + Math.round((saving / income) * 100) + '% dari pemasukan). Sisihkan ' + fmtRupiah(Math.round(income * 0.1) - saving) + ' lagi tiap bulan agar mencapai ' + fmtRupiah(Math.round(income * 0.1)) + '.' });
      }
      var tagihan = s.byCat.tagihan;
      if (tagihan / income > 0.3) {
        tips.push({ title: 'Periksa langganan yang jarang dipakai', body: 'Tagihan mencapai ' + fmtRupiah(tagihan) + ' (' + Math.round((tagihan / income) * 100) + '% dari pemasukan). Tinjau langganan bulanan — satu langganan yang berhenti bisa menghemat ratusan ribu.' });
      }
      if (s.remaining >= income * 0.15) {
        tips.push({ title: 'Sisa anggaran sehat — pindahkan ke tabungan', body: 'Sisa ' + fmtRupiah(s.remaining) + ' (' + Math.round((s.remaining / income) * 100) + '% dari pemasukan) bisa langsung dipindah ke tabungan agar tidak habis untuk belanja impulsif.' });
      }
    }
    if (tips.length === 0) {
      if (s.income > 0 && state.items.length > 0) {
        // Ada data, tapi tidak ada kondisi peringatan: beri ringkasan terhitung.
        var share = biggest ? Math.round(biggest.share) : 0;
        tips.push({ title: 'Anggaran bulan ini terkendali', body: 'Pengeluaran ' + fmtRupiah(s.spent) + ' (' + Math.round(s.pct) + '% dari pemasukan), sisa ' + fmtRupiah(s.remaining) + '. Pos terbesar ' + (biggest ? biggest.category.name + ' (' + share + '%)' : 'belum ada') + ' dan tingkat tabungan ' + Math.round(savingRateFor(state, month)) + '% — pertahankan pola ini bulan depan.' });
      } else {
        tips.push({ title: 'Belum cukup data untuk tips', body: 'Tambahkan pemasukan dan beberapa pengeluaran, lalu laporan ini akan menghitung tips hemat yang sesuai dengan kebiasaan keluarga Anda.' });
      }
    }
    return tips.slice(0, 3);
  }

  /** Tingkat tabungan (tabungan / pemasukan * 100) untuk satu bulan. */
  function savingRateFor(state, month) {
    var s = monthSummary(state, month);
    return s.income > 0 ? (s.byCat.tabungan / s.income) * 100 : 0;
  }

  function renderReport(ctx) {
    var state = ctx.state;
    var month = ctx.month;
    var s = monthSummary(state, month);
    var weeks = weeklySpend(state, month);
    var biggest = biggestCategory(state, month);
    var savingRate = s.income > 0 ? (s.byCat.tabungan / s.income) * 100 : 0;
    var tips = buildTips(state, month, s);

    var weekLabels = ['Mgg 1', 'Mgg 2', 'Mgg 3', 'Mgg 4', 'Mgg 5'];
    var biggestHtml = biggest
      ? '<p><strong>' + escHtml(biggest.category.name) + '</strong> — ' + escHtml(fmtRupiah(biggest.amount)) + ' (' + Math.round(biggest.share) + '% dari total pengeluaran bulan ini).</p>'
      : '<p class="muted">Belum ada pengeluaran bulan ini.</p>';

    return '<section class="page-head"><h1>Laporan — ' + escHtml(fmtMonth(month)) + '</h1>'
      + '<p>Tren belanja mingguan, kategori terboros, dan tips hemat yang dihitung dari data keluarga Anda — bukan saran generik.</p></section>'
      + '<div class="grid grid-3">'
      + '<div class="card stat"><div class="label">Pemasukan</div><div class="value">' + escHtml(fmtRupiah(s.income)) + '</div></div>'
      + '<div class="card stat"><div class="label">Pengeluaran</div><div class="value">' + escHtml(fmtRupiah(s.spent)) + '</div></div>'
      + '<div class="card stat ' + (s.remaining < 0 ? 'bad' : 'good') + '"><div class="label">' + (s.remaining < 0 ? 'Defisit' : 'Sisa') + '</div><div class="value">' + escHtml(fmtRupiah(Math.abs(s.remaining))) + '</div><div class="sub">tingkat tabungan ' + (s.income > 0 ? Math.round(savingRate) + '%' : '—') + '</div></div>'
      + '</div>'
      + '<div class="grid grid-2" style="margin-top:16px">'
      + '<div class="card"><h2>Tren Mingguan</h2><p class="muted">Pengeluaran per minggu di ' + escHtml(fmtMonth(month)) + '.</p>' + weeklyBars(weeks, weekLabels) + '</div>'
      + '<div class="card"><h2>Kategori Terboros</h2>' + biggestHtml
      + '<div class="kv"><span>Kebutuhan Pokok</span><span class="v">' + escHtml(fmtRupiah(s.byCat.pokok)) + '</span></div>'
      + '<div class="kv"><span>Tagihan</span><span class="v">' + escHtml(fmtRupiah(s.byCat.tagihan)) + '</span></div>'
      + '<div class="kv"><span>Tabungan &amp; Dana Darurat</span><span class="v">' + escHtml(fmtRupiah(s.byCat.tabungan)) + '</span></div>'
      + '<div class="kv"><span>Hiburan &amp; Lainnya</span><span class="v">' + escHtml(fmtRupiah(s.byCat.hiburan)) + '</span></div></div>'
      + '</div>'
      + '<div class="card" style="margin-top:16px"><h2>Tips Hemat untuk Keluarga Anda</h2>'
      + tips.map(function (t) { return '<div class="tip"><strong>' + escHtml(t.title) + '</strong><br>' + escHtml(t.body) + '</div>'; }).join('')
      + '</div>';
  }

  /* ---------- Pengaturan ---------- */

  function renderSettings(ctx) {
    var state = ctx.state;
    return '<section class="page-head"><h1>Pengaturan</h1>'
      + '<p>Pemasukan bulanan, data contoh, cadangan, dan reset. Semua data tersimpan otomatis di peramban ini.</p></section>'
      + '<div class="grid grid-2">'
      + '<div class="card"><h2>Pemasukan Bulanan</h2>'
      + '<p class="muted">Pemasukan dipakai untuk menghitung sisa anggaran dan persentase terpakai di Dashboard dan Laporan.</p>'
      + '<div class="field"><label for="incomeInput">Pemasukan per bulan (Rp)</label>'
      + '<input id="incomeInput" type="number" min="0" step="1000" inputmode="numeric" value="' + (state.income > 0 ? state.income : '') + '" placeholder="cth. 8500000">'
      + '<p class="hint">Kosongkan atau isi 0 bila belum ada pemasukan — persentase akan menampilkan tanda “—”, bukan NaN.</p></div>'
      + '<div class="btn-row"><button class="btn" data-action="save-income">Simpan Pemasukan</button></div>'
      + '<p class="tiny" id="incomeMsg"></p></div>'
      + '<div class="card"><h2>Data Contoh</h2>'
      + '<p class="muted">Isi aplikasi dengan simulasi anggaran keluarga (pemasukan Rp8.500.000 dan 10 pos pengeluaran realistis) supaya bisa langsung mencoba semua fitur.</p>'
      + '<div class="btn-row"><button class="btn secondary" data-action="load-sample">Muat Contoh Anggaran</button></div></div>'
      + '</div>'
      + '<div class="grid grid-2" style="margin-top:16px">'
      + '<div class="card"><h2>Cadangkan Data</h2>'
      + '<p class="muted">Unduh salinan data sebagai JSON (lengkap, bisa diimpor kembali) atau CSV (untuk spreadsheet).</p>'
      + '<div class="btn-row"><button class="btn" data-action="export-json">Export JSON</button>'
      + '<button class="btn secondary" data-action="export-csv">Export CSV</button></div>'
      + '<div class="field" style="margin-top:14px"><label for="importFile">Impor dari file JSON</label>'
      + '<input id="importFile" type="file" accept=".json,application/json">'
      + '<p class="hint">File harus hasil ekspor DompetKu. Data yang tidak valid ditolak dengan pesan yang jelas.</p>'
      + '<p class="tiny" id="importMsg"></p></div></div>'
      + '<div class="card"><h2>Reset Data</h2>'
      + '<p class="muted">Hapus semua pemasukan, pengeluaran, dan batas anggaran. Tindakan ini tidak bisa dibatalkan.</p>'
      + '<div class="btn-row"><button class="btn danger" data-action="reset-data">Hapus Semua Data</button></div>'
      + '<p class="tiny">Setelah reset, aplikasi menampilkan kondisi kosong yang ramah — Anda bisa memuat contoh lagi kapan pun.</p></div>'
      + '</div>';
  }

  /* ---------- Modal tambah/ubah ---------- */

  function itemFormHtml(item) {
    var isEdit = !!item;
    var v = item || { name: '', category: 'pokok', amount: '', date: todayISO(), note: '' };
    var catOptions = CATEGORIES.map(function (c) {
      return '<option value="' + c.id + '"' + (v.category === c.id ? ' selected' : '') + '>' + escHtml(c.name) + '</option>';
    }).join('');
    return '<h2 id="modalTitle">' + (isEdit ? 'Ubah Pengeluaran' : 'Tambah Pengeluaran') + '</h2>'
      + '<form id="itemForm" novalidate><div class="form-grid">'
      + '<div class="field full"><label for="itName">Nama pengeluaran</label>'
      + '<input id="itName" type="text" maxlength="80" placeholder="cth. Belanja mingguan" value="' + escHtml(v.name) + '" required></div>'
      + '<div class="field"><label for="itCat">Kategori</label><select id="itCat">' + catOptions + '</select></div>'
      + '<div class="field"><label for="itAmount">Nominal (Rp)</label>'
      + '<input id="itAmount" type="number" min="1" step="1" inputmode="numeric" placeholder="cth. 250000" value="' + (v.amount === '' ? '' : v.amount) + '" required>'
      + '<p class="hint">Angka bulat, lebih dari Rp0, maksimal Rp1 triliun.</p></div>'
      + '<div class="field"><label for="itDate">Tanggal</label><input id="itDate" type="date" value="' + escHtml(v.date) + '" required></div>'
      + '<div class="field"><label for="itNote">Catatan (opsional)</label><input id="itNote" type="text" maxlength="120" placeholder="cth. Pasar Minggu" value="' + escHtml(v.note || '') + '"></div>'
      + '</div>'
      + '<p class="error" id="formError" role="alert"></p>'
      + '<div class="btn-row"><button type="submit" class="btn">' + (isEdit ? 'Simpan Perubahan' : 'Simpan Pengeluaran') + '</button>'
      + '<button type="button" class="btn ghost" data-close-modal>Batal</button></div></form>';
  }

  function openModal(html) {
    var backdrop = document.getElementById('modalBackdrop');
    var box = document.getElementById('modalBox');
    box.innerHTML = html;
    backdrop.hidden = false;
    var first = box.querySelector('input, select, button');
    if (first) first.focus();
  }

  function closeModal() {
    var backdrop = document.getElementById('modalBackdrop');
    document.getElementById('modalBox').innerHTML = '';
    backdrop.hidden = true;
  }

  function openConfirm(title, bodyHtml, confirmLabel, onYes) {
    openModal('<h2 id="modalTitle">' + escHtml(title) + '</h2><p>' + bodyHtml + '</p>'
      + '<div class="btn-row"><button class="btn danger" id="confirmYes">' + escHtml(confirmLabel) + '</button>'
      + '<button class="btn ghost" data-close-modal>Batal</button></div>');
    document.getElementById('confirmYes').addEventListener('click', function () {
      closeModal();
      onYes();
    });
  }

  /* ---------- API publik ---------- */

  var ROUTES = ['dashboard', 'pengeluaran', 'anggaran', 'laporan', 'pengaturan'];

  function render(route, ctx) {
    if (route === 'pengeluaran') return renderExpenses(ctx);
    if (route === 'anggaran') return renderBudgets(ctx);
    if (route === 'laporan') return renderReport(ctx);
    if (route === 'pengaturan') return renderSettings(ctx);
    return renderDashboard(ctx);
  }

  return {
    ROUTES: ROUTES,
    render: render,
    openModal: openModal,
    closeModal: closeModal,
    openConfirm: openConfirm,
    itemFormHtml: itemFormHtml,
    expenseUI: expenseUI,
  };
})();
