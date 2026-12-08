/* Beautiful Wife 18+ : Export / Import Save
   Adds two rows under Settings > Your data.
   Exports every game key in localStorage to a .json file and imports it back.
   The photo gallery is rebuilt by the game from the saved progress. */
(function () {
  'use strict';

  var PREFIXES = ['phone_story', 'phoneStory'];
  var APP_ID = 'BeautifulWife18';
  var FORMAT = 1;
  var GAME_VERSION = '8.0.1';

  function isGameKey(k) {
    for (var i = 0; i < PREFIXES.length; i++) {
      if (String(k).indexOf(PREFIXES[i]) === 0) return true;
    }
    return false;
  }

  function note(text) {
    try { if (typeof showToast === 'function') { showToast(text); return; } } catch (e) {}
    try { alert(text); } catch (e) {}
  }

  function collect() {
    var data = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (isGameKey(k)) data[k] = localStorage.getItem(k);
    }
    return data;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function exportSave() {
    try {
      var data = collect();
      if (!Object.keys(data).length) { note('No save data found'); return; }
      var d = new Date();
      var payload = {
        app: APP_ID,
        format: FORMAT,
        gameVersion: GAME_VERSION,
        exportedAt: d.toISOString(),
        data: data
      };
      var blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      var name = 'BeautifulWife-save-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json';
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
      note('Save exported');
    } catch (e) {
      note('Export failed');
    }
  }

  function applyImport(text) {
    var payload;
    try { payload = JSON.parse(text); } catch (e) { note('Not a valid save file'); return; }
    if (!payload || payload.app !== APP_ID || !payload.data || typeof payload.data !== 'object') {
      note('Not a Beautiful Wife save file');
      return;
    }
    var keys = Object.keys(payload.data).filter(isGameKey);
    if (!keys.length) { note('Save file is empty'); return; }
    if (!window.confirm('Replace the saves on this device with the saves from this file?')) return;
    /* The game saves its in-memory state when the page hides or unloads, which would
       overwrite the imported data. So: stop the game saving, then write, then reload. */
    var rawSet = Storage.prototype.setItem;
    var rawRemove = Storage.prototype.removeItem;
    try {
      Storage.prototype.setItem = function (k) {
        if (isGameKey(k)) return;
        return rawSet.apply(this, arguments);
      };
      Storage.prototype.removeItem = function (k) {
        if (isGameKey(k)) return;
        return rawRemove.apply(this, arguments);
      };
      try { window.saveState = function () {}; } catch (e) {}
      try { window.updateAutoSaveSlot = function () {}; } catch (e) {}
      keys.forEach(function (k) {
        var v = payload.data[k];
        if (typeof v === 'string') rawSet.call(localStorage, k, v);
      });
    } catch (e) {
      Storage.prototype.setItem = rawSet;
      Storage.prototype.removeItem = rawRemove;
      note('Import failed (storage full?)');
      return;
    }
    note('Save imported, reloading...');
    setTimeout(function () { location.reload(); }, 900);
  }

  function importSave() {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json,text/plain';
    input.style.display = 'none';
    input.onchange = function () {
      var f = input.files && input.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () { applyImport(String(reader.result || '')); };
      reader.onerror = function () { note('Could not read file'); };
      reader.readAsText(f);
    };
    document.body.appendChild(input);
    input.click();
    setTimeout(function () { if (input.parentNode) input.parentNode.removeChild(input); }, 60000);
  }

  function makeRow(id, label, handler) {
    var b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.className = 'setRow setLink';
    b.innerHTML = '<div class="setLabel"></div><span class="setChevron"></span>';
    b.firstChild.textContent = label;
    b.onclick = handler;
    return b;
  }

  function install() {
    if (document.getElementById('setExportSave')) return;
    var titles = document.querySelectorAll('#settings .saveSectionTitle');
    var group = null;
    for (var i = 0; i < titles.length; i++) {
      if (/your data/i.test(titles[i].textContent)) { group = titles[i].nextElementSibling; break; }
    }
    if (!group) return;
    group.appendChild(makeRow('setExportSave', 'Export Save (file)', exportSave));
    group.appendChild(makeRow('setImportSave', 'Import Save (file)', importSave));
  }

  window.BWSaveTransfer = { exportSave: exportSave, importSave: importSave, applyImport: applyImport, collect: collect };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
