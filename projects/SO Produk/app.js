const KUNCI_DATA = 'saybread_opname_data';   // dipertahankan agar data lama tetap terbaca
const KUNCI_TOKO = 'opname_store_name';
const KUNCI_URUT_KAT = 'opname_sort_cat';
const KUNCI_URUT_ITEM = 'opname_sort_item';
const KUNCI_KAT_MANUAL = 'opname_order_cat_manual';
const KATEGORI_DEFAULT = 'Umum';

let products = [];
let storeName = '';
let filter = 'all';
let kataKunci = '';
let urutKategori = localStorage.getItem(KUNCI_URUT_KAT) || 'input';
let urutItem = localStorage.getItem(KUNCI_URUT_ITEM) || 'input';
let kategoriManual = [];
try { kategoriManual = JSON.parse(localStorage.getItem(KUNCI_KAT_MANUAL) || '[]') || []; } catch (e) { kategoriManual = []; }

/* ---------- Helper status hitung ---------- */
const sudahDihitung = (p) => p.physicalStock !== null && p.physicalStock !== undefined && p.physicalStock !== '';
const selisih = (p) => Number(p.physicalStock) - Number(p.systemStock);
const cari = (plu) => products.find((p) => p.plu === plu);

function simpan() {
  sinkronKategoriManual();
  simpanData(KUNCI_DATA, products);
  isiDaftarKategori();
  perbaruiStatistik();
}

function sinkronKategoriManual() {
  const semua = [...new Set(products.map((p) => (p.category || '').trim() || KATEGORI_DEFAULT))];
  kategoriManual = kategoriManual.filter((k) => semua.includes(k));
  semua.forEach((k) => { if (!kategoriManual.includes(k)) kategoriManual.push(k); });
  try { localStorage.setItem(KUNCI_KAT_MANUAL, JSON.stringify(kategoriManual)); } catch (e) { /* abaikan */ }
}

function urutanKategoriDipakai(grup) {
  if (urutKategori === 'az') return [...grup.keys()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  if (urutKategori === 'za') return [...grup.keys()].sort((a, b) => b.localeCompare(a, undefined, { numeric: true, sensitivity: 'base' }));
  if (urutKategori === 'custom') {
    return [...grup.keys()].sort((a, b) => {
      const ia = kategoriManual.indexOf(a), ib = kategoriManual.indexOf(b);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib) || a.localeCompare(b);
    });
  }
  return [...grup.keys()];
}

function urutkanItem(items) {
  if (urutItem === 'name') return items.slice().sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
  if (urutItem === 'plu') return items.slice().sort((a, b) => a.plu.localeCompare(b.plu, undefined, { numeric: true, sensitivity: 'base' }));
  return items;
}

function simpanDanRender() { simpan(); renderTabel(); }

/* ---------- Tampilan ---------- */
function isiDaftarKategori() {
  const kategori = [...new Set(products.map((p) => (p.category || '').trim()).filter(Boolean))].sort();
  $('categoryList').innerHTML = kategori.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('');
}

function perbaruiStatistik() {
  const dihitung = products.filter(sudahDihitung);
  const beda = dihitung.filter((p) => selisih(p) !== 0);
  const total = dihitung.reduce((acc, p) => acc + selisih(p), 0);

  $('statTotal').textContent = products.length;
  $('statDone').textContent = dihitung.length;
  $('statDiff').textContent = beda.length;
  const el = $('statVar');
  el.textContent = (total > 0 ? '+' : '') + total;
  el.className = 'stat-value ' + (total < 0 ? 'text-bad' : total > 0 ? 'text-ok' : '');
}

function lencana(p) {
  if (!sudahDihitung(p)) return { selisih: '<span class="note">-</span>', status: '<span class="badge">Belum</span>' };
  const d = selisih(p);
  if (d === 0) return { selisih: '<span class="badge badge-ok">0</span>', status: '<span class="badge badge-ok">Sesuai</span>' };
  if (d < 0) return { selisih: `<span class="badge badge-bad">${d}</span>`, status: '<span class="badge badge-bad">Kurang</span>' };
  return { selisih: `<span class="badge badge-info">+${d}</span>`, status: '<span class="badge badge-info">Lebih</span>' };
}

