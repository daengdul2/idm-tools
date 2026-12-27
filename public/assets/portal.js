/* ============================================================
   PORTAL — file manager lokal (halaman utama)
   ============================================================ */

/* ---------- Tipe file ---------- */
const EXT = {
  image:   ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif'],
  video:   ['mp4', 'webm', 'mov', 'ogv', 'm4v'],
  audio:   ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'],
  pdf:     ['pdf'],
  web:     ['html', 'htm'],
  code:    ['js', 'mjs', 'cjs', 'ts', 'jsx', 'tsx', 'json', 'css', 'scss', 'py', 'java', 'kt', 'xml', 'sh', 'bat', 'php', 'c', 'cpp', 'h', 'go', 'rs', 'sql', 'yml', 'yaml', 'toml', 'ini', 'env', 'gradle'],
  text:    ['txt', 'md', 'log', 'csv', 'tsv', 'conf', 'cfg'],
  archive: ['zip', 'rar', '7z', 'tar', 'gz', 'apk'],
};
const IKON_JENIS = { image: 'image', video: 'film', audio: 'music', pdf: 'file-text', web: 'globe', code: 'file-code', text: 'file-text', archive: 'archive', other: 'file' };

function jenisFile(nama) {
  const dot = nama.lastIndexOf('.');
  const ext = dot > 0 ? nama.slice(dot + 1).toLowerCase() : '';
  return Object.keys(EXT).find((k) => EXT[k].includes(ext)) || 'other';
}

function formatUkuran(bytes) {
  if (bytes == null) return '';
  if (bytes < 1024) return bytes + ' B';
  const satuan = ['KB', 'MB', 'GB', 'TB'];
  let v = bytes / 1024, i = 0;
  while (v >= 1024 && i < satuan.length - 1) { v /= 1024; i++; }
  return v.toFixed(v < 10 ? 1 : 0) + ' ' + satuan[i];
}

const formatTanggal = (ms) => new Date(ms).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/* ---------- State ---------- */
let pathSekarang = '';
let semuaItem = [];
let itemTampil = [];
let tampilan = 'grid';
let urutan = 'name';
let idPermintaan = 0;
let indexUrl = null;

try {
  const v = localStorage.getItem('fm.view');
  const s = localStorage.getItem('fm.sort');
  if (v === 'grid' || v === 'list') tampilan = v;
  if (['name', 'size', 'date'].includes(s)) urutan = s;
} catch (e) { /* abaikan */ }

/* ---------- Navigasi ---------- */
function pathDariHash() {
  try {
    return location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent).join('/');
  } catch (e) { return ''; }
}

function navigasi(path) {
  const hash = '#/' + path.split('/').filter(Boolean).map(encodeURIComponent).join('/');
  const sama = (location.hash || '#/') === hash || (!path && (location.hash === '' || location.hash === '#/' || location.hash === '#'));
  if (sama) muatFolder(path); else location.hash = hash;
}

/* ---------- Muat folder ---------- */
async function muatFolder(path = '') {
  const saya = ++idPermintaan;
  if (path !== pathSekarang) $('searchInput').value = '';
  pathSekarang = path;
  renderBreadcrumb();

  try {
    const res = await fetch('/api/files?path=' + encodeURIComponent(path));
    const data = await res.json().catch(() => ({}));
    if (saya !== idPermintaan) return;
    if (!res.ok) throw new Error(data.error || 'Gagal memuat folder.');
    semuaItem = data.items;
    indexUrl = data.indexUrl || null;
    renderTombolIndex();
    terapkanFilter();
  } catch (err) {
    if (saya !== idPermintaan) return;
    semuaItem = [];
    itemTampil = [];
    indexUrl = null;
    renderTombolIndex();
    $('itemCount').textContent = '';
    tampilkanPesan('folder-x', err.message, true);
  }
}

function terapkanFilter() {
  const q = $('searchInput').value.trim().toLowerCase();
  const hasil = q ? semuaItem.filter((i) => i.name.toLowerCase().includes(q)) : semuaItem.slice();

  hasil.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    if (urutan === 'size') return (b.size || 0) - (a.size || 0) || a.name.localeCompare(b.name);
    if (urutan === 'date') return b.mtime - a.mtime;
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });

  itemTampil = hasil;
  renderItem(q);
}

