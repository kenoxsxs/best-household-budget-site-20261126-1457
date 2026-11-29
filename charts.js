/* DompetKu — charts.js
   Grafik SVG murni (tanpa library): donat pembagian kategori dan bar
   horizontal. Semua fungsi mengembalikan string SVG yang aman (angka saja
   yang masuk ke atribut; label ditulis sebagai teks SVG). */

'use strict';

/** Escape teks untuk disisipkan ke HTML/SVG. */
function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Donat pembagian pengeluaran per kategori.
 * segments: [{name, value, color}] — nilai nol dilewati.
 * Mengembalikan string <svg> 180x180 dengan lubang tengah berisi total.
 */
function donutChart(segments, totalLabel, totalValue) {
  var total = 0;
  segments.forEach(function (s) { total += Math.max(0, s.value || 0); });
  var size = 180;
  var cx = size / 2;
  var cy = size / 2;
  var r = 72;
  var stroke = 26;
  var circ = 2 * Math.PI * r;
  if (total <= 0) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="Belum ada pengeluaran">'
      + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#efe9dd" stroke-width="' + stroke + '"/>'
      + '<text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" font-size="13" fill="#7a8a82">Belum ada</text>'
      + '<text x="' + cx + '" y="' + (cy + 16) + '" text-anchor="middle" font-size="13" fill="#7a8a82">pengeluaran</text>'
      + '</svg>';
  }
  var parts = [];
  var offset = 0;
  segments.forEach(function (s) {
    var v = Math.max(0, s.value || 0);
    if (v <= 0) return;
    var frac = v / total;
    var len = frac * circ;
    // Celah tipis antar segmen supaya batasnya terbaca.
    var gap = Math.min(2, len * 0.02);
    parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + s.color + '" stroke-width="' + stroke
      + '" stroke-dasharray="' + Math.max(0, len - gap).toFixed(1) + ' ' + (circ - Math.max(0, len - gap)).toFixed(1)
      + '" stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>');
    offset += len;
  });
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="Pembagian pengeluaran per kategori">'
    + parts.join('')
    + '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" font-size="12" fill="#7a8a82">' + escHtml(totalLabel) + '</text>'
    + '<text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" font-size="14" font-weight="700" fill="#0b3d2e">' + escHtml(totalValue) + '</text>'
    + '</svg>';
}

/**
 * Bar horizontal per kategori: label, bar, nominal, persen.
 * rows: [{name, value, color, pct}] — pct dalam 0..100 terhadap total.
 */
function categoryBars(rows, total) {
  if (!rows || rows.length === 0) {
    return '<p class="muted">Belum ada pengeluaran bulan ini.</p>';
  }
  var max = 0;
  rows.forEach(function (r) { if (r.value > max) max = r.value; });
  var html = '';
  rows.forEach(function (r) {
    var width = max > 0 ? Math.max(2, (r.value / max) * 100) : 0;
    html += '<div class="cat-row" style="grid-template-columns: 10px 1fr auto;">'
      + '<span class="cat-dot" style="background:' + r.color + '"></span>'
      + '<span><span class="cat-name">' + escHtml(r.name) + '</span>'
      + '<span class="bar-track"><span style="width:' + width.toFixed(1) + '%;background:' + r.color + '"></span></span></span>'
      + '<span class="cat-amt">' + escHtml(fmtRupiah(r.value)) + '<small>' + (total > 0 ? Math.round((r.value / total) * 100) : 0) + '% dari total</small></span>'
      + '</div>';
  });
  return html;
}

/**
 * Bar vertikal tren mingguan: 5 kolom (Minggu 1..5).
 * weeks: [nominal, ...] sebanyak 5; labels: label tiap kolom.
 */
function weeklyBars(weeks, labels) {
  var max = 0;
  weeks.forEach(function (w) { if (w > max) max = w; });
  var html = '<div class="week-bars" role="img" aria-label="Tren pengeluaran mingguan">';
  for (var i = 0; i < weeks.length; i++) {
    var h = max > 0 ? Math.max(3, (weeks[i] / max) * 100) : 3;
    var top = weeks[i] === max && max > 0;
    html += '<div class="week-col">'
      + '<span class="amt">' + escHtml(fmtRupiah(weeks[i])) + '</span>'
      + '<span class="bar' + (top ? ' top' : '') + '" style="height:' + h.toFixed(1) + '%"></span>'
      + '<span class="lbl">' + escHtml(labels[i] || ('Minggu ' + (i + 1))) + '</span>'
      + '</div>';
  }
  return html + '</div>';
}