function stepper(plu, jenis, nilai, placeholder = '') {
  return `<div class="stepper">
    <button class="btn btn-ghost" data-aksi="kurang" data-jenis="${jenis}" data-plu="${escapeHtml(plu)}" aria-label="Kurangi">−</button>
    <input type="number" min="0" inputmode="numeric" value="${nilai}" placeholder="${placeholder}" data-aksi="ubah" data-jenis="${jenis}" data-plu="${escapeHtml(plu)}">
    <button class="btn btn-ghost" data-aksi="tambah" data-jenis="${jenis}" data-plu="${escapeHtml(plu)}" aria-label="Tambah">+</button>
  </div>`;
}

function renderTabel() {
  const q = kataKunci.toLowerCase();
  const daftar = products.filter((p) => {
    if (q && !p.name.toLowerCase().includes(q) && !p.plu.toLowerCase().includes(q)) return false;
    const selesai = sudahDihitung(p);
    if (filter === 'discrepancy') return selesai && selisih(p) !== 0;
    if (filter === 'completed') return selesai;
    if (filter === 'pending') return !selesai;
    return true;
  });

  const grup = new Map();
  daftar.forEach((p) => {
    const kat = (p.category || '').trim() || KATEGORI_DEFAULT;
    if (!grup.has(kat)) grup.set(kat, []);
    grup.get(kat).push(p);
  });

  $('emptyState').classList.toggle('hidden', daftar.length > 0);
  let html = '';
  const urKat = urutanKategoriDipakai(grup);
  const katCustom = urutKategori === 'custom';
  const itemCustom = urutItem === 'custom';
  urKat.forEach((kat, idxKat) => {
    const items = urutkanItem(grup.get(kat));
    const totalSistem = items.reduce((acc, p) => acc + (Number(p.systemStock) || 0), 0);
    const totalFisik = items.reduce((acc, p) => acc + (sudahDihitung(p) ? Number(p.physicalStock) || 0 : 0), 0);
    const katNav = katCustom ? `<div class="row-actions">
      <button class="btn btn-ghost btn-sm" data-aksi="kat-naik" data-kat="${escapeHtml(kat)}" title="Naikkan kategori" ${idxKat === 0 ? 'disabled' : ''}>${ikon('chevron-up', 14)}</button>
      <button class="btn btn-ghost btn-sm" data-aksi="kat-turun" data-kat="${escapeHtml(kat)}" title="Turunkan kategori" ${idxKat === urKat.length - 1 ? 'disabled' : ''}>${ikon('chevron-down', 14)}</button>
    </div>` : '';
    html += `<tr class="cat-row"><td colspan="6"><div class="cat-head${katCustom ? ' has-nav' : ''}"><b>${escapeHtml(kat)}</b><span class="cat-meta">${items.length} item &middot; Sistem ${totalSistem} &middot; Fisik ${totalFisik}</span>${katNav}</div></td></tr>`;
    html += items.map((p, idxItem) => {
      const b = lencana(p);
      const itemNav = itemCustom ? `<button class="btn btn-ghost btn-sm" data-aksi="item-naik" data-plu="${escapeHtml(p.plu)}" title="Naikkan item" ${idxItem === 0 ? 'disabled' : ''}>${ikon('chevron-up', 14)}</button>
          <button class="btn btn-ghost btn-sm" data-aksi="item-turun" data-plu="${escapeHtml(p.plu)}" title="Turunkan item" ${idxItem === items.length - 1 ? 'disabled' : ''}>${ikon('chevron-down', 14)}</button>` : '';
      return `<tr class="item-row">
        <td>
          <div class="cell-title">${escapeHtml(p.name)}</div>
          <div class="cell-sub"><span>PLU: <b class="mono">${escapeHtml(p.plu)}</b></span><span class="badge badge-warn">${escapeHtml(p.category || KATEGORI_DEFAULT)}</span></div>
        </td>
        <td class="num">${stepper(p.plu, 'sistem', p.systemStock)}</td>
        <td class="num">${stepper(p.plu, 'fisik', sudahDihitung(p) ? Number(p.physicalStock) : '', '0')}</td>
        <td class="num">${b.selisih}</td>
        <td class="num">${b.status}</td>
        <td class="num"><div class="row-actions">
          ${itemNav}
          <button class="btn btn-ghost btn-sm" data-aksi="barcode" data-plu="${escapeHtml(p.plu)}" title="Lihat barcode">${ikon('barcode', 15)}</button>
          <button class="btn btn-ghost btn-sm" data-aksi="edit" data-plu="${escapeHtml(p.plu)}" title="Edit item">${ikon('pencil', 15)}</button>
          <button class="btn btn-del" data-aksi="hapus" data-plu="${escapeHtml(p.plu)}" title="Hapus item">${ikon('trash', 15)}</button>
        </div></td>
      </tr>`;
    }).join('');
  });
  $('tableBody').innerHTML = html;
}