/* ---------- Render ---------- */
function renderTombolIndex() {
  $('indexAction').innerHTML = indexUrl
    ? `<a href="${escapeHtml(indexUrl)}" target="_blank" class="btn btn-soft btn-sm" title="Buka file index folder ini">${ikon('globe', 14)} Buka Index</a>`
    : '';
}

function renderBreadcrumb() {
  const segmen = pathSekarang ? pathSekarang.split('/') : [];
  const crumb = (label, path, terakhir) => terakhir
    ? `<span>${escapeHtml(label)}</span>`
    : `<button data-path="${escapeHtml(path)}">${escapeHtml(label)}</button>`;

  let html = crumb('projects', '', segmen.length === 0);
  let acc = '';
  segmen.forEach((seg, i) => {
    acc += (acc ? '/' : '') + seg;
    html += ikon('chevron', 14) + crumb(seg, acc, i === segmen.length - 1);
  });
  $('breadcrumb').innerHTML = html;
  $('upBtn').disabled = !pathSekarang;
}

function tampilkanPesan(ikonNama, teks, tombolRoot = false) {
  $('fileContainer').innerHTML = `
    <div class="empty-box">
      ${ikon(ikonNama, 40)}
      <p style="margin:0">${escapeHtml(teks)}</p>
      ${tombolRoot ? '<button data-root class="btn btn-ghost btn-sm">Kembali ke root</button>' : ''}
    </div>`;
}

function renderItem(query = '') {
  $('itemCount').textContent = `${itemTampil.length} item`;
  $('viewToggle').innerHTML = ikon(tampilan === 'grid' ? 'list' : 'grid');

  if (!itemTampil.length) {
    tampilkanPesan(query ? 'search' : 'folder-open', query ? `Tidak ada hasil untuk "${query}".` : 'Folder ini kosong.');
    return;
  }

  const baris = itemTampil.map((item, i) => {
    const jenis = item.isDir ? 'folder' : jenisFile(item.name);
    const namaIkon = item.isDir ? 'folder' : IKON_JENIS[jenis];
    const nama = escapeHtml(item.name);
    const sub = item.isDir ? 'Folder' : `${formatUkuran(item.size)} · ${formatTanggal(item.mtime)}`;
    const badge = (ukuran) => item.isDir && item.indexUrl
      ? `<span class="has-index" title="Memiliki file index">${ikon('globe', ukuran)}</span>` : '';
    const aksi = item.isDir
      ? `<div class="file-actions">${badge(14)}<button data-enter class="btn btn-ghost btn-icon" title="Buka folder">${ikon('chevron')}</button></div>`
      : `<div class="file-actions"><button data-newtab class="btn btn-ghost btn-icon" title="Buka di tab baru">${ikon('external')}</button></div>`;
    const ic = `<div class="ic ic-${jenis}">${ikon(namaIkon, tampilan === 'list' ? 16 : 27)}${tampilan === 'grid' ? badge(11) : ''}</div>`;

    if (tampilan === 'list') {
      return `<div class="file" data-i="${i}" tabindex="0">${ic}
        <div class="file-info"><p class="file-name">${nama}</p></div>
        <span class="file-meta">${item.isDir ? '' : formatUkuran(item.size)}</span>
        <span class="file-meta wide">${formatTanggal(item.mtime)}</span>${aksi}</div>`;
    }
    return `<div class="file" data-i="${i}" tabindex="0">${ic}
      <div class="file-info"><p class="file-name">${nama}</p><p class="file-sub">${sub}</p></div></div>`;
  }).join('');

  $('fileContainer').innerHTML = `<div class="${tampilan === 'list' ? 'file-list' : 'file-grid'}">${baris}</div>`;
}

