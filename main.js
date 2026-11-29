/* DompetKu — main.js
   Titik masuk aplikasi: memuat state, merute hash (#/dashboard dst.),
   mengisi pemilih bulan, dan memasang semua event (form, filter, ekspor,
   impor, reset, modal). Satu-satunya file yang tahu tentang DOM shell. */

'use strict';

(function () {
  var state = loadState();
  var month = defaultMonth(state);
  var viewEl = document.getElementById('view');
  var monthSelect = document.getElementById('monthSelect');
  var backdrop = document.getElementById('modalBackdrop');

  /* ---------- pemilih bulan ---------- */

  function rebuildMonthOptions() {
    var months = availableMonths(state);
    if (months.indexOf(month) === -1) month = defaultMonth(state);
    monthSelect.innerHTML = months
      .map(function (m) {
        return '<option value="' + m + '"' + (m === month ? ' selected' : '') + '>' + escHtml(fmtMonth(m)) + '</option>';
      })
      .join('');
  }

  /* ---------- render ---------- */

  function currentRoute() {
    var hash = window.location.hash || '#/dashboard';
    var route = hash.replace(/^#\/?/, '').split('/')[0].split('?')[0];
    if (Views.ROUTES.indexOf(route) === -1) route = 'dashboard';
    return route;
  }

  function markNav(route) {
    var links = document.querySelectorAll('.main-nav a');
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute('data-route') === route) links[i].classList.add('active');
      else links[i].classList.remove('active');
    }
  }

  function render() {
    var route = currentRoute();
    markNav(route);
    viewEl.innerHTML = Views.render(route, { state: state, month: month });
    bindRoute(route);
    window.scrollTo(0, 0);
  }

  function refresh() {
    saveState(state);
    rebuildMonthOptions();
    render();
  }

  /* ---------- modal tambah/ubah ---------- */

  function openItemModal(item) {
    Views.openModal(Views.itemFormHtml(item));
    var form = document.getElementById('itemForm');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var input = {
        name: document.getElementById('itName').value.trim(),
        category: document.getElementById('itCat').value,
        amount: document.getElementById('itAmount').value,
        date: document.getElementById('itDate').value,
        note: document.getElementById('itNote').value.trim(),
      };
      var err = validateItem(input);
      var errEl = document.getElementById('formError');
      if (err) {
        errEl.textContent = err;
        return;
      }
      var amount = Math.floor(Number(input.amount));
      if (item) {
        item.name = input.name;
        item.category = input.category;
        item.amount = amount;
        item.date = input.date;
        item.note = input.note;
      } else {
        state.items.push({
          id: uid(),
          name: input.name,
          category: input.category,
          amount: amount,
          date: input.date,
          note: input.note,
        });
      }
      state.sample = false;
      Views.closeModal();
      month = monthOf(input.date);
      refresh();
    });
  }

  /* ---------- aksi global (delegasi klik) ---------- */

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var closeBtn = t.closest ? t.closest('[data-close-modal]') : null;
    if (closeBtn) {
      Views.closeModal();
      return;
    }
    var actionBtn = t.closest ? t.closest('[data-action]') : null;
    if (actionBtn) {
      var action = actionBtn.getAttribute('data-action');
      if (action === 'add-item') openItemModal(null);
      else if (action === 'load-sample') {
        state = sampleState();
        month = defaultMonth(state);
        refresh();
      } else if (action === 'reset-data') {
        Views.openConfirm(
          'Hapus semua data?',
          'Semua pemasukan, pengeluaran, dan batas anggaran akan dihapus. Tindakan ini <strong>tidak bisa dibatalkan</strong>.',
          'Ya, hapus semua',
          function () {
            state = emptyState();
            month = defaultMonth(state);
            refresh();
          }
        );
      } else if (action === 'save-income') {
        var raw = document.getElementById('incomeInput').value;
        var msg = document.getElementById('incomeMsg');
        if (raw === '' || raw === null) {
          state.income = 0;
          state.sample = false;
          msg.textContent = 'Pemasukan dikosongkan (Rp0).';
          refresh();
          return;
        }
        var v = Number(raw);
        if (isNaN(v) || v < 0 || !isFinite(v) || v > MAX_AMOUNT) {
          msg.textContent = 'Pemasukan tidak valid: isi angka 0 sampai Rp1 triliun.';
          return;
        }
        state.income = Math.floor(v);
        state.sample = false;
        msg.textContent = 'Pemasukan disimpan: ' + fmtRupiah(state.income) + '.';
        refresh();
      } else if (action === 'export-json') {
        downloadText('dompetku-anggaran.json', exportJSON(state), 'application/json;charset=utf-8');
      } else if (action === 'export-csv') {
        downloadText('dompetku-anggaran.csv', exportCSV(state), 'text/csv;charset=utf-8');
      }
      return;
    }
    var saveBtn = t.closest ? t.closest('[data-save-budget]') : null;
    if (saveBtn) {
      var catId = saveBtn.getAttribute('data-save-budget');
      var input = document.getElementById('budget-' + catId);
      var msgEl = document.querySelector('[data-budget-msg="' + catId + '"]');
      var rawVal = input.value;
      if (rawVal === '' || rawVal === null) {
        delete state.budgets[catId];
        state.sample = false;
        refresh();
        return;
      }
      var v = Number(rawVal);
      if (isNaN(v) || v < 0 || !isFinite(v) || v > MAX_AMOUNT) {
        msgEl.textContent = 'Batas tidak valid: isi angka 0 sampai Rp1 triliun, atau kosongkan untuk menghapus batas.';
        return;
      }
      state.budgets[catId] = Math.floor(v);
      state.sample = false;
      refresh();
      return;
    }
    var editBtn = t.closest ? t.closest('[data-edit]') : null;
    if (editBtn) {
      var editId = editBtn.getAttribute('data-edit');
      var found = null;
      state.items.forEach(function (it) { if (it.id === editId) found = it; });
      if (found) openItemModal(found);
      return;
    }
    var delBtn = t.closest ? t.closest('[data-delete]') : null;
    if (delBtn) {
      var delId = delBtn.getAttribute('data-delete');
      var target = null;
      state.items.forEach(function (it) { if (it.id === delId) target = it; });
      if (!target) return;
      Views.openConfirm(
        'Hapus pengeluaran ini?',
        '“' + escHtml(target.name) + '” (' + escHtml(fmtRupiah(target.amount)) + ') akan dihapus dari daftar.',
        'Ya, hapus',
        function () {
          state.items = state.items.filter(function (it) { return it.id !== delId; });
          state.sample = false;
          refresh();
        }
      );
      return;
    }
  });

  backdrop.addEventListener('click', function (ev) {
    if (ev.target === backdrop) Views.closeModal();
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && !backdrop.hidden) Views.closeModal();
  });

  /* ---------- event per rute ---------- */

  function bindRoute(route) {
    if (route === 'pengeluaran') {
      var fCat = document.getElementById('fCat');
      var fSearch = document.getElementById('fSearch');
      var fSort = document.getElementById('fSort');
      if (fCat) {
        fCat.addEventListener('change', function () {
          Views.expenseUI.category = fCat.value;
          render();
        });
      }
      if (fSearch) {
        fSearch.addEventListener('input', function () {
          Views.expenseUI.search = fSearch.value;
          // Render ulang tanpa menggerakkan fokus: perbarui tabel saja.
          var keep = document.activeElement === fSearch;
          render();
          if (keep) {
            var again = document.getElementById('fSearch');
            if (again) {
              again.focus();
              again.setSelectionRange(again.value.length, again.value.length);
            }
          }
        });
      }
      if (fSort) {
        fSort.addEventListener('change', function () {
          Views.expenseUI.sort = fSort.value;
          render();
        });
      }
    }
    if (route === 'pengaturan') {
      var importFile = document.getElementById('importFile');
      if (importFile) {
        importFile.addEventListener('change', function () {
          var file = importFile.files && importFile.files[0];
          var msg = document.getElementById('importMsg');
          if (!file) return;
          var reader = new FileReader();
          reader.onload = function () {
            var result = importJSONText(String(reader.result || ''));
            if (result.error) {
              msg.textContent = result.error;
              return;
            }
            state = result.state;
            month = defaultMonth(state);
            refresh();
          };
          reader.onerror = function () {
            msg.textContent = 'File tidak bisa dibaca. Coba pilih file lain.';
          };
          reader.readAsText(file);
        });
      }
    }
  }

  monthSelect.addEventListener('change', function () {
    month = monthSelect.value;
    render();
  });

  window.addEventListener('hashchange', render);

  /* ---------- mulai ---------- */
  rebuildMonthOptions();
  render();
})();