function pindahKategori(kat, arah) {
  const grup = new Map();
  products.forEach((p) => {
    const k = (p.category || '').trim() || KATEGORI_DEFAULT;
    if (!grup.has(k)) grup.set(k, []);
  });
  const ur = urutanKategoriDipakai(grup);
  const i = ur.indexOf(kat);
  const j = i + arah;
  if (i === -1 || j < 0 || j >= ur.length) return;
  const dari = kategoriManual.indexOf(ur[i]);
  const ke = kategoriManual.indexOf(ur[j]);
  if (dari === -1 || ke === -1) return;
  [kategoriManual[dari], kategoriManual[ke]] = [kategoriManual[ke], kategoriManual[dari]];
  try { localStorage.setItem(KUNCI_KAT_MANUAL, JSON.stringify(kategoriManual)); } catch (e) { /* abaikan */ }
  renderTabel();
}

function pindahItem(plu, arah) {
  const p = cari(plu);
  if (!p) return;
  const kat = (p.category || '').trim() || KATEGORI_DEFAULT;
  const grup = new Map();
  products.forEach((x) => {
    const k = (x.category || '').trim() || KATEGORI_DEFAULT;
    if (k === kat) { if (!grup.has(k)) grup.set(k, []); grup.get(k).push(x); }
  });
  const ur = urutkanItem(grup.get(kat) || []);
  const i = ur.findIndex((x) => x.plu === plu);
  const j = i + arah;
  if (i === -1 || j < 0 || j >= ur.length) return;
  const a = products.indexOf(ur[i]), b = products.indexOf(ur[j]);
  if (a === -1 || b === -1) return;
  [products[a], products[b]] = [products[b], products[a]];
  simpanDanRender();
}

function simpanPengaturanUrutan() {
  urutKategori = $('orderCategory').value;
  urutItem = $('orderItems').value;
  try {
    localStorage.setItem(KUNCI_URUT_KAT, urutKategori);
    localStorage.setItem(KUNCI_URUT_ITEM, urutItem);
  } catch (e) { /* abaikan */ }
  sinkronKategoriManual();
  renderTabel();
}

/* ---------- Aksi pada baris tabel ---------- */
function ubahStok(plu, jenis, fn) {
  const p = cari(plu);
  if (!p) return;
  if (jenis === 'sistem') p.systemStock = Math.max(0, fn(Number(p.systemStock) || 0));
  else p.physicalStock = Math.max(0, fn(sudahDihitung(p) ? Number(p.physicalStock) : 0));
  simpanDanRender();
}

function aksiTabel(e) {
  const el = e.target.closest('[data-aksi]');
  if (!el) return;
  const { aksi, jenis, plu } = el.dataset;

  const { kat } = el.dataset;
  if (aksi === 'kat-naik') return void pindahKategori(kat, -1);
  if (aksi === 'kat-turun') return void pindahKategori(kat, 1);
  if (aksi === 'item-naik') return void pindahItem(plu, -1);
  if (aksi === 'item-turun') return void pindahItem(plu, 1);

  if (aksi === 'tambah') ubahStok(plu, jenis, (n) => n + 1);
  else if (aksi === 'kurang') ubahStok(plu, jenis, (n) => n - 1);
  else if (aksi === 'edit') bukaModalEdit(plu);
  else if (aksi === 'barcode') tampilkanBarcode(plu);
  else if (aksi === 'hapus') {
    if (!confirm(`Apakah Anda yakin ingin menghapus item PLU ${plu} dari daftar?`)) return;
    products = products.filter((p) => p.plu !== plu);
    simpanDanRender();
    tampilkanToast('Item berhasil dihapus');
  }
}

function inputTabel(e) {
  const el = e.target;
  if (el.dataset.aksi !== 'ubah' || e.type !== 'change') return;
  const p = cari(el.dataset.plu);
  if (!p) return;
  if (el.dataset.jenis === 'sistem') p.systemStock = Math.max(0, parseInt(el.value, 10) || 0);
  else p.physicalStock = el.value === '' ? null : Math.max(0, parseInt(el.value, 10) || 0);
  simpanDanRender();
}