/* ---------- Buka file ---------- */
async function bukaFile(item) {
  const jenis = jenisFile(item.name);
  if (jenis === 'web' || jenis === 'archive') return void window.open(item.url, '_blank');

  bukaModal(item, '<p class="note">Memuat...</p>');
  const url = escapeHtml(item.url);

  if (jenis === 'image') isiModal(`<img class="preview-img" src="${url}" alt="${escapeHtml(item.name)}">`);
  else if (jenis === 'video') isiModal(`<video src="${url}" controls style="width:100%;max-height:75vh;background:#000;border-radius:8px"></video>`);
  else if (jenis === 'audio') isiModal(`<audio src="${url}" controls style="width:100%"></audio>`);
  else if (jenis === 'pdf') isiModal(`<iframe class="preview-frame" src="${url}"></iframe>`);
  else {
    try {
      const res = await fetch('/api/read?path=' + encodeURIComponent(item.path));
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        tutupModal();
        if (res.status === 415) window.open(item.url, '_blank');
        else tampilkanToast(data.error || 'Gagal membuka file.', true);
        return;
      }
      const catatan = data.truncated
        ? `<p class="alert" style="margin:0 0 10px">File besar (${formatUkuran(data.size)}), hanya 1 MB pertama yang ditampilkan.</p>`
        : '';
      isiModal(`${catatan}<pre id="textPreview" class="output-pre"></pre>`);
      $('textPreview').textContent = data.content || '(file kosong)';
    } catch (e) {
      tutupModal();
      tampilkanToast('Gagal membuka file.', true);
    }
  }
}

function bukaModal(item, html) {
  $('modalTitle').textContent = item.name;
  $('modalNewTab').href = item.url;
  $('modalDownload').href = item.url;
  $('modalDownload').setAttribute('download', item.name);
  isiModal(html);
  $('modal').classList.remove('hidden');
  document.body.classList.add('no-scroll');
}

const isiModal = (html) => { $('modalBody').innerHTML = html; };

function tutupModal() {
  $('modal').classList.add('hidden');
  $('modalBody').innerHTML = '';
  document.body.classList.remove('no-scroll');
}

/* ---------- Tema ---------- */
function renderTombolTema() {
  $('themeBtn').innerHTML = ikon(temaAktif() === 'dark' ? 'sun' : 'moon');
}

/* ---------- Event ---------- */
function itemDariBaris(el) {
  const row = el.closest('[data-i]');
  return row ? itemTampil[Number(row.dataset.i)] : null;
}

$('fileContainer').addEventListener('click', (e) => {
  if (e.target.closest('[data-root]')) return navigasi('');

  if (e.target.closest('[data-enter]')) {
    const item = itemDariBaris(e.target);
    if (item) navigasi(item.path);
    return;
  }
  if (e.target.closest('[data-newtab]')) {
    const item = itemDariBaris(e.target);
    if (item) window.open(item.url, '_blank');
    return;
  }

  const item = itemDariBaris(e.target);
  if (!item) return;
  if (!item.isDir) return void bukaFile(item);
  // Folder: buka index jika ada, jika tidak masuk ke folder
  if (item.indexUrl) window.open(item.indexUrl, '_blank'); else navigasi(item.path);
});

$('fileContainer').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const row = e.target.closest('[data-i]');
  if (row) row.click();
});

$('breadcrumb').addEventListener('click', (e) => {
  const b = e.target.closest('[data-path]');
  if (b) navigasi(b.dataset.path);
});
$('upBtn').addEventListener('click', () => navigasi(pathSekarang.split('/').slice(0, -1).join('/')));
$('refreshBtn').addEventListener('click', () => muatFolder(pathSekarang));
$('searchInput').addEventListener('input', terapkanFilter);
$('sortSelect').addEventListener('change', (e) => {
  urutan = e.target.value;
  try { localStorage.setItem('fm.sort', urutan); } catch (err) { /* abaikan */ }
  terapkanFilter();
});
$('viewToggle').addEventListener('click', () => {
  tampilan = tampilan === 'grid' ? 'list' : 'grid';
  try { localStorage.setItem('fm.view', tampilan); } catch (err) { /* abaikan */ }
  renderItem($('searchInput').value.trim());
});
$('themeBtn').addEventListener('click', () => {
  aturTema(temaAktif() === 'dark' ? 'light' : 'dark');
  renderTombolTema();
});
$('modalClose').addEventListener('click', tutupModal);
$('modal').addEventListener('click', (e) => { if (e.target === $('modal')) tutupModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutupModal(); });
window.addEventListener('hashchange', () => muatFolder(pathDariHash()));

/* ---------- Mulai ---------- */
$('brandIcon').innerHTML = ikon('folder-tree', 28);
$('upBtn').innerHTML = ikon('up');
$('refreshBtn').innerHTML = ikon('refresh');
$('modalNewTab').innerHTML = ikon('external');
$('modalDownload').innerHTML = ikon('download');
$('modalClose').innerHTML = ikon('x');
$('sortSelect').value = urutan;
renderTombolTema();
muatFolder(pathDariHash());