/* ---------- Modal ---------- */
const bukaModal = (id) => $(id).classList.remove('hidden');
const tutupModal = (id) => {
  $(id).classList.add('hidden');
  if (id === 'addModal') {
    editPlu = null;
    $('addForm').reset();
    $('newCategory').value = 'Umum';
    $('newPlu').disabled = false;
  }
  if (id === 'scanModal') hentikanScan();
};

let editPlu = null;

function bukaModalTambah(pluAwal = '') {
  editPlu = null;
  $('itemModalTitle').textContent = 'Tambah Item Baru';
  $('btnSaveItem').textContent = 'Simpan Item';
  $('addForm').reset();
  $('newPlu').value = String(pluAwal || '').trim();
  $('newCategory').value = 'Umum';
  $('newPlu').disabled = false;
  bukaModal('addModal');
  if (pluAwal) setTimeout(() => $('newName').focus(), 50);
}

function bukaModalEdit(plu) {
  const p = cari(plu);
  if (!p) return tampilkanToast('Item tidak ditemukan.', true);
  editPlu = plu;
  $('itemModalTitle').textContent = 'Edit Item';
  $('btnSaveItem').textContent = 'Simpan Perubahan';
  $('newPlu').value = p.plu;
  $('newName').value = p.name;
  $('newCategory').value = p.category || KATEGORI_DEFAULT;
  $('newStock').value = Math.max(0, Number(p.systemStock) || 0);
  $('newPlu').disabled = false;
  bukaModal('addModal');
}

function tambahItem(e) {
  e.preventDefault();
  const plu = $('newPlu').value.trim();
  const name = $('newName').value.trim();
  const category = $('newCategory').value.trim() || KATEGORI_DEFAULT;
  const stock = Math.max(0, parseInt($('newStock').value, 10) || 0);
  if (!plu || !name) return;

  if (editPlu) {
    const p = cari(editPlu);
    if (!p) return tampilkanToast('Item tidak ditemukan.', true);
    if (plu !== editPlu && cari(plu)) return tampilkanToast('PLU sudah ada dalam daftar.', true);
    p.plu = plu;
    p.name = name;
    p.category = category;
    p.systemStock = stock;
    simpanDanRender();
    editPlu = null;
    $('addForm').reset();
    $('newCategory').value = 'Umum';
    tutupModal('addModal');
    tampilkanToast('Item berhasil diperbarui');
    return;
  }

  if (cari(plu)) return tampilkanToast('PLU sudah ada dalam daftar opname!', true);
  products.unshift({ plu, name, category, systemStock: stock, physicalStock: null });
  simpanDanRender();
  $('addForm').reset();
  $('newCategory').value = 'Umum';
  tutupModal('addModal');
  tampilkanToast('Item berhasil ditambahkan');
}

function prosesImport() {
  const kategoriDefault = $('importCategory').value.trim() || KATEGORI_DEFAULT;
  let tambah = 0, perbarui = 0;
  let kategoriAktif = '';

  $('importText').value.split('\n').forEach((baris) => {
    const teks = baris.trim();
    if (!teks) return;

    const koma = teks.indexOf(',');

    // Baris tanpa koma = judul kategori untuk item di bawahnya
    if (koma === -1) {
      if (/[A-Za-z]/.test(teks)) {
        kategoriAktif = teks.replace(/\s+/g, ' ').replace(/:$/, '').trim();
      }
      return;
    }

    const plu = teks.slice(0, koma).trim();
    const sisa = teks.slice(koma + 1).trim();
    if (!plu || !sisa) return;

    // Format baru: "PLU, Nama StokSistem/StokFisik" (fisik boleh kosong)
    const mPasang = sisa.match(/^(.*?)\s+(\d+)\s*\/\s*(\d*)\s*$/);
    // Format lama: "PLU, Nama [StokSistem]"
    const mTunggal = sisa.match(/^(.*?)\s+(\d+)\s*$/);

    let name = sisa, systemStock = 0, physicalStock = null;
    if (mPasang && mPasang[1].trim()) {
      name = mPasang[1].trim();
      systemStock = parseInt(mPasang[2], 10);
      physicalStock = mPasang[3] === '' ? null : parseInt(mPasang[3], 10);
    } else if (mTunggal && mTunggal[1].trim()) {
      name = mTunggal[1].trim();
      systemStock = parseInt(mTunggal[2], 10);
    }

    const kat = kategoriAktif || kategoriDefault;
    const lama = cari(plu);
    if (lama) {
      const berubah = lama.name !== name || lama.category !== kat ||
        Number(lama.systemStock) !== systemStock ||
        (mPasang && (sudahDihitung(lama) ? Number(lama.physicalStock) !== physicalStock : physicalStock !== null));
      if (!berubah) return;
      lama.name = name;
      lama.category = kat;
      lama.systemStock = systemStock;
      // Format dengan "/" mengubah stok fisik; format lama tanpa "/" mempertahankan hasil opname
      if (mPasang) lama.physicalStock = physicalStock;
      perbarui++;
    } else {
      products.push({ plu, name, category: kat, systemStock, physicalStock });
      tambah++;
    }
  });

  if (!tambah && !perbarui) return tampilkanToast('Tidak ada perubahan. Periksa format atau data sudah sama.', true);
  simpanDanRender();
  tampilkanToast(`Import selesai: ${tambah} item baru, ${perbarui} item diperbarui`);
  $('importText').value = '';
  tutupModal('importModal');
}

/* ---------- Ekspor ---------- */
const csvSel = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

function unduhCsv() {
  $('exportMenu').classList.add('hidden');
  const baris = ['PLU,Nama Produk,Kategori,Stok Sistem,Stok Fisik,Selisih,Status'];
  products.forEach((p) => {
    const selesai = sudahDihitung(p);
    const d = selesai ? selisih(p) : '';
    const status = !selesai ? 'Belum' : d === 0 ? 'Sesuai' : d < 0 ? 'Kurang' : 'Lebih';
    baris.push([csvSel(p.plu), csvSel(p.name), csvSel(p.category), p.systemStock, selesai ? p.physicalStock : '', d, csvSel(status)].join(','));
  });

  const slug = storeName ? storeName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') + '_' : '';
  const blob = new Blob(['\uFEFF' + baris.join('\n')], { type: 'text/csv;charset=utf-8' });
  unduhBlob(blob, `Stok_Opname_${slug}${new Date().toISOString().slice(0, 10)}.csv`);
  tampilkanToast('File CSV berhasil diunduh');
}

function buatBap() {
  $('exportMenu').classList.add('hidden');
  const now = new Date();
  const dihitung = products.filter(sudahDihitung);
  const beda = dihitung.filter((p) => selisih(p) !== 0);
  const garis = '='.repeat(49);

  let t = `${garis}\n      BERITA ACARA STOK OPNAME (BAP)\n${garis}\n`;
  t += `Toko          : ${storeName || '-'}\n`;
  t += `Tanggal Audit : ${now.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}\n`;
  t += `Waktu Selesai : ${now.toLocaleTimeString('id-ID')}\n${'-'.repeat(49)}\n`;
  t += `RINGKASAN AUDIT:\n- Total SKU/PLU        : ${products.length} Item\n- Terhitung            : ${dihitung.length} Item\n- Terdapat Selisih     : ${beda.length} Item\n${'-'.repeat(49)}\n\n`;
  t += 'RINCIAN ITEM SELISIH / DISCREPANCY:\n';

  if (!beda.length) {
    t += '(Tidak ada selisih ditemukan. Semua stok fisik sesuai sistem)\n';
  } else {
    t += 'PLU           | NAMA ITEM                    | SIS | FIS | SELISIH\n';
    t += '--------------+------------------------------+-----+-----+--------\n';
    beda.forEach((p) => {
      const d = selisih(p);
      t += `${p.plu.slice(0, 13).padEnd(13)} | ${p.name.slice(0, 28).padEnd(28)} | ${String(p.systemStock).padStart(3)} | ${String(p.physicalStock).padStart(3)} | ${(d > 0 ? '+' + d : String(d)).padStart(6)}\n`;
    });
  }
  t += `\n${garis}\nDibuat Oleh,                   Disetujui Oleh,\n\n\n\n( Petugas Opname )             ( Store Manager )\n`;

  $('bapContent').textContent = t;
  bukaModal('bapModal');
}

/* ---------- Laporan simple (teks WhatsApp) ---------- */
function buatLaporanSimple() {
  const tanggal = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const beda = products.filter((p) => sudahDihitung(p) && selisih(p) !== 0);
  const baris = ['*HASIL SO*', tanggal, ''];

  if (!beda.length) {
    baris.push('Tidak ada selisih.');
  } else {
    const grup = new Map();
    beda.forEach((p) => {
      const kategori = (p.category || '').trim() || storeName.trim() || KATEGORI_DEFAULT;
      if (!grup.has(kategori)) grup.set(kategori, []);
      grup.get(kategori).push(p);
    });

    grup.forEach((items, kategori) => {
      baris.push(`*${kategori.toUpperCase()}*`);
      items.forEach((p) => {
        const d = selisih(p);
        baris.push(`${d < 0 ? `(-${Math.abs(d)})` : `(+${d})`}${p.name.toUpperCase()}`);
      });
      baris.push('');
    });
    baris.pop();
  }

  $('simpleContent').textContent = baris.join('\n');
  bukaModal('simpleModal');
}

/* ---------- Backup data item (per kategori) ---------- */
function kumpulkanPerKategori() {
  const grup = new Map();
  products.forEach((p) => {
    const kat = (p.category || '').trim() || KATEGORI_DEFAULT;
    if (!grup.has(kat)) grup.set(kat, []);
    grup.get(kat).push(p);
  });
  return grup;
}

function teksBackupItem() {
  const blok = [];
  kumpulkanPerKategori().forEach((items, kat) => {
    blok.push([kat, ...items.map((p) => {
      const fisik = sudahDihitung(p) ? (Number(p.physicalStock) || 0) : '';
      return `${p.plu}, ${p.name} ${Number(p.systemStock) || 0}/${fisik}`;
    })].join('\n'));
  });
  return blok.join('\n\n');
}

function buatBackupItem() {
  $('exportMenu').classList.add('hidden');
  if (!products.length) return tampilkanToast('Belum ada item untuk di-backup.', true);
  $('backupContent').textContent = teksBackupItem();
  bukaModal('backupModal');
}

function unduhBackupItem() {
  const teks = teksBackupItem();
  if (!teks) return tampilkanToast('Belum ada item untuk di-backup.', true);
  const slug = storeName ? storeName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') + '_' : '';
  unduhBlob(new Blob(['\uFEFF' + teks], { type: 'text/plain;charset=utf-8' }), `Backup_Item_${slug}${new Date().toISOString().slice(0, 10)}.txt`);
  tampilkanToast('Backup item berhasil diunduh');
}

/* ---------- Scan barcode untuk tambah/cari item ---------- */
let scanStream = null;
let scanTimer = null;
let scanDetector = null;
let scanBusy = false;
let scanLast = '';

function dukunganScan() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

async function mulaiScan() {
  if (!dukunganScan()) return tampilkanToast('Browser ini tidak mendukung akses kamera.', true);
  scanLast = '';
  $('scanManual').value = '';
  $('scanStatus').textContent = 'Meminta izin kamera...';
  bukaModal('scanModal');
  try {
    scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
  } catch (e) {
    $('scanStatus').textContent = 'Kamera tidak bisa diakses. Izinkan kamera atau masukkan PLU manual.';
    return;
  }
  const video = $('scanVideo');
  video.srcObject = scanStream;
  try { await video.play(); } catch (e) { /* abaikan */ }

  if ('BarcodeDetector' in window) {
    try {
      scanDetector = new BarcodeDetector({ formats: ['code_128', 'ean_13', 'ean_8', 'code_39', 'upc_a', 'upc_e', 'itf', 'qr_code'] });
      $('scanStatus').textContent = 'Arahkan kamera ke barcode PLU...';
      loopScanDetector();
      return;
    } catch (e) {
      scanDetector = null;
    }
  }
  $('scanStatus').textContent = 'Pemindai barcode tidak didukung browser ini. Gunakan scanner fisik atau ketik PLU manual lalu tekan Gunakan.';
}

async function loopScanDetector() {
  if (!scanStream) return;
  const video = $('scanVideo');
  if (scanBusy || video.readyState < 2) {
    scanTimer = setTimeout(loopScanDetector, 250);
    return;
  }
  scanBusy = true;
  try {
    const codes = await scanDetector.detect(video);
    if (codes && codes.length) {
      const nilai = String(codes[0].rawValue || '').trim();
      if (nilai && nilai !== scanLast) {
        scanLast = nilai;
        tanganiHasilScan(nilai);
        scanBusy = false;
        return;
      }
    }
  } catch (e) { /* frame gagal dibaca, lanjut */ }
  scanBusy = false;
  scanTimer = setTimeout(loopScanDetector, 250);
}

function hentikanScan() {
  if (scanTimer) { clearTimeout(scanTimer); scanTimer = null; }
  scanBusy = false;
  scanDetector = null;
  scanLast = '';
  const video = $('scanVideo');
  if (video) { video.pause?.(); video.srcObject = null; }
  if (scanStream) {
    scanStream.getTracks().forEach((t) => t.stop());
    scanStream = null;
  }
}

function tanganiHasilScan(pluRaw) {
  const plu = String(pluRaw || '').trim();
  if (!plu) return;
  hentikanScan();
  tutupModal('scanModal');
  const ada = cari(plu);
  if (ada) {
    kataKunci = plu;
    $('search').value = plu;
    renderTabel();
    tampilkanToast(`Item ditemukan: ${ada.name}`);
    const baris = document.querySelector(`[data-plu="${CSS.escape(plu)}"]`)?.closest('tr');
    baris?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } else {
    bukaModalTambah(plu);
    tampilkanToast(`PLU ${plu} belum ada. Silakan lengkapi item baru.`, true);
  }
}

/* ---------- Barcode per item (berdasarkan PLU) ---------- */
let barcodePluAktif = '';

function daftarBarcode() {
  // Urutan mengikuti tampilan saat ini (filter + pencarian)
  return [...document.querySelectorAll('#tableBody [data-aksi="barcode"]')].map((b) => b.dataset.plu);
}

function geserBarcode(arah) {
  const list = daftarBarcode();
  if (!list.length) return;
  let i = list.indexOf(barcodePluAktif);
  if (i === -1) i = 0;
  i = (i + arah + list.length) % list.length;
  tampilkanBarcode(list[i]);
}

function tampilkanBarcode(plu) {
  const p = cari(plu);
  if (!p) return tampilkanToast('Item tidak ditemukan.', true);
  barcodePluAktif = p.plu;
  const list = daftarBarcode();
  const i = list.indexOf(p.plu);
  $('barcodeModalTitle').textContent = `Barcode — ${p.plu}`;
  $('barcodeCaption').textContent = `${p.name} (${p.category || KATEGORI_DEFAULT}) · Stok Sistem ${Number(p.systemStock) || 0}`;
  $('barcodePos').textContent = i >= 0 ? `Item ${i + 1} dari ${list.length}` : '';
  const navOff = list.length <= 1;
  $('btnBarcodePrev').disabled = navOff;
  $('btnBarcodeNext').disabled = navOff;
  try {
    JsBarcode($('barcodeSvg'), p.plu, {
      format: 'CODE128',
      lineColor: '#000',
      width: 2,
      height: 90,
      displayValue: true,
      fontSize: 16,
      margin: 10,
    });
  } catch (e) {
    return tampilkanToast(`Gagal membuat barcode: ${e.message}`, true);
  }
  bukaModal('barcodeModal');
}

async function unduhBarcode() {
  const svg = $('barcodeSvg');
  if (!svg || !barcodePluAktif) return;
  try {
    const { dataUrl } = await svgKePng(svg, 4);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `barcode-${barcodePluAktif}.png`;
    a.click();
  } catch (e) {
    tampilkanToast('Gagal menyimpan barcode.', true);
  }
}

/* ---------- Init ---------- */
function tampilkanNamaToko() {
  $('storeLabel').textContent = storeName || 'Pencatatan stok fisik seluruh item';
}

document.addEventListener('DOMContentLoaded', () => {
  const tersimpan = ambilData(KUNCI_DATA, []);
  products = Array.isArray(tersimpan) ? tersimpan : [];
  storeName = localStorage.getItem(KUNCI_TOKO) || '';
  tampilkanNamaToko();
  isiDaftarKategori();
  renderTabel();
  perbaruiStatistik();

  const tbody = $('tableBody');
  tbody.addEventListener('click', aksiTabel);
  tbody.addEventListener('change', inputTabel);

  $('search').addEventListener('input', (e) => { kataKunci = e.target.value.trim(); renderTabel(); });
  $('filters').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-filter]');
    if (!b) return;
    filter = b.dataset.filter;
    document.querySelectorAll('#filters button').forEach((x) => x.classList.toggle('active', x === b));
    renderTabel();
  });

  $('orderCategory').value = urutKategori;
  $('orderItems').value = urutItem;
  $('orderCategory').onchange = simpanPengaturanUrutan;
  $('orderItems').onchange = simpanPengaturanUrutan;
  $('btnOrder').onclick = () => bukaModal('orderModal');
  $('btnResetOrder').onclick = () => {
    urutKategori = 'input';
    urutItem = 'input';
    kategoriManual = [];
    try {
      localStorage.removeItem(KUNCI_URUT_KAT);
      localStorage.removeItem(KUNCI_URUT_ITEM);
      localStorage.removeItem(KUNCI_KAT_MANUAL);
    } catch (e) { /* abaikan */ }
    $('orderCategory').value = 'input';
    $('orderItems').value = 'input';
    sinkronKategoriManual();
    renderTabel();
    tampilkanToast('Urutan dikembalikan ke urutan import');
  };

  $('btnAdd').onclick = () => bukaModalTambah();
  $('btnScan').onclick = mulaiScan;
  $('btnImport').onclick = () => bukaModal('importModal');
  $('addForm').addEventListener('submit', tambahItem);
  $('btnProsesImport').onclick = prosesImport;
  document.querySelectorAll('[data-tutup]').forEach((b) => b.addEventListener('click', () => tutupModal(b.dataset.tutup)));
  document.querySelectorAll('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m) tutupModal(m.id); }));

  $('btnExport').onclick = () => $('exportMenu').classList.toggle('hidden');
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.dropdown')) $('exportMenu').classList.add('hidden');
  });
  $('btnCsv').onclick = unduhCsv;
  $('btnBap').onclick = buatBap;
  $('btnBackup').onclick = buatBackupItem;
  $('btnCopyBackup').onclick = async () => {
    const ok = await salinTeks($('backupContent').textContent);
    tampilkanToast(ok ? 'Backup berhasil disalin!' : 'Gagal menyalin', !ok);
  };
  $('btnDownloadBackup').onclick = unduhBackupItem;
  $('btnDownloadBarcode').onclick = unduhBarcode;
  $('btnBarcodePrev').onclick = () => geserBarcode(-1);
  $('btnBarcodeNext').onclick = () => geserBarcode(1);
  $('btnScanManual').onclick = () => tanganiHasilScan($('scanManual').value);
  $('scanManual').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); tanganiHasilScan($('scanManual').value); }
  });
  $('btnSimpleReport').onclick = buatLaporanSimple;
  $('btnCopySimple').onclick = async () => {
    const ok = await salinTeks($('simpleContent').textContent);
    tampilkanToast(ok ? 'Laporan berhasil disalin!' : 'Gagal menyalin', !ok);
  };
  $('btnCopyBap').onclick = async () => {
    const ok = await salinTeks($('bapContent').textContent);
    tampilkanToast(ok ? 'Teks berhasil disalin ke clipboard!' : 'Gagal menyalin', !ok);
  };

  $('btnStoreName').onclick = () => {
    const input = prompt('Masukkan nama toko:', storeName);
    if (input === null) return;
    storeName = input.trim();
    localStorage.setItem(KUNCI_TOKO, storeName);
    tampilkanNamaToko();
    tampilkanToast(storeName ? 'Nama toko disimpan' : 'Nama toko dikosongkan');
  };
  $('btnDeleteAll').onclick = () => {
    if (!products.length) return tampilkanToast('Belum ada item untuk dihapus.', true);
    if (!confirm('Apakah Anda yakin ingin menghapus SEMUA item dari daftar opname? Tindakan ini tidak dapat dibatalkan.')) return;
    products = [];
    simpanDanRender();
    tampilkanToast('Semua item berhasil dihapus');
  };
  $('btnResetAll').onclick = () => {
    if (!confirm('Apakah Anda yakin ingin mengosongkan STOK FISIK (hasil opname) saja? Stok sistem tetap dipertahankan.')) return;
    products.forEach((p) => { p.physicalStock = null; });
    simpanDanRender();
    tampilkanToast('Stok fisik berhasil direset');
  };
  $('btnResetFull').onclick = () => {
    if (!confirm('Apakah Anda yakin ingin mengosongkan STOK SISTEM dan STOK FISIK semua item? Item tetap ada dalam daftar.')) return;
    products.forEach((p) => { p.systemStock = 0; p.physicalStock = null; });
    simpanDanRender();
    tampilkanToast('Stok sistem & fisik berhasil direset');
  };
});
